//! Native Wine client. A private pipe to the bundled Windows build of the
//! two game commands. No background service, shared command files or sockets.
use crate::{Companion, game_paths::game_file, install, link_request::Request};
use serde_json::{Value, json};
use std::{
    env, fs,
    io::{BufRead, BufReader, Read, Write},
    path::{Path, PathBuf},
    process::{Child, Command, Stdio},
    sync::{Mutex, mpsc},
    thread,
    time::Duration,
};
use tauri::{AppHandle, Manager, State};

const EXE: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/game-link.exe"));
const RUNNER: &str = "In Options → Wine connection, choose the same wine or wine64 program you used to launch Dark Earth.";
const PREFIX: &str = "In Options → Wine connection, select the existing prefix or bottle that contains drive_c and system.reg.";
const STOPPED: &str = "The Wine helper stopped. Check the Wine program and prefix in Options. Check the game before retrying an edit.";
const LOCKED: &str = "Game connection unavailable. Restart the companion.";
type Reply = Result<Value, String>;

#[derive(Default, serde::Serialize, serde::Deserialize)]
struct Settings {
    runner: Option<PathBuf>,
    prefix: Option<PathBuf>,
}

fn valid_prefix(p: &Path) -> bool {
    p.is_absolute() && p.join("drive_c").is_dir() && p.join("system.reg").is_file()
}

fn valid_runner(p: &Path) -> bool {
    use std::os::unix::fs::PermissionsExt;
    p.is_absolute()
        && p.metadata()
            .is_ok_and(|m| m.is_file() && m.permissions().mode() & 0o111 != 0)
        && matches!(
            p.file_name().and_then(|v| v.to_str()),
            Some("wine" | "wine64" | "wine32on64" | "wine-stable" | "wine64-stable")
        )
}

fn prefix_from_game(game: &Path) -> Option<PathBuf> {
    game.ancestors()
        .find(|ancestor| ancestor.file_name().is_some_and(|s| s == "drive_c"))
        .and_then(Path::parent)
        .filter(|p| valid_prefix(p))
        .map(Path::to_owned)
}

impl Settings {
    fn load() -> Self {
        fs::read(install::home().join("wine.json"))
            .ok()
            .and_then(|data| serde_json::from_slice(&data).ok())
            .unwrap_or_default()
    }

    fn save(&self) -> Result<(), String> {
        let dir = install::home();
        fs::create_dir_all(&dir)
            .and_then(|_| {
                let mut f = tempfile::NamedTempFile::new_in(&dir)?;
                serde_json::to_writer(&mut f, self)?;
                f.persist(dir.join("wine.json"))?;
                Ok(())
            })
            .map_err(|_| "Could not save Wine settings.".into())
    }

    fn prefix(&self, root: Option<&Path>) -> Option<PathBuf> {
        self.prefix
            .clone()
            .or_else(|| env::var_os("WINEPREFIX").map(PathBuf::from))
            .or_else(|| root.and_then(prefix_from_game))
            .or_else(|| {
                dirs::home_dir()
                    .map(|p| p.join(".wine"))
                    .filter(|p| valid_prefix(p))
            })
    }

    fn runner(&self, prefix: Option<&Path>) -> Option<PathBuf> {
        if let Some(path) = self
            .runner
            .clone()
            .or_else(|| env::var_os("DARK_EARTH_WINE").map(PathBuf::from))
        {
            return Some(path);
        }
        // Never start system Wine on an unfamiliar prefix (in particular
        // Proton or a CrossOver bottle). Ask which runner owns it first.
        if prefix.is_none() || prefix != dirs::home_dir().map(|p| p.join(".wine")).as_deref() {
            return None;
        }
        [
            "/usr/bin/wine",
            "/opt/homebrew/bin/wine",
            "/usr/local/bin/wine",
            "/usr/bin/wine64",
            "/Applications/Wine Stable.app/Contents/Resources/wine/bin/wine",
        ]
        .into_iter()
        .map(PathBuf::from)
        .find(|p| valid_runner(p))
    }

