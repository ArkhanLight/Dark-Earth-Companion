# My playthrough

Choose the game folder on first launch or use guide only. Your log is local and manual. The separate Live inventory connection never checks off actions for you.

## Example from the bedroom

Open **Leaving the bedroom → Warnings & combat · Kalhi in the bedroom**. The sequence opens automatically, even with tracking off. Select its heading to collapse or reopen it.

1. Choose **Track my choices → New run**. If you aim a weapon at Kalhi and hear her warning, record **Draw** and use **Saw this** next to **Target her with a weapon**. The attempt total stays at zero.
2. Use **+ Hit** or **+ Miss** once per swing. The guide shows what to look for if the attack registered. A miss can still provoke a reaction. Choose **Saw this** beside the matching response. This confirms a reaction without adding a swing. Select **✓ Seen** to uncheck it. Repeated observations from 1.2.0 appear as a single check.
3. After the first registered attack, Kalhi can protest repeatedly if you are unarmed and she is standing. A further attack with a qualifying weapon can lead to her cry for help. Phedoria’s intervention can then play through to Arkhan’s death without another swing. Mark **Attack again with a weapon** when Kalhi calls for help. The clock marks **Phedoria shoots Arkhan** as the follow-up. Confirm it only if you saw it happen.
4. Choose **Leave area** when you walk out in the game. The button then changes to **Return to area**. Use it when you come back. Returning and sheathing can prompt replies, but neither resets your attempt log.
5. Use **Reset attempts** beside the total to clear hits and misses in the current run for this encounter. Reactions, weapon actions and visits stay recorded. Kalhi’s escort, disguise and forge share an attempt count. Her bedroom count is independent. **Undo reset** restores all cleared swings in one click. If you reload a save, use Undo or switch runs to rewind other decisions.

Older checkmarks carry over without adding hits. Earlier attempts with unknown contact remain in the journal and are excluded from hit and miss counts. A log entry can be removed from **My playthrough**. Looking at a response or playing its audio never records it.

## Try it at the forge

1. Select **Track my choices** and **New run**. Open **Danrys at work** in the Lower City.
2. Under **Warnings & combat**, drawing and sheathing before combat can calm Danrys. On the ordinary attack route he warns twice and fights on the third attack. If he asks whether you have calmed down on your return, choose **Saw this** there. The guide now warns you that a further attack can restart combat. Repairs remain available to record.
3. Check **Danrys died** only if you saw that happen. The same check appears when you open Danrys under **Characters**.
4. Open **Weapon repairs** in Path explorer and look for the locked action. Danrys cannot repair weapons now. Trying the grinder yourself remains a separate action. The script and audio remain available for comparison.
5. Choose **Undo**. The restrictions from that check disappear. Actions completed before a later lock remain in the log.

## Use it while playing

- **Path explorer** has 250 checkable action and story rows. A separate outcome check appears when an action alone cannot establish what happened.
- **Locations** lists the choices you can record in each room. **Characters** lets you log meetings, deaths and related actions. The journal skips location visits, including old visit checkboxes.
- The same log drives all three views. A scene can have some actions locked while others remain possible. **Changed** points to a different reaction. **Needs a check** means an earlier condition is unconfirmed. **Possible** means a known requirement is met. A neutral checkbox is not a guarantee of availability.
- For dialogue, a recorded death affects the label when every indexed call for that line has the same named life or death check. Mixed calls stay unlabelled. Playing a recording never changes your progress.
- **My playthrough** lists the actions in your current run, newest first. The guide shows consequences alongside affected choices. Select a scene to jump to it. Uncheck an individual entry to correct it, or use **Undo** and **Redo** for the most recent 100 edits in that run.
- Before trying another route, use **Copy run**. **New run** starts empty and keeps the previous run. When you have more than one run, use the dropdown to switch between them. **Hide tracking** returns to the regular guide and keeps the checks.
- **Delete run** removes the selected run and its history after confirmation. Check the run number in the prompt. Cancel or press Escape to go back. Deletion is permanent. Other runs keep their numbers and histories. Deleting the last run stops tracking. The journal stays empty until you choose **New run**, which starts Run 1. Game saves are unaffected.
- Loading a game save does not rewind the companion. Choose the corresponding run or undo the later checks yourself. Use one companion window at a time.

## Coverage and design

The guide records observations. It does not infer a death from an attack, an item from a possible drop, or a failed encounter from checking a different chapter. Some paths only have reading notes. The rules are interpretations of the guide and the indexed script calls, and cannot predict every in-game state.

The app stores run history in WebView local storage under `sparta.playthrough.v1`. No account is involved. `ui/play-rules.js` assigns stable keys to observations and describes effects on individual actions. `ui/playthrough.js` evaluates the recorded observations, displays the results and handles manual edits. Keep those keys stable or migrate older histories when editing the guide.

The 37 encounters in `data/encounters.json` describe 125 responses using 154 distinct cue IDs. `ui/encounters.js` distinguishes actions from observed reactions and carries specific consequences into later scenes. A counter is local unless the guide identifies a shared one. See [How the combat notes were checked](docs/encounters.md).

A future game integration could supply observations separately from manual entries. It would need to distinguish confirmed facts from unknowns, recognize save changes and keep manual corrections recoverable. Live inventory only reads or changes carried objects. It never infers story events.
