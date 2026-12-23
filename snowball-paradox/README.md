# Snowball Paradox

*Yesterday is your greatest ally.*

Open **SNOWBALL-PARADOX.html** in a desktop browser for a standalone game. The entire 30-level campaign and two archive puzzles run offline. **SNOWBALL-PARADOX.zip** is the web upload. Its index.html is at the archive root. The press folder has the cover, game screenshots and suggested copy.

## Playing

Move or press Enter to start the ten-second clock. In the first and last chapters, each completed loop leaves a snowball that repeats your path. Marks below the timer show when echoes touch the instruments. The middle four chapters focus on movement. Run out of time there and you can try again without collecting echoes.

In the first memory, stop on the diamond to the left. Wait for the loop to end or press E. Next time, move right while your echo holds the bridge, tap X to break through the violet crystal, then jump onto the high terrace.

| Control | Action |
| --- | --- |
| A / D or arrow keys | Roll |
| Space | Jump |
| X | Use this chapter’s ability |
| Shift | Use the second ability when shown |
| E | Finish the loop with movement released |
| Enter | Begin in place, confirm or advance |
| R | Retry and keep echoes |
| N | Skip to the next puzzle |
| Backspace | Discard the newest echo and rewind |
| H | Open a hint |
| Escape | Pause, resume or go back |

Pause to switch chapters or start the puzzle over. A fall keeps the existing echoes and discards the fallen attempt. At six echoes, the clock asks which action to take. Relaxed pace runs the simulation at 70% speed. The settings also control particles, motion, music, effects and on-screen guidance. Save data contains progression and preferences. Loops are kept in memory per puzzle. Browser storage permissions, file location and origin can affect whether a save is available.

## Six chapters

Choose **Level Select** to play any puzzle immediately. Press **N**, click **Skip** during play or choose **Skip Level** in the pause menu. Only solving a puzzle earns a checkmark. Skipping keeps all existing checkmarks.

Skipping level 30 takes you through the two Archive puzzles, **The Sky Harbor** and **The Paradox Garden**. Skipping the last one returns you to Level Select. **Continue** remembers your place in the numbered campaign.

Both the original eight-puzzle save and the twelve-puzzle save carry over in the same browser and file location. Previously earned checkmarks stay with their locations even if the puzzle has changed.

| Levels | Chapter | What to try |
| --- | --- | --- |
| 01–05 | Crystal Rush | Roll into violet ice and tap X to dash through it. Try dashing at the peak of a jump to extend your reach. |
| 06–10 | Turn the Sky | Tap X while touching the floor or ceiling to reverse gravity. Space jumps away from either surface. Avoid red thorns. |
| 11–15 | The Bell Ropes | Hold X and roll toward a gold ring. Carry your speed by letting go on the upswing. In Two Golden Rings, release and catch again. |
| 16–20 | Winter Architects | Tap X in the air to lay a shelf. Make it early for height or late for distance. Watch the ice count. |
| 21–25 | Twin Paths | Guide both snowballs into their matching doors at once. Hold X to park blue on solid ground while white moves. On mirrored paths, the same key sends them in opposite directions. |
| 26–30 | A Leap in Time | Press X close to an echo to vault much higher than a jump. Record the echo where you will need it on your next run. |

Shift brings back the dash in Glass Horizon, Falling Stars, Shatterflight, The Glass Staircase, The Twin Peaks and The Final Snowfall. In The Last Branch, hold Shift for the rope and tap X to build after release.

### Gallery

| [Crystal Rush](press/Snowball-Machine.jpg) | [Turn the Sky](press/Inverted-Sea.jpg) |
| --- | --- |
| ![The workshop](press/Snowball-Machine.jpg) | ![Upside down above the sea](press/Inverted-Sea.jpg) |
| [The Bell Ropes](press/Two-Golden-Rings.jpg) | [Winter Architects](press/Porcelain-Tower.jpg) |
| ![The second swing](press/Two-Golden-Rings.jpg) | ![A staircase of fresh ice](press/Porcelain-Tower.jpg) |
| [Twin Paths](press/Twin-Peaks.jpg) | [A Leap in Time](press/Final-Snowfall.jpg) |
| ![Two snowballs in flight](press/Twin-Peaks.jpg) | ![The last bell](press/Final-Snowfall.jpg) |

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

Browser checks use playwright-core with installed desktop browsers. Each run of tests/browser.mjs uses the controls and a controlled animation clock. The real-time check uses the native frame clock. The tests use temporary browser profiles. Chrome and Edge both completed all 30 campaign levels and both archive puzzles in the tested builds. Human first-play time and low-end device performance remain unmeasured.

## Source and attribution

The fixed-step model lives in src/world.ts, physics.ts, signals.ts and loop.ts. Sensor times are integers and playback reads the original positions. Staging and illustration live in stage.ts and instruments.ts. The score is synthesized in choir.ts. The layouts are in levels.ts and journeys.ts. The interface and storage modules are play.ts and save.ts. ART.md lists the original image prompts and texture pipeline. The environment, clockwork and platform paintings were made using the built-in OpenAI image generator. The public folder contains the font and library licenses.

## Local development history

The separate project Git directory is `.tools/history.git` on branch `codex/snowball-paradox`. Its working tree starts at the actual Codex session folder to allow attribution. The current tree contains only this game. The existing parent repository stays separate. From the game folder, inspect this project with `git --git-dir=.tools/history.git log --oneline`. Running plain Git here may instead select the parent project.

See JOURNAL.md for the build record and Pylon limitations. The private development tools, Pylon records and other projects are excluded from both playable files. The release files are local. Neither a public entry nor prize eligibility has been verified.