    fn view(&self, game: Option<&Path>) -> Value {
        let prefix = self.prefix(game);
        let runner = self.runner(prefix.as_deref());
        json!({"prefix":prefix,"runner":runner,"custom":self.runner.is_some() || self.prefix.is_some(),
            "built":!EXE.is_empty(),"ready":prefix.as_deref().is_some_and(valid_prefix)&&runner.as_deref().is_some_and(valid_runner)})
    }
}

// Use the most specific existing Wine drive. A game may live outside
// drive_c, or the user's prefix may have no Z: mapping.
fn windows_path(prefix: &Path, game: &Path) -> Option<String> {
    let game = game.canonicalize().ok()?;
    let mut drives = vec![('C', prefix.join("drive_c"))];
    if let Ok(files) = fs::read_dir(prefix.join("dosdevices")) {
        for entry in files.flatten() {
            if let [letter, b':'] = entry.file_name().as_encoded_bytes()
                && letter.is_ascii_alphabetic()
            {
                drives.push((letter.to_ascii_uppercase() as char, entry.path()));
            }
        }
    }
    drives
        .into_iter()
        .filter_map(|(letter, path)| {
            let dir = path.canonicalize().ok()?;
            let relative = game.strip_prefix(&dir).ok()?.to_str()?;
            if relative.contains(['\\', ':']) {
                return None;
            }
            Some((
                dir.components().count(),
                format!("{letter}:\\{}", relative.replace('/', "\\")),
            ))
        })
        .max_by_key(|(len, _)| *len)
        .map(|(_, path)| path)
}

