import test from "node:test";
import assert from "node:assert/strict";
import { Loop } from "../src/loop.ts";
import { levels } from "../src/levels.ts";
const run = (l, dir, n, jumpAt = -1) => {
  for (let i = 0; i < n; i++) l.advance({ dir, jump: i === jumpAt });
};
test("a lone snowball falls, an echo holds the bridge, replay wins on the same tick", () => {
  const l = new Loop(levels[0]);
  run(l, 1, 300);
  assert.equal(l.state, "lost");
  l.retry();
  run(l, -1, 55);
  l.finish();
  assert.ok(l.net.open);
  assert.equal(l.path.length, 601);
  const first = l.path;
  assert.ok(l.record());
  assert.ok(!l.net.open);
  run(l, 1, 75);
  assert.deepEqual(l.actors[0], first[75]);
  assert.ok(l.net.open);
  l.retry();
  assert.equal(l.tracks.length, 1);
  for (let i = 0; i < 240; i++)
    l.advance({ dir: 1, dash: i === 73, jump: i === 96 });
  assert.equal(l.state, "won");
  const p = l.performance();
  while (p.state === "rolling") p.advance({ dir: 0 }, l.path);
  assert.equal(p.tick, l.tick);
  assert.equal(p.state, "won");
  l.undo();
  assert.equal(l.tracks.length, 0);
  assert.equal(l.tick, 0);
  assert.ok(!l.net.open);
});
test("a speed strip flings the ball forward and the speed runs on past its end", () => {
  // Room 3 has a strip from 412 to 529 on the way to its spring.
  const l = new Loop(levels[2]), speed = [];
  while (l.hero.x < 620) {
    l.advance({ dir: 1 });
    speed.push([l.hero.x, (l.hero.x - l.path[l.tick - 1].x) * 60]);
  }
  const at = (a, b) => speed.filter(([x]) => x > a && x <= b).map(([, v]) => v);
  assert.ok(Math.max(...at(355, 412)) < 270, "plain rolling");
  assert.ok(Math.max(...at(412, 529)) > 266 * 1.7, "on the strip");
  assert.ok(Math.min(...at(533, 590)) > 266 * 1.5, "just past the strip");
});
test("a speed strip carries a resting ball off its end and slows one rolling back", () => {
  const l = new Loop(levels[2]);
  while (l.hero.x < 440) l.advance({ dir: 1 });
  for (let i = 0; i < 90; i++) l.advance({ dir: 0 });
  assert.ok(l.hero.x > 529 && l.hero.x < 575, "came to rest past the end, at " + l.hero.x);
  const from = l.tick;
  while (l.hero.x > 412 && l.state === "rolling") l.advance({ dir: -1 });
  const ticks = l.tick - from;
  assert.ok(ticks > 35 && ticks < 70, "took " + ticks);
});
