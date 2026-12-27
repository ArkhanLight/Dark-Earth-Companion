//! Signed updates for the portable Windows executable. Only the Rust backend
//! knows the endpoint, the release asset URL, and the executable to replace.
use crate::Companion;
use semver::Version;
use std::{
    io::Write,
    time::{Duration, SystemTime, UNIX_EPOCH},
};
use tauri::{AppHandle, State, async_runtime::Mutex};
use tauri_plugin_updater::{Update, UpdaterExt};

const RELEASES: &str = "https://github.com/ArkhanLight/Dark-Earth-Companion/releases/download";
const CHECK_FAILED: &str = "Couldn’t check GitHub. Try again when you’re online.";
const DOWNLOAD_FAILED: &str =
    "Download or signature verification failed. Your current version is unchanged.";
const SAVE_FAILED: &str =
    "Couldn’t replace the app. Close other copies and check that this folder is writable.";

struct Package {
    release: Update,
    verified: Option<Vec<u8>>,
}

#[derive(Default)]
pub struct Pending(Mutex<Option<Package>>);

fn eligible(current: &str, version: &str, url: &str) -> bool {
    let (Ok(installed), Ok(new)) = (Version::parse(current), Version::parse(version)) else {
        return false;
    };
    new.pre.is_empty()
        && new.build.is_empty()
        && new > installed
        && url == format!("{RELEASES}/v{version}/Dark-Earth-Companion.exe")
}

// A cache can keep GitHub's "latest" redirect pointing at an older tag even
// after a release. Refresh the redirect without sending any user or device ID.
fn fresh_manifest(endpoint: &str, now: SystemTime) -> Result<url::Url, String> {
    let mut url = url::Url::parse(endpoint).map_err(|_| CHECK_FAILED)?;
    let seconds = now.duration_since(UNIX_EPOCH).unwrap_or_default().as_secs();
    url.query_pairs_mut()
        .append_pair("check", &seconds.to_string());
    Ok(url)
}

#[tauri::command]
pub async fn check_update(
    app: AppHandle,
    state: State<'_, Companion>,
    pending: State<'_, Pending>,
) -> Result<Option<String>, String> {
    state.editable()?;
    let mut slot = pending.0.lock().await;
    if let Some(package) = slot.as_ref() {
        return Ok(Some(package.release.version.clone()));
    }
    let endpoint = app
        .config()
        .plugins
        .0
        .get("updater")
        .and_then(|v| v["endpoints"][0].as_str())
        .ok_or(CHECK_FAILED)?;
    let updater = app
        .updater_builder()
        .endpoints(vec![fresh_manifest(endpoint, SystemTime::now())?])
        .map_err(|_| CHECK_FAILED)?
        .timeout(Duration::from_secs(60))
        .configure_client(|c| c.connect_timeout(Duration::from_secs(8)))
        .build()
        .map_err(|_| CHECK_FAILED)?;
    let Some(update) = updater.check().await.map_err(|_| CHECK_FAILED)? else {
        return Ok(None);
    };
    let version = update.version.clone();
    if !eligible(
        env!("CARGO_PKG_VERSION"),
        &version,
        update.download_url.as_str(),
    ) {
        return Err("The release does not match the stable Windows download.".into());
    }
    *slot = Some(Package {
        release: update,
        verified: None,
    });
    Ok(Some(version))
}

#[tauri::command]
pub async fn download_update(
    pending: State<'_, Pending>,
    progress: tauri::ipc::Channel<(u64, Option<u64>)>,
) -> Result<(), String> {
    let mut slot = pending.0.lock().await;
    let Some(package) = slot.as_mut() else {
        return Err(CHECK_FAILED.into());
    };
    if package.verified.is_none() {
        // The plugin authenticates both the package bytes and announced version.
        let mut received = 0u64;
        let mut reported = 0u64;
        let result = package
            .release
            .download(
                |chunk, total| {
                    received += chunk as u64;
                    // Keep UI traffic bounded. Missing lengths use an indeterminate bar.
                    if reported == 0 || received - reported >= 96 * 1024 || total == Some(received)
                    {
                        let _ = progress.send((received, total));
                        reported = received;
                    }
                },
                || {},
            )
            .await;
        match result {
            Ok(bytes) if bytes.starts_with(b"MZ") => package.verified = Some(bytes),
            _ => {
                *slot = None;
                return Err(DOWNLOAD_FAILED.into());
            }
        }
    }
    Ok(())
}

