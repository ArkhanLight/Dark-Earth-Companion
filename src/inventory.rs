//! Dark Earth 1.1 (English PC). The UI never supplies a process, address or raw bytes.
//! Both live tools use one verified link to the configured game. Their write
//! paths are separate and only accept the specific fields each tool needs.
#[path = "inventory/teleport.rs"]
mod teleport;
use crate::link_request::Request;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::{
    fs,
    mem::size_of,
    path::{Path, PathBuf},
    sync::Mutex,
    time::Duration,
};

use windows::{
    Win32::{
        Foundation::{CloseHandle, FILETIME, HANDLE},
        System::{
            Diagnostics::{
                Debug::{ReadProcessMemory, WriteProcessMemory},
                ToolHelp::{
                    CreateToolhelp32Snapshot, MODULEENTRY32W, Module32FirstW, Module32NextW,
                    PROCESSENTRY32W, Process32FirstW, Process32NextW, TH32CS_SNAPMODULE,
                    TH32CS_SNAPMODULE32, TH32CS_SNAPPROCESS,
                },
            },
            Threading::{
                GetProcessTimes, OpenProcess, PROCESS_NAME_WIN32,
                PROCESS_QUERY_LIMITED_INFORMATION, PROCESS_VM_OPERATION, PROCESS_VM_READ,
                PROCESS_VM_WRITE, QueryFullProcessImageNameW,
            },
        },
    },
    core::PWSTR,
};

const RELEASE: &str = "68ce13ffe0e8cb2c5a9d9d1920611eeaa1a01774c5426b527e2ec4a344742677";
const DEBUG: &str = "3c4e949c30cd7973b4484723f8243f47ae68dd69507fc5cb63075c866167c602";
const COUNT: usize = 0xb3440;
const ROW: usize = 28;
const SLOTS: usize = 135;
const SIZE: usize = 8 + SLOTS * ROW;
const QTY: usize = 20;
const GONE: &str = "Game closed or restarted. Connect again after loading a game.";
const WAIT: &str = "Waiting for a loaded game. Inventory will refresh automatically.";
const MENU: &str = "The game’s inventory is open. Close it to make changes here.";
const STALE: &str =
    "The game changed before your edit. Check the refreshed quantity and try again.";
const UNSUPPORTED: &str =
    "This game build is not supported. Select the matching English Dark Earth 1.1 folder.";
type Result<T> = std::result::Result<T, String>;
type Bag = [u8; SIZE];

fn number(b: &[u8]) -> u32 {
    u32::from_le_bytes(b[..4].try_into().unwrap())
}
fn row(slot: usize) -> usize {
    8 + ROW * slot
}
fn allowed(id: u8) -> bool {
    matches!(id, 1..=99) && id != 69
}
fn name(row: &[u8]) -> Result<u8> {
    if !matches!(&row[..2], b"OB" | b"QB")
        || !row[2..4].iter().all(u8::is_ascii_digit)
        || !(row[4] == 0 || (row[4].is_ascii_uppercase() && row[5] == 0))
    {
        return Err("The game returned an unrecognized inventory entry.".into());
    }
    let id = (row[2] - b'0') * 10 + row[3] - b'0';
    if id == 0 {
        return Err("Invalid object in the current inventory.".into());
    }
    Ok(id)
}
fn entries(bag: &Bag) -> Result<Vec<(usize, u8)>> {
    let mut list = Vec::new();
    // The game saves the word beside the row count. A value of 1 can
    // persist after leaving the menu. Preserve it exactly during edits.
    if number(&bag[4..]) > 1 {
        return Err("Unrecognized inventory state.".into());
    }
    for (slot, entry) in bag[8..].chunks_exact(ROW).enumerate() {
        if entry[0] == 0 {
            continue;
        }
        let id = name(entry)?;
        if number(&entry[24..]) != 0 || number(&entry[QTY..]) > i32::MAX as u32 {
            return Err("Wait for the game to finish moving an item.".into());
        }
        list.push((slot, id))
    }
    if number(bag) as usize != list.len() {
        return Err("Inventory is changing. Checking again automatically.".into());
    }
    Ok(list)
}

