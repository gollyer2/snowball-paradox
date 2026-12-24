import test from "node:test";
import assert from "node:assert/strict";
import { rooms } from "../src/campaign.ts";
import { Loop } from "../src/loop.ts";
import { SwingInput, flight, inReach } from "../src/swing.ts";

const ring = rooms.find((r) => r.name === "Rope Ring"), edge = ring.level.floors[0].w;
/** Rolls to the edge and jumps, starting `wait` ticks late. Returns the loop in the air with the ring ahead. */
function jump(wait = 0) {
  const l = new Loop({ ...ring.level, blocks: [] });
  for (let i = 0; i < wait; i++) l.advance({ dir: 0 });
  while (l.hero.x < edge - 26) l.advance({ dir: 1 });
  l.advance({ dir: 1, jump: true });
  return l;
}
/** Keeps pressing on until `done` says so. */
function play(l, s, dir, tap, held, done) {
  for (let i = 0; i < 400 && l.state === "rolling" && !done(l); i++) l.advance({ dir, swing: s.input(l, tap(i), held(i)) });
}
const never = () => false, across = (f) => f.lands && f.line.at(-1)?.x > edge + 100;
test("one tap grabs the ring and holds on, the next tap lets go", () => {
  const l = jump(), s = new SwingInput();
  play(l, s, 0, (i) => i === 0, never, (l) => l.hero.rope);
  assert.ok(l.hero.rope, "a tap just after the jump is remembered until the ring is in reach");
  for (let i = 0; i < 90; i++) l.advance({ dir: 0, swing: s.input(l, false, false) });
  assert.ok(l.hero.rope, "it never lets go by itself");
  l.advance({ dir: 0, swing: s.input(l, true, false) });
  assert.ok(!l.hero.rope);
});
test("holding W hangs on and letting go of the key lets go of the rope", () => {
  const l = jump(), s = new SwingInput();
  play(l, s, 0, (i) => i === 0, () => true, (l) => l.hero.rope);
  for (let i = 0; i < 40; i++) l.advance({ dir: 0, swing: s.input(l, false, true) });
  assert.ok(l.hero.rope);
  l.advance({ dir: 0, swing: s.input(l, false, false) });
  assert.ok(!l.hero.rope);
});
test("Space lets go too, and a tap with no ring near does not stay on", () => {
  const l = jump(), s = new SwingInput();
  play(l, s, 0, (i) => i === 0, never, (l) => l.hero.rope);
  l.advance({ dir: 0, swing: s.input(l, false, false, true) });
  assert.ok(!l.hero.rope);
  const far = new Loop(ring.level), t = new SwingInput();
  assert.equal(inReach(far), undefined);
  t.input(far, true, false);
  for (let i = 0; i < 22; i++) t.input(far, false, false);
  assert.equal(t.input(far, false, false), false);
});
test("the dots tell the truth: the ball lands where they end", () => {
  let checked = 0;
  for (let hang = 4; hang < 90; hang += 6) {
    const l = jump(), s = new SwingInput();
    play(l, s, 1, (i) => i === 0, never, (l) => l.hero.rope);
    for (let i = 0; i < hang; i++) l.advance({ dir: 1, swing: s.input(l, false, false) });
    const said = flight(l, 1), before = l.path.length;
    l.advance({ dir: 1, swing: s.input(l, true, false) });
    while (l.state === "rolling" && l.hero.ground < 0 && l.path.length - before < 88) l.advance({ dir: 1 });
    assert.equal(l.hero.ground >= 0, said.lands, "after hanging " + hang);
    if (said.lands) { checked++; if (said.line.length) assert.ok(Math.abs(said.line.at(-1).x - l.hero.x) < 40); }
  }
  assert.ok(checked > 1, "some of them land");
});
test("grab when the ring is in reach, let go when the dots land: that crosses from any start", () => {
  for (let wait = 0; wait < 40; wait += 3) for (const late of [0, 4, 8]) {
    const l = jump(wait), s = new SwingInput(); let seen = 0;
    while (l.state === "rolling" && l.hero.ground !== 1) {
      const grab = !l.hero.rope && !l.hero.left && !!inReach(l), on = !!l.hero.rope && across(flight(l, 1));
      seen = on ? seen + 1 : 0;
      l.advance({ dir: 1, swing: s.input(l, grab || seen > late, false) });
    }
    assert.equal(l.hero.ground, 1, "start " + wait + ", " + late + " ticks late");
  }
});
test("every room with a rope lends exactly one swing for each ring there can be", () => {
  for (const r of rooms.filter((r) => r.level.only.swing)) {
    const rings = new Set([...(r.level.sockets ?? []), ...(r.level.anchors ?? [])].map((a) => a.x + "," + a.y));
    assert.equal(r.level.only.swing, rings.size, r.name);
  }
});
