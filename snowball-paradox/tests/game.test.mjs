import test from "node:test";
import assert from "node:assert/strict";
import { Loop } from "../src/loop.ts";
import { SwingInput } from "../src/swing.ts";
import { MAX } from "../src/world.ts";
import { measure } from "../styles/lettering.ts";
import { rooms, chapters } from "../src/campaign.ts";
import { homecoming } from "../src/scenes.ts";
import { bill, pick, quips, shows } from "../src/gags.ts";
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
test("every ending starts where every ball stood, faces the way it came and gets everyone home", () => {
  const heard = new Map(), twins = bill.slice(30, 35).concat("bonk", "stuck", "avalanche", "door", "giant", "after", "snowman", "password"); assert.equal(bill.length, rooms.length); assert.equal(new Set(bill).size, rooms.length, "a joke of its own for every room");
  for (const [index, room] of rooms.entries()) {
    const l = played(room), end = l.path[l.tick], n = room.takes.length - 1; let at = l.tick; while (at > 1 && Math.abs(l.path[at].x - l.path[at - 1].x) <= 0.2) at--; const face = Math.sign(l.path[at].x - l.path[at - 1].x); assert.equal(l.state, "won");
    // Its own joke with the echoes the room asks for, and every other joke that could be told with as many balls.
    assert.equal(pick(index, n), bill[index], room.name); const names = new Set([bill[index], ...(end.twin ? twins : bill.filter((_, i) => i < 30 || i > 34)).filter((k) => k === "giant" || shows[k].least <= n)]);
    if (bill[index] !== "giant") for (const [, , , text] of shows[bill[index]].play({ n, both: !!end.twin, a: end.twin ? 84 : 100, gap: 40 }).says) { if (text.length > 14) assert.ok(!heard.has(text) || heard.get(text) === index, "told twice: " + text); heard.set(text, index); }
    for (const name of names) {
      const act = homecoming(l, name), first = act.loop.path[0], say = (m) => room.name + ", " + name + ": " + m, home = { red: act.level.goal, blue: act.level.twin?.goal };
      const same = (a, b, g, d, m) => assert.ok(Math.hypot(a.x - d.x - (b.x - g.x), a.y - d.y - (b.y - g.y)) < 0.6, say(m));
      same(first, end, room.level.goal, home.red, "red"); assert.equal(!!first.twin, !!end.twin, say("blue is there when it was in the room"));
      if (end.twin) { same(first.twin, end.twin, room.level.twin.goal, home.blue, "blue"); assert.equal(Math.sign(home.blue.y - home.red.y), Math.sign(room.level.twin.goal.y - room.level.goal.y), say("the doors keep their order")); }
      assert.equal(first.face, face, say("faces the way it rolled"));
      const cues = []; let opened = -1, ticks = 0; while (!act.done && ticks < 600) { for (const c of act.step()) cues.push(c[0]); ticks++; if (act.loop.net.open && opened < 0) opened = ticks; }
      assert.ok(ticks > 120 && ticks < 540, say("lasts " + ticks)); assert.ok(opened > 25, say("the door opens at " + opened)); assert.equal(act.loop.net.open, false, say("shuts")); assert.ok(cues.includes("home"), say("a burst of light"));
      assert.ok(Math.abs(act.level.goal.x - home.red.x) < 0.5 && Math.abs(act.level.goal.y - home.red.y) < 0.5, say("the door is back in its place"));
      for (const track of [act.loop.path, ...act.loop.tracks]) { const f = track[act.loop.tick]; assert.ok(f.size < 0.01 && (!f.twin || f.twin.size < 0.01), say("everyone is home"));
        for (let t = 1; t < ticks; t++) for (const [a, b] of [[track[t], track[t - 1]], [track[t].twin, track[t - 1].twin]]) if (a && a.size > 0.01) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < (name === "giant" ? 38 : 26), say("no jump at " + t + " " + Math.hypot(a.x - b.x, a.y - b.y))); }
      if (shows[name]) for (const [from, to, who, text] of shows[name].play({ n, both: !!end.twin, a: 100, gap: 40 }).says) { assert.ok(to - from >= 24 && to - from >= Math.min(80, text.length * 3), say("time to read " + text)); assert.ok(who < n && measure(text, 34) < 700, say(text)); }
    }
  }
  assert.equal(quips.length, rooms.length); assert.equal(new Set(quips).size, rooms.length); for (const q of quips) assert.ok(measure(q, 30) < 1000, q);
});
test("the scarf turns over with the ball and never trails far", async () => {
  const { dress } = await import("../styles/kit.ts"); let below = 0, above = 0;
  for (const room of [rooms[15], rooms[16], rooms[0]]) { const l = played(room); for (let t = 60; t < l.tick; t++) { const f = l.path[t], steady = l.path.slice(t - 40, t + 1).every((q) => !!q.flipped === !!f.flipped), d = dress(l.path, t, 0); for (const p of d.tails.flat()) assert.ok(Math.hypot(p[0] - f.x, p[1] - f.y) < 54, room.name + " " + t); if (steady) { const y = d.tails[0].at(-1)[1] - f.y; assert.ok(f.flipped ? y < 0 : y > 0, room.name + " hangs wrong at " + t); f.flipped ? above++ : below++; } } }
  assert.ok(below > 50 && above > 30);
});
