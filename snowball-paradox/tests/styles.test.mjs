import test from "node:test";
import assert from "node:assert/strict";
import { Loop } from "../src/loop.ts";
import { sampler, demo, inputAt } from "../styles/level.ts";
import { SwingInput, flight, inReach } from "../src/swing.ts";
import { coach, stageOf } from "../styles/coach.ts";
test("the style room uses every rule and the demonstration wins it", () => {
  const l = new Loop(sampler), abilities = new Set(), trips = new Set(), kinds = new Set();
  for (const [i, take] of demo.entries()) {
    while (l.state === "rolling") {
      if (l.tick === take.end) { l.finish(); break; }
      l.advance(inputAt(take, l.tick));
      for (const e of l.events) {
        kinds.add(e.kind);
        if (e.kind === "ability") abilities.add(e.id);
        if (e.kind === "trip") trips.add(e.id);
      }
    }
    if (i < demo.length - 1) { assert.equal(l.state, "end", "take " + (i + 1)); l.record(); }
  }
  assert.equal(l.state, "won");
  assert.deepEqual([...abilities].sort(), [0, 1, 2, 3, 5]);
  assert.equal(trips.size, sampler.sensors.length);
  assert.ok(l.hero.steps.length === 1 && l.hero.vaulted === false);
  assert.ok(kinds.has("launch") && kinds.has("break") && kinds.has("gate"));
});
// A player who only follows the on-screen lines, late by a random reaction time.
test("the on-screen lines carry a slow player through all six steps", () => {
  const plan = [
    [{ dir: -1, dash: 1 }, { dir: -1, stop: 90 }, { e: 1 }],
    [{ dir: -1, flip: 1 }, { dir: -1 }, { dir: 1 }, { dir: 0, flip: 1 }, { e: 1 }],
    [{ dir: 1, s: 1 }, { dir: 1, s: 1 }, { dir: 1 }, { dir: 1, jump: 1 }, { e: 1 }],
    [{ dir: 1, hop: 638 }, { dir: 0 }, { dir: 1, hop: 1290 }, { dir: 1, stop: 1595 }, { dir: 1 }, { dir: 0 }, { e: 1 }],
    [{ dir: 0 }, { dir: 1, vault: 1 }, { e: 1 }],
    [{ dir: 1, s: 1 }, { dir: 1, s: 1 }, { dir: 1, swing: 1 }, { dir: 1 }, { dir: 1, dash: 1 }, { dir: 0 }, { dir: -1 }, { dir: -1, jump: 1 }, { dir: -1, build: 1 }, { dir: -1, hop: 1165, stop: 1100 }, { dir: 0 }],
  ];
  const saved = [], r = (() => { let a = 7; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
  for (let g = 0; g < 6; g++) {
    assert.equal(stageOf(saved), g);
    let good = 0, keep;
    for (let n = 0; n < 40; n++) {
      const l = new Loop(sampler), s = new SwingInput(), queue = [];
      l.tracks = saved.slice(); l.reset();
      let i = 0, parked = true, act = { dir: 0 }, hop = 0, grab = false, sure = 0;
      const push = () => queue.push([l.tick + 6 + r() * 8, plan[g][i]]);
      push();
      while (l.state === "rolling") {
        while (coach[g][i][1]?.(l, parked)) { i++; push(); }
        const c = {};
        if (queue.length && l.tick >= queue[0][0]) {
          act = queue.shift()[1]; hop = act.hop ?? 0;
          if (act.e) { l.finish(); break; }
          for (const k of ["dash", "flip", "jump", "vault", "build"]) if (act[k]) c[k] = true;
          if (act.s) parked = !parked;
          if (act.swing) grab = true;
        }
        if (hop && l.hero.ground >= 0 && (l.hero.x - hop) * act.dir > 0) { c.jump = true; hop = 0; }
        const dir = act.stop && (l.hero.x - act.stop) * act.dir > -12 ? 0 : act.dir;
        const way = l.hero.rope && flight(l, 1); sure = way && way.lands && way.line.at(-1)?.x > 1390 && way.line.at(-1).y < 660 ? sure + 1 : 0;
        const tap = (grab && !!inReach(l)) || sure > 6; if (tap) grab = false; // The W over the ring says when.
        l.advance({ ...c, dir, twin: parked, swing: s.input(l, tap, false) });
      }
      if (g < 5 ? l.state === "end" && stageOf([...saved, l.path]) > g : l.state === "won") { good++; keep ??= l.path; }
    }
    assert.ok(good >= 32, "step " + (g + 1) + " worked " + good + " of 40 times");
    saved.push(keep);
  }
});