#[derive(Clone, Debug)]
struct Change {
    slot: usize,
    added: bool,
    id: u8,
    before: Bag,
    after: Bag,
}
impl Change {
    fn plan(before: Bag, id: u8, quantity: u32) -> Result<Self> {
        if !allowed(id) || !(1..=99).contains(&quantity) {
            return Err("Choose an inventory object and a quantity from 1 to 99.".into());
        }
        let list = entries(&before)?;
        let mut matches = list.iter().filter(|(_, key)| *key == id);
        let hit = matches.next();
        if matches.next().is_some() {
            return Err("This object has multiple game records. Leave them separate.".into());
        }
        let mut after = before;
        let slot = if let Some(&(slot, _)) = hit {
            let entry = &before[row(slot)..row(slot) + ROW];
            if entry[0] != b'O' || number(&entry[QTY..]) == 0 {
                return Err("This object is unavailable or broken.".into());
            }
            if number(&entry[QTY..]) == quantity {
                return Err("That quantity is already in your inventory.".into());
            }
            slot
        } else {
            // The game fills its 135 slots from the end. Use an entirely vacant row.
            let slot = (0..SLOTS)
                .rev()
                .find(|&j| before[row(j)..row(j) + ROW].iter().all(|&b| b == 0))
                .ok_or("No empty inventory slot.")?;
            let start = row(slot);
            after[..4].copy_from_slice(&(number(&before) + 1).to_le_bytes());
            after[start..start + 4].copy_from_slice(format!("OB{id:02}").as_bytes());
            // The boiler uses the F variant. Ordinary new objects use the default bit.
            if id == 8 {
                after[start + 4] = b'F';
                after[start + 16] = 32
            } else {
                after[start + 16] = 1
            }
            slot
        };
        let pos = row(slot) + QTY;
        after[pos..pos + 4].copy_from_slice(&quantity.to_le_bytes());
        entries(&after)?;
        Ok(Self {
            slot,
            added: hit.is_none(),
            id,
            before,
            after,
        })
    }
}

