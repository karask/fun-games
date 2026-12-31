import test from "node:test";
import assert from "node:assert/strict";
import { createSaves } from "../saves.mjs";
import { createJourney, act, snapshot } from "../engine.mjs";
import { awake } from "./routes.mjs";
const memory = (data = {}) => ({
  data,
  getItem: (k) => data[k] ?? null,
  setItem: (k, v) => (data[k] = v),
  removeItem: (k) => delete data[k],
});
test("a journey saved before there were slots is still there", () => {
  const old = awake();
  act(old, { type: "take", target: "lantern" });
  const saves = createSaves(memory({ shattered_crown_run_v1: snapshot(old) }));
  assert.equal(saves.slot, 1);
  assert.ok(saves.run().inventory.includes("lantern"));
  assert.equal(saves.empty(), 2);
});
test("journeys are kept apart and survive a reload", () => {
  const store = memory();
  const saves = createSaves(store);
  for (const slot of [1, 2, 3]) {
    saves.select(slot);
    const s = createJourney();
    s.actions = slot * 10;
    saves.saveRun(s);
    saves.saveCheckpoint(slot === 2 ? s : null);
  }
  assert.equal(saves.empty(), null);
  const again = createSaves(store);
  assert.equal(again.slot, 3);
  assert.deepEqual([1, 2, 3].map((n) => again.run(n).actions), [10, 20, 30]);
  assert.ok(again.checkpoint(2) && !again.checkpoint(1));
  again.select(2);
  again.saveRun(null);
  assert.equal(createSaves(store).run(2), null);
  assert.equal(createSaves(store).run(1).actions, 10);
});
test("damaged saves are ignored and blocked storage still plays", () => {
  assert.equal(createSaves(memory({ shattered_crown_run_v1: "{bad" })).run(), null);
  for (const broken of [null, { getItem() { throw Error("no"); }, setItem() { throw Error("no"); }, removeItem() { throw Error("no"); } }]) {
    const saves = createSaves(broken);
    saves.saveRun(createJourney());
    assert.equal(saves.ok, false);
    assert.equal(saves.run().room, "ruined_village");
  }
});
