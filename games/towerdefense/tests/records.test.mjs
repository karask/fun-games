import assert from "node:assert/strict";
import test from "node:test";
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
const R = await import("../records.mjs");
const KEY = "kingdom_defense_progress_v2";

test("broken saves read as no progress", () => {
  for (const bad of ["{", "null", "7", '{"0":{"stars":9,"score":1}}', '{"0":{"stars":3,"score":"<b>"}}', '{"0":{"stars":-1,"score":4}}']) {
    store.clear();
    store.set(KEY, bad);
    assert.deepEqual(R.progressFor(0), { stars: 0, score: 0 });
  }
});
test("the best stars and score are both kept", () => {
  store.clear();
  R.bank(0, 2, 500);
  R.bank(0, 3, 400);
  R.bank(1, 1, 100);
  assert.deepEqual(R.progressFor(0), { stars: 3, score: 500 });
  assert.equal(R.campaignScore(), 600);
});
test("medals from the three-realm version carry over by name", () => {
  store.clear();
  store.set("kingdom_defense_progress_v1", '{"1":{"stars":2,"lives":16},"2":{"stars":3,"lives":20}}');
  assert.deepEqual([0, 1, 2, 5].map((i) => R.progressFor(i).stars), [0, 2, 0, 3]);
});
test("leaderboard names are cleaned and only five are kept", () => {
  store.clear();
  for (let i = 1; i <= 7; i++) R.saveScore("<a>b", i * 10);
  assert.equal(R.scores().length, 5);
  assert.deepEqual(R.scores()[0], { name: "AB", score: 70 });
  assert.equal(R.isTop(20), false);
  assert.equal(R.isTop(35), true);
});
