import test from "node:test";
import assert from "node:assert/strict";
import { Loop } from "../src/loop.ts";
import { sampler, demo, inputAt } from "../styles/level.ts";
test("the style room uses every rule and the demonstration wins it", () => {
  const l = new Loop(sampler), abilities = new Set(), trips = new Set(), kinds = new Set();
  for (const [i, take] of demo.entries()) {
    while (l.state === "rolling") {
      if (l.tick === take.end) { l.finish(); break; }
      l.advance(inputAt(take, l.tick));
      for (const e of l.events) {
        kinds.add(e.kind);
        if (e.kind === "ability") abilities.add(e.id);
        if (e.kind === "trip") trips.add(e.id);
      }
    }
    if (i < demo.length - 1) { assert.equal(l.state, "end", "take " + (i + 1)); l.record(); }
  }
  assert.equal(l.state, "won");
  assert.deepEqual([...abilities].sort(), [0, 1, 2, 3, 5]);
  assert.equal(trips.size, sampler.sensors.length);
  assert.ok(l.hero.steps.length === 1 && l.hero.vaulted === false);
  assert.ok(kinds.has("launch") && kinds.has("break") && kinds.has("gate"));
});
