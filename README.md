# Dark Earth Companion

An unofficial guide to **Dark Earth** (1997), written for the English PC 1.1 release. Follow a choice from the thing you do to the line you hear, the person who reacts and the scenes that can change later. **Full story spoilers, including the ending.**

Feel free to join the Dark Earth Discord: https://discord.gg/jnpa9mYfhR

![The companion’s sun map with chapters and story connections](docs/brain-map.png)

## Choose your download

- **Windows** · [Stable release](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/latest). Download **Dark-Earth-Companion.exe** for 64-bit Windows with the Microsoft Edge WebView2 Runtime.
- **macOS and Linux** · [Public beta and installation guide](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/tag/v1.4.2-beta.1). Pick your processor in the release notes. The guide, playthrough journal, save analyzer and local media viewer run as native desktop apps. Live inventory and Teleport have experimental Wine support. Download updates for these builds from Releases.

## First launch

1. Launch the companion. You can start with **Use guide only** on any platform.
2. Select **Browse** or paste the path to your main game folder. Select the folder containing `datas`, `objets` and `persos`. Choose **Open companion**.
3. Start with **Path explorer**. Use **Options** at the bottom of the sidebar to change the game folder, check what the app found, or choose a color and a light or dark theme. The game folder applies automatically after you browse or finish typing. Invalid paths leave the previous folder intact.

**Use guide only** opens the guide without a game installation. You can connect a folder later. Game text, voice recordings, cutscenes, portraits, models and room images come from your own copy. The app reads these files locally. It does not write to game files or saves. The optional Live inventory editor can change the running game.

## Connect a running game on macOS or Linux

The guide runs natively. **Live inventory and Teleport are experimental** and share a small Windows helper that runs alongside the game in Wine. The companion starts it when you choose **Connect to game**. Reading game files, watching films and using the guide do not require Wine.

1. Choose the exact English PC 1.1 folder you run, including `dkev.exe` or `dkev_debug.exe`. Launch Dark Earth as usual. **Save in a separate slot** and return to normal play.
2. Open **Options → Wine connection**. A standard installation in `~/.wine` can be detected automatically. Check both paths before connecting.
3. For a custom setup, select the same **Wine program** and **Wine prefix** you use for the game. The prefix is the existing folder containing `drive_c` and `system.reg`. For Proton, try that version’s `files/bin/wine` and the game’s `compatdata/<id>/pfx`. For CrossOver, use its Wine program and the matching bottle. If the file picker hides the path on Mac, press Shift+Command+G to enter it.
4. Choose **Items → Live inventory → Connect to game**. Check the displayed items against Arkhan’s bag before editing. **Locations → Teleport** shares that connection. If you change the Wine settings, reconnect.

The Wine environment must run 32-bit Windows programs and see both the game and the helper. Proton, CrossOver, sandboxed launchers and ARM translation setups can differ. If connecting fails, check that you selected the running installation and the same Wine environment. A game in a separate Windows virtual machine needs the Windows companion inside that machine. The native guide can still use a copy of the game folder.

## Teleport

1. **Save in a separate slot** and wait until Arkhan can move freely. Close menus and put away any weapon.
2. Open **Locations → Teleport**. Choose **Connect to game** if you have not already connected through Live inventory.
3. Pick a destination and review the doorway. Only the **Teleport to…** button requests travel. The companion checks which room Dark Earth actually loaded before reporting arrival.

This experimental tool asks the running English PC 1.1 game to change rooms. A room’s own script determines Arkhan’s placement, characters and events. Travel can bypass story steps, start a scene immediately or leave you stuck. Reload your separate save to go back. The companion does not write save files, install game assets or add journal entries.

There are 29 selected destinations. Special transitions, underwater sequences and the ending are excluded. Room lighting changes with the story. You can travel from a lit or dark version of a room once Arkhan has control.

- **Disk 2** means the guide found the room in the second disc folder. Teleport needs Dark Earth to load the room from the main installation. For example, Lower City streets requires `datas/L14/L14.DAT` there.
- **Missing files** means the game’s room script or required data is incomplete. Check your installation, then reopen the tab.
- For a local two-disc installation, keep the original `Disk 2` folder intact. With Dark Earth closed, copy missing files from its `datas`, `dialog` and `sc` folders into their matching folders in the main game directory. Skip existing files. Reopen Teleport to check the count.

## Live inventory

**Save in a separate slot before editing.** Editing is experimental. Reading was checked against a running game on Windows. The Mac and Linux betas still need in-game testing. Adding objects, changing quantities and undoing edits were tested with a disposable inventory.

1. Select the folder with your English **Dark Earth 1.1** installation in **Options**. Start the game and load a save.
2. Open **Items → Live inventory → Connect to game**. Connecting reads what Arkhan carries. Weapons include ammunition. Items in hand are marked. The inventory tool writes only when you edit an item or choose Undo.
3. Drag an object from the catalog onto the inventory, or click its **+** button. The guide puts it in the appropriate section. Use **−** and **+** or enter a quantity from 1 to 99 and press **Enter**.
4. Changes apply immediately. **Undo** reverses the latest edit while the inventory and location are unchanged. Save in Dark Earth to keep the result. Use **Disconnect** to end the link.

