//! Travel via the English 1.1 engine's pending room request. Dark Earth
//! unloads the old room, loads the destination and runs its entrance script.
//! The live room number, actor coordinates and story flags are never patched.
use super::*;

use crate::rooms::{door, files};
const ROOM: usize = 0xb7b04;
const FRAME: usize = 0x105c78;
const SCRIPT: usize = 0x105c40;
// Foreground queue length. This includes the camera sequence on entering
// Dhorkan’s office, even when the movement lock is clear. The global activity
// flag also includes background loops such as the Silver Reed performance.
const FOREGROUND_COUNT: usize = 0xfc190;
const IDLE: u32 = u32::MAX;
pub(super) fn changing_room(game: &Game) -> Result<bool> {
    Ok(game.word(Field::Request as usize)? != IDLE)
}
const CHANGED: &str = "The game changed. Check Arkhan’s location and try again.";
const MISSING: &str = "Room files missing from the game’s main folder. Travel is unavailable.";

// Only these five 32-bit data fields have a write path. Request must be last.
#[derive(Clone, Copy, PartialEq, Debug)]
#[repr(usize)]
enum Field {
    Entrance = SCRIPT + 0x18,
    // L suffix of the room's camera and animation files. This is a persistent
    // lighting variant, including during ordinary play in the Great Square.
    Lighting = 0xb52e0,
    CameraCopy = 0x106bd0,
    Camera = 0xb3064,
    Request = 0xb7278,
}
use Field::*;

#[derive(Clone, Copy, PartialEq, Debug)]
struct Origin {
    room: u8,
    form: u32,
    camera: u32,
    lighting: u32,
}

impl Origin {
    fn revision(self, link: &Link) -> String {
        format!(
            "{}-{}-{}-{}-{}",
            link.token(),
            self.room,
            self.form,
            self.camera,
            self.lighting
        )
    }
}

// The normal scene-change action carries a destination lighting argument.
// Use the ordinary entrance branch for these doors. The engine converts
// a negative lighting argument to zero. Never inherit the previous room's L suffix.
fn doorway_lighting(target: u8, form: u32, read: impl Fn(usize) -> Result<u32>) -> Result<u32> {
    Ok(match target {
        4 => u32::from(form >= 2 && read(0xb40)? >= 4),
        6 => u32::from(form == 1 || read(0xb34)? != 1),
        8 if read(0xb4c)? == 3 => 2,
        8 => u32::from(read(0xf20)? == 1 || read(0xe48)? != 0),
        10 if form > 1 => match read(0xb4c)? {
            progress @ 0..=2 => progress + 1,
            _ => return Err("The original Great Square has been replaced by the ruined square in this part of the story.".into()),
        },
        23 => u32::from(read(0xb4c)? >= 3),
        27 => u32::from(read(0xb04)? == 2),
        29 => u32::from(matches!(read(0xb38)?, 1 | 2)),
        _ => 0,
    })
}

fn check_actions([interact, weapon, attack, lock, target]: [u32; 5], queued: u32) -> Result<()> {
    if attack != 0 || target != 0 {
        return Err("Combat is active. Wait for the encounter to end.".into());
    }
    if weapon != 0 {
        return Err("Sheathe Arkhan’s weapon before teleporting.".into());
    }
    if lock != 0 || queued != 0 {
        return Err("A scripted action or dialogue is still running.".into());
    }
    if interact != 0 {
        return Err("Release the interaction key before teleporting.".into());
    }
    Ok(())
}

trait Travel {
    fn get(&self, field: Field) -> Result<u32>;
    fn set(&self, field: Field, value: u32) -> Result<()>;
    fn same_room(&self, origin: Origin) -> Result<bool>;
    fn can_restore(&self, origin: Origin) -> Result<bool>;

    fn request(&self, origin: Origin, target: u8, lighting: u32) -> Result<()> {
        let from = door(target).ok_or("Unsupported destination.")?;
        if origin.room == target {
            return Err("Arkhan is already here.".into());
        }
        if lighting > 3 {
            return Err(CHANGED.into());
        }
        let fields = [
            (Entrance, u32::from(origin.room), u32::from(from)),
            (CameraCopy, origin.camera, 0),
            (Camera, origin.camera, 0),
            (Lighting, origin.lighting, lighting),
        ];
        let mut prepared = 0;
        let result = (|| {
            if !self.same_room(origin)? {
                return Err(CHANGED.into());
            }
            for (field, old, new) in fields {
                if self.get(field)? != old || self.get(Request)? != IDLE {
                    return Err(CHANGED.into());
                }
                if old != new {
                    self.set(field, new)?;
                }
                prepared += 1;
            }
            // Never replace another transition or publish a half-prepared request.
            for (field, _, new) in fields {
                if self.get(field)? != new {
                    return Err(CHANGED.into());
                }
            }
            if !self.same_room(origin)? || self.get(Request)? != IDLE {
                return Err(CHANGED.into());
            }
            self.set(Request, u32::from(target))
        })();
        // Roll back our preparation only before the game takes ownership.
        if result.is_err() && prepared != 0 && self.can_restore(origin).unwrap_or(false) {
            for &(field, old, new) in fields[..prepared].iter().rev() {
                if old != new && self.get(field)? == new && self.get(Request)? == IDLE {
                    self.set(field, old)?;
                }
            }
        }
        result
    }
}

