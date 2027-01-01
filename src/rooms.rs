//! Shared read-only destination checks. The guide can list entrances without starting Wine.
use crate::game_paths::{game_file, resolve};
use serde_json::{Value, json};
use std::path::{Path, PathBuf};
// (destination, doorway to enter from). Avoid forced story scenes, transit
// scripts, underwater transitions and alternate or incomplete room modules.
// L24 can force Arkhan's transformation, L34 can set a combat target at
// entry and L46 starts the scripted ladder sequence. Allow leaving once free.
const DOORS: &[(u8, u8)] = &[
    (1, 2),
    (2, 1),
    (3, 2),
    (4, 3),
    (5, 45),
    (6, 2),
    (7, 2),
    (8, 2),
    (9, 2),
    (10, 8),
    (11, 10),
    (12, 11),
    (14, 10),
    (15, 14),
    (16, 19),
    (18, 48),
    (19, 14),
    (20, 10),
    (23, 10),
    (25, 23),
    (27, 20),
    (28, 27),
    (29, 27),
    (30, 48),
    (31, 30),
    (32, 31),
    (45, 3),
    (48, 19),
    (49, 48),
];
pub fn door(target: u8) -> Option<u8> {
    DOORS
        .iter()
        .find(|&&(id, _)| id == target)
        .map(|&(_, from)| from)
}

pub fn files(root: &Path, id: u8) -> bool {
    module_present(root, id) && room_data(root, id)
}

fn module_present(root: &Path, id: u8) -> bool {
    game_file(root, format!("LIEU{id:02}.DLL"))
        .is_some_and(|p| p.metadata().is_ok_and(|m| m.len() > 0))
}

// Both discs use the same structure. Room scripts stay next to the executable,
// even if only the second disc contains a given room's data.
fn room_data(root: &Path, id: u8) -> bool {
    let name = format!("L{id:02}");
    let dir = PathBuf::from("datas").join(&name);
    // The guide also searches Disk 2. The game expects these files directly
    // under datas and stops at a Libsys error if they are absent.
    let present =
        |p: PathBuf| game_file(root, p).is_some_and(|f| f.metadata().is_ok_and(|m| m.len() > 0));
    if !present(dir.join(format!("{name}.DAT"))) || !present(dir.join(format!("{name}.INF"))) {
        return false;
    }
    // A room preview alone isn't enough. Check the original camera backgrounds,
    // depth and lighting data, and palettes before asking the game to load it.
    static CAMERAS: std::sync::LazyLock<std::collections::HashMap<u8, Vec<String>>> =
        std::sync::LazyLock::new(|| {
            serde_json::from_str(include_str!("../data/cameras.json")).unwrap()
        });
    CAMERAS.get(&id).is_some_and(|keys| {
        !keys.is_empty()
            && keys.iter().all(|key| {
                let images = dir.join("IMAGES");
                if !present(images.join(format!("{key}.CIF"))) {
                    return false;
                }
                if !key.starts_with("FL") || !key.ends_with("L0") {
                    return true;
                }
                present(images.join(format!("Z{}.CIF", &key[1..])))
                    && present(images.join(format!("L{}.CIF", &key[1..])))
                    && present(dir.join(format!("PAL/{key}.GRD")))
                    && present(dir.join(format!("PAL/{key}.MAP")))
            })
    })
}

pub fn list(root: Option<&Path>, linked: bool) -> Value {
    let rooms: Vec<_> = DOORS
        .iter()
        .map(|&(id, from)| {
            let available = root.is_some_and(|p| files(p, id));
            let on_disc = !available
                && root.is_some_and(|p| {
                    module_present(p, id)
                        && resolve(p, Path::new("Disk 2")).is_some_and(|dir| room_data(&dir, id))
                });
            json!({"id":id,"from":from,"available":available,"onDisc":on_disc})
        })
        .collect();
    json!({"rooms":rooms,"linked":linked,"installed":root.is_some()})
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn every_destination_has_an_incoming_game_transition() {
        let guide = serde_json::from_str::<Value>(include_str!("../data/guide.json")).unwrap();
        let routes = guide["ev"].as_array().unwrap();
        let mut seen = std::collections::HashSet::new();
        for &(room, from) in DOORS {
            assert!(seen.insert(room));
            assert_ne!(from, room);
            assert!(guide["roomguide"][room.to_string()].is_array());
            assert!(
                routes
                    .iter()
                    .any(|e| e[0] == from && e[2][0] == "X" && e[2][1] == room)
            );
        }
    }
}
