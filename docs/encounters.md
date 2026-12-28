# How to read the combat guide

The combat guide describes the English PC 1.1 scripts. Combat tracking is manual. Live inventory only reads and edits carried objects. Script conditions tell us which reaction a handler can select. A condition alone cannot establish that the player can reach it from every save.

## What counts as an attack

The game sets an attack signal (`V14`) from Arkhan’s current action. Several ordinary attacks produce the same value. A different group of actions produces value 2. That value identifies an action type. It does not mean that two blows have landed. Certain handlers use it to bypass the ordinary warning sequence.

An attack can reach a handler before the player sees damage. Distance, the selected target, Arkhan’s form, ongoing combat and the character’s current activity can all matter. Counting key presses will therefore give unreliable results.

- Log one **Hit** or **Miss** per swing. The suggested reaction assumes the unconfirmed swings registered. Checking a response gives the guide a new point of reference.
- **Saw this** marks a reaction once. Choose **✓ Seen** to remove it. A single reaction can contain several lines. The same line can have multiple triggers.
- **Reset attempts** clears hits and misses for this counter. It leaves observed reactions in place. Undo restores those swings in their original order.
- **Draw**, **Sheathe**, **Leave area** and **Return to area** keep the order of your actions. Watch for a reply or other change before assuming that someone has forgiven you.
- A fight never establishes a death in the playthrough log. Use the separate outcome checks.

## What the clock means

The clock marks a scripted continuation. Once the triggering response plays, no additional swing is required. A highlighted result is a possibility until you mark **Saw this**. Timers use script values. The guide does not estimate wall-clock time or start a countdown when you click.

In the bedroom, aiming can play `L01D41` without changing the warning flag. A registered first attack sets `V714` in the two matching handlers at `0CD92` and `0DD48`. An unarmed repeat can play `L01D42`. A qualifying armed repeat reaches the cry `L01D43B` and queues `V78 = 1` at `0CECD` or `0DE83`. Phedoria’s response checks that signal and the room state. After `L01D45A`, `L01D99` and `L01D45B`, the script starts timer 39 with value 750 at `091BD`. The callback queues `V78 = 2`, leading to Kalhi’s `L01D44` and the game-over state at `09322`. Neither stage checks for a third attack.

The following links were checked against the indexed room scripts. Some depend on Arkhan’s form, the target, survivors and the current encounter. A dialogue ID can appear in more than one context.

| Scene | Trigger in the guide | Local evidence |
| --- | --- | --- |
| Kalhi in the bedroom | Cry for help | `L01D43B` → `V78` → timer 39 → `L01D44` |
| Zed in the corridor | Second registered attack | `L02D83` → timer 34, with a further timed step in uniform |
| Zed in the square | Second registered attack | `L10D01B` → timer 1 or 2 depending on distance → `L10D30` |
| Temple | Threat or attack against either woman | `L20D38` → timer 35 or 36. Confirm the outcome separately. |
| Phedoria in Lory’s room | Repeated aimed threat or second registered attack | `L29D53` → timer 1. The warning counters are independent. |
| Lory in her room | Threat or attack with Phedoria present | `L29D47` → timer 1 |
| Lory after the Well | Repeated dark conversation | `L29D36` → timer 1 |
| Rylsadhar | Phedoria’s intervention after his death | `L23D46B` → conditional game-over state at `099EF` |

## Examples to compare

Open an encounter in Path explorer. With the game connected, play a line and follow its speaker link for the local script calls. Cue IDs below refer to those calls. Variable names are labels used by the companion.

| Encounter | Evidence to compare | What it explains |
| --- | --- | --- |
| Kalhi in the bedroom | `L01D41`, `V714`, `L01D42`, `L01D43A` and `L01D43B` | A weapon threat and the first attack share a warning. The ordinary attack sets the flag. On a subsequent attack the equipped weapon check chooses between branches. Her standing state also matters for the unarmed reply. |
| Phedoria in the bedroom | `V78`, `L01D45A`, `L01D99`, `L01D45B` and `L01D44` | The cry for help starts a scripted chain. Arkhan’s reply is part of it. The player need not swing again to trigger the shot. |
| Zed | `V778` in the corridor and `V7f4` in the square | The two encounters have independent warnings. |
| Teskhan and Garn | `L08D152`, `L08D235` and `Vb8` for Teskhan, `L08D151` and `Vbc` for Garn | Before combat, sheathing can clear the weapon warning. A spoken acknowledgment is not universal. |
| Danrys | `Va9c` for the drawn weapon, `Va84` for attacks, `L15D76A–C`, `L15D02B` | The ordinary route gives two warnings and starts combat on the third attack. One return branch sets the attack stage back to two. The forge records Kalhi’s death during the fight in `Vf58`, which can provoke immediate hostility on return. |
| Kalhi during the escort | `V8a8`, `L04D41–43`, `L10D106–108` | Rooms and disguises can share a warning stage. The last square response can also set Danrys’s hostility. The bedroom flag is independent. |
| Delia | `Vae8`, `L16D118–121`, `V7cc`, `L10D95` | Repeating the dark conversation at the Silver Reed can set a warning that matters in the square. |
| Phedoria in Lory’s room | `V98` and `V164`, `L29D52` and `L29D53` | Aimed threats and attacks can produce the same lines through different counters. Advanced Arkhan can also provoke a shooting by repeating the dark conversation with Lory. |
| Lodar | `V570`, `L36D85–86`, `L18D284–287` | Turning Lodar against Arkhan can change the dark account at the Wreck. The physical counter, item 87, and the helmet reward have separate checks. |

## Coverage

Version 1.3.1 contains 37 authored encounters and 125 response entries. They reference 154 distinct dialogue IDs. Other scenes still use the standard guide and evidence viewer. The counts describe coverage of the guide, not every possible action in the game. The branches come from script inspection. They have not all been reproduced in live play.

The app’s built-in checks validate the references, journal entries and representative branch changes. Those checks cannot prove a particular game state is reachable.
