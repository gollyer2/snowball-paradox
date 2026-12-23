import test from "node:test";
import assert from "node:assert/strict";
import { levels } from "../src/levels.ts";
import { Loop } from "../src/loop.ts";
import { SwingInput } from "../src/swing.ts";
import { routes, advance } from "./routes.mjs";

function setup(i, count) {
  const l = new Loop(levels[i]);
  for (const take of routes[i].slice(0, count)) {
    while (l.state === "rolling") advance(l, take);
    assert.ok(l.record());
  }
  return l;
}
test("a dotted halo cannot start a swing or the clock", () => {
  const l = new Loop(levels[12]);
  const s = new SwingInput();
  assert.equal(s.start(l), false);
  assert.equal(l.tick, 0);
  assert.deepEqual(s.input(l, 0, false), { dir: 0, swing: false });
});

test("one tap with no direction crosses Under the Arch from rest anywhere on the starting run", () => {
  const base = setup(12, 2);
  for (let roll = 0; roll <= 50; roll++) {
    const l = base.performance();
    const s = new SwingInput();
    for (let i = 0; i < roll; i++) l.advance({ dir: 1 });
    for (let i = 0; i < 12; i++) l.advance({ dir: 0 });
    assert.equal(l.hero.vx, 0);
    assert.ok(s.start(l));
    while (l.state === "rolling" && l.hero.ground !== 1)
      l.advance(s.input(l, 0, false));
    assert.ok(l.path.some((f) => f.rope));
    assert.equal(l.hero.ground, 1, "starting run " + roll);
    assert.ok(l.net.open);
    while (l.state === "rolling") l.advance(s.input(l, 1, false));
    assert.equal(l.state, "won");
  }
});

for (const i of [10, 11, 12, 13, 14, 18]) {
  test(
    levels[i].name + " • tap once per swing, no held mouse or run-up",
    () => {
      const l = setup(i, routes[i].length - 1);
      const s = new SwingInput();
      const direction = Math.sign(l.level.goal.x - l.hero.x);
      const used = new Set();
      assert.ok(s.start(l));
      while (l.state === "rolling") {
        if (l.hero.rope) used.add(l.hero.rope);
        if (l.net.anchors.length === 2 && l.tick === 43) assert.ok(s.start(l));
        const onBank = l.hero.ground > 0 && !l.hero.steps.length;
        const steer = onBank || (i === 18 && l.tick >= 119);
        l.advance({
          ...s.input(l, steer ? direction : 0, false),
          dash: i === 14 && l.tick === 78,
          build: i === 18 && l.tick === 105,
          jump: i === 18 && l.tick === 125,
        });
      }
      assert.equal(used.size, l.net.anchors.length);
      assert.equal(l.state, "won");
    },
  );
}

for (const i of [13, 14]) {
  test(
    levels[i].name + " • automatic first swing reaches the second halo",
    () => {
      const l = setup(i, 1);
      const s = new SwingInput();
      s.start(l);
      while (l.state === "rolling" && !l.net.socket(l.hero))
        l.advance({ ...s.input(l, 0, false), dash: i === 14 && l.tick === 78 });
      assert.ok(l.net.socket(l.hero));
      l.finish();
      assert.ok(l.record());
      assert.equal(l.net.anchors.length, 2);
    },
  );
}
