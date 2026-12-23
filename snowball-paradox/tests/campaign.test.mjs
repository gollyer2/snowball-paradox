import test from "node:test";
import assert from "node:assert/strict";
import { Loop } from "../src/loop.ts";
import { Circuit } from "../src/signals.ts";
import { levels } from "../src/levels.ts";
import { MAX, LIMIT, bindings } from "../src/world.ts";
import {
  MAIN,
  marked,
  defaults,
  restore,
  save,
  complete,
} from "../src/save.ts";
import { routes, input, advance } from "./routes.mjs";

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
          advance(l, route);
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
      if (level.floors.some((f) => f.kind === "lift"))
        assert.equal(l.path[201].y, 363);
      if (level.art === 8) assert.ok(copy.some(([t, k]) => k === "bloom"));
      if (level.floors.some((f) => f.kind === "tram")) {
        const t = l.net.departure + 60;
        assert.ok(l.path[t + 124].x - l.path[t].x >= 230);
        assert.ok(l.path[t + 124].y < l.path[t].y);
      }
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
    assert.equal(complete(s, i, levels.length), i === MAIN - 1);
    assert.equal(s.current, Math.min(i + 1, MAIN - 1));
    save(s, storage);
    assert.deepEqual(restore(storage, levels.length), s);
  }
  assert.equal(s.cleared, 2 ** levels.length - 1);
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

