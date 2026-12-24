import test from "node:test";
import assert from "node:assert/strict";
import { fresh, restore, keep } from "../src/store.ts";
test("progress and settings survive storage, and a broken save starts afresh", () => {
  const db = new Map(), store = { getItem: (k) => db.get(k) ?? null, setItem: (k, v) => db.set(k, v) };
  const s = { ...fresh(), done: { Chain: 2, "First Roll": 0 }, at: 4, look: "ski-poster", music: false, met: ["plate"] };
  keep(s, store); assert.deepEqual(restore(41, store), s);
  for (const bad of ["{broken", "null", "[]", '{"at":99,"done":{"Chain":-1,"x":"y"},"look":7,"sound":"loud","met":[3]}']) assert.deepEqual(restore(41, { getItem: () => bad }), fresh());
  assert.doesNotThrow(() => keep(s, { setItem() { throw Error("full"); } }));
});
