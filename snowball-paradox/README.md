# Snowball Paradox

A puzzle game about working together with yourself. You are a snowball with ten seconds at most, and often five. Save a run and it plays again beside you, so one of you can hold the bridge while another crosses it.

Open **SNOWBALL-PARADOX.html** in a desktop browser. It is one file and needs no network. **SNOWBALL-PARADOX.zip** holds the same page as index.html for itch.io.

## Playing

There are 41 rooms: eight chapters of five, and a last room with everything in it. Each chapter opens with one new idea in a quiet room, then uses it with less help and more going on. Every room can be opened from **Levels** at any time.

| Key | What it does |
| --- | --- |
| A, D or arrows | Roll |
| Space | Jump |
| E | Save this run as an echo |
| Shift | Dash, also through glass |
| Q | Turn gravity over |
| W or click | Grab a ring, and again to let go |
| F | Freeze a shelf of ice under you |
| S | Stop blue, and let it go again |
| V | Leap off an echo beside you |
| H | Draw the way through this step. Press it again to watch it done |
| Z | Hold to rewind |
| R | Restart this run and keep the echoes. Press it again to restart the whole room |
| Backspace | Drop the last echo |
| 1 to 5, or the small numbers at the bottom right | Change the look, even in the middle of a jump |
| Esc | Menu, with half speed, sound and skip |

## How it teaches

The bottom line gives one instruction at a time and moves on when you have done it. The top row shows the moves this room allows and how many are left, and nothing else works there. The first room of each chapter draws the path with every key in its place, the next rooms only say the steps, and the last ones only name the goal. H brings the help back in any of them. When something fails, the game says why: which plate is empty, why the spring is off, or what hit you.

## The five looks

The top row shows how many echoes are left and which moves this room allows. Keys with a red cross do nothing here. New things are explained the first time they appear, and again from the menu under "What is in this room?".

Linocut, Knitwear, Pencil test, Ski poster and Toy theatre are five ways to draw the same room, written in code on a canvas. Toy theatre uses parts modelled and rendered in Blender by `styles/toy.py`. The lettering is a stroke alphabet made for the game, and each look inks it with its own tool. The music (`src/music.ts`) is two songs played live from code, with a different lead for every look, another part for every echo and a push in the last three seconds.

## Working on it

`npm install`, then `npm run dev`. `npm test` proves the rules and solves every room. `npm run build` packs the page. `npm run check` plays the packed page in Chrome with real keys.

- `src/loop.ts`, `physics.ts`, `signals.ts`: the rules, at 60 steps a second
- `src/campaign.ts`: the order of the rooms and every instruction. `src/rooms.ts`: the rooms that teach
- `src/trials.ts`: what makes each room hard, and a worked way through it
- `src/scenes.ts`: the way home through the door, and the star lesson
- `src/gags.ts`: which joke ends which room, nine of the scenes, and the line on the card
- `src/jokes.ts`: the other 32 scenes and the small writer they are told with
- `src/guide.ts`: knows which step a player is on, and the way through it
- `src/game.ts`, `menus.ts`: the game around the rooms
- `styles/`: the five looks

Made for Winter GenJam 2026 (theme: snowball). The first version was built with Codex and had generated paintings; the game as it is now was rebuilt with Claude Code and draws everything by code or from models made in Blender. Commits were made with Pylon.
