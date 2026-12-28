import test from "node:test";
import assert from "node:assert/strict";
import { act, createRun, distance, updateVisibility } from "../engine.mjs";
import { WIDTH } from "../data.mjs";
import { calm, stepToward, toDirection } from "../input.mjs";

function walk(s, target, limit = 60) {
  let steps = 0;
  for (let d; (d = stepToward(s, target)) && steps < limit; steps++)
    assert.ok(
      act(s, { type: "move", dx: d[0], dy: d[1] }),
      "every step is legal",
    );
  return steps;
}
function quietRun(seed = "input") {
  const s = createRun("Fighter", seed);
  s.enemies = [];
  // A plain, fully seen room, whatever plan the seed drew.
  const { x, y, w, h } = s.rooms[0];
  for (let yy = y; yy < y + h; yy++) s.map[yy].fill(0, x, x + w);
  updateVisibility(s);
  return s;
}

test("swipes resolve to the dominant grid direction", () => {
  assert.deepEqual(toDirection(40, 12), [1, 0]);
  assert.deepEqual(toDirection(-9, -30), [0, -1]);
  assert.equal(toDirection(0, 0), null);
});
test("a tapped floor tile is reached by a shortest walk", () => {
  const s = quietRun(),
    room = s.rooms[0],
    target = { x: room.x, y: room.y };
  s.features = [];
  const expected = distance(s.player, target);
  assert.equal(walk(s, target), expected);
  assert.equal(distance(s.player, target), 0);
});
test("room features are approached, not walked over", () => {
  const s = quietRun(),
    camp = s.features.find((f) => f.type === "camp");
  walk(s, camp);
  assert.equal(distance(s.player, camp), 1);
});
test("unexplored tiles, walls and off-map taps never move the hero", () => {
  const s = quietRun();
  assert.equal(stepToward(s, s.stairs), null);
  assert.equal(stepToward(s, { x: 0, y: 0 }), null);
  assert.equal(stepToward(s, { x: -3, y: 50 }), null);
});
test("a walk routes around visible foes but does not betray hidden ones", () => {
  const s = quietRun(),
    { x, y } = s.player;
  s.features = [];
  s.explored.fill(true);
  const foe = {
    id: 99,
    x: x - 1,
    y,
    name: "Rat",
    kind: "melee",
    hp: 5,
    maxHp: 5,
  };
  s.enemies = [foe];
  updateVisibility(s);
  assert.equal(calm(s), false);
  assert.notDeepEqual(stepToward(s, { x: x - 2, y }), [-1, 0]);
  s.visible[y * WIDTH + x - 1] = false;
  assert.equal(calm(s), true);
  assert.deepEqual(stepToward(s, { x: x - 2, y }), [-1, 0]);
});
test("a walk goes around fire unless the fire itself is tapped", () => {
  const s = quietRun(),
    { x, y } = s.player;
  s.features = [];
  s.hazards = [{ x: x - 1, y, turns: 3 }];
  assert.notDeepEqual(stepToward(s, { x: x - 2, y }), [-1, 0]);
  assert.deepEqual(stepToward(s, { x: x - 1, y }), [-1, 0]);
});
