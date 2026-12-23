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
    l.advance({ dir: 1, skill: i === 73, jump: i === 96 });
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
