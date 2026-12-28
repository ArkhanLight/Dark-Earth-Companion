# How to read the combat guide

The guide describes the English PC 1.1 scripts. It does not read the running game. Script conditions tell us which reaction a handler can select. A condition alone cannot establish that the player can reach it from every save.

## What counts as an attack

The game sets an attack signal (`V14`) from Arkhan’s current action. Several ordinary attacks produce the same value. A different group of actions produces value 2. That value identifies an action type. It does not mean that two blows have landed. Certain handlers use it to bypass the ordinary warning sequence.

An attack can reach a handler before the player sees damage. Distance, the selected target, Arkhan’s form, ongoing combat and the character’s current activity can all matter. Counting key presses will therefore give unreliable results.

- Log one **Hit**, **Miss** or **Unsure** per swing. The suggested reaction assumes the unconfirmed swings registered. Checking a response gives the guide a new point of reference.
- **Saw this** marks a reaction once. Choose **✓ Seen** to remove it. A single reaction can contain several lines. The same line can have multiple triggers.
- **Reset attempts** clears hits, misses and uncertain swings for this counter. It leaves observed reactions in place. Undo restores those swings in their original order.
- **Draw**, **Sheathe**, **Leave area** and **Return to area** keep the order of your actions. Watch for a reply or other change before assuming that someone has forgiven you.
- A fight never establishes a death in the playthrough log. Use the separate outcome checks.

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

Version 1.3.0 contains 37 authored encounters and 122 response entries. They reference 154 distinct dialogue IDs. Other scenes still use the standard guide and evidence viewer. The counts describe coverage of the guide, not every possible action in the game. The branches come from script inspection. They have not all been reproduced in live play.

The app’s built-in checks validate the references, journal entries and representative branch changes. Those checks cannot prove a particular game state is reachable.
