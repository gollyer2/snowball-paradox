# Snowball Paradox • development journal

## Setup

This game has its own folder and Git repository. The Winter GenJam brief calls for a small snowball working with recorded versions of itself. Use 600 integer steps per attempt, replay positions and sensor contact, and isolate simulation from Phaser so the same input routes can run in Node and in the browser. The paintings set the depth and atmosphere. Every surface the player touches is drawn from live simulation geometry.

Verified the Windows amd64 0.4.9 ZIP against the Hypolayer release manifest. Local Pylon commits only. The Codex conversation began one directory above this repository, so check the session attribution before relying on it. No daemon, remote or upload.

## Checkout scope

The initial Pylon setup commit c7c51d0 succeeded in Git but the records lock was denied. Pylon uses the original session checkout. The independent index in .tools/history.git now tracks only this game's files under the snowball-paradox prefix. The parent repository remains on its original branch. Check the staged path list before committing. Use tools/history.ps1 in a dedicated shell. No upload.

## First memory

A solo run falls. Holding left for 55 steps and resting, then rolling right and jumping at 119 clears the first clock. Playback finishes on the original tick. Type checking and the first Node test passed. A limit of six full recordings bounds memory. E simulates neutral input for the remaining ticks.

Checkpoint 0e76c5f linked the real session and two prompts. The installed CLI attempted an automatic network backfill on commit with its default anonymous profile. It timed out and all observed acknowledgement offsets were zero. Server receipt is unknown. Further invocations run in the restricted sandbox with an isolated, signed-out profile, loopback-only hub configuration and no daemon.

## Art direction

Built eight environments with the built-in generator. Chose cool shadows for interactive geometry, a gold-centered crystal for the living snowball and a branch pattern for the echoes. Python generates these original sprites, the six-point crest and foreground evergreens. The screen will use the paintings as depth layers with independent physical scenery.

## Vertical slice

Launched the actual Phaser game in headless Chrome. Keyboard movement reached the diamond. Sealing the path and moving right produced a visible glowing echo, the lit bridge and the open clock. Reviewed the title, duet, pause and settings. The single test level currently gets the finale clock treatment because it is also the last level. Reserve that large clock for the real finale and reduce its opacity. The opening controls need to explain that movement starts time.

## Campaign and route tests

The first automated playthrough found that the third jump in Three Bells was too early and that the Clockwork River lift left without the player. Delayed the jump until the right edge of the terrace. The lift now waits at rest, boards the player and starts its motion relative to the pressure plate. The approach to the first gap is longer. Added an Enter prompt for starting without rolling. All twelve Node tests and the Python path audit pass. Recorded solutions use one to three echoes. No human playtime estimate has been verified.

## Screen review

Automated Chrome walks of the extracted build exposed columns stopping in midair and vertical supports crossing the floor below. Reworked the higher ledges as filigree shelves, extended the river supports, lit the low arches and cached the still geometry. Rewind now reads the outgoing path before reset. Reduced motion skips the reverse path. The final group now drifts into the sunrise while the platforms fade. Encoded all nine full-size painted textures as WebP. Inspected the revised first bridge, bell terraces, four simultaneous balls and closing panorama. Both scripted campaign runs finished after the changes.

## Timing pass

A sweep moved each post-start input by five ticks in either direction. Three cases failed. Late reversal in Three Bells left the ball short of the high exit. In Paradox Garden the ball came to rest two pixels outside bell range. Extended the final terrace and brought the bell closer to its landing. All 88 changes now work independently. Added fifth and sixth choir parts, plus a closing arc on the timed gate. A real-time headless Chrome run measured the game mix and checked muting, slower clock speed, smaller viewports and stored settings.

## Release verification

The final ZIP has 33 files with index.html at the root. SHA-256 is 2D7784F15AF290A1D0AADB3AA9EC251CADC8B5DB71F6CB402AD3841C7ACA8F65. A prior test extraction had an extra obsolete asset from an older build. The browser test now extracts into a fresh folder. All 33 files matched the new extraction byte for byte.