struct Handle(HANDLE);
impl Drop for Handle {
    fn drop(&mut self) {
        unsafe {
            let _ = CloseHandle(self.0);
        }
    }
}
fn text(wide: &[u16]) -> String {
    String::from_utf16_lossy(&wide[..wide.iter().position(|v| *v == 0).unwrap_or(wide.len())])
}
fn open(pid: u32, edit: bool) -> Result<Handle> {
    let mut flags = PROCESS_QUERY_LIMITED_INFORMATION | PROCESS_VM_READ;
    if edit {
        flags |= PROCESS_VM_OPERATION | PROCESS_VM_WRITE
    }
    unsafe { OpenProcess(flags, false, pid) }
        .map(Handle)
        .map_err(|_| {
            if edit {
                "Windows denied the edit. Start both apps normally with the same permissions."
                    .into()
            } else {
                GONE.into()
            }
        })
}
fn image(handle: &Handle) -> Result<PathBuf> {
    let mut buf = vec![0u16; 32768];
    let mut len = buf.len() as u32;
    unsafe {
        QueryFullProcessImageNameW(
            handle.0,
            PROCESS_NAME_WIN32,
            PWSTR(buf.as_mut_ptr()),
            &mut len,
        )
    }
    .map_err(|_| GONE)?;
    fs::canonicalize(PathBuf::from(String::from_utf16_lossy(
        &buf[..len as usize],
    )))
    .map_err(|_| GONE.into())
}
fn creation(handle: &Handle) -> Result<u64> {
    let (mut birth, mut exit, mut kernel, mut user) = (
        FILETIME::default(),
        FILETIME::default(),
        FILETIME::default(),
        FILETIME::default(),
    );
    unsafe { GetProcessTimes(handle.0, &mut birth, &mut exit, &mut kernel, &mut user) }
        .map_err(|_| GONE)?;
    Ok((birth.dwHighDateTime as u64) << 32 | birth.dwLowDateTime as u64)
}
fn supported(path: &Path) -> Result<()> {
    if fs::metadata(path).map_err(|_| UNSUPPORTED)?.len() != 995328 {
        return Err(UNSUPPORTED.into());
    }
    let bytes = Sha256::digest(fs::read(path).map_err(|_| UNSUPPORTED)?);
    let mut hash = String::new();
    use std::fmt::Write;
    for byte in bytes {
        write!(hash, "{byte:02x}").unwrap();
    }
    if hash != RELEASE && hash != DEBUG {
        return Err(UNSUPPORTED.into());
    }
    Ok(())
}
fn modules(pid: u32) -> Result<(usize, bool, bool, u8)> {
    let snapshot = Handle(
        unsafe { CreateToolhelp32Snapshot(TH32CS_SNAPMODULE | TH32CS_SNAPMODULE32, pid) }
            .map_err(|_| WAIT)?,
    );
    let mut m = MODULEENTRY32W {
        dwSize: size_of::<MODULEENTRY32W>() as u32,
        ..Default::default()
    };
    unsafe { Module32FirstW(snapshot.0, &mut m) }.map_err(|_| WAIT)?;
    let mut base = 0;
    let mut inventory = false;
    let mut hotel = false;
    let mut room = 0;
    loop {
        let key = text(&m.szModule).to_ascii_lowercase();
        match key.as_str() {
            "dkev.exe" | "dkev_debug.exe" => base = m.modBaseAddr as usize,
            "invent.dll" => inventory = true,
            "hotel.dll" => hotel = true,
            _ => {
                if let Some(n) = key
                    .strip_prefix("lieu")
                    .and_then(|k| k.strip_suffix(".dll"))
                    .and_then(|s| s.parse::<u8>().ok())
                    .filter(|n| (1..=54).contains(n))
                {
                    room = n;
                }
            }
        }
        if unsafe { Module32NextW(snapshot.0, &mut m) }.is_err() {
            break;
        }
    }
    if base == 0 {
        return Err(WAIT.into());
    }
    Ok((base, inventory, hotel, room))
}
struct Game {
    handle: Handle,
    base: usize,
}
impl Game {
    fn read<const N: usize>(&self, offset: usize) -> Result<[u8; N]> {
        let mut out = [0; N];
        let mut len = 0;
        unsafe {
            ReadProcessMemory(
                self.handle.0,
                (self.base + offset) as *const _,
                out.as_mut_ptr().cast(),
                N,
                Some(&mut len),
            )
        }
        .map_err(|_| GONE)?;
        if len != N {
            return Err(GONE.into());
        }
        Ok(out)
    }
    fn word(&self, offset: usize) -> Result<u32> {
        self.read(offset).map(u32::from_le_bytes)
    }
    fn check_layout(&self) -> Result<()> {
        // Match the running image too, including the inventory table used by the save routine.
        if self.read::<2>(0)? != *b"MZ"
            || self.read::<5>(0x3b029)? != [0xba, 0x40, 0x34, 0x4b, 0]
            || self.read::<5>(0x3b03e)? != [0xba, 0x48, 0x34, 0x4b, 0]
            || self.base != 0x400000
        {
            return Err(UNSUPPORTED.into());
        }
        Ok(())
    }
}
impl InventoryTable for Game {
    fn read_bag(&self) -> Result<Bag> {
        self.read(COUNT)
    }
    fn write_field(&self, offset: usize, data: &[u8]) -> Result<()> {
        // Private to the inventory transaction. No arbitrary address is accepted over IPC.
        if !((offset == 0 && data.len() == 4)
            || (8..SIZE).contains(&offset)
                && (((offset - 8) % ROW == QTY && data.len() == 4)
                    || ((offset - 8).is_multiple_of(ROW) && data.len() == ROW)))
        {
            return Err("Invalid inventory field.".into());
        }
        let mut len = 0;
        unsafe {
            WriteProcessMemory(
                self.handle.0,
                (self.base + COUNT + offset) as *mut _,
                data.as_ptr().cast(),
                data.len(),
                Some(&mut len),
            )
        }
        .map_err(|_| "Windows could not update the inventory.")?;
        if len != data.len() {
            return Err("Incomplete write. Reload your game before saving.".into());
        }
        Ok(())
    }
    fn screen(&self) -> Result<Screen> {
        let pid = unsafe { windows::Win32::System::Threading::GetProcessId(self.handle.0) };
        let (base, inventory, hotel, room) = modules(pid)?;
        if base != self.base
            || hotel
            || room == 0
            || self.word(0x105c78)? < 2
            || teleport::changing_room(self)?
        {
            return Err(WAIT.into());
        }
        // The game sets this only for the lifetime of the inventory screen.
        // Require agreement with INVENT.DLL so we skip its setup and teardown.
        if self.word(0xb33f0)? != u32::from(inventory) || (!inventory && self.word(0xdd9b4)? != 1) {
            return Err(WAIT.into());
        }
        Ok(Screen { room, inventory })
    }
}

