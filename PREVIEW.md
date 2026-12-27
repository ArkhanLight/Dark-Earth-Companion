# My playthrough

This Windows preview keeps its own folder settings and WebView profile. Choose the game folder on first launch or use guide only. Nothing here attaches to the running game.

## Try it at the forge

1. Select **Track my choices** and **Start tracking**. Open **Danrys at work** in the Lower City.
2. Check the threat. Weapon repairs remain available to record. A threat alone does not establish a death.
3. Check **Danrys died** only if you saw that happen. The same check appears when you open Danrys under **Characters**.
4. Open **What changed** and follow **Weapon repairs**. Danrys cannot repair weapons now. Trying the grinder yourself remains a separate action. The script and audio remain available for comparison.
5. Choose **Undo**. The restrictions from that check disappear. Actions completed before a later lock remain in the log.

## Use it while playing

- **Path explorer** has 250 checkable action and story rows. A separate outcome check appears when an action alone cannot establish what happened.
- **Locations** lets you mark a visit and expand related choices. **Characters** lets you log meetings, deaths and related actions. Opening a page never records a visit.
- The same log drives all three views. A scene can have some actions locked while others remain possible. **Changed** points to a different reaction. **Needs a check** means an earlier condition is unconfirmed. **Possible** means a known requirement is met. A neutral checkbox is not a guarantee of availability.
- For dialogue, a recorded death affects the label when every indexed call for that line has the same named life or death check. Mixed calls stay unlabelled. Playing a recording never changes your progress.
- **My playthrough** shows your history and the changes it explains. Select a scene to jump to it. Uncheck an individual entry to correct it, or use **Undo** and **Redo** for the most recent 100 edits in that run.
- Before trying another route, use **Copy run**. **New run** starts empty and keeps the previous run. Choose the active run in the dropdown. **Hide tracking** returns to the regular guide and keeps the checks.
- Loading a game save does not rewind the companion. Choose the corresponding run or undo the later checks yourself. Use one preview window at a time.

## Coverage and design

The guide records observations. It does not infer a death from an attack, an item from a possible drop, or a failed encounter from checking a different chapter. Some paths only have reading notes. The rules are interpretations of the guide and the indexed script calls, and cannot predict every in-game state.

The app stores run history in the preview’s WebView local storage under `sparta.playthrough.v1`. No account is involved. `ui/play-rules.js` assigns stable keys to observations and describes effects on individual actions. `ui/playthrough.js` evaluates the recorded observations, displays the results and handles manual edits. Keep those keys stable or migrate older histories when editing the guide.

A future game integration could supply observations separately from manual entries. It would need to distinguish confirmed facts from unknowns, recognize save changes and keep manual corrections recoverable. This preview has no live integration.