Both the extracted ZIP on a local server in headless Chrome and the standalone file in headless Edge completed eight levels with keyboard events and a controlled animation clock. Checked natural timeout, undo, retry, pause, replay on levels 1 and 8, unlocks and Continue after reload. No external requests or page, console or HTTP errors appeared in the two campaign runs. A separate native-clock Chrome run passed a live first-level crossing and tested the audio output, mute and settings persistence. Reviewed the 800 by 450 layout, full-size finale, ending and title-derived cover. No human length study or score prediction.

For the local record check, run tools/check-history.ps1 from a normal project PowerShell. The setup commit lacks a prompt link. One linked checkpoint lives in the original Pylon profile and the remaining linked checkpoints in the project's isolated profile. Manual prompt references are local and pending. No Pylon push or jam submission was made. Do not share the parent workspace, session stores or development tools. Review the automatic backfill incident above before any further use of a connected profile. The official jam requires context for prize eligibility. Check with the organizer before relying on these records.

## Four journeys before the last snowfall

The new chapters fit between existing memories. A latched carriage follows the first signal, with displacement applied to the rider at each fixed step. A reversed spring carries the player up and left beneath the whale. Chapter numbers and completion flags migrate from the eight-level save. All twelve routes pass the fixed-input, replay and individual five-tick variation tests. The Python trajectory checks pass.

## A clearer workshop

The belt and spring now occupy separate spaces. The spring has a moving plunger and a dotted trajectory derived from the simulation. The updated clock door, bell, mirror, vents and platform surfaces are animated from three transparent paintings. Four new scenes take the route from the train to the observatory. Level Select has a preview of every location. After correcting the menu image URLs, the ZIP finished all twelve puzzles and both replay checks in Chrome with no browser errors.

## Expanded release checks

The wheel mounts follow the rail slope, the snowball has a shadow against bright skies and its wake fades with distance. The workshop spring is recessed into the ledge. Releasing the controls during the return spring jump now carries the ball to the high plate. The gallery in press includes all twelve puzzles and Level Select.

All 18 automated tests passed. Headless Chrome completed the extracted ZIP and headless Edge completed the standalone HTML, including replays of the opening and closing puzzles, pause, undo, retry, unlocks and Continue. No page errors or external requests were reported. The real-time Chrome check covered the first crossing, audio, mute, slower clock and settings after reload. Reviewed the game at 1280 by 720 and checked the smaller 800 by 450 layout. Human play time remains unmeasured.

The ZIP contains 40 files matching the production build byte for byte. Its SHA-256 is 2126C41B80911686BEDAD4CDDE1BC2DFFB0DC5C87A6C96EC29BC2668F5C8E1F4. All expansion records were made with the isolated local Pylon profile.

## Gallery

The README includes a visual tour of the workshop, four new locations and Level Select. Its screenshots come from the packaged game. The gallery stays outside the playable archive.

## Six ways through winter

Thirty numbered puzzles now teach dash, gravity, rope swings, ice construction, twin controls and echo vaults in groups of five. Twenty new layouts have no sensors. Ten earlier puzzles gain new movement rules. The two remaining originals sit in an unnumbered archive. The simulation includes the state of each ability and the second ball in recorded frames. Save migration covers both previous versions and all 32 completion flags.

All 40 model tests pass, including the independent five-tick input variations. The reference route for every numbered puzzle fails when the new controls are removed. The Python path audit covers both the campaign and archive.

## The thirty-level edition

Level Select opens the first puzzle in each chapter immediately. The next four unlock as you play. The controls show X for the main action and Shift for combinations. The final twin puzzle asks both balls to dash through violet walls together. The final snowfall combines three echoes, a vault, and one last dash.

All 40 model tests passed, including 260 timing changes. Headless Chrome played all thirty numbered puzzles and two archive puzzles from a local extraction of the ZIP. Headless Edge completed the same routes in the standalone file with no network requests. Checks include one solution replay per chapter, hints, fresh and completed chapter access, individual archive completion marks and Continue after reload. Chrome also passed the real-time first crossing and audio and preferences checks. The ZIP has 44 files matching the production build. Its SHA-256 is 7AB5CA3C0B5DD7EF11D441200F6A1B517F8ED505688934570636F7A51E640DC8. No human difficulty study has been run. This update uses the isolated local Pylon profile.

## Skip levels

Every puzzle is available in Level Select from a fresh save. The N key, on-screen Skip button and pause menu advance through all thirty numbered levels and both archive puzzles. Skipping saves the new campaign position and preserves the existing completion marks.

