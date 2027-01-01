//! One local connection per companion. No network listener or commands from files.
//! Run in the game's Wine prefix and quit on pipe closure.
#[cfg(windows)]
#[path = "../../../src/game_paths.rs"]
mod game_paths;
#[cfg(windows)]
#[path = "../../../src/inventory.rs"]
mod inventory;
#[cfg(windows)]
#[path = "../../../src/link_request.rs"]
mod link_request;
#[cfg(windows)]
#[path = "../../../src/rooms.rs"]
mod rooms;

#[cfg(windows)]
fn main() -> std::io::Result<()> {
    use std::{
        io::{self, BufRead, Read, Write},
        path::PathBuf,
    };
    let Some(root) = std::env::args_os().nth(1).map(PathBuf::from) else {
        return Ok(());
    };
    if !root.is_absolute() || !root.is_dir() {
        return Ok(());
    }
    let game = inventory::Inventory::default();
    let mut pipe = io::stdin().lock();
    let mut out = io::stdout().lock();
    let mut line = Vec::new();
    loop {
        line.clear();
        let size = pipe.by_ref().take(4097).read_until(b'\n', &mut line)?;
        if size == 0 || size > 4096 || !line.ends_with(b"\n") {
            break;
        }
        let result = match serde_json::from_slice::<link_request::Request>(&line) {
            Ok(command) => game.handle(Some(&root), command),
            Err(_) => Err("Invalid game request.".into()),
        };
        write!(out, "DE1 ")?;
        serde_json::to_writer(&mut out, &(game.connected(), result))?;
        writeln!(out)?;
        out.flush()?;
    }
    game.reset();
    Ok(())
}

#[cfg(not(windows))]
fn main() {
    eprintln!("Build the game link for 32-bit Windows.");
}
