//! The Windows host and Wine helper accept the same fixed game actions.
//! The client can never specify an executable, process or memory location.
#[derive(serde::Serialize, serde::Deserialize)]
#[serde(tag = "tool", rename_all = "lowercase", deny_unknown_fields)]
pub enum Request {
    Inventory {
        action: String,
        item: u8,
        quantity: u32,
        revision: String,
    },
    Teleport {
        action: String,
        target: u8,
        revision: String,
    },
}
