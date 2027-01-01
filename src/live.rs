use crate::{Companion, inventory::Inventory, link_request::Request};
use serde_json::Value;
use tauri::{AppHandle, Manager, State};

type Reply = Result<Value, String>;

async fn request(app: AppHandle, state: State<'_, Companion>, command: Request) -> Reply {
    if !matches!(&command, Request::Teleport{action,..} if action=="list") {
        state.editable()?;
    }
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<Companion>();
        let library = state
            .library
            .read()
            .map_err(|_| "Game library unavailable.")?;
        app.state::<Inventory>()
            .handle(library.root.as_deref(), command)
    })
    .await
    .map_err(|_| "Could not check the running game.")?
}

#[tauri::command]
pub async fn inventory(
    app: AppHandle,
    state: State<'_, Companion>,
    action: String,
    revision: String,
    item: u8,
    quantity: u32,
) -> Reply {
    request(
        app,
        state,
        Request::Inventory {
            action,
            item,
            quantity,
            revision,
        },
    )
    .await
}

#[tauri::command]
pub async fn teleport(
    app: AppHandle,
    state: State<'_, Companion>,
    action: String,
    target: u8,
    revision: String,
) -> Reply {
    request(
        app,
        state,
        Request::Teleport {
            action,
            target,
            revision,
        },
    )
    .await
}