All 41 model tests passed. Chrome played through the ZIP and Edge played through the offline HTML. Both checked direct access, advancing between chapters, Continue after a reload, skipping through the archive, and completing all 32 puzzles. Real-time input, audio and preferences checks also passed. This update uses the isolated local Pylon profile.

## The puzzle platformer edition

The middle twenty rooms now use recorded teammates. Stars need two snowballs under opposite gravity. An echo suspended in a halo becomes a rope pivot. Each saved ice shelf starts the next loop higher or farther along, so a bell run can branch from the same shelf as the final crossing. The twins leave pairs in nests. All existing completion marks carry over and all puzzles remain accessible.

Left click or Shift dashes, Q changes gravity, E swings, F creates ice, S parks blue, and V vaults. C records and Z rewinds the current path. Releasing Z gives a planning pause with traces of future echo positions. Rewinding replays the earlier input stream to reconstruct the physics and all contacts. A missed jump is recoverable until the next attempt starts.

All 47 tests passed, including 378 single-input timing variations. Omitting any required echo from each test route prevents that route from winning. This check covers the recorded solutions and allows alternate solutions. Chrome ran the extracted ZIP and Edge ran the standalone HTML. Both completed the thirty campaign levels and two archive levels using browser controls. Checks covered a fall and recovery, mouse and keyboard dash, free selection, skip, replays, hints, and saved progress. Real-time input, music, effects, mute and preference checks passed. The ZIP matched all 44 files of the build. Its SHA-256 is 4730A24B6BCB79D2541180835FC4E9CDDB36A536DB4CD406EAC76AE7F0E5E6D9. Gallery screenshots and listing copy were refreshed. Human playtesting is still outstanding. Pylon registration stays local.

## Controls and walkthroughs

Hold the left mouse button to swing. Either Shift dashes, Q or I changes gravity, and E saves an echo or pins it in a halo. Saving a grounded echo stops its roll. H opens a numbered plan for each puzzle. Watch solution plays the recorded input sequence in a separate simulation with timed control prompts. Players can pause it or return to their own attempt without changing completion marks.

Under the Arch gives the player three seconds to pair the bells. The shorter spike and closer landing allow a later rope catch. Guidance checks which recordings actually touched the high bell and adapts to either recording order. Release prompts use the layout of each swing and whether the next ring is ready. Levels 15 and 18 have more forgiving landings. The README includes a three-loop guide to level 13.

All 82 automated tests passed, including 378 single-input timing variations, every walkthrough, both recording orders in Under the Arch, and all six rope puzzles using the on-screen release cues. Chrome completed all 32 puzzles from the extracted ZIP and Edge completed them from the standalone file. Real-time browser tests passed for levels 1, 11 and 13, audio and preferences. These are automated playthroughs. Human difficulty remains unmeasured.

The ZIP matched all 44 files in dist. Its SHA-256 is F3B15A1A0BE59D42610DC207A9B3547B65F0E8EDD440C284D0A51C01B017013F. The updated listing and screenshots are in press. Pylon registration stays local.

## Swinging from a standstill

Holding the mouse at the start used to run down the clock while the ring stayed out of reach. A single click or W now requests an approach, catch and release using normal movement and rope inputs. Holding the control still allows manual release. A second press can queue another gold ring. The game labels empty halos, ready rings, catches, swings and releases. An empty halo explains the E action without starting the clock. A little extra cord gives late catches more clearance.

All 92 tests passed. The new tests cross Under the Arch with one tap from 51 resting positions. The six rope puzzles also have solutions with one tap per ring. Chrome played through the ZIP and Edge played through the standalone HTML, each completing all 32 puzzles. Tests clicked the ring with movement keys up, checked the W shortcut near the edge and played the manual route. The real-time browser check also crossed Under the Arch from rest with one click. The ZIP matched all 44 files in dist. Its SHA-256 is 38530BC4B87B7835370E1C3849A55B6BBB06EFF9B7DF933211EF863D81C789C4. Pylon registration stays local.

## Learning the game

The menu and pause screen explain the clock door, ten-second loops, echoes and controls. The input bar keeps all keys in place on every board. Inactive powers explain their requirements. Dash is available in every room and a nearby saved echo allows a vault in every chapter. Other abilities require a ring, a twin, ice charges or a ceiling. No action takes over a missing ability’s key.