test("previous eight-level saves keep the correct puzzles and checkmarks", () => {
  const old = restore(
    {
      getItem: () =>
        JSON.stringify({
          ...defaults,
          cleared: 255,
          unlocked: 7,
          current: 4,
          started: true,
          slow: true,
        }),
    },
    levels.length,
  );
  assert.equal(levels[old.current].name, "The Three Bells");
  assert.equal(old.unlocked, 4);
  assert.ok(old.slow);
  assert.deepEqual(
    levels.filter((_, i) => marked(old, i)).map((l) => l.art),
    [1, 5, 2, 3, 4, 6, 8, 7],
  );
  let value = "";
  save(old, { setItem: (_, s) => (value = s) });
  assert.deepEqual(restore({ getItem: () => value }, levels.length), old);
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
            while (l.state === "rolling") advance(l, path);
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

test("six chapters, five levels apiece and two unnumbered archive puzzles", () => {
  assert.equal(levels.length, 32);
  for (const [chapter, skill] of [
    "dash",
    "flip",
    "swing",
    "build",
    "twin",
    "vault",
  ].entries()) {
    for (let offset = 0; offset < 5; offset++) {
      const i = chapter * 5 + offset;
      assert.equal(levels[i].skill, skill);
      assert.equal(marked(defaults, i), false);
    }
  }
  const s = restore(
    {
      getItem: () =>
        JSON.stringify({
          ...defaults,
          edition: 2,
          cleared: 4095,
          current: 10,
          unlocked: 11,
        }),
    },
    32,
  );
  assert.equal(s.current, 28);
  assert.deepEqual(
    levels.filter((_, i) => marked(s, i)).map((l) => l.art),
    [1, 5, 2, 9, 3, 4, 6, 11, 12, 8, 10, 7],
  );
  assert.equal(marked(s, 12), false);
});
test("resuming and solving out of order only marks the puzzle solved", () => {
  const state = { ...defaults, started: true, current: 24 };
  let raw;
  const store = {
    setItem: (_, value) => (raw = value),
    getItem: () => raw,
  };
  save(state, store);
  const resumed = restore(store, levels.length);
  assert.equal(resumed.current, 24);
  assert.equal(resumed.cleared, 0);
  complete(resumed, resumed.current, levels.length);
  save(resumed, store);
  const solved = restore(store, levels.length);
  assert.equal(solved.current, 25);
  assert.equal(solved.cleared, 2 ** 24);
});
test("new mechanics have a physical effect on every solution", () => {
  for (const [i, lvl] of levels.slice(0, 30).entries()) {
    const l = new Loop(lvl);
    for (const path of routes[i]) {
      while (l.state === "rolling") advance(l, path);
      if (!l.record()) break;
    }
    const frames = l.tracks.concat([l.path]).flat();
    const changed = frames.some(
      (f) =>
        ({
          dash: f.dash,
          flip: f.flipped,
          swing: f.rope,
          build: f.steps?.length,
          twin: f.twin?.parked,
          vault: f.vault,
        })[lvl.skill],
    );
    assert.ok(changed, lvl.name);
    const noSkills = new Loop(lvl);
    for (const path of routes[i]) {
      while (noSkills.state === "rolling") {
        const { dir, jump } = input(path, noSkills.tick);
        noSkills.advance({ dir, jump });
      }
      if (!noSkills.record()) break;
    }
    assert.notEqual(noSkills.state, "won", lvl.name);
  }
});

test("each puzzle route needs its past selves, including each construction and pivot", () => {
  for (const [i, takes] of routes.entries()) {
    assert.ok(takes.length >= 2 && takes.length <= MAX + 1, levels[i].name);
    for (let omit = 0; omit < takes.length - 1; omit++) {
      const l = new Loop(levels[i]);
      for (const [j, take] of takes.entries()) {
        if (j === omit) continue;
        while (l.state === "rolling") advance(l, take);
        if (!l.record()) break;
      }
      assert.notEqual(l.state, "won", levels[i].name + " echo " + omit);
    }
  }
});
test("rewind restores the world and plays a new branch from the chosen instant", () => {
  for (const [i, takes] of routes.entries()) {
    const l = new Loop(levels[i]);
    for (const take of takes.slice(0, -1)) {
      while (l.state === "rolling") advance(l, take);
      l.record();
    }
    const last = takes.at(-1);
    while (l.state === "rolling") advance(l, last);
    const original = l.path.slice();
    const cut = Math.floor(l.tick * 0.52);
    l.seek(cut);
    assert.deepEqual(l.path.at(-1), original[cut]);
    while (l.state === "rolling") advance(l, last);
    assert.deepEqual(l.path, original);
    assert.equal(l.state, "won");
    l.seek(0);
    l.advance({ dir: 0 });
    assert.equal(l.tick, 1);
    assert.equal(l.hero.x, l.path[0].x);
  }
});
test("a star needs two opposing gravities and stays lit for that loop only", () => {
  const circuit = new Circuit(levels[5]);
  const low = { x: 365, y: 497, ground: 0 };
  const high = { x: 365, y: 221, ground: 1, flipped: true };
  circuit.update(1, [low, low], []);
  circuit.update(2, [low, { ...high, ground: -1 }], []);
  assert.equal(circuit.open, false);
  circuit.update(3, [low, high], []);
  circuit.update(4, [], []);
  assert.equal(circuit.open, true);
  assert.equal(new Circuit(levels[5]).open, false);
});
test("undo removes a real shelf or a suspended pivot", () => {
  for (const i of [10, 15]) {
    const l = new Loop(levels[i]);
    while (l.state === "rolling") advance(l, routes[i][0]);
    assert.ok(l.record());
    if (i === 10) assert.equal(l.net.anchors.length, 1);
    else assert.ok(l.net.floors.at(-1).made);
    l.undo();
    assert.deepEqual(l.net, new Circuit(levels[i]));
  }
});

test("each ability keeps its own binding even as a secondary skill", () => {
  assert.equal(new Set(Object.values(bindings).map((b) => b.code)).size, 6);
  assert.equal(bindings.flip.code, "KeyQ");
  assert.equal(bindings.swing.code, "KeyE");
  assert.equal(bindings.dash.key, "Left click");
  const l = new Loop(levels[8]);
  l.advance({ dir: 1, vault: true });
  assert.equal(l.hero.dash, 0);
  assert.equal(l.hero.flipped, false);
  l.advance({ dir: 1, flip: true });
  assert.equal(l.hero.flipped, true);
  l.advance({ dir: 1, dash: true });
  assert.ok(l.hero.dash);
});
test("a bell recording leaves the previous ice checkpoint in place", () => {
  const l = new Loop(levels[17]);
  const starts = [];
  for (const take of routes[17].slice(0, 2)) {
    while (l.state === "rolling") advance(l, take);
    assert.ok(l.record());
    starts.push(l.hero.x);
  }
  assert.equal(starts[0], starts[1]);
  assert.notEqual(starts[0], l.level.spawn.x);
  l.undo();
  assert.equal(l.hero.x, starts[0]);
  l.undo();
  assert.equal(l.hero.x, l.level.spawn.x);
});
