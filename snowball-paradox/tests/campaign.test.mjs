import test from "node:test";
import assert from "node:assert/strict";
import { Loop } from "../src/loop.ts";
import { Circuit } from "../src/signals.ts";
import { levels } from "../src/levels.ts";
import { MAX, LIMIT } from "../src/world.ts";
import { defaults, restore, save, complete } from "../src/save.ts";
import { routes, input } from "./routes.mjs";

for (const [i, level] of levels.entries())
  test(
    level.name + " • real input, sensor contacts and identical replay",
    () => {
      const l = new Loop(level),
        paths = routes[i];
      let solutionEvents = [];
      for (const [j, route] of paths.entries()) {
        solutionEvents = [];
        while (l.state === "rolling") {
          l.advance(input(route, l.tick));
          for (const e of l.events)
            if (["trip", "bloom", "gate", "win"].includes(e.kind))
              solutionEvents.push([l.tick, e.kind, e.id]);
        }
        if (j < paths.length - 1) {
          assert.equal(l.state, "end");
          assert.equal(l.tick, LIMIT);
          assert.ok(l.record());
        }
      }
      assert.equal(l.state, "won");
      const repeat = l.performance(),
        copy = [];
      while (repeat.state === "rolling") {
        repeat.advance({ dir: -1 }, l.path);
        for (const e of repeat.events)
          if (["trip", "bloom", "gate", "win"].includes(e.kind))
            copy.push([repeat.tick, e.kind, e.id]);
      }
      assert.equal(repeat.state, "won");
      assert.equal(repeat.tick, l.tick);
      assert.deepEqual(solutionEvents, copy);
      assert.equal(
        l.net.seen.filter((t) => t > 0).length,
        level.sensors.length,
      );
      if (i === 5) assert.equal(l.path[201].y, 304);
      if (i === 7) assert.ok(copy.some(([t, k]) => k === "bloom"));
      l.clear();
      assert.deepEqual(l, new Loop(level));
    },
  );
test("paired cogs have a hard window and their gate closes on schedule", () => {
  const l = new Circuit(levels[1]),
    a = { x: 173, y: 421, ground: 1 },
    b = { x: 822, y: 421, ground: 2 };
  l.update(1, [a], []);
  l.update(92, [b], []);
  assert.ok(!l.open);
  l.update(93, [a], []);
  assert.ok(l.open);
  l.update(332, [], []);
  assert.ok(l.open);
  l.update(333, [], []);
  assert.ok(!l.open);
});
test("a seventh recording never silently discards an earlier echo", () => {
  const l = new Loop(levels[0]);
  for (let i = 0; i < MAX; i++) {
    l.finish();
    assert.ok(l.record());
  }
  const first = l.tracks[0];
  l.finish();
  assert.equal(l.record(), false);
  assert.equal(l.tracks[0], first);
  l.undo();
  assert.equal(l.tracks.length, MAX - 1);
});
test("progress survives storage, handles bad input and stops at the ending", () => {
  const s = { ...defaults, slow: true, started: true };
  const db = new Map(),
    storage = { getItem: (k) => db.get(k), setItem: (k, v) => db.set(k, v) };
  for (let i = 0; i < levels.length; i++) {
    assert.equal(complete(s, i, levels.length), i === levels.length - 1);
    assert.equal(s.current, Math.min(i + 1, levels.length - 1));
    save(s, storage);
    assert.deepEqual(restore(storage, levels.length), s);
  }
  assert.equal(s.cleared, 255);
  assert.deepEqual(restore({ getItem: () => "{broken" }, 8), defaults);
  assert.equal(
    save(s, {
      setItem: () => {
        throw Error();
      },
    }),
    false,
  );
  assert.equal(
    restore({ getItem: () => '{"current":19,"unlocked":11}' }, 8).current,
    0,
  );
});

test("changing any one post-start input by five ticks still produces a solution", () => {
  let attempts = 0;
  for (const [i, takes] of routes.entries()) {
    for (let j = 0; j < takes.length; j++) {
      for (let k = 1; k < takes[j].length; k++) {
        for (const delta of [-5, 5]) {
          const paths = structuredClone(takes);
          paths[j][k][0] += delta;
          const l = new Loop(levels[i]);
          for (const path of paths) {
            while (l.state === "rolling") l.advance(input(path, l.tick));
            if (!l.record()) break;
          }
          attempts++;
          assert.equal(
            l.state,
            "won",
            levels[i].name + " take " + j + " input " + k + " delta " + delta,
          );
        }
      }
    }
  }
  console.log(attempts, "timing variations cleared");
});
