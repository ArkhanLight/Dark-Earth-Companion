//! Resolve only the PC 1.1 resources named by the built-in guide.
use serde_json::{Value, json};
use std::{
    fs,
    path::{Path, PathBuf},
};
#[cfg(windows)]
use windows::{
    Win32::{System::Com::*, UI::Shell::*},
    core::w,
};

pub fn home() -> PathBuf {
    #[cfg(windows)]
    let data = std::env::var_os("LOCALAPPDATA").map(PathBuf::from);
    #[cfg(not(windows))]
    let data = dirs::data_local_dir();
    data.unwrap_or_else(std::env::temp_dir).join(
        if std::env::args_os().any(|a| a == "--preview-profile") {
            "Dark Earth Companion Preview"
        } else {
            "Dark Earth Companion"
        },
    )
}

#[cfg(not(windows))]
pub fn choose() -> Result<Option<String>, String> {
    rfd::FileDialog::new()
        .set_title("Choose your Dark Earth game folder")
        .pick_folder()
        .map(|path| {
            path.into_os_string()
                .into_string()
                .map_err(|_| "Please choose a folder with a UTF-8 path.".to_string())
        })
        .transpose()
}

#[cfg(windows)]
pub fn choose() -> Result<Option<String>, String> {
    // A dedicated STA owns the shell objects and releases them before COM exits.
    unsafe fn dialog() -> windows::core::Result<Option<String>> {
        unsafe {
            let picker: IFileOpenDialog =
                CoCreateInstance(&FileOpenDialog, None, CLSCTX_INPROC_SERVER)?;
            picker.SetOptions(
                picker.GetOptions()?
                    | FOS_PICKFOLDERS
                    | FOS_FORCEFILESYSTEM
                    | FOS_PATHMUSTEXIST
                    | FOS_DONTADDTORECENT,
            )?;
            picker.SetTitle(w!("Choose your Dark Earth game folder"))?;
            match picker.Show(None) {
                Err(e) if e.code().0 as u32 == 0x800704c7 => return Ok(None),
                other => other?,
            }
            let name = picker.GetResult()?.GetDisplayName(SIGDN_FILESYSPATH)?;
            let result = name.to_string();
            CoTaskMemFree(Some(name.0.cast()));
            Ok(Some(result?))
        }
    }
    unsafe {
        CoInitializeEx(None, COINIT_APARTMENTTHREADED)
            .ok()
            .map_err(|_| "Windows could not start the folder picker.")?;
        let picked = dialog();
        CoUninitialize();
        picked.map_err(|_| "Could not open this folder. You can paste its path instead.".into())
    }
}
// Original PC resources may be copied from DOS discs with upper-case
// directories and mixed-case filenames. Keep the chosen root verbatim.
// Only resolve relative names from the embedded indexes, never request URLs.
fn resolve(root: &Path, relative: &Path) -> Option<PathBuf> {
    use std::path::Component;
    if relative
        .components()
        .any(|c| !matches!(c, Component::Normal(_)))
    {
        return None;
    }
    let exact = root.join(relative);
    if exact.exists() {
        return Some(exact);
    }
    let mut path = root.to_path_buf();
    for name in relative {
        let next = path.join(name);
        path = if next.exists() {
            next
        } else {
            fs::read_dir(&path)
                .ok()?
                .flatten()
                .find(|e| e.file_name().eq_ignore_ascii_case(name))?
                .path()
        };
    }
    Some(path)
}

pub fn game_file(root: &Path, name: impl AsRef<Path>) -> Option<PathBuf> {
    resolve(root, name.as_ref()).filter(|p| p.is_file())
}

pub fn second_disc(root: &Path) -> bool {
    resolve(root, Path::new("Disk 2/dialog")).is_some_and(|p| p.is_dir())
        || game_file(root, "dialog/L39/L39D24.WAV").is_some()
}