The inventory refreshes while you play and when you return to this page. You can browse other companion pages without reconnecting. While the in-game inventory is open, the companion can read stable quantities. Return to gameplay to make edits. Loading, room changes or item transfers can temporarily show the last confirmed items. Controls return automatically. The companion never queues edits or fills out playthrough events.

The app checks for the recognized 1.1 executable in your configured folder. A different build, two instances in that folder, or an unexpected inventory layout can prevent editing.

Adding an object does not set the game's quest flags. Extra copies of unique items or early access to story items can cause inconsistent progress. The save icon and the broken-weapon placeholder are excluded from the catalog. Broken, duplicate and unavailable entries are read-only.

## Updating the Windows companion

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

Keep the files from the second disc together under `Disk 2`. If a clip or room is missing, check both discs and select the folder again in **Options**. The app remembers the folder in `%LOCALAPPDATA%\Dark Earth Companion\settings.json`. Bookmarks and appearance preferences stay in its local WebView profile.

## Reading a scene

- Read each row from **What you do** to **What changes**. The matching line or film plays there. Open **More reactions** for repeat visits, different stances, items and other variations.
- For example, speak to Dhorkan’s sentry calmly in uniform. Try dark stance first, then apologize. The sentry reacts differently if you keep pushing. Zed’s intervention belongs to a later escalation.
- **Warnings & combat** opens automatically in Path explorer. It shows how a character reacts to drawing a weapon, backing down, attacking again or returning. The guide covers 37 encounters with 125 reactions and 154 dialogue references. A clock marks a scripted follow-up that needs no further attack once triggered. Some encounters share a warning count. Some give you no warning at all.
- **How this connects** links to earlier and later scenes. The sun-shaped **Brain map** shows 97 guide entries and 198 connections. Several early entries share one screen.
- **Dialogue** shows the guide context and readable script conditions where known. **References** exposes the individual calls. Some calls only identify a room, a shared response or part of a condition. A line in the files does not guarantee that it is reachable.
- **Characters**, **Locations**, **Items** and **Cutscenes** show the game world. A complete matching installation provides 190 static 3D models, 407 background views and 31 films. The film player decodes the original CRH files directly.
- Press **Ctrl+K** to search and **Ctrl+B** to fold the sidebar. Use **Alt+Left** and **Alt+Right** to revisit pages.

The guide combines scene analysis, item and actor checks, observations from sample saves and walkthrough comparisons. Reading order, related scenes and suggested routes are aids for exploring the branches. They cannot establish every earlier game state or predict an entire playthrough.

In **Items**, **Found in** links to locations with a pickup or a known way to obtain the item. **Appears in** marks a placed object. **Referenced in** covers other checks or dialogue. An item can depend on earlier choices.

## Track a playthrough

Choose **Track my choices → New run** to start Run 1. The guide explains when something you recorded changes a reaction or closes a route. Locations, characters and Path explorer share one log. Tracking is optional and manual. In **Warnings & combat**, record each swing as a hit or miss. Choose **Saw this** to confirm a reaction and **✓ Seen** to uncheck it. **Reset attempts** clears the swing count while preserving your reactions and combat history for leaving and returning. Use **Delete run** beside **Copy run** and **New run** to remove a run after confirmation. Other runs keep their numbers. After deleting your last run, tracking stays off until you choose **New run** to start again at Run 1. See [My playthrough](PLAYTHROUGH.md) for a worked example and the limits of these rules.

## Build from source

Use stable Rust. On Windows x64, install the MSVC C++ build tools, Windows SDK and WebView2 Runtime. On macOS, install the Xcode command line tools. On Linux, see the [build workflow](.github/workflows/desktop-beta.yml) for the GTK, WebKitGTK 4.1 and Wayland packages. No game files are required to compile.

```powershell
cargo test --locked --release
cargo build --locked --release
```

Run `target\release\dark-earth-companion.exe` on Windows or `./target/release/dark-earth-companion` on macOS and Linux. To include local media checks, set `DARK_EARTH_DIR` to your game folder before running the tests. The executable also has a hidden `--check` smoke test which exercises the desktop interface and exits with code zero on success.

By default, source builds on macOS and Linux omit the Windows helper. To include it, build `cargo build --release --locked --target i686-pc-windows-msvc -p dark-earth-game-link` on Windows with the matching Rust target installed. Before compiling the native app, set `DE_GAME_LINK` to the full path of that build’s `dark-earth-game-link.exe` on the Mac or Linux machine. The [desktop workflow](.github/workflows/desktop-beta.yml) builds and embeds it in each download.

The `src` folder contains the Tauri 2 Rust host, search index, read-only media decoders and the Windows live inventory and teleport integration. The `ui` folder contains the desktop interface. The `data` folder contains the guide, script references and action-to-reaction links. The repository and downloads omit the original game media, dialogue transcripts and save files.

See [Publishing a release](docs/releasing.md) for maintainer-only signing and publishing instructions.

## Credits

Dark Earth was developed by Kalisto Entertainment. This independent fan project is unaffiliated with the original developers and publishers. Please use your own copy of the game.
