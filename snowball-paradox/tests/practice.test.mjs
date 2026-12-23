import test from "node:test";
import assert from "node:assert/strict";
import { Practice, topics } from "../src/practice.ts";
import { levels } from "../src/levels.ts";
import { Loop } from "../src/loop.ts";
import { bindings, skillKeys, supports } from "../src/world.ts";
import { unavailable } from "../src/controls.ts";
import { defaults, restore, save } from "../src/save.ts";

for (const [i, lvl] of levels.entries())
  test(
    lvl.name + " • practice waits for the correct input and reaches the clock",
    () => {
      const practice = new Practice(i);
      const seen = new Set();
      for (let n = 0; n < 6000 && !practice.done; n++) {
        if (practice.waiting) {
          const step = practice.step;
          const t = practice.world.tick;
          assert.equal(t, step.start);
          assert.ok(step.why && step.title && practice.liveKeys);
          assert.ok(!seen.has(practice.number));
          seen.add(practice.number);
          const path = practice.preview();
          assert.equal(path.length === 0, step.record);
          assert.equal(practice.world.tick, t);
          for (const key of [
            "KeyA",
            "KeyD",
            "KeyQ",
            "Space",
            "KeyS",
            "KeyV",
            "KeyF",
            "KeyE",
            "ShiftLeft",
            "MouseLeft",
          ]) {
            if (key === step.code) continue;
            practice.act(key);
            practice.update(1, () => {});
            assert.equal(practice.world.tick, t);
            assert.equal(practice.step, step);
            assert.ok(practice.feedback);
          }
          if (skillKeys.has(step.code))
            assert.ok(supports(lvl, skillKeys.get(step.code)));
          const alternate = {
            MouseLeft: "KeyW",
            KeyQ: "KeyI",
            ShiftLeft: "ShiftRight",
            KeyD: "ArrowRight",
            KeyA: "ArrowLeft",
          };
          practice.act(alternate[step.code] ?? step.code);
          assert.equal(practice.feedback, "");
        }
        practice.update(1 / 60, () => {});
      }
      assert.ok(practice.done);
      assert.equal(seen.size, practice.total);
    },
  );
test("no gameplay input has two ability bindings in any chapter", () => {
  assert.equal(skillKeys.size, Object.keys(bindings).length + 3);
  assert.equal(skillKeys.get("MouseLeft"), "swing");
  assert.equal(skillKeys.get("KeyW"), "swing");
  assert.equal(skillKeys.get("KeyQ"), "flip");
  assert.equal(skillKeys.get("KeyI"), "flip");
  assert.equal(skillKeys.get("ShiftLeft"), "dash");
  assert.equal(skillKeys.get("ShiftRight"), "dash");
  assert.equal(skillKeys.get("KeyF"), "build");
  assert.equal(skillKeys.get("KeyS"), "twin");
  assert.equal(skillKeys.get("KeyV"), "vault");
  for (const k of [
    "KeyA",
    "KeyD",
    "Space",
    "KeyE",
    "KeyZ",
    "KeyR",
    "KeyN",
    "KeyH",
    "KeyT",
    "Backspace",
  ])
    assert.equal(skillKeys.has(k), false);
  for (const lvl of levels) {
    const l = new Loop(lvl);
    assert.ok(unavailable(l, "vault"));
    assert.ok(unavailable(l, "swing"));
    assert.equal(
      supports(lvl, "flip"),
      lvl.floors.some((f) => f.ceiling),
    );
    assert.equal(supports(lvl, "twin"), !!lvl.twin);
    assert.equal(supports(lvl, "build"), !!lvl.charges);
    l.advance({ dir: 1, dash: true });
    assert.ok(l.hero.dash > 0);
    l.retry();
    l.finish();
    assert.ok(l.record());
    assert.equal(unavailable(l, "vault"), "");
    l.advance({ dir: 0, vault: true });
    assert.ok(l.hero.vaulted);
  }
});
test("learning progress is saved separately from checkmarks and the campaign position", () => {
  const data = { ...defaults, started: true, current: 12, cleared: 27 };
  assert.ok(topics(12) & ~data.learned);
  data.learned |= topics(12);
  let raw;
  save(data, { setItem: (_, s) => (raw = s) });
  const loaded = restore({ getItem: () => raw }, levels.length);
  assert.equal(loaded.current, 12);
  assert.equal(loaded.cleared, 27);
  assert.equal(topics(12) & ~loaded.learned, 0);
  for (const i of [5, 13, 15, 20, 25]) assert.ok(topics(i) & ~loaded.learned);
  const migrated = restore(
    { getItem: () => JSON.stringify({ edition: 3, current: 12, cleared: 27 }) },
    levels.length,
  );
  assert.equal(migrated.current, 12);
  assert.equal(migrated.cleared, 27);
  assert.equal(migrated.learned, 0);
  assert.equal(migrated.lessons, true);
});