Practice opens on first encounters with new rules and can be reopened with T on all 32 boards. It highlights the next input, draws the path with the actual physics and waits at each decision. A tap plays the move with assisted timing. The panel explains the controls for live play. Esc goes back to the puzzle. A separate simulation keeps attempts and checkmarks intact.

All 126 automated tests passed, including all 32 lessons, rejection of incorrect inputs, control assignments, saved progress, 378 timing variations and swing tests. Chrome played through the packaged ZIP and Edge completed the standalone HTML. Both completed the 30 campaign levels and two archive puzzles and checked the fixed control bar, opening practice, the level 13 practice swing, pause and continuing a saved run. Real-time tests passed for levels 1, 11 and 13. The ZIP matched all 44 files in dist. Its SHA-256 is BC5603AD363A5DF34C13EBE8272EDC436B0D1B29FABCD222CB1B0142C3B02221. Clarity for first-time human players still needs feedback. Registration stays local.

## Five looks for one room

The generated paintings are to be replaced. Before choosing a direction, one new room holds every rule in the game and is drawn five ways: linocut, knitwear, pencil test, ski poster and toy theatre. It runs on the game's own simulation. Levels gained an optional size, and the campaign boards keep the old limits. The demonstration records five echoes and wins at tick 461.

No image generator was used. Four looks are drawn by code in styles/, including a stroke alphabet inked differently by each. The toy theatre is modelled and rendered in Blender by styles/toy.py. Run `node styles/build.mjs` for STYLE-PREVIEWS.html and `node styles/check.mjs` to play it.

All 127 tests pass. Chrome solved the room and took keyboard control in every look. The installed Firefox, headless at about 2400 pixels wide, drew each look without errors. The released game files were not rebuilt. Pylon registration stays local with its network access blocked.

## Playing the five looks

STYLE-PREVIEWS.html now opens in the player's hands. Keys 1 to 5 swap only the drawing, so a jump, the clock, the echoes and held keys carry on. The room is split into six steps with a live line for each action. H shows the current step and returns the player's own echoes, N skips it, T plays at half speed and Z rewinds. On this page a tap on S parks or frees blue, and blue starts each run parked. The bells may ring up to seven seconds apart.

All 128 tests pass, including a simulated slow player who only follows the lines. In Chrome a keyboard script won the room while changing the look 58 times. No person has tried it yet. Pylon registration stays local.

## Any room, in any look

Feedback from the player: the spikes in Knitwear did not read as spikes, the spring pads were invisible in Linocut and Pencil test, odd in Ski poster and worst in Toy theatre, and every look needs snowballs that really roll.

- `enter(level)` in `styles/kit.ts` works out ground, ledges and ceilings from the level data, so all five looks draw the test room and all 32 rooms of the game. Pick a room from the list on the page, or use `[` and `]`.
- Spikes share one outline: teeth on the ground, a barbed post in the air. Knitwear cuts them from scarlet felt with a dark backing and white points.
- Launch pads share one motion: a window in the floor, a coil, a wide lid at floor level, and arrows that climb the way it throws once powered. Toy theatre has a jack-in-the-box modelled in Blender.
- Snowballs gather snow as they roll, up to 1.42 times their size, throw powder and burst on landing. This is drawing only; the rules and the hit size are unchanged. Large snowballs roll down the far hill.
- Toy theatre scenery is now one sheet of long pieces cut to length, so new rooms need no new renders.

Checked: 160 stills (32 rooms in 5 looks) without an error, 128 rule tests, the test room won by real key presses while switching looks 58 times. Known: in a few rooms scenery passes in front of the clock in Linocut and Ski poster. The looks are not in the main game yet.

## Machines that explain themselves

Feedback from the player: the Knitwear spikes did not look knitted, the speed strip gave no boost anyone could feel, the spring seemed to do nothing, and plates and nests were hard to see in Pencil test and Toy theatre. All of them were redrawn from nothing in all five looks.