impl Travel for Game {
    fn get(&self, field: Field) -> Result<u32> {
        self.word(field as usize)
    }
    fn set(&self, field: Field, value: u32) -> Result<()> {
        let mut written = 0;
        let bytes = value.to_le_bytes();
        unsafe {
            WriteProcessMemory(
                self.handle.0,
                (self.base + field as usize) as *mut _,
                bytes.as_ptr().cast(),
                bytes.len(),
                Some(&mut written),
            )
        }
        .map_err(|_| "Windows could not request travel. Check the game before saving.")?;
        if written != bytes.len() {
            return Err("Incomplete travel request. Reload your separate save.".into());
        }
        Ok(())
    }
    fn can_restore(&self, origin: Origin) -> Result<bool> {
        Ok(self.word(ROOM)? == u32::from(origin.room)
            && self.word(SCRIPT + 0x194)? == origin.form
            && self.word(0xb33f0)? == 0
            && self.word(0xdd9b4)? == 1
            && self.get(Request)? == IDLE)
    }
    fn same_room(&self, origin: Origin) -> Result<bool> {
        self.check_actions()?;
        self.can_restore(origin)
    }
}

impl Game {
    fn check_actions(&self) -> Result<()> {
        // V19c is the selected item. It can stay set indefinitely after use.
        let input = self.read::<12>(SCRIPT + 0xc)?;
        let combat = self.read::<8>(SCRIPT + 0x30)?;
        check_actions(
            [
                number(&input),
                number(&input[4..]),
                number(&input[8..]),
                number(&combat),
                number(&combat[4..]),
            ],
            self.word(FOREGROUND_COUNT)?,
        )
    }
    fn location(&self) -> Result<u8> {
        let screen = self.screen()?;
        if screen.inventory {
            return Err("Close the game’s inventory to teleport.".into());
        }
        if self.get(Request)? != IDLE
            || self.word(ROOM)? != u32::from(screen.room)
            || self.get(Entrance)? != u32::from(screen.room)
        {
            return Err("Waiting for the room to finish loading.".into());
        }
        Ok(screen.room)
    }
    fn origin(&self, room: u8) -> Result<Origin> {
        let origin = Origin {
            room,
            form: self.word(SCRIPT + 0x194)?,
            camera: self.get(Camera)?,
            lighting: self.get(Lighting)?,
        };
        if (door(room).is_none() && !matches!(room, 21 | 24 | 34 | 46)) || origin.form > 3 {
            return Err("Return to an ordinary city location before teleporting.".into());
        }
        if origin.camera > 255 || self.get(CameraCopy)? != origin.camera {
            return Err("Wait for the camera to finish changing.".into());
        }
        if origin.lighting > 3 {
            return Err("This room uses an unrecognized lighting setting.".into());
        }
        if !self.same_room(origin)? {
            return Err(CHANGED.into());
        }
        Ok(origin)
    }
}

fn travel(link: &mut Link, root: &Path, target: u8, revision: &str) -> Result<Value> {
    if door(target).is_none() || !files(root, target) {
        return Err(MISSING.into());
    }
    let game = link.game(root, true)?;
    // Verify the live dispatch loop and room loader, in addition to the file hash.
    if game.read::<7>(0x612c1)? != [0x83, 0x3d, 0x78, 0x72, 0x4b, 0, 0xff]
        || game.read::<6>(0x6130b)? != [0x8b, 0x0d, 0x78, 0x72, 0x4b, 0]
    {
        return Err(UNSUPPORTED.into());
    }
    let origin = game.origin(game.location()?)?;
    if revision != origin.revision(link) {
        return Err(CHANGED.into());
    }
    let frame = game.word(FRAME)?;
    std::thread::sleep(Duration::from_millis(140));
    if game.word(FRAME)? <= frame {
        return Err("Resume Dark Earth and close its menu before teleporting.".into());
    }
    if game.origin(game.location()?)? != origin {
        return Err(CHANGED.into());
    }
    let lighting = doorway_lighting(target, origin.form, |offset| game.word(SCRIPT + offset))?;
    link.undo = None;
    link.generation += 1;
    game.request(origin, target, lighting)?;
    // Only the read side can confirm arrival. Never resend on timeout.
    Ok(json!({"requested":target}))
}

