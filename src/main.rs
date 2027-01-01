#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]

mod assets;
mod catalog;
mod film;
mod gallery;
mod game_paths;
mod install;
#[cfg(not(windows))]
#[path = "wine.rs"]
mod inventory;
#[cfg(windows)]
mod inventory;
mod link_request;
mod live;
mod rooms;
#[cfg(windows)]
mod updates;

use std::{sync::RwLock, time::Duration};
use tauri::{
    AppHandle, Manager, State, Theme, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
    async_runtime, webview::NewWindowResponse, window::Color,
};

struct Companion {
    library: RwLock<assets::Library>,
    changing: async_runtime::Mutex<()>,
    check: bool,
}

impl Companion {
    fn editable(&self) -> Result<(), String> {
        if self.check {
            Err("Unavailable during self-test.".into())
        } else {
            Ok(())
        }
    }
}

#[tauri::command]
fn pin_window(window: WebviewWindow, pinned: bool) -> tauri::Result<()> {
    window.set_always_on_top(pinned)
}

#[tauri::command]
fn title_theme(window: WebviewWindow, light: bool) -> tauri::Result<()> {
    window.set_theme(Some(if light { Theme::Light } else { Theme::Dark }))
}

#[tauri::command]
async fn choose_folder(state: State<'_, Companion>) -> Result<Option<String>, String> {
    state.editable()?;
    let _guard = state
        .changing
        .try_lock()
        .map_err(|_| "Folder change in progress.")?;
    async_runtime::spawn_blocking(install::choose)
        .await
        .map_err(|_| "Could not open the folder picker.")?
}

#[tauri::command]
async fn save_folder(
    path: String,
    state: State<'_, Companion>,
    app: AppHandle,
) -> Result<(), String> {
    state.editable()?;
    let _guard = state
        .changing
        .try_lock()
        .map_err(|_| "Folder change in progress.")?;
    let next = async_runtime::spawn_blocking(move || {
        install::save(&path).map(|p| assets::Library::from_folder(p, false, String::new(), false))
    })
    .await
    .map_err(|_| "Could not load the game folder.")??;
    *state
        .library
        .write()
        .map_err(|_| "Could not refresh the game library.")? = next;
    app.state::<inventory::Inventory>().reset();
    Ok(())
}

#[tauri::command]
fn finish_check(app: AppHandle, state: State<'_, Companion>, ok: bool, error: Option<String>) {
    if state.check {
        if let Some(message) = error {
            eprintln!("UI check failed: {message}");
        }
        app.exit(if ok { 0 } else { 3 });
    }
}

fn local_page(url: &url::Url) -> bool {
    matches!(
        url.as_str(),
        "sparta://localhost/" | "sparta://localhost" | "http://sparta.localhost/" | "about:blank"
    )
}

fn main() -> tauri::Result<()> {
    let check = std::env::args_os().any(|a| a == "--check");
    let library = assets::Library::new(check);
    let links = library.catalog.references.clone();
    let builder = tauri::Builder::default().manage(Companion {
        library: RwLock::new(library),
        changing: Default::default(),
        check,
    });
    let builder = builder.manage(inventory::Inventory::default());
    #[cfg(windows)]
    let builder = builder
        .manage(updates::Pending::default())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            pin_window,
            title_theme,
            choose_folder,
            save_folder,
            finish_check,
            live::inventory,
            live::teleport,
            updates::check_update,
            updates::download_update,
            updates::restart_updated,
        ]);
    #[cfg(not(windows))]
    let builder = builder.invoke_handler(tauri::generate_handler![
        pin_window,
        title_theme,
        choose_folder,
        save_folder,
        finish_check,
        live::inventory,
        live::teleport,
        inventory::wine_options,
    ]);
    builder
        // Keep the 1.0 origin so bookmarks and theme preferences survive an upgrade.
        .register_asynchronous_uri_scheme_protocol("sparta", |ctx, req, responder| {
            let app = ctx.app_handle().clone();
            let film = req.uri().path().starts_with("/films/");
            let serve = move || {
                let state = app.state::<Companion>();
                let response = state.library.read().unwrap().serve(&req);
                responder.respond(response);
            };
            if film {
                async_runtime::spawn_blocking(serve);
            } else {
                serve();
            }
        })
        .setup(move |app| {
            let (width, height) = app
                .primary_monitor()?
                .map(|m| {
                    let dims = m.size().to_logical::<f64>(m.scale_factor());
                    (
                        (dims.width - 68.).clamp(580., 1430.),
                        (dims.height - 105.).clamp(490., 935.),
                    )
                })
                .unwrap_or((1280., 820.));
            let dir = install::home().join(if check { "WebView-Test" } else { "WebView" });
            WebviewWindowBuilder::new(
                app,
                "main",
                WebviewUrl::CustomProtocol("sparta://localhost/".parse()?),
            )
            .title("Dark Earth  •  Companion")
            .inner_size(width, height)
            .min_inner_size(480., 440.)
            .visible(!check)
            .theme(Some(Theme::Dark))
            .background_color(Color(11, 28, 33, 255))
            .data_directory(dir)
            .disable_drag_drop_handler()
            .on_navigation(local_page)
            .on_new_window(move |url, _| {
                if links.iter().any(|link| link == url.as_str()) {
                    let _ = webbrowser::open(url.as_str());
                }
                NewWindowResponse::Deny
            })
            .build()?;
            if check {
                let handle = app.handle().clone();
                std::thread::spawn(move || {
                    std::thread::sleep(Duration::from_secs(30));
                    handle.exit(4);
                });
            }
            Ok(())
        })
        .run(tauri::generate_context!())
}