- The speed strip added 82 to a rolling speed of 266, and the ball lost it at once. It now carries a ball up to 500, and the ball coasts afterwards. The rule is in `src/physics.ts`, so room 3 of the real game gets it at the next build. Two new tests cover it.
- The spring works only while a ball holds its plate, and nothing on screen said so. A string of lights now runs from a plate to the machine it switches on. A spring that is off is shut, and rolling over it says what it needs.
- The Knitwear spikes, nests, strip and lights are knitted stitch by stitch in code. The plate, basket, tray, lights and spring box of Toy theatre are new Blender models. The other three looks have the same pieces cut, drawn or printed in their own way.
- Anything that stands still is painted once and copied. Pencil test no longer stalls nine times a second, and the first Knitwear room opens in 25 ms instead of 507. In headless Firefox at 2560 by 1440 every look now runs at 60 to 82 frames a second.

Checked: all 130 rule tests. In Chrome the demonstration won in every look, and a keyboard script won the room while switching looks 59 times. The test room and all 32 rooms were drawn in all five looks without an error, and with nothing cut off by the new copies. Two checks were wrong and are fixed: the frame rate of the first look was measured while the others were still loading, and the demonstration was checked up to an old winning moment. No person has tried this version. The looks are not in the main game yet. Pylon registration stays local.

## Snowballs on a real slope

Feedback from the player: the background snowballs passed in front of the houses in Toy theatre and floated in Ski poster. One shared routine painted them over the finished scenery along a guessed curve. Each look now has one slope that is both drawn and rolled on, and its houses and trees are painted again in front of the balls. Linocut and Pencil test had no slope and gained one. Two Toy theatre houses that hung above the snow were lowered. The dotted ring round a rope hook in Ski poster became dashes, because the dots looked like loose snowballs.

Checked: 130 rule tests, both Chrome checks, and Firefox at 63 to 84 frames a second. Pylon registration stays local.

## The whole game, in five looks

Feedback from the player: the old levels were hard to understand. The campaign was planned again as eight chapters of five rooms and a last room with everything. Fourteen new rooms each teach one thing, 26 of the old rooms practise and combine it, and six confusing old rooms were dropped.

- The first room of a chapter draws the path with every key on it. The next rooms say one step at a time, and the last ones only name the goal. H brings the path back and, pressed again, plays the step. When a run fails the game says why.
- All 41 rooms were built in Knitwear first. The other four looks then drew the same rooms. The look can be changed at any moment.
- A new shell in plain canvas replaces the Phaser one: title, chapter cards, level list, pause menu with half speed and skip, and a replay of all echoes after a win. Each look has its own instrument.
- A dash now needs two thirds of a second of rest, because dashing over and over was faster than rolling.
- The old shell, its tests and the font packages are gone from the folder and kept in the history. Four tests of the old save file and chapter count went with them. New tests cover the new save file and all 41 rooms.

Checked: 100 rule tests, including every room solved and every instruction shown in order. In Chrome all 41 rooms were won with key presses in the packed page, about eight in each look, and all rooms were drawn in all five looks. The help, rewind, menus and saving were checked in Chrome and Edge. Headless Firefox at 2560 by 1440 ran at 67 to 91 frames a second. Difficulty was measured by pressing every key of a solution up to 0.2 seconds early or late: chapter openings still work 65 to 100 times in 100, chapter endings 27 to 80, and the last room 2.

Not checked: no person has played these rooms yet, so whether they are easy to understand is unknown. Pylon registration stays local.

## After thirty rooms: harder, clearer, louder

Feedback from the player, after about thirty rooms: far too easy, shelves and echoes without limit, a star nobody explained, a swing out of control, dots over the ball, a way off the map, a busy Knitwear, a scarf that ignored gravity, and no way to change the look mid run.

- A room now lends only the moves its solution needs, as often as it needs them. The top row shows what is left. A key that does nothing says why.
- Every room got red spikes, some of them moving, and its own clock of 5 to 10 seconds. A solver sized the spikes: it measured how many slightly mistimed runs still win and aimed for a falling line through every chapter. A test asks that nearly every key may come two ticks early or late.
- W grabs a ring and W, Space or letting go of the key lets go. Dots show where the ball would land.
- The first star is acted out close up before its room, and a half lit star says what is missing.
- The ball wears ski goggles and a scarf that trails, falls upwards with it and settles late. It squashes on landing.
- A win flies into the door. The ball rolls up close, the door opens with light, the echoes jump back into it one by one and it rolls home. Each look draws it in its own material.
- New music, two songs written for the game and played by code.
- Cliff sides are solid, the dots lie under the ball and only ahead of it, and Knitwear has a quiet sky. Looks change with 1 to 5 even with Shift held, or by clicking the small numbers.