pub fn validate(root: &Path) -> Result<(), String> {
    if !root.is_absolute() || !root.is_dir() {
        return Err("Enter the full path to an existing game folder.".into());
    }
    if game_file(root, "datas/dialogue/us/NWDIAL01.TXT").is_none() {
        let tip = if game_file(root, "dialogue/us/NWDIAL01.TXT").is_some() {
            " Select the parent of the datas folder."
        } else {
            ""
        };
        return Err(format!(
            "Couldn’t find datas/dialogue/us/NWDIAL01.TXT. Choose the English Dark Earth 1.1 folder.{tip}"
        ));
    }
    if game_file(root, "objets/OBJETS.CIF").is_none() || game_file(root, "persos/P01.OME").is_none()
    {
        return Err(
            "This folder is missing the objets or persos game files. Choose the main game folder."
                .into(),
        );
    }
    Ok(())
}

pub fn load(check: bool) -> (Option<PathBuf>, bool, String) {
    if check {
        return (
            std::env::var_os("DARK_EARTH_DIR")
                .map(PathBuf::from)
                .filter(|p| validate(p).is_ok()),
            false,
            String::new(),
        );
    }
    load_from(&home())
}

fn load_from(dir: &Path) -> (Option<PathBuf>, bool, String) {
    if let Some(v) = fs::read(dir.join("settings.json"))
        .ok()
        .and_then(|b| serde_json::from_slice::<Value>(&b).ok())
        && let Some(path) = v["folder"].as_str()
    {
        if path.is_empty() {
            return (None, false, String::new());
        }
        if validate(Path::new(path)).is_ok() {
            return (Some(path.into()), false, String::new());
        }
        return (None, true, path.into());
    }
    let hint = std::env::var_os("DARK_EARTH_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|| {
            if cfg!(windows) {
                PathBuf::from(r"C:\Dark Earth 1.1")
            } else {
                PathBuf::new()
            }
        });
    (
        None,
        true,
        if validate(&hint).is_ok() {
            hint.display().to_string()
        } else {
            String::new()
        },
    )
}

pub fn save(path: &str) -> Result<Option<PathBuf>, String> {
    save_to(&home(), path)
}

fn save_to(dir: &Path, path: &str) -> Result<Option<PathBuf>, String> {
    let path = path.trim().trim_matches('"').trim();
    let folder = if path.is_empty() {
        None
    } else {
        validate(Path::new(path))?;
        Some(PathBuf::from(path))
    };
    let temp = dir.join(format!("settings-{}.tmp", std::process::id()));
    fs::create_dir_all(dir)
        .and_then(|_| fs::write(&temp, json!({"folder":path}).to_string()))
        .and_then(|_| fs::rename(&temp, dir.join("settings.json")))
        .map_err(|_| "Couldn’t save Options in your local app data folder.")?;
    Ok(folder)
}

pub fn resource(root: &Path, name: &str) -> Option<PathBuf> {
    game_file(root, name).or_else(|| game_file(root, Path::new("Disk 2").join(name)))
}
pub fn limited(path: &Path, limit: u64) -> Option<Vec<u8>> {
    if path.metadata().ok()?.len() > limit {
        return None;
    }
    fs::read(path).ok()
}
fn read_lines(path: &Path) -> Vec<String> {
    let Some(bytes) = limited(path, 4_000_000) else {
        return vec![];
    };
    encoding_rs::WINDOWS_1252
        .decode(&bytes)
        .0
        .replace("\r\n", "\n")
        .replace('\r', "\n")
        .lines()
        .map(String::from)
        .collect()
}
fn time(s: &str) -> Option<u64> {
    let mut parts = s
        .split(':')
        .map(|x| x.parse::<u32>().ok().filter(|v| *v < 100));
    let ticks = (parts.next()?? * 60 + parts.next()??) * 30 + parts.next()??;
    Some((ticks as u64 * 1000 + 15) / 30)
}

