import test from "node:test";
import assert from "node:assert/strict";
import { CLASSES, ITEMS, MONSTERS } from "../data.mjs";
import { createRun, generateFloor } from "../engine.mjs";
import { PAINTERS } from "../art/sprites.mjs";
import { ITEM_ART } from "../art/items.mjs";

test("every hero, monster, boss, item and room feature has its own painting", () => {
  for (const name of Object.keys(CLASSES)) {
    assert.ok(PAINTERS[name], name);
    assert.ok(ITEM_ART[name], `${name} ability icon`);
  }
  for (const [name] of MONSTERS) assert.ok(PAINTERS[name], name);
  for (const id of Object.keys(ITEMS)) assert.ok(ITEM_ART[id], id);
  const bosses = new Set();
  for (const floor of [1, 4, 8, 10])
    for (let seed = 0; seed < 12; seed++) {
      const s = createRun("Fighter", `art-${seed}`);
      s.floor = floor;
      generateFloor(s);
      for (const e of s.enemies) {
        assert.ok(PAINTERS[e.sprite], e.sprite);
        if (e.boss) bosses.add(e.sprite);
      }
      for (const f of s.features) assert.ok(ITEM_ART[f.type], f.type);
    }
  assert.equal(bosses.size, 5);
});
