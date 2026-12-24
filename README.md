# Snowball Paradox

**You are a snowball. So are your past selves. Work together.**

### ▶ [Play it in your browser](https://gollyer.itch.io/snowball-paradox)

Or download [SNOWBALL-PARADOX.html](SNOWBALL-PARADOX.html) and open it. It's the whole game in one file and needs no internet.

![The snowball and its echoes at the clock door, in all five looks](snowball-paradox/press/looks.gif)

You have between five and ten seconds to reach the clock door. That's not enough to do it alone, so save your run and roll it again: your echo repeats exactly what you did, and you roll alongside it. One of you holds the plate, one rides the spring, one goes home.

- **41 rooms.** Each chapter teaches one idea in a quiet room, then makes you use it. It gets properly hard from room 8.
- **Five looks, one game.** Press 1 to 5 at any moment, even in the middle of a jump.
- **41 winning jokes.** Every room ends in its own little scene.
- **Music that listens.** Two songs are played live by code. Every look has its own lead instrument and every echo adds a part.

| Knitwear | Toy theatre |
|---|---|
| ![Knitwear](snowball-paradox/press/screenshot-1-knitwear.jpg) | ![Toy theatre](snowball-paradox/press/screenshot-2-toy-theatre.jpg) |
| **Linocut** | **Ski poster** |
| ![Linocut](snowball-paradox/press/screenshot-3-linocut.jpg) | ![Ski poster](snowball-paradox/press/screenshot-4-ski-poster.jpg) |

## Controls

| Key | What it does |
|---|---|
| A, D | Roll |
| Space | Jump |
| E | Save this run as an echo |
| Z | Hold to rewind |
| R | Restart the run, press again for the whole room |
| Shift, Q, W, F, S, V | Special moves; the top row shows which ones work in this room |
| 1 to 5 | Change the look |
| H, Esc | Help, menu |

## What's in this repository

| Where | What |
|---|---|
| [`snowball-paradox/src`](snowball-paradox/src) | The game: rules at 60 steps a second, the 41 rooms, the guide, the jokes, music and sound |
| [`snowball-paradox/styles`](snowball-paradox/styles) | The five looks, the lettering, and the scripts that build and check the page |
| [`snowball-paradox/tests`](snowball-paradox/tests) | 98 tests. They solve every room and make sure no joke is told twice |
| [`snowball-paradox/README.md`](snowball-paradox/README.md) | How the game teaches, how it's built and how to work on it |
| [`snowball-paradox/JOURNAL.md`](snowball-paradox/JOURNAL.md) | What was tried, what went wrong and what changed |

To build it: `cd snowball-paradox`, `npm install`, `npm run build`. To test it: `npm test`.

## How it was made

Made for Winter GenJam 2026, theme: snowball. The code was written with AI. The first version was built with Codex and used generated paintings, which are still in the `paintings` and `public` folders. The game as it is now was rebuilt with Claude Code and uses no image generator: every picture is drawn by code or rendered from models built in Blender.