#[derive(Clone, Copy, PartialEq, Eq)]
struct Screen {
    room: u8,
    inventory: bool,
}

// Keep the two-read check and the write/verify sequence identical in gameplay and tests.
trait InventoryTable {
    fn read_bag(&self) -> Result<Bag>;
    fn screen(&self) -> Result<Screen>;
    fn write_field(&self, offset: usize, data: &[u8]) -> Result<()>;
    fn ready(&self) -> Result<u8> {
        let screen = self.screen()?;
        if screen.inventory {
            return Err(MENU.into());
        }
        Ok(screen.room)
    }
    fn snapshot(&self) -> Result<Snapshot> {
        let screen = self.screen()?;
        let mut bag = self.read_bag()?;
        if self.read_bag()? != bag || self.screen()? != screen {
            return Err(STALE.into());
        }
        if screen.inventory {
            // INVENT.DLL stages quantity changes in the last word of each row.
            // Show the resulting amounts in a display copy only.
            for entry in bag[8..].chunks_exact_mut(ROW).filter(|r| r[0] != 0) {
                let delta = number(&entry[24..]) as i32;
                let qty = number(&entry[QTY..])
                    .checked_add_signed(delta)
                    .ok_or(STALE)?;
                entry[QTY..24].copy_from_slice(&qty.to_le_bytes());
                entry[24..].fill(0);
            }
        }
        entries(&bag)?;
        Ok(Snapshot {
            room: screen.room,
            menu: screen.inventory,
            bag,
        })
    }
    fn apply(&self, c: &Change, undo: bool, room: u8) -> Result<()> {
        let (from, to) = if undo {
            (&c.after, &c.before)
        } else {
            (&c.before, &c.after)
        };
        let check = self.snapshot()?;
        if check.menu {
            return Err(MENU.into());
        }
        if check.room != room || check.bag != *from {
            return Err(STALE.into());
        }
        let start = row(c.slot);
        if c.added {
            // Update one empty slot and the count. Never copy a stale table over other objects.
            let end = start + ROW;
            self.write_field(start, &to[start..end])?;
            let update = (|| {
                let mid = self.read_bag()?;
                if mid[..start] != from[..start]
                    || mid[start..end] != to[start..end]
                    || mid[end..] != from[end..]
                    || self.ready()? != room
                {
                    return Err(STALE.into());
                }
                self.write_field(0, &to[..4])
            })();
            if let Err(e) = update {
                let live = self.read_bag()?;
                if live[..4] == from[..4]
                    && live[start..end] == to[start..end]
                    && self.ready() == Ok(room)
                {
                    self.write_field(start, &from[start..end])?;
                    return Err(e);
                }
                return Err("The game changed during the edit. Reload before saving.".into());
            }
        } else {
            self.write_field(start + QTY, &to[start + QTY..start + QTY + 4])?
        }
        if self.read_bag()? != *to {
            return Err(
                "The game changed during verification. Check your inventory before saving.".into(),
            );
        }
        Ok(())
    }
}

