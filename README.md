# Dark Earth Companion · 1.3.0

An unofficial Windows guide to **Dark Earth** (1997), written for the English PC 1.1 release. Follow a choice from the thing you do to the line you hear, the person who reacts and the scenes that can change later. **Full story spoilers, including the ending.**

**[Download the Windows app](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/latest/download/Dark-Earth-Companion.exe)** · [Release notes and checksum](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/latest) · [Full changelog](CHANGELOG.md)

![The companion’s sun map with chapters and story connections](docs/brain-map.png)

## First launch

1. Download **Dark-Earth-Companion.exe** from the release. Run it on 64-bit Windows with the Microsoft Edge WebView2 Runtime installed.
2. Select **Browse** or paste the path to your main game folder. Select the folder containing `datas`, `objets` and `persos`. Choose **Open companion**.
3. Start with **Path explorer**. Use **Options** at the bottom of the sidebar to change the game folder, check what the app found, or switch between dark and light themes.

**Use guide only** opens the guide without a game installation. You can connect a folder later. Game text, voice recordings, cutscenes, portraits, models and room images come from your own copy. The app reads these files locally. It does not write to game files or saves. The optional Live inventory editor can change the running game.

## Live inventory

**Editing is experimental.** Reading was checked against a running game. Adding objects, changing quantities and undoing edits were tested with a disposable inventory. Keep a separate save before editing.

1. Select the folder with your English **Dark Earth 1.1** installation in **Options**. Start the game and load a save.
2. Open **Items → Live inventory → Connect to game**. Each connection starts read-only. Weapons include ammunition. Items in hand are marked.
3. Save in a separate game slot before editing. Close the in-game inventory and choose **Enable editing** in the companion. Drag an object from the catalog onto the inventory, or click its **+** button. The guide puts it in the appropriate section.
4. Use **−** and **+** or enter a quantity from 1 to 99 and press **Enter**. Changes apply immediately. **Undo** reverses the latest edit while the same inventory and location are still active. Save in Dark Earth to keep the result.

The app checks for the recognized 1.1 executable in your configured folder. A different build, two instances in that folder, or an unexpected inventory layout can prevent editing. Opening the in-game inventory, exchanging an item or loading a room can pause reading. The last confirmed items stay visible. Reading resumes automatically when the game is ready. This clears Undo and locks editing until you choose **Enable editing** again. The app never queues edits during a pause. Leaving the view disconnects. Live inventory does not mark playthrough events.

Adding an object does not set the game's quest flags. Extra copies of unique items or early access to story items can cause inconsistent progress. The save icon and the broken-weapon placeholder are excluded from the catalog. Broken, duplicate and unavailable entries are read-only.

## Updating the companion

Moving from 1.0? Download the latest stable version once and run it. The app keeps your 1.0 folder, bookmarks and theme on the same Windows account. The separate playthrough preview keeps its own data. To use that profile, start the app with `--preview-profile`.

From 1.1 onward, the app checks this repository’s latest stable release when you open the guide. Starting with the 1.2.2 public release, a centered window lets you choose **Update** or **Later**. The download starts only when you choose **Update**. After **Later**, you can start the download in **Options**. The guide stays blurred and inactive during download and verification. When the update is ready, choose **Restart to update** or **Later**. After verification, **Later** keeps the file in memory until you close the app. You can finish from **Options**. If you quit first, the app can download the update again next time.

Keep the EXE in a folder you can write to. Only the companion restarts. The game stays open. Under **Options**, you can turn off startup checks or use **Check now**. The update check contacts GitHub without a login. Your game folder, files, saves and playthrough stay on your PC. You can use the guide offline.

## Game files

```text
Dark Earth/
  datas/
    dialogue/us/NWDIAL01.TXT
    portrait/
    sbt/
  objets/
  persos/
  dialog/
  sc/
  Disk 2/
    datas/
    dialog/
    sc/
```

Keep the files from the second disc together under `Disk 2`. If a clip or room is missing, check both discs and save the folder again in **Options**. The app remembers the folder in `%LOCALAPPDATA%\Dark Earth Companion\settings.json`. Bookmarks and appearance preferences stay in its local WebView profile.

## Reading a scene

- Read each row from **What you do** to **What changes**. The matching line or film plays there. Open **More reactions** for repeat visits, different stances, items and other variations.
- For example, speak to Dhorkan’s sentry calmly in uniform. Try dark stance first, then apologize. The sentry reacts differently if you keep pushing. Zed’s intervention belongs to a later escalation.
- **Warnings & combat** opens automatically in Path explorer. It shows how a character reacts to drawing a weapon, backing down, attacking again or returning. The guide covers 37 encounters with 122 reactions and 154 dialogue references. Some encounters share a warning count. Some give you no warning at all.
- **How this connects** links to earlier and later scenes. The sun-shaped **Brain map** shows 97 guide entries and 198 connections. Several early entries share one screen.
- **Dialogue** shows the guide context and readable script conditions where known. **References** exposes the individual calls. Some calls only identify a room, a shared response or part of a condition. A line in the files does not guarantee that it is reachable.
- **Characters**, **Locations**, **Items** and **Cutscenes** show the game world. A complete matching installation provides 190 static 3D models, 407 background views and 31 films. The film player decodes the original CRH files directly.
- Press **Ctrl+K** to search and **Ctrl+B** to fold the sidebar. Use **Alt+Left** and **Alt+Right** to revisit pages.

The guide combines scene analysis, item and actor checks, observations from sample saves and walkthrough comparisons. See **Sources & limits** in the app. Reading order, related scenes and suggested routes are aids for exploring the branches. They cannot establish every earlier game state or predict an entire playthrough.

In **Items**, **Found in** links to locations with a pickup or a known way to obtain the item. **Appears in** marks a placed object. **Referenced in** covers other checks or dialogue. An item can depend on earlier choices.

## Track a playthrough

Choose **Track my choices → New run** to start Run 1. The guide explains when something you recorded changes a reaction or closes a route. Locations, characters and Path explorer share one log. Tracking is optional and manual. In **Warnings & combat**, record each swing as a hit, miss or uncertain attempt. Choose **Saw this** to confirm a reaction and **✓ Seen** to uncheck it. **Reset attempts** clears the swing count while preserving your reactions and visits. Use **Delete run** beside **Copy run** and **New run** to remove a run after confirmation. Other runs keep their numbers. After deleting your last run, tracking stays off until you choose **New run** to start again at Run 1. See [My playthrough](PLAYTHROUGH.md) for a worked example and the limits of these rules.

## Build from source

Use stable Rust for Windows x64 with the MSVC C++ build tools, Windows SDK and WebView2 Runtime. No game files are required to compile.

```powershell
cargo test --locked --release
cargo build --locked --release
```

Run `target\release\dark-earth-companion.exe`. To include local media checks, set `DARK_EARTH_DIR` to your game folder before running the tests. The executable also has a hidden `--check` smoke test which uses a separate WebView profile and exits with code zero on success.

The `src` folder contains the Tauri 2 Rust host, search index, read-only media decoders and the Windows live inventory integration. The `ui` folder contains the desktop interface. The `data` folder contains the guide, script references and action-to-reaction links. The repository and Windows download omit the original game media, dialogue transcripts and save files.

See [Publishing a release](docs/releasing.md) for maintainer-only signing and publishing instructions.

## Credits

Dark Earth was developed by Kalisto Entertainment. This independent fan project is unaffiliated with the original developers and publishers. Please use your own copy of the game.