struct Session {
    child: Child,
    _folder: tempfile::TempDir,
    replies: mpsc::Receiver<(bool, Reply)>,
}
impl Session {
    fn start(settings: Settings, root: &Path) -> Result<Self, String> {
        if EXE.is_empty() {
            return Err("Use a packaged desktop build to connect to Wine.".into());
        }
        let prefix = settings
            .prefix(Some(root))
            .filter(|p| valid_prefix(p))
            .ok_or(PREFIX)?;
        let runner = settings
            .runner(Some(&prefix))
            .filter(|p| valid_runner(p))
            .ok_or(RUNNER)?;
        let path = windows_path(&prefix, root)
            .ok_or("The selected game is outside the drives of this Wine prefix.")?;
        let folder = tempfile::Builder::new()
            .prefix("dark-earth-")
            .tempdir()
            .map_err(|_| STOPPED)?;
        let exe = folder.path().join("dark-earth-game-link.exe");
        fs::write(&exe, EXE).map_err(|_| STOPPED)?;
        let mut command = Command::new(&runner);
        command
            .current_dir(folder.path())
            .env("WINEPREFIX", &prefix);
        if runner.to_string_lossy().contains("CrossOver")
            && let Some(bottle) = prefix.file_name()
        {
            command.env("CX_BOTTLE", bottle);
        }
        let mut child = command
            .arg(&exe)
            .arg(path)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|_| RUNNER)?;
        let stdout = child.stdout.take().ok_or(STOPPED)?;
        let (send, replies) = mpsc::sync_channel(1);
        thread::spawn(move || {
            let mut input = BufReader::new(stdout);
            let mut line = Vec::new();
            loop {
                line.clear();
                let Ok(1..=65536) = input.by_ref().take(65537).read_until(b'\n', &mut line) else {
                    break;
                };
                let Some(data) = line.strip_prefix(b"DE1 ") else {
                    continue;
                };
                let Ok(reply) = serde_json::from_slice(data) else {
                    break;
                };
                if send.send(reply).is_err() {
                    break;
                }
            }
        });
        Ok(Self {
            child,
            _folder: folder,
            replies,
        })
    }
    fn send(&mut self, req: &Request) -> Result<(bool, Reply), String> {
        let mut bytes = serde_json::to_vec(req).map_err(|_| STOPPED)?;
        if bytes.len() > 4095 {
            return Err("Invalid game request.".into());
        }
        bytes.push(b'\n');
        self.child
            .stdin
            .as_mut()
            .ok_or(STOPPED)?
            .write_all(&bytes)
            .map_err(|_| STOPPED)?;
        self.replies
            .recv_timeout(Duration::from_secs(15))
            .map_err(|_| STOPPED.into())
    }
}
impl Drop for Session {
    fn drop(&mut self) {
        // Closing input ends only our helper. Never stop Wine or the game.
        drop(self.child.stdin.take());
        for _ in 0..15 {
            if matches!(self.child.try_wait(), Ok(Some(_))) {
                return;
            }
            thread::sleep(Duration::from_millis(10))
        }
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

#[derive(Default)]
pub struct Inventory(Mutex<Option<Session>>);
impl Inventory {
    pub fn reset(&self) {
        if let Ok(mut slot) = self.0.lock() {
            *slot = None
        }
    }
    pub fn handle(&self, root: Option<&Path>, request: Request) -> Reply {
        let mut slot = self.0.lock().map_err(|_| LOCKED)?;
        match &request {
            Request::Teleport { action, .. } if action == "list" => {
                return Ok(crate::rooms::list(root, slot.is_some()));
            }
            Request::Inventory { action, .. } if action == "disconnect" => {
                *slot = None;
                return Ok(Value::Null);
            }
            _ => {}
        }
        let root = root.ok_or("Choose your game folder in Options first.")?;
        let connecting = match &request {
            Request::Inventory { action, .. } | Request::Teleport { action, .. } => {
                action == "connect"
            }
        };
        if connecting && slot.is_none() {
            if !["dkev.exe", "dkev_debug.exe"]
                .iter()
                .any(|name| game_file(root, name).is_some())
            {
                return Err(
                    "Select the folder with the running English Dark Earth 1.1 game in Options."
                        .into(),
                );
            }
            *slot = Some(Session::start(Settings::load(), root)?);
        }
        let session = slot.as_mut().ok_or("Connect to your game first.")?;
        match session.send(&request) {
            Ok((true, result)) => result,
            Ok((false, result)) => {
                *slot = None;
                result.map_err(|e| {
                    if connecting {
                        format!("{e} Check that Wine and the game use the same prefix in Options.")
                    } else {
                        e
                    }
                })
            }
            Err(e) => {
                *slot = None;
                Err(e)
            }
        }
    }
}

#[tauri::command]
pub async fn wine_options(action: String, app: AppHandle, state: State<'_, Companion>) -> Reply {
    if action == "show" {
        let lib = state.library.read().map_err(|_| LOCKED)?;
        return Ok(Settings::load().view(lib.root.as_deref()));
    }
    state.editable()?;
    let _lock = state.changing.lock().await;
    tauri::async_runtime::spawn_blocking(move || {
        let mut settings = Settings::load();
        let changed = match action.as_str() {
            "reset" => {
                settings = Settings::default();
                true
            }
            "runner" => {
                if let Some(path) = rfd::FileDialog::new()
                    .set_title("Choose the Wine executable used to run Dark Earth")
                    .pick_file()
                {
                    if !valid_runner(&path) {
                        return Err(RUNNER.into());
                    }
                    settings.runner = Some(path);
                    true
                } else {
                    false
                }
            }
            "prefix" => {
                if let Some(path) = rfd::FileDialog::new()
                    .set_title("Choose the Wine prefix or bottle containing drive_c")
                    .pick_folder()
                {
                    if !valid_prefix(&path) {
                        return Err(PREFIX.into());
                    }
                    settings.prefix = Some(path);
                    true
                } else {
                    false
                }
            }
            _ => return Err("Unknown Wine setting.".into()),
        };
        if changed {
            settings.save()?;
            app.state::<Inventory>().reset()
        }
        let state = app.state::<Companion>();
        let lib = state.library.read().map_err(|_| LOCKED)?;
        let mut info = settings.view(lib.root.as_deref());
        info["changed"] = changed.into();
        Ok(info)
    })
    .await
    .map_err(|_| "Could not open Wine settings.")?
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::os::unix::fs::symlink;

    #[test]
    fn detect_existing_prefix_and_map_the_game_folder() {
        let dir = tempfile::tempdir().unwrap();
        let base = dir.path();
        let prefix = base.join("compatdata/1997/pfx");
        let game = prefix.join("drive_c/Games/Dark Earth 1.1");
        fs::create_dir_all(&game).unwrap();
        assert_eq!(prefix_from_game(&game), None);
        fs::write(prefix.join("system.reg"), b"").unwrap();
        assert_eq!(prefix_from_game(&game), Some(prefix.clone()));
        let other = base.join("second drive/Dark Earth");
        fs::create_dir_all(&other).unwrap();
        assert_eq!(windows_path(&prefix, &other), None);
        fs::create_dir_all(prefix.join("dosdevices")).unwrap();
        symlink(base, prefix.join("dosdevices/z:")).unwrap();
        symlink(other.parent().unwrap(), prefix.join("dosdevices/d:")).unwrap();
        assert_eq!(
            windows_path(&prefix, &game).as_deref(),
            Some(r"C:\Games\Dark Earth 1.1")
        );
        assert_eq!(
            windows_path(&prefix, &other).as_deref(),
            Some(r"D:\Dark Earth")
        );
    }

    #[test]
    fn browse_without_launching_wine_and_refuse_disconnected_edits() {
        let client = Inventory::default();
        let dir = tempfile::tempdir().unwrap();
        let root = Some(dir.path());
        let travel = |action: &str| Request::Teleport {
            action: action.into(),
            target: 1,
            revision: String::new(),
        };
        let list = client.handle(root, travel("list")).unwrap();
        assert_eq!(list["rooms"].as_array().unwrap().len(), 29);
        assert_eq!(list["linked"], false);
        assert!(client.handle(root, travel("move")).is_err());
        assert!(
            client
                .handle(
                    root,
                    Request::Inventory {
                        action: "set".into(),
                        item: 1,
                        quantity: 1,
                        revision: String::new()
                    }
                )
                .is_err()
        );
        assert!(client.0.lock().unwrap().is_none());
    }

    #[test]
    #[ignore = "CI uses an isolated empty Wine prefix with no game"]
    fn native_wine_round_trip() {
        let prefix = PathBuf::from(env::var_os("DE_TEST_PREFIX").unwrap());
        assert!(valid_prefix(&prefix));
        let folder = tempfile::Builder::new()
            .prefix("Game folder ")
            .tempdir_in(prefix.join("drive_c"))
            .unwrap();
        let mut client = Session::start(
            Settings {
                prefix: Some(prefix.clone()),
                runner: Some("/usr/bin/wine".into()),
            },
            folder.path(),
        )
        .unwrap();
        let travel = |action: &str| Request::Teleport {
            action: action.into(),
            target: 1,
            revision: String::new(),
        };
        let (connected, list) = client.send(&travel("list")).unwrap();
        assert!(!connected);
        assert_eq!(list.unwrap()["rooms"].as_array().unwrap().len(), 29);
        let inventory = |action: &str| Request::Inventory {
            action: action.into(),
            item: 1,
            quantity: 2,
            revision: String::new(),
        };
        for request in [
            inventory("connect"),
            travel("connect"),
            inventory("set"),
            travel("move"),
        ] {
            let (connected, result) = client.send(&request).unwrap();
            assert!(!connected);
            let error = result.unwrap_err();
            assert!(
                error.starts_with("Start Dark Earth") || error.starts_with("Connect to your game"),
                "{error}"
            );
        }
        // An unrelated build in the selected folder must be detected and
        // refused before either tool can touch it. Use a second copy of this
        // helper in the disposable prefix, never a user's game.
        let candidate = folder.path().join("dkev.exe");
        fs::write(&candidate, EXE).unwrap();
        let mut other = Command::new("/usr/bin/wine")
            .env("WINEPREFIX", &prefix)
            .arg(&candidate)
            .arg(r"C:\windows")
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .spawn()
            .unwrap();
        let mut input = other.stdin.take().unwrap();
        let mut output = BufReader::new(other.stdout.take().unwrap());
        serde_json::to_writer(&mut input, &inventory("disconnect")).unwrap();
        writeln!(input).unwrap();
        let mut line = String::new();
        output.read_line(&mut line).unwrap();
        assert!(line.starts_with("DE1 "));
        for request in [inventory("connect"), travel("connect")] {
            let (connected, result) = client.send(&request).unwrap();
            let error = result.unwrap_err();
            assert!(
                !connected && error.contains("build is not supported"),
                "{error}"
            );
        }
        drop(input);
        assert!(other.wait().unwrap().success());
        let (connected, result) = client.send(&inventory("disconnect")).unwrap();
        assert!(!connected && result.unwrap().is_null());
        let tmp = client._folder.path().to_owned();
        drop(client);
        assert!(!tmp.exists());
    }
}