#[derive(Clone, PartialEq, Eq)]
struct Snapshot {
    room: u8,
    menu: bool,
    bag: Bag,
}
struct Link {
    root: PathBuf,
    path: PathBuf,
    pid: u32,
    born: u64,
    base: usize,
    last: Option<Snapshot>,
    undo: Option<Change>,
    generation: u64,
    waiting: Option<String>,
}
impl Link {
    fn connect(root: &Path) -> Result<Self> {
        let root = fs::canonicalize(root).map_err(|_| "Check your game folder in Options.")?;
        let snapshot =
            Handle(unsafe { CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0) }.map_err(|_| GONE)?);
        let mut entry = PROCESSENTRY32W {
            dwSize: size_of::<PROCESSENTRY32W>() as u32,
            ..Default::default()
        };
        unsafe { Process32FirstW(snapshot.0, &mut entry) }.map_err(|_| GONE)?;
        let mut found = None;
        let mut reason = "Start Dark Earth and load your game, then connect.";
        loop {
            let file = text(&entry.szExeFile).to_ascii_lowercase();
            if matches!(file.as_str(), "dkev.exe" | "dkev_debug.exe") {
                let pid = entry.th32ProcessID;
                if let Ok(handle) = open(pid, false) {
                    let path = image(&handle)?;
                    if path == root.join(&file)
                        || (path.parent().is_some_and(|parent| {
                            same_file::is_same_file(parent, &root).unwrap_or(false)
                        }) && same_file::is_same_file(&path, root.join(&file)).unwrap_or(false))
                    {
                        if found.is_some() {
                            return Err("More than one game is open in this folder. Close the extra game and reconnect.".into());
                        }
                        supported(&path)?;
                        let born = creation(&handle)?;
                        let (base, _, _, _) = modules(pid)?;
                        let game = Game { handle, base };
                        game.check_layout()?;
                        found = Some(Self {
                            root: root.clone(),
                            path,
                            pid,
                            born,
                            base,
                            last: None,
                            undo: None,
                            generation: 0,
                            waiting: None,
                        })
                    } else {
                        reason = "The running game is in another folder. Check the game folder in Options."
                    }
                } else {
                    reason = "Could not read the running game. Start both apps normally with the same permissions."
                }
            }
            if unsafe { Process32NextW(snapshot.0, &mut entry) }.is_err() {
                break;
            }
        }
        found.ok_or_else(|| reason.into())
    }
    fn game(&self, root: &Path, edit: bool) -> Result<Game> {
        let handle = open(self.pid, edit)?;
        if creation(&handle)? != self.born
            || image(&handle)? != self.path
            || fs::canonicalize(root).map_err(|_| GONE)? != self.root
        {
            return Err(GONE.into());
        }
        if edit {
            supported(&self.path)?
        }
        let game = Game {
            handle,
            base: self.base,
        };
        game.check_layout()?;
        Ok(game)
    }
    fn token(&self) -> String {
        format!("{}-{}-{}", self.pid, self.born, self.generation)
    }
    // Room changes and the game's own inventory screen can temporarily replace
    // the table. Preserve the last confirmed display until the next stable read.
    fn observe(&mut self, result: Result<Snapshot>) -> Result<Option<Snapshot>> {
        match result {
            Err(e) if e == GONE || e == UNSUPPORTED => Err(e),
            Err(message) => {
                let reason = if message == STALE {
                    WAIT.to_owned()
                } else {
                    message
                };
                if self.waiting.as_ref() != Some(&reason) {
                    self.generation += 1;
                }
                self.waiting = Some(reason);
                self.undo = None;
                Ok(None)
            }
            Ok(snap) => {
                if self.waiting.take().is_some() || self.last.as_ref() != Some(&snap) {
                    self.last = Some(snap.clone());
                    self.undo = None;
                    self.generation += 1;
                }
                Ok(Some(snap))
            }
        }
    }
    fn update(&mut self, root: &Path, cmd: &str, token: &str, id: u8, qty: u32) -> Result<Value> {
        let edit = matches!(cmd, "set" | "undo");
        let game = self.game(root, edit)?;
        self.run(&game, cmd, token, id, qty)
    }
    fn run(
        &mut self,
        game: &impl InventoryTable,
        cmd: &str,
        token: &str,
        id: u8,
        qty: u32,
    ) -> Result<Value> {
        let Some(snap) = self.observe(game.snapshot())? else {
            return self.view();
        };
        if cmd != "connect" && cmd != "read" && token != self.token() {
            return Err(STALE.into());
        }
        match cmd {
            "read" | "connect" => (),
            "set" | "undo" => {
                if snap.menu {
                    return Err(MENU.into());
                }
                let undo = cmd == "undo";
                let change = if undo {
                    self.undo
                        .clone()
                        .ok_or("This change can no longer be undone.")?
                } else {
                    Change::plan(snap.bag, id, qty)?
                };
                std::thread::sleep(Duration::from_millis(32));
                game.apply(&change, undo, snap.room)?;
                self.generation += 1;
                self.last = Some(Snapshot {
                    room: snap.room,
                    menu: false,
                    bag: if undo { change.before } else { change.after },
                });
                self.undo = if undo { None } else { Some(change) };
            }
            _ => return Err("Unknown inventory action.".into()),
        }
        self.view()
    }

    fn view(&self) -> Result<Value> {
        let (state, message) = if let Some(reason) = self.waiting.as_deref() {
            ("waiting", reason)
        } else if self.last.as_ref().is_some_and(|s| s.menu) {
            ("menu", MENU)
        } else {
            ("live", "")
        };
        let mut view = json!({
            "pid":self.pid, "state":state, "message":message,
            "revision":self.token(), "rows":[],
            "undo":self.undo.as_ref().map(|u|u.id)
        });
        let Some(current) = &self.last else {
            return Ok(view);
        };
        let records = entries(&current.bag)?;
        let rows = records
            .iter()
            .map(|&(slot, id)| {
                let r = &current.bag[row(slot)..row(slot) + ROW];
                let qty = number(&r[QTY..]);
                let unique = records.iter().filter(|(_, key)| *key == id).count() == 1;
                json!({
                 "id":id, "qty":qty, "equipped":r[17]!=0, "broken":r[0]==b'Q',
                 "editable":unique&&allowed(id)&&r[0]==b'O'&&qty>0
                })
            })
            .collect::<Vec<_>>();
        view["room"] = json!(current.room);
        view["rows"] = Value::Array(rows);
        Ok(view)
    }
}
#[derive(Default)]
pub struct Inventory(Mutex<Option<Link>>);
impl Inventory {
    pub fn connected(&self) -> bool {
        self.0.lock().is_ok_and(|link| link.is_some())
    }

