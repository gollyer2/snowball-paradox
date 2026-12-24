import test from "node:test";
import assert from "node:assert/strict";
import { Loop } from "../src/loop.ts";
import { SwingInput } from "../src/swing.ts";
import { MAX } from "../src/world.ts";
import { measure } from "../styles/lettering.ts";
import { rooms, chapters } from "../src/campaign.ts";
import { homecoming } from "../src/scenes.ts";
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
/** Plays a room to its end as shown. */
const played = (room) => { const l = new Loop(room.level); l.tracks = new Guide(room).tracks.slice(); l.reset(); const take = room.takes.at(-1); while (l.state === "rolling") l.advance(take.at(l.tick)); return l; };
test("the way home starts where every ball stood, faces the way it came and ends with the door shut", () => {
  for (const room of rooms) {
    const l = played(room), act = homecoming(l), first = act.loop.path[0], end = l.path[l.tick], say = (m) => room.name + ": " + m; assert.equal(l.state, "won");
    const same = (a, b, g, d, m) => assert.ok(Math.hypot(a.x - d.x - (b.x - g.x), a.y - d.y - (b.y - g.y)) < 0.6, say(m));
    same(first, end, room.level.goal, act.level.goal, "red"); assert.equal(!!first.twin, !!end.twin, say("blue is there when it was in the room"));
    if (end.twin) { same(first.twin, end.twin, room.level.twin.goal, act.level.twin.goal, "blue"); assert.equal(Math.sign(act.level.twin.goal.y - act.level.goal.y), Math.sign(room.level.twin.goal.y - room.level.goal.y), say("the doors keep their order")); }
    let i = l.tick; while (i > 1 && Math.abs(l.path[i].x - l.path[i - 1].x) <= 0.2) i--; assert.equal(first.face, Math.sign(l.path[i].x - l.path[i - 1].x), say("faces the way it rolled"));
    const cues = []; let opened = -1, ticks = 0; while (!act.done && ticks < 400) { for (const c of act.step()) cues.push(c[0]); ticks++; if (act.loop.net.open && opened < 0) opened = ticks; }
    assert.ok(ticks > 120 && ticks < 260, say("lasts " + ticks)); assert.ok(opened > 40, say("the door opens on the fall")); assert.equal(act.loop.net.open, false, say("shuts"));
    assert.equal(cues.filter((c) => c === "join").length, room.takes.length - 1, say("each echo joins")); const last = act.loop.path[act.loop.tick]; assert.ok(last.size < 0.01 && (!last.twin || last.twin.size < 0.01), say("everyone is home"));
    for (let t = 1; t < ticks; t++) for (const [a, b] of [[act.loop.path[t], act.loop.path[t - 1]], [act.loop.path[t].twin, act.loop.path[t - 1].twin]]) if (a && a.size > 0.01) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 24, say("no jump at " + t));
  }
});
test("the scarf turns over with the ball and never trails far", async () => {
  const { dress } = await import("../styles/kit.ts"); let below = 0, above = 0;
  for (const room of [rooms[15], rooms[16], rooms[0]]) { const l = played(room); for (let t = 60; t < l.tick; t++) { const f = l.path[t], steady = l.path.slice(t - 40, t + 1).every((q) => !!q.flipped === !!f.flipped), d = dress(l.path, t, 0); for (const p of d.tails.flat()) assert.ok(Math.hypot(p[0] - f.x, p[1] - f.y) < 54, room.name + " " + t); if (steady) { const y = d.tails[0].at(-1)[1] - f.y; assert.ok(f.flipped ? y < 0 : y > 0, room.name + " hangs wrong at " + t); f.flipped ? above++ : below++; } } }
  assert.ok(below > 50 && above > 30);
});
