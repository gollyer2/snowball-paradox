import test from "node:test";
import assert from "node:assert/strict";
import { input, routes } from "./routes.mjs";
import { levels } from "../src/levels.ts";
import { Loop } from "../src/loop.ts";
import { Walkthrough } from "../src/walkthrough.ts";
import { guidance } from "../src/guidance.ts";
import { releaseCue } from "../src/swing.ts";
import { overlaps } from "../src/signals.ts";

for (const [i, lvl] of levels.entries())
  test(lvl.name + " • hint plays every loop through the goal", () => {
    const demo = new Walkthrough(i);
    assert.equal(lvl.hint.length, demo.takes.length);
    for (const step of lvl.hint.slice(0, -1)) assert.match(step, /\bE\b/);
    let wins = 0;
    for (let f = 0; f < 3600 && !demo.done; f++) {
      demo.update(1 / 60, (e) => {
        if (e.kind === "win") wins++;
      });
      assert.ok(demo.instruction);
    }
    assert.equal(demo.world.state, "won");
    assert.equal(wins, 1);
    assert.ok(demo.last);
    assert.ok(demo.step > 0);
  });
test("saving while rolling at the far edge of the first diamond keeps it held", () => {
  const l = new Loop(levels[0]);
  while (l.hero.x > 85) l.advance({ dir: -1 });
  assert.ok(l.net.open);
  const at = l.hero.x;
  l.finish();
  assert.equal(l.hero.x, at);
  assert.ok(l.record());
  assert.ok(overlaps(l.tracks[0].at(-1), l.level.sensors[0]));
});

test("Under the Arch guides either recording order and tolerates late catches and releases", () => {
  for (const ringFirst of [true, false]) {
    const l = new Loop(levels[12]);
    const tip = () => guidance(l, 12, true, true);
    const bell = () => {
      assert.match(tip(), /Jump left/);
      for (let t = 0; t < 50; t++) l.advance({ dir: -1, jump: t === 0 });
      assert.match(tip(), /High bell rung/);
      l.finish();
      assert.ok(l.record());
    };
    const ring = () => {
      for (let t = 0; t < 80; t++) l.advance({ dir: 1, jump: t === 44 });
      assert.match(tip(), /Press E now/);
      l.finish();
      assert.ok(l.record());
      assert.equal(l.net.anchors.length, 1);
    };
    if (ringFirst) {
      ring();
      bell();
    } else {
      bell();
      assert.match(tip(), /Jump near/);
      ring();
    }
    assert.match(tip(), /without jumping/);
    for (const catchAt of [0, 40, 45, 50]) {
      for (const delay of [0, 8, 15, 20]) {
        const run = l.performance();
        let cue;
        while (run.state === "rolling") {
          if (run.hero.rope && releaseCue(run, run.hero) && cue === undefined) {
            cue = run.tick;
            assert.match(guidance(run, 12, false, true), /Release the mouse/);
          }
          run.advance({
            dir: 1,
            swing:
              run.tick >= catchAt &&
              (cue === undefined || run.tick < cue + delay),
          });
        }
        assert.ok(cue);
        assert.equal(run.state, "won", JSON.stringify({ catchAt, delay, cue }));
      }
    }
  }
});

test("each rope puzzle can be won by following the live release cues", () => {
  for (const [i, level] of levels.entries()) {
    if (!level.sockets) continue;
    // Keep the other inputs as demonstrated, but let the live HUD decide
    // when the player releases the button on each swing.
    for (let delay = 0; delay <= 11; delay++) {
      const l = new Loop(level);
      for (const take of routes[i]) {
        let hold = false,
          release = Infinity;
        while (l.state === "rolling") {
          const t = l.tick;
          if (take.at(-1)[3] === "record" && t === take.at(-1)[0]) {
            l.finish();
            break;
          }
          if (take.some(([at, , , action]) => t === at && action === "swing")) {
            hold = true;
            release = Infinity;
          }
          if (
            hold &&
            l.hero.rope &&
            release === Infinity &&
            releaseCue(l, l.hero)
          ) {
            release = t + delay;
          }
          if (t >= release) hold = false;
          l.advance({ ...input(take, t), swing: hold });
        }
        assert.equal(hold, false, level.name + " missing a release cue");
        if (!l.record()) break;
      }
      assert.equal(l.state, "won", level.name + " delay " + delay);
    }
  }
});
