# Dark Earth Companion changelog

[Download the latest Windows release](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/latest)

This unofficial guide covers the English PC 1.1 edition of *Dark Earth* (1997). It contains full story spoilers. The guide works offline. Dialogue, recordings, models, room views and movies come from your own copy of the game.

## [1.4.2-beta.1](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/tag/v1.4.2-beta.1) · macOS and Linux preview

- Added native builds for Apple silicon, Intel Macs and Linux. Start in guide-only mode or browse to your English PC 1.1 game folder for the original media.
- Added case-insensitive game resource lookup for copied disc folders, including Disk 2. On Mac, use Command+K to search and Command+B to toggle the sidebar.
- Added experimental **Live inventory** and **Teleport** over Wine. Choose the game’s Wine program and prefix in **Options → Wine connection**. Both tools share one connection.
- Windows stays on 1.4.1 with signed updates. Download Mac and Linux updates manually from Releases.

## [1.4.1](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/tag/v1.4.1) · Simpler navigation

- Removed the **Sources & limits** page and its links from the sidebar, Main routes and Evidence. Scene references and script checks remain available in the guide.

## [1.4.0](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/tag/v1.4.0) · Teleport, journal and theme improvements

- **Locations → Teleport** can move Arkhan through 29 selected entrances when the game has the required room files. The tab shares the Live inventory connection and confirms arrival.
- Teleport handles alternate lighting in the Great Square and background activity in the Silver Reed cabaret. It waits for the main scene to finish, explains what is blocking travel and shows which rooms were found on Disk 2.
- The Locations tab now tracks choices without asking you to mark each room as visited. Old visits no longer clutter the journal or undo history.
- Theme colors now apply to chapter cards, filters, item previews, inventory controls, maps and dialogs. Light mode has clearer labels in the timeline and Field Notes. Jade remains the first-launch default and saved choices are preserved.

## [1.3.1](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/tag/v1.3.1) · Inventory sync and automatic follow-ups

- Fixed a persistent “Connected · Paused” message after returning to gameplay with a valid inventory.
- Connect once to see game changes and edit quantities. Removed the manual editing toggle. Adding or changing an item updates the running game immediately.
- Keep the connection while browsing other companion sections. Opening the game's own inventory shows stable quantities. Edits resume automatically when you leave the menu.
- Added a clock to scripted outcomes in eight encounters. Kalhi’s cry for help now points to Phedoria’s shot without requiring another logged attack. No suggestion marks a death automatically.
- Removed **Unsure**. Older entries remain in the journal without changing hit or miss counts.
- Added six colors for both light and dark mode. Options applies valid game folder changes automatically. Removed **Save folder** and **Disconnect folder** from Options.

## [1.3.0](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/tag/v1.3.0) · Live inventory

- Open **Items → Live inventory** to connect to a supported English PC 1.1 game. See weapons, ammunition, other items, quantities and what Arkhan has in hand. Each connection starts read-only.
- Opt in to experimental editing to drag objects from a 98-object catalog, add with **+**, set quantities from 1 to 99 and undo the last verified edit while the inventory and location are unchanged. Keep a separate save before editing. Adding a quest item does not complete the associated quest.
- Opening the in-game inventory or loading a room can pause reading. The last confirmed items remain visible. Reading resumes automatically and editing stays locked until you enable it again.
- **Warnings & combat** opens by default in Path explorer. Item locations now distinguish **Found in**, **Appears in** and **Referenced in**.
- **My playthrough** shows a single journal. Removing the last run leaves the journal empty. Choose **New run** to start again at Run 1. Existing runs retain their numbers.

## [1.2.2](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/tag/v1.2.2) · Run management

- Added **Delete run** next to **Copy run** and **New run**. The prompt names the run and explains what will be removed. Cancel or press Escape to keep it.
- Deletion removes the selected run and its history permanently. Other runs keep their numbers, logs and undo history. Deleting the only run creates a fresh one. Game saves are unaffected.
- Includes all the changes from 1.2.1 below. When upgrading, your installed version still controls the current download.

## [1.2.1](https://github.com/ArkhanLight/Dark-Earth-Companion/commit/0b6d278e038c1beee18703a9555139819805c6f2) · Source only, first distributed in 1.2.2

- **Reset attempts** clears hits, misses and uncertain swings for the current counter. **Undo reset** restores those entries in order. Other reactions and visits stay recorded.
- **Saw this** toggles a reaction on and off. Multiple clicks recorded by 1.2.0 become a single check.
- **Leave area** changes to **Return to area** when you leave. Returning records your visit and preserves warnings.
- Startup checks can be switched off. When a version is available, choose **Update** to begin downloading or **Later** to defer. The centered window shows progress and the guide stays blurred and inactive during download and verification. You choose when to restart.

## [1.2.0](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/tag/v1.2.0) · Warnings and combat

- Added 37 encounters with 122 reactions and 154 dialogue references, accessible through Path explorer, Characters and Locations.
- Track hits, misses, uncertain attempts, weapon draws, sheathing, leaving and coming back. Confirm observed reactions separately. A swing can provoke a response even when damage is unclear.
- Added consequences that carry across scenes, including changes to the forge and a later conversation at the Wreck. Older playthroughs keep their checkmarks without inventing swing counts.
- Added script notes about shared warnings and the conditions for backing down or escalating a confrontation.

## [1.1.1](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/tag/v1.1.1) · Update detection

- Fixed a cached GitHub redirect that could make the companion miss a newer release.

## [1.1.0](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/tag/v1.1.0) · My playthrough

- Added optional manual tracking across 250 actions and story events. Record visits, meetings and deaths to see which choices change, become possible or get locked.
- Added a local journal shared across Path explorer, Characters and Locations. Copy a run to try another route, start a separate one, or undo and redo recent edits.
- Moved the Windows companion to Tauri 2. Added automatic downloads from GitHub with signature and version checks, and a choice of when to restart.

## [1.0.0](https://github.com/ArkhanLight/Dark-Earth-Companion/releases/tag/v1.0.0) · First Windows release

- Introduced Path explorer with choices, alternate routes, game overs and reactions that vary with stance, items and earlier actions.
- Added chapter and timeline views, character relationships and a sun-shaped Brain map covering 97 guide entries and 198 connections.
- Added character, item, location, dialogue and cutscene browsers. A complete matching game installation provides 190 static 3D models, 407 background views and 31 films.
- Included search, bookmarks, script references, offline guide mode, game folder selection and light and dark themes.