    pub fn reset(&self) {
        if let Ok(mut link) = self.0.lock() {
            *link = None
        }
    }
}
impl Inventory {
    pub fn handle(&self, root: Option<&Path>, request: Request) -> Result<Value> {
        let mut slot = self.0.lock().map_err(|_| GONE)?;
        let (action, revision, item, quantity) = match request {
            Request::Teleport {
                action,
                target,
                revision,
            } => {
                if action == "list" {
                    return Ok(crate::rooms::list(root, slot.is_some()));
                }
                let root = root.ok_or("Choose your game folder in Options first.")?;
                return teleport::command(&mut slot, root, &action, target, &revision);
            }
            Request::Inventory {
                action,
                revision,
                item,
                quantity,
            } => (action, revision, item, quantity),
        };
        if action == "disconnect" {
            *slot = None;
            return Ok(Value::Null);
        }
        let root = root.ok_or("Choose your Dark Earth folder in Options first.")?;
        if action == "connect" {
            *slot = None;
            *slot = Some(Link::connect(root)?)
        }
        let link = slot.as_mut().ok_or("Connect to your game first.")?;
        let reply = link.update(root, &action, &revision, item, quantity);
        if reply.is_err() {
            // A failed edit must never be replayed or undone from stale data.
            link.undo = None;
            link.generation += 1;
            if matches!(
                reply.as_ref().err().map(String::as_str),
                Some(GONE | UNSUPPORTED)
            ) {
                *slot = None
            }
        }
        reply
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    // Exercise the real Windows field reads and writes in a private test buffer.
    // No installation, game process or player data is used.
    struct TestInventory {
        game: Game,
        storage: Box<std::cell::UnsafeCell<Bag>>,
        in_inventory: std::cell::Cell<bool>,
        menu_after_slot: std::cell::Cell<bool>,
        menu: std::cell::Cell<bool>,
    }
    impl TestInventory {
        fn new() -> Self {
            let storage = Box::new(std::cell::UnsafeCell::new([0u8; SIZE]));
            let game = Game {
                handle: open(std::process::id(), true).unwrap(),
                base: storage.get() as usize - COUNT,
            };
            Self {
                game,
                storage,
                in_inventory: false.into(),
                menu_after_slot: false.into(),
                menu: false.into(),
            }
        }
    }
    impl InventoryTable for TestInventory {
        fn read_bag(&self) -> Result<Bag> {
            self.game.read_bag()
        }
        fn screen(&self) -> Result<Screen> {
            if self.menu.replace(false) {
                Err(WAIT.into())
            } else {
                Ok(Screen {
                    room: 1,
                    inventory: self.in_inventory.get(),
                })
            }
        }
        fn write_field(&self, offset: usize, data: &[u8]) -> Result<()> {
            self.game.write_field(offset, data)?;
            if self.menu_after_slot.replace(false) {
                self.menu.set(true);
            }
            Ok(())
        }
    }
    #[test]
    fn windows_add_adjust_and_undo_in_private_inventory() {
        let table = TestInventory::new();
        let initial = table.snapshot().unwrap();
        let add = Change::plan(initial.bag, 43, 1).unwrap();
        table.apply(&add, false, 1).unwrap();
        assert_eq!(table.snapshot().unwrap().bag, add.after);
        let change = Change::plan(add.after, 43, 13).unwrap();
        table.apply(&change, false, 1).unwrap();
        assert_eq!(table.snapshot().unwrap().bag, change.after);
        assert!(table.apply(&add, true, 1).is_err());
        assert_eq!(table.read_bag().unwrap(), change.after);
        table.apply(&change, true, 1).unwrap();
        table.apply(&add, true, 1).unwrap();
        assert_eq!(table.read_bag().unwrap(), initial.bag);
        assert!(table.write_field(SIZE, &[0; 4]).is_err());
        assert!(table.write_field(row(0) + 17, &[1]).is_err());
    }
    #[test]
    fn menu_during_edit_does_not_commit_a_new_slot() {
        let table = TestInventory::new();
        let add = Change::plan([0; SIZE], 26, 1).unwrap();
        table.menu.set(true);
        assert_eq!(table.apply(&add, false, 1), Err(WAIT.into()));
        assert_eq!(table.read_bag().unwrap(), add.before);
        table.menu_after_slot.set(true);
        assert_eq!(table.apply(&add, false, 1), Err(WAIT.into()));
        assert_eq!(table.read_bag().unwrap(), add.before);
        table.apply(&add, false, 1).unwrap();
        assert_eq!(table.read_bag().unwrap(), add.after);
    }
    fn sample_link() -> Link {
        Link {
            root: PathBuf::new(),
            path: PathBuf::new(),
            pid: 5,
            born: 10,
            base: 0,
            last: None,
            undo: None,
            generation: 0,
            waiting: None,
        }
    }
    #[test]
    fn loading_preserves_last_view_then_resumes_automatically() {
        let mut link = sample_link();
        let change = Change::plan([0; SIZE], 44, 2).unwrap();
        let before = Snapshot {
            room: 1,
            menu: false,
            bag: change.after,
        };
        link.observe(Ok(before.clone())).unwrap();
        link.undo = Some(change);
        let old = link.token();
        assert!(link.observe(Err(WAIT.into())).unwrap().is_none());
        let paused = link.view().unwrap();
        assert_eq!(paused["state"], "waiting");
        assert_eq!(paused["rows"][0]["qty"], 2);
        assert_eq!(paused["undo"], Value::Null);
        assert_ne!(paused["revision"], old);
        link.observe(Err(WAIT.into())).unwrap();
        assert_eq!(paused["revision"], link.token());
        link.observe(Ok(before)).unwrap();
        assert_ne!(paused["revision"], link.token());
        assert_eq!(link.view().unwrap()["state"], "live");
        assert!(link.undo.is_none());
    }
    #[test]
    fn initial_menu_and_item_exchange_resume_automatically() {
        let mut link = sample_link();
        link.observe(Err(WAIT.into())).unwrap();
        let waiting = link.view().unwrap();
        assert!(waiting["rows"].as_array().unwrap().is_empty());
        assert!(waiting["room"].is_null());
        let bag = Change::plan([0; SIZE], 83, 1).unwrap().after;
        link.observe(Ok(Snapshot {
            room: 1,
            menu: false,
            bag,
        }))
        .unwrap();
        link.observe(Err(STALE.into())).unwrap();
        let mut moving = bag;
        moving[row(134) + 24] = 1;
        link.observe(Err(entries(&moving).unwrap_err())).unwrap();
        let after = Change::plan(bag, 83, 3).unwrap().after;
        link.observe(Ok(Snapshot {
            room: 2,
            menu: false,
            bag: after,
        }))
        .unwrap();
        let fresh = link.view().unwrap();
        assert_eq!(fresh["room"], 2);
        assert_eq!(fresh["rows"][0]["qty"], 3);
        assert_eq!(fresh["state"], "live");
        assert!(link.observe(Err(GONE.into())).is_err());
        assert!(link.observe(Err(UNSUPPORTED.into())).is_err());
    }
    #[test]
    fn persistent_menu_flag_allows_continuous_two_way_sync() {
        let mut table = TestInventory::new();
        let mut bag = [0; SIZE];
        for id in [44, 83, 2, 3, 77, 26] {
            bag = Change::plan(bag, id, 1).unwrap().after;
        }
        bag[4] = 1;
        bag[row(129) + 17] = 1;
        // Recreate a six-item post-menu state entirely inside this test.
        *table.storage.get_mut() = bag;
        let mut link = sample_link();
        let first = link.run(&table, "connect", "", 0, 0).unwrap();
        assert_eq!(first["state"], "live");
        assert_eq!(first["rows"].as_array().unwrap().len(), 6);
        assert_eq!(first["rows"][0]["equipped"], true);
        let token = link.token();
        link.run(&table, "set", &token, 44, 5).unwrap();
        let after = link.run(&table, "read", "", 0, 0).unwrap();
        assert_eq!(after["state"], "live");
        assert_eq!(after["rows"][5]["qty"], 5);
        assert_eq!(table.read_bag().unwrap()[4], 1);
        // An in-game change must win over a stale edit from the companion.
        let old = link.token();
        table
            .write_field(row(134) + QTY, &4u32.to_le_bytes())
            .unwrap();
        assert_eq!(link.run(&table, "set", &old, 44, 7), Err(STALE.into()));
        let from_game = link.run(&table, "read", "", 0, 0).unwrap();
        assert_eq!(from_game["rows"][5]["qty"], 4);
        assert_eq!(from_game["undo"], Value::Null);
        let before_menu = link.token();
        table.in_inventory.set(true);
        table.storage.get_mut()[row(134) + 24] = 1;
        let menu = link.run(&table, "read", "", 0, 0).unwrap();
        assert_eq!(menu["state"], "menu");
        assert_eq!(menu["rows"][5]["qty"], 5);
        assert!(link.run(&table, "set", &link.token(), 44, 8).is_err());
        assert_eq!(table.read_bag().unwrap()[row(134) + QTY], 4);
        table.storage.get_mut()[row(134) + 24] = 0;
        table.in_inventory.set(false);
        let resumed = link.run(&table, "read", "", 0, 0).unwrap();
        assert_eq!(resumed["state"], "live");
        assert_ne!(before_menu, link.token());
        link.run(&table, "set", &link.token(), 43, 2).unwrap();
        assert_eq!(number(&table.read_bag().unwrap()), 7);
        link.run(&table, "undo", &link.token(), 0, 0).unwrap();
        assert_eq!(number(&table.read_bag().unwrap()), 6);
        assert_eq!(number(&table.read_bag().unwrap()[4..]), 1);
    }
    #[test]
    fn add_and_change() {
        let first = Change::plan([0; SIZE], 38, 3).unwrap();
        assert_eq!(entries(&first.after).unwrap(), vec![(134, 38)]);
        let mut live = first.after;
        let start = row(134);
        live[start + 4] = b'C';
        live[start + 16] = 4;
        live[start + 17] = 1;
        let changed = Change::plan(live, 38, 77).unwrap();
        assert!(!changed.added);
        live[start + QTY] = 77;
        assert_eq!(changed.after, live);
        let second = Change::plan(live, 8, 2).unwrap();
        assert_eq!(second.slot, 133);
        assert_eq!(&second.after[row(133)..row(133) + 5], b"OB08F");
        assert_eq!(number(&second.after), 2);
        assert_eq!(&second.after[start..], &live[start..])
    }
    #[test]
    fn reject_invalid_or_in_transit() {
        for (id, quantity) in [(0, 1), (69, 1), (100, 1), (1, 0), (1, 100), (255, 2)] {
            assert!(Change::plan([0; SIZE], id, quantity).is_err())
        }
        for (offset, byte) in [
            (0, 3),
            (4, 2),
            (row(134), b'X'),
            (row(134) + 24, 1),
            (row(134) + 2, b'!'),
        ] {
            let mut bad = Change::plan([0; SIZE], 44, 3).unwrap().after;
            bad[offset] = byte;
            assert!(Change::plan(bad, 44, 2).is_err())
        }
    }
    #[test]
    fn full_catalog() {
        let mut live = [0; SIZE];
        for id in (1..=99).filter(|id| allowed(*id)) {
            live = Change::plan(live, id, 1).unwrap().after;
            live = Change::plan(live, id, 99).unwrap().after;
        }
        assert_eq!(entries(&live).unwrap().len(), 98)
    }
}