pub(super) fn command(
    slot: &mut Option<Link>,
    root: &Path,
    action: &str,
    target: u8,
    revision: &str,
) -> Result<Value> {
    if action == "connect" && slot.is_none() {
        *slot = Some(Link::connect(root)?);
    }
    let link = slot.as_mut().ok_or("Connect to your game first.")?;
    if action == "move" {
        return travel(link, root, target, revision);
    }
    if !matches!(action, "status" | "connect") {
        return Err("Unknown travel action.".into());
    }
    let game = match link.game(root, false) {
        Ok(game) => game,
        Err(e) => {
            *slot = None;
            return Err(e);
        }
    };
    let room = match game.location() {
        Ok(room) => room,
        Err(e) => return Ok(json!({"message":e})),
    };
    match game.origin(room) {
        Ok(origin) => Ok(json!({"room":room,"revision":origin.revision(link)})),
        Err(e) => Ok(json!({"room":room,"message":e})),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::{Cell, RefCell};

    const SOURCE: Origin = Origin {
        room: 1,
        form: 1,
        camera: 3,
        lighting: 0,
    };
    struct Replica {
        active: u8,
        entrance: Cell<u32>,
        camera: Cell<u32>,
        lighting: Cell<u32>,
        mirror: Cell<u32>,
        request: Cell<u32>,
        interrupted: Cell<bool>,
        fail: Option<Field>,
        log: RefCell<Vec<(Field, u32)>>,
    }
    impl Default for Replica {
        fn default() -> Self {
            Self {
                active: 1,
                entrance: Cell::new(1),
                camera: Cell::new(3),
                lighting: Cell::new(0),
                mirror: Cell::new(3),
                request: Cell::new(IDLE),
                interrupted: Cell::new(false),
                fail: None,
                log: RefCell::default(),
            }
        }
    }
    impl Replica {
        fn field(&self, field: Field) -> &Cell<u32> {
            match field {
                Entrance => &self.entrance,
                CameraCopy => &self.mirror,
                Camera => &self.camera,
                Lighting => &self.lighting,
                Request => &self.request,
            }
        }
    }
    impl Travel for Replica {
        fn get(&self, field: Field) -> Result<u32> {
            Ok(self.field(field).get())
        }
        fn set(&self, field: Field, value: u32) -> Result<()> {
            if self.fail == Some(field) {
                return Err("Stopped".into());
            }
            self.log.borrow_mut().push((field, value));
            self.field(field).set(value);
            Ok(())
        }
        fn same_room(&self, origin: Origin) -> Result<bool> {
            Ok(!self.interrupted.get() && self.can_restore(origin)?)
        }
        fn can_restore(&self, origin: Origin) -> Result<bool> {
            Ok(origin.room == self.active && self.request.get() == IDLE)
        }
    }

    #[test]
    fn only_a_valid_door_can_publish_a_request() {
        let room = Replica::default();
        for target in [0, 1, 24, 34, 35, 43, 46, 52, 55, 99, 255] {
            assert!(room.request(SOURCE, target, 0).is_err());
        }
        room.interrupted.set(true);
        assert!(room.request(SOURCE, 32, 0).is_err());
        room.interrupted.set(false);
        room.request.set(6);
        assert!(room.request(SOURCE, 32, 0).is_err());
        assert_eq!(room.request.get(), 6);
        assert!(room.log.borrow().is_empty());
        room.request.set(IDLE);
        room.request(SOURCE, 32, 0).unwrap();
        assert_eq!(
            *room.log.borrow(),
            [(Entrance, 31), (CameraCopy, 0), (Camera, 0), (Request, 32)]
        );
        assert!(room.request(SOURCE, 2, 0).is_err());
        assert_eq!(room.request.get(), 32);
    }

    #[test]
    fn great_square_lighting_is_not_an_action_lock() {
        let origin = Origin {
            room: 10,
            form: 2,
            camera: 0,
            lighting: 1,
        };
        let room = Replica {
            active: 10,
            entrance: Cell::new(10),
            lighting: Cell::new(1),
            camera: Cell::new(0),
            mirror: Cell::new(0),
            ..Default::default()
        };
        assert!(check_actions([0; 5], 0).is_ok());
        room.request(origin, 1, 0).unwrap();
        assert_eq!(
            *room.log.borrow(),
            [(Entrance, 2), (Lighting, 0), (Request, 1)]
        );
        for n in 0..=2 {
            assert_eq!(
                doorway_lighting(10, 2, |offset| {
                    assert_eq!(offset, 0xb4c);
                    Ok(n)
                })
                .unwrap(),
                n + 1
            );
        }
        assert!(doorway_lighting(10, 2, |_| Ok(3)).is_err());
        assert_eq!(doorway_lighting(10, 1, |_| Ok(0)).unwrap(), 0);
        for i in 0..5 {
            let mut active = [0; 5];
            active[i] = 1;
            assert!(check_actions(active, 0).is_err());
        }
    }

    #[test]
    fn wait_for_the_script_even_after_the_movement_lock_clears() {
        assert!(check_actions([0; 5], 8).unwrap_err().contains("scripted"));
        assert!(check_actions([0; 5], 0).is_ok());
    }

    #[test]
    fn failure_before_dispatch_restores_the_original_door_and_camera() {
        for field in [Entrance, CameraCopy, Camera, Lighting, Request] {
            let room = Replica {
                fail: Some(field),
                ..Default::default()
            };
            assert!(room.request(SOURCE, 10, 1).is_err());
            assert_eq!(room.lighting.get(), 0);
            assert_eq!(room.entrance.get(), 1);
            assert_eq!(room.camera.get(), 3);
            assert_eq!(room.mirror.get(), 3);
            assert_eq!(room.request.get(), IDLE);
        }
    }
}
