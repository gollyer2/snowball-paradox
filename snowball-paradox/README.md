# Snowball Paradox

*Yesterday is your greatest ally.*

Open **SNOWBALL-PARADOX.html** in a desktop browser for a standalone game. The entire twelve-level campaign runs offline. **SNOWBALL-PARADOX.zip** is the web upload. Its index.html is at the archive root. The press folder has the cover, game screenshots and suggested copy.

## Playing

Move or press Enter to start the clock. Each ten-second loop leaves a snowball that repeats its path. Only the live ball needs to reach the illuminated clock door. Marks below the timer show when echoes make contact with mechanisms.

In the first memory, stop on the diamond to the left. Wait for the loop to end or press E. Next time, move right while your echo holds the bridge, then jump onto the high terrace.

| Control | Action |
| --- | --- |
| A / D or arrow keys | Roll |
| Space | Jump |
| E | Finish the loop with movement released |
| Enter | Begin in place, confirm or advance |
| R | Retry and keep echoes |
| Backspace | Discard the newest echo and rewind |
| H | Open a hint |
| Escape | Pause, resume or go back |

Pause to start the puzzle over. A fall keeps the existing echoes and discards the fallen attempt. At six echoes, the clock asks which action to take. Relaxed pace runs the simulation at 70% speed. The settings also control particles, motion, music, effects and on-screen guidance. Save data contains progression and preferences. Loops are kept in memory per puzzle. Browser storage permissions, file location and origin can affect whether a save is available.

## Expanded campaign

Returning players can use **Level Select** to find the four new puzzles. Existing progress follows the original puzzles when you use the same browser and file location. Previously completed puzzles keep their checkmarks. The four additions stay unmarked until you solve them.

| Memory | Setting | Puzzle |
| --- | --- | --- |
| 04 · The Lantern Line | Railway at dusk | Send a carriage through a bell over the valley. |
| 06 · The Sky Harbor | Airships above the snow | Ride the two updrafts together and exit on the left. |
| 09 · Below the Ice | Whale beneath a frozen sea | Use a return spring to reach the sloping ice bridge. |
| 11 · The Orrery | Mountains in eclipse | Match a jump to the arrival of the carriage. |

### Gallery

| [The Snowball Machine](press/Snowball-Machine.jpg) | [The Lantern Line](press/Lantern-Line.jpg) |
| --- | --- |
| ![A spring in the workshop](press/Snowball-Machine.jpg) | ![Carriage crossing the valley](press/Lantern-Line.jpg) |
| [The Sky Harbor](press/Sky-Harbor.jpg) | [Below the Ice](press/Below-the-Ice.jpg) |
| ![Echoes in twin winds](press/Sky-Harbor.jpg) | ![The reverse spring](press/Below-the-Ice.jpg) |
| [The Orrery](press/Orrery.jpg) | [All twelve memories](press/Level-Select.jpg) |
| ![The paired bells beneath the eclipse](press/Orrery.jpg) | ![Illustrated level selection](press/Level-Select.jpg) |

## Building locally

Tested with Node 24, Python 3.10, Phaser 4.3.0 and Vite 8. Use a shell in this folder. The committed textures already work. Rebuilding the art separately uses Pillow and the scripts in tools.

```sh
npm ci
npm run dev
npm test
npm run package
```

The build produces a static site in dist. The package script runs the simulation audit, creates the ZIP and embeds all textures, fonts and code in the offline edition. Vite flags the size of the single JavaScript chunk containing Phaser. Keeping a single script allows the build to work without a local server.

| Check | Command |
| --- | --- |
| Input routes and event times | `node tests/trace.mjs` |
| Level and path audit | `python tools/check.py` |
| ZIP extraction and Chrome campaign | `node tests/browser.mjs` |
| Standalone Edge campaign | `node tests/browser.mjs --offline --edge` |
| Real-time input, audio and preferences | `node tests/realtime.mjs` |
| Cover from the title scene | `node tools/cover.mjs` |

Browser checks use playwright-core with installed desktop browsers. Each run of tests/browser.mjs uses the controls and a controlled animation clock. The real-time check uses the native frame clock. The tests use temporary browser profiles. Chrome and Edge both completed all twelve levels in the tested builds. Human first-play time and low-end device performance remain unmeasured.

## Source and attribution

The fixed-step model lives in src/world.ts, physics.ts, signals.ts and loop.ts. Sensor times are integers and playback reads the original positions. Staging and illustration live in stage.ts and instruments.ts. The score is synthesized in choir.ts. The level data, interface and storage modules are levels.ts, play.ts and save.ts. ART.md lists the original image prompts and texture pipeline. The environment, clockwork and platform paintings were made using the built-in OpenAI image generator. The public folder contains the font and library licenses.

## Local development history

The separate project Git directory is `.tools/history.git` on branch `codex/snowball-paradox`. Its working tree starts at the actual Codex session folder to allow attribution. The current tree contains only this game. The existing parent repository stays separate. From the game folder, inspect this project with `git --git-dir=.tools/history.git log --oneline`. Running plain Git here may instead select the parent project.

See JOURNAL.md for the build record and Pylon limitations. The private development tools, Pylon records and other projects are excluded from both playable files. The release files are local. Neither a public entry nor prize eligibility has been verified.