#[tauri::command]
pub async fn restart_updated(app: AppHandle, pending: State<'_, Pending>) -> Result<(), String> {
    let slot = pending.0.lock().await;
    let package = slot.as_ref().ok_or(DOWNLOAD_FAILED)?;
    let bytes = package.verified.as_ref().ok_or(DOWNLOAD_FAILED)?;
    package.release.verify(bytes).map_err(|_| DOWNLOAD_FAILED)?;
    // This is a portable app, not an installer. Stage on the same volume so
    // we know the directory is writable before attempting the Windows swap.
    let exe = std::env::current_exe().map_err(|_| SAVE_FAILED)?;
    let mut stage = tempfile::NamedTempFile::new_in(exe.parent().ok_or(SAVE_FAILED)?)
        .map_err(|_| SAVE_FAILED)?;
    stage
        .write_all(bytes)
        .and_then(|_| stage.as_file().sync_all())
        .map_err(|_| SAVE_FAILED)?;
    let stage = stage.into_temp_path();
    self_replace::self_replace(&stage).map_err(|_| SAVE_FAILED)?;
    drop(stage);
    app.request_restart();
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_a_newer_stable_build_from_this_repository() {
        let good = format!("{RELEASES}/v1.2.0/Dark-Earth-Companion.exe");
        assert!(eligible("1.1.0", "1.2.0", &good));
        for v in ["1.0.0", "1.1.0", "2.0.0-beta.1", "1.3.0+build", "bad"] {
            assert!(!eligible(
                "1.1.0",
                v,
                &format!("{RELEASES}/v{v}/Dark-Earth-Companion.exe")
            ));
        }
        for bad in [
            good.replace("https:", "http:"),
            good.replace("ArkhanLight", "elsewhere"),
            good.replace("/v1.2.0/", "/v1.1.0/"),
            format!("{good}?redirect=1"),
        ] {
            assert!(!eligible("1.1.0", "1.2.0", &bad));
        }
    }

    #[test]
    fn refreshes_only_the_manifest_query() {
        let config: serde_json::Value =
            serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
        let base = config["plugins"]["updater"]["endpoints"][0]
            .as_str()
            .unwrap();
        let first = fresh_manifest(base, UNIX_EPOCH + Duration::from_secs(60)).unwrap();
        let later = fresh_manifest(base, UNIX_EPOCH + Duration::from_secs(61)).unwrap();
        assert_ne!(first, later);
        assert_eq!(later.as_str(), format!("{base}?check=61"));
    }

    #[test]
    fn verification_is_mandatory() {
        let config: serde_json::Value =
            serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
        let updater = &config["plugins"]["updater"];
        assert_eq!(updater["requireSignedVersion"], true);
        assert_eq!(updater["pubkey"], include_str!("../updater.pub").trim());
        assert_eq!(
            updater["endpoints"][0],
            "https://github.com/ArkhanLight/Dark-Earth-Companion/releases/latest/download/latest.json"
        );
    }

    // Run by tools/release.ps1 before publication. No key is required to verify.
    #[test]
    #[ignore = "requires a locally packaged release"]
    fn verify_release_files() {
        use base64::{Engine as _, engine::general_purpose::STANDARD};
        use minisign_verify::{PublicKey, Signature};
        use std::fs;
        let decode = |s: &str| String::from_utf8(STANDARD.decode(s.trim()).unwrap()).unwrap();
        let data = fs::read("release/Dark-Earth-Companion.exe").unwrap();
        let manifest: serde_json::Value =
            serde_json::from_slice(&fs::read("release/latest.json").unwrap()).unwrap();
        let platform = &manifest["platforms"]["windows-x86_64"];
        let version = env!("CARGO_PKG_VERSION");
        assert_eq!(manifest["version"], version);
        assert!(eligible(
            "0.0.0",
            version,
            platform["url"].as_str().unwrap()
        ));
        let public = PublicKey::decode(&decode(include_str!("../updater.pub"))).unwrap();
        let sig = Signature::decode(&decode(platform["signature"].as_str().unwrap())).unwrap();
        public.verify(&data, &sig, false).unwrap();
        assert!(
            sig.trusted_comment()
                .split('\t')
                .any(|kv| kv == format!("version:{version}"))
        );
    }
}
