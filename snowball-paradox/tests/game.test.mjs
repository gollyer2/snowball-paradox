import test from "node:test";
import assert from "node:assert/strict";
import { Loop } from "../src/loop.ts";
import { SwingInput } from "../src/swing.ts";
import { MAX } from "../src/world.ts";
import { measure } from "../styles/lettering.ts";
import { rooms, chapters } from "../src/campaign.ts";
import { Guide, board, crosses, meet, signScale } from "../src/guide.ts";
test("eight chapters of five rooms and a finale, each named once", () => {
  assert.deepEqual(chapters.map((c) => c.rooms.length), [5, 5, 5, 5, 5, 5, 5, 5, 1]);
  assert.equal(new Set(rooms.map((r) => r.name)).size, 41);
  assert.ok(chapters.slice(0, 8).every((c) => c.rooms[0][1] === 2), "every chapter opens with full help");
});
for (const room of rooms) test(room.name + ": solved, every line comes up and every step is recognised", () => {
  const guide = new Guide(room), l = new Loop(room.level), n = room.takes.length;
  assert.equal(room.lines.length, n); assert.ok(n - 1 <= MAX);
  for (const t of [room.goal, ...room.lines.flat().map((x) => x[0])]) assert.ok(measure(t, 23) < 1340, "too long: " + t);
  for (const [k, take] of room.takes.entries()) {
    assert.equal(guide.stage(l.tracks), k, "step " + (k + 1) + " is recognised");
    let line = 0; const seen = [];
    while (l.state === "rolling" && l.tick !== take.end) {
      const c = take.at(l.tick); l.advance(c);
      while (room.lines[k][line][1]?.(l, !!c.twin)) { line++; seen.push(l.tick); }
    }
    assert.ok(line >= room.lines[k].length - (room.parked && k === n - 1 ? 2 : 1), `step ${k + 1} stops at "${room.lines[k][line][0]}" after ${seen}`);
    for (let i = 1; i < seen.length; i++) assert.ok(seen[i] > seen[i - 1], `step ${k + 1} skips "${room.lines[k][i][0]}"`);
    const { signs } = guide.path(k), f = signScale(room); assert.ok(signs.length, "path has signs");
    for (const [i, s] of signs.entries()) {
      const b = board(s, f); assert.ok(b[0] >= 0 && b[2] <= 1280 * f && b[1] >= 48 * f && b[3] <= 640 * f, `step ${k + 1}: "${s.text}" is off the picture`);
      for (const o of signs.slice(i + 1)) assert.ok(!meet(b, board(o, f)) && !crosses(s, board(o, f)) && !crosses(o, b), `step ${k + 1}: "${s.text}" and "${o.text}" overlap`);
    }
    if (k < n - 1) { l.finish(); assert.ok(l.record()); }
  }
  assert.equal(l.state, "won");
});
