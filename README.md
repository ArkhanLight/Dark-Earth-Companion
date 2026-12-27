# Dark Earth Companion · 1.2.2

An unofficial Windows guide to **Dark Earth** (1997), written for the English PC 1.1 release. Follow a choice from the thing you do to the line you hear, the person who reacts and the scenes that can change later. **Full story spoilers, including the ending.**

**[Download the Windows app](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/latest/download/Dark-Earth-Companion.exe)** · [Release notes and checksum](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/latest) · [Full changelog](CHANGELOG.md)

![The companion’s sun map with chapters and story connections](docs/brain-map.png)

## First launch

1. Download **Dark-Earth-Companion.exe** from the release. Run it on 64-bit Windows with the Microsoft Edge WebView2 Runtime installed.
2. Select **Browse** or paste the path to your main game folder. Select the folder containing `datas`, `objets` and `persos`. Choose **Open companion**.
3. Start with **Path explorer**. Use **Options** at the bottom of the sidebar to change the game folder, check what the app found, or switch between dark and light themes.

**Use guide only** opens the guide without a game installation. You can connect a folder later. Game text, voice recordings, cutscenes, portraits, models and room images come from your own copy. The app reads these files locally. It does not modify the game, load its executable or write to saves.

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
- Expand **Warnings & combat** to see how a character reacts to drawing a weapon, backing down, attacking again or returning. The guide covers 37 encounters with 122 reactions and 154 dialogue references. Some encounters share a warning count. Some give you no warning at all.
- **How this connects** links to earlier and later scenes. The sun-shaped **Brain map** shows 97 guide entries and 198 connections. Several early entries share one screen.
- **Dialogue** shows the guide context and readable script conditions where known. **References** exposes the individual calls. Some calls only identify a room, a shared response or part of a condition. A line in the files does not guarantee that it is reachable.
- **Characters**, **Locations**, **Items** and **Cutscenes** show the game world. A complete matching installation provides 190 static 3D models, 407 background views and 31 films. The film player decodes the original CRH files directly.
- Press **Ctrl+K** to search and **Ctrl+B** to fold the sidebar. Use **Alt+Left** and **Alt+Right** to revisit pages.

The guide combines scene analysis, item and actor checks, observations from sample saves and walkthrough comparisons. See **Sources & limits** in the app. Reading order, related scenes and suggested routes are aids for exploring the branches. They cannot establish every earlier game state or predict an entire playthrough.

## Track a playthrough

Choose **Track my choices** to record actions as you play. The guide explains when something you recorded changes a reaction or closes a route. Locations, characters and Path explorer share one log. Tracking is optional and manual. In **Warnings & combat**, record each swing as a hit, miss or uncertain attempt. Choose **Saw this** to confirm a reaction and **✓ Seen** to uncheck it. **Reset attempts** clears the swing count while preserving your reactions and visits. Use **Delete run** beside **Copy run** and **New run** to remove a run after confirmation. Other runs keep their numbers. See [My playthrough](PLAYTHROUGH.md) for a worked example and the limits of these rules.

## Build from source

Use stable Rust for Windows x64 with the MSVC C++ build tools, Windows SDK and WebView2 Runtime. No game files are required to compile.

```powershell
cargo test --locked --release
cargo build --locked --release
```

Run `target\release\dark-earth-companion.exe`. To include local media checks, set `DARK_EARTH_DIR` to your game folder before running the tests. The executable also has a hidden `--check` smoke test which uses a separate WebView profile and exits with code zero on success.

The `src` folder contains the Tauri 2 Rust host, search index and read-only media decoders. The `ui` folder contains the desktop interface. The `data` folder contains the guide, script references and action-to-reaction links. The repository and Windows download omit the original game media, dialogue transcripts and save files.

See [Publishing a release](docs/releasing.md) for maintainer-only signing and publishing instructions.

## Credits

Dark Earth was developed by Kalisto Entertainment. This independent fan project is unaffiliated with the original developers and publishers. Please use your own copy of the game.