pub fn populate(root: &Path, data: &mut Value, films: &mut Value) {
    let mut files = std::collections::HashMap::new();
    for (id, v) in data["dialogs"].as_object_mut().unwrap() {
        for entry in v[0].as_array_mut().unwrap() {
            let code = entry[2].as_str().unwrap();
            let file = if code == "COMMON" {
                "COMMON.TXT".to_string()
            } else {
                format!("NWDIAL{code}.TXT")
            };
            let lines = files.entry(file.clone()).or_insert_with(|| {
                game_file(root, Path::new("datas/dialogue/us").join(file))
                    .map(|p| read_lines(&p))
                    .unwrap_or_default()
            });
            let row = entry[3].as_u64().unwrap() as usize;
            if !lines
                .get(row - 1)
                .is_some_and(|s| s.trim().eq_ignore_ascii_case(id))
            {
                continue;
            }
            let speaker = lines[..row - 1]
                .iter()
                .rev()
                .find(|s| !s.trim().is_empty())
                .map_or("", |s| s.trim_matches(['/', ' ', '\t']));
            let lower = speaker.to_ascii_lowercase();
            let who = lower
                .match_indices("perso")
                .find(|(i, _)| {
                    lower[i + 5..]
                        .trim_start()
                        .starts_with(|c: char| c.is_ascii_digit())
                })
                .map_or(speaker, |(i, _)| speaker[..i].trim());
            let words = lines[row..lines.len().min(row + 8)].join(" ");
            let text = words
                .split("XXX")
                .next()
                .unwrap()
                .split_whitespace()
                .collect::<Vec<_>>()
                .join(" ");
            if who.len() <= 135 && !who.contains("XXX") {
                entry[0] = json!(who)
            }
            entry[1] = json!(text);
        }
    }
    for i in 0..100 {
        if game_file(root, format!("datas/portrait/P{i:02}.CIF")).is_some() {
            data["faces"][i.to_string()] = json!(format!("/gallery/portrait{i:02}.gif"));
        }
    }
    for (key, f) in films.as_object_mut().unwrap() {
        let ms = f["ms"].as_u64().unwrap();
        let mut words = vec![];
        f["available"] = json!(resource(root, &format!("sc/{key}.CRH")).is_some());
        let Some(subtitles) = resource(root, &format!("datas/sbt/{key}_US.TXT")) else {
            continue;
        };
        for line in read_lines(&subtitles) {
            let Some((head, body)) = line.split_once('{') else {
                continue;
            };
            let mut fields = head.split_whitespace().filter_map(time);
            let (Some(a), Some(b)) = (fields.next(), fields.next()) else {
                continue;
            };
            let s = body.trim_end().trim_end_matches('}').trim();
            if !s.is_empty() && a < b.min(ms) {
                f["lines"]
                    .as_array_mut()
                    .unwrap()
                    .push(json!([a, b.min(ms), s]));
                words.push(s.to_string())
            }
        }
        data["cin"][key][0] = json!(words.join(" "));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn first_run_save_reopen_move_and_disconnect() {
        let tmp = std::env::temp_dir().join(format!(
            "companion-test-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        fs::create_dir(&tmp).unwrap();
        let game = tmp.join("Dark Earth – test");
        assert!(load_from(&tmp).1);
        for file in [
            "datas/dialogue/us/NWDIAL01.TXT",
            "persos/P01.OME",
            "objets/OBJETS.CIF",
        ] {
            let path = game.join(file);
            fs::create_dir_all(path.parent().unwrap()).unwrap();
            fs::write(path, []).unwrap()
        }
        let path = game.display().to_string();
        assert_eq!(
            save_to(&tmp, &format!(" \"{path}\" ")).unwrap(),
            Some(game.clone())
        );
        assert!(save_to(&tmp, "wrong").is_err());
        assert_eq!(load_from(&tmp), (Some(game.clone()), false, String::new()));
        fs::rename(&game, tmp.join("moved")).unwrap();
        assert_eq!(load_from(&tmp), (None, true, path));
        save_to(&tmp, "").unwrap();
        assert_eq!(load_from(&tmp), (None, false, String::new()));
        fs::remove_dir_all(&tmp).unwrap();
    }
}