Known: a search found ways to win Shatterflight, Two Golden Rings and The Glass Staircase with one echo fewer than planned. They stay in as tricks, and the result says so. Pylon registration stays local.

## Harder from room 8, and nothing left unexplained

Feedback from the player: still too easy, above all at the start, and room 8 onwards should be properly hard without being unfair. Show what can and cannot be used. Let people learn first and apply it after.

- Every room was measured again. Room 8 had turned out to be one of the easiest, so the whole line was set anew: rooms 1 to 7 fall from about 73 to 44 percent of slightly mistimed runs that still work, room 8 sits at 47, and most later rooms lie between 20 and 47. More posts now move over the jumps, and the clocks are tighter.
- The top row counts the echoes left, names every move that works here with its uses, and marks with a red cross the moves the player knows but this room does not allow.
- Whatever appears for the first time is ringed in the dimmed room and explained in two sentences before the clock starts: spikes, plate, bridge, glass, cog, wind, bells, star, ring, basket, lift and the rest, 22 in all. The menu explains the room again at any time.
- Lesson lines name the new spikes. The shown way through Rope Ring now rolls, jumps and grabs, instead of waiting with W held.
- The Three Bells could be won with one echo fewer. Its bells now have to ring closer together.

Known: Shatterflight, Two Golden Rings and The Glass Staircase can still be won with one echo fewer, as a trick. The numbers come from simulated slips, not from people. Pylon registration stays local.

## The old scarf, a real way home and a clearer first room with blue

Feedback from the player at room 31: the long scarf is bad, bring the earlier one back and only let it turn over with the ball. The way out should be far better, start exactly where the ball stands, and show blue as well as red. The first room with two balls was hard to understand.

- The simulated ribbon is gone. All five looks have the snug scarf with two short ends again. On a ceiling it is simply the other way up.
- The way home is new. It starts on the last frame of the room, with every ball where it stood and facing the way it faced. The echoes fly in and pack on, the ball swells into a great snowball, its fall blows the door open and it charges through in a burst of snow and light.
- In rooms with blue both doors are in the picture, and both balls go home at once.
- Two at Once has its spikes set apart, so S is pressed while nothing else is going on. The red door lights up only when blue is home. The game says when blue stopped too early, rolled too far, or which ball was missing when time ran out.
- The shown ways in eighteen teaching rooms were replaced by plainer ones with fewer stops.
- R stands in the key row now. It restarts the run and keeps the echoes, and pressed again it restarts the whole room.

## Nine ways to win, all of them silly

The player asked for jokes and for different animations on a win.

- Every room now ends in one of nine short scenes: a great snowball, a ball stuck in the door, a door that says PULL, two of you being far too polite, a snowman that is too tall, a door that runs away and eats everyone, an echo that needs a password, a moonwalk past the door, and an avalanche that nobody should have shouted for.
- Each scene is a small script in `src/gags.ts`: who is where at which tick, who says what. They all start on the last frame of the room, work in all five looks and work with blue, who only ever says "Same."
- Winning a room again brings another ending. Any key skips.
- Everyone babbles in a pitch of their own. The card at the end has a line for each of the 41 rooms.
- `styles/film.mjs` films endings from the packed game, with their sound.

## Forty-one rooms, forty-one jokes

The player wanted a different winning joke in every room, not nine shared between them.

- `src/jokes.ts` holds 32 new scenes. A small scene writer keeps the clock: go there, say this, wait. Two moves at once for one ball is an error, so a script cannot tangle.
- Most jokes come from what the room teaches. The spring throws you out of the picture. The belt turns out to be a treadmill. The three bells play one wrong note, and it is jazz.
- The scenes use the real machines of the rooms, so all five looks draw them in their own material without any new art. Keys 1 to 5 change the look in the middle of a joke.
- Nobody tells the same joke twice. A test compares every line of every room.
- With fewer echoes than a joke needs, the door takes over the missing part, or the great snowball stands in.
- `styles/jokes.mjs` plays all 41 in all five looks and lays a picture of each side by side.
- The hint in the corner cost a third of the frame rate in Firefox until it was drawn once and kept.
