import test from "node:test";
import assert from "node:assert/strict";
import {
  act,
  affordable,
  choose,
  createRun,
  distance,
  generateFloor,
  leave,
  restore,
  sell,
  snapshot,
  stats,
  updateVisibility,
} from "../engine.mjs";
import {
  DIFFICULTIES,
  EVENTS,
  HEIGHT,
  ITEMS,
  LAYOUTS,
  priceOf,
  TRAPS,
  WIDTH,
  lootPool,
} from "../data.mjs";
import { ITEM_ART } from "../art/items.mjs";
import { stepToward } from "../input.mjs";

function floorRun(seed, floor, className = "Fighter", difficulty = "normal") {
  const s = createRun(className, String(seed), 0, difficulty);
  s.floor = floor;
  generateFloor(s);
  return s;
}
function arena(className = "Fighter") {
  const s = createRun(className, "floors");
  s.map = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));
  s.rooms[0] = { ...s.rooms[0], x: 1, y: 1, w: 6, h: 6 };
  Object.assign(s.player, { x: 15, y: 12, hp: 60, maxHp: 60 });
  s.enemies = [];
  s.items = [];
  s.features = [];
  s.stairs = { x: 28, y: 18 };
  return s;
}
function foe(s, x, y, extra = {}) {
  const e = {
    id: s.nextId++,
    name: "Target",
    kind: "melee",
    x,
    y,
    hp: 50,
    maxHp: 50,
    attack: 4,
    defense: 0,
    xp: 1,
    intent: null,
    ...extra,
  };
  s.enemies.push(e);
  return e;
}
const trap = (type, x, y) => ({ type, x, y, known: false, sprung: false });
function encounter(s, type, extra = {}) {
  s.features = [{ x: 15, y: 11, type, used: false, ...extra }];
  assert.ok(act(s, { type: "interact" }));
}
/** Tiles reachable from the camp, optionally treating some as blocked. */
function reach(s, blocked = []) {
  const seen = new Set([s.player.y * WIDTH + s.player.x]),
    closed = new Set(blocked.map((p) => p.y * WIDTH + p.x));
  for (const i of seen)
    for (const n of [i - 1, i + 1, i - WIDTH, i + WIDTH])
      if (s.map[Math.floor(n / WIDTH)]?.[n % WIDTH] === 0 && !closed.has(n))
        seen.add(n);
  return seen;
}

test("all layouts appear, never twice in a row, and saves of them load", () => {
  const seen = new Set();
  for (let seed = 0; seed < 40; seed++) {
    const s = createRun("Fighter", String(seed));
    for (let floor = 2; floor <= 10; floor++) {
      const before = s.layout;
      s.floor = floor;
      generateFloor(s);
      assert.notEqual(s.layout, before);
      seen.add(s.layout);
      assert.equal(snapshot(restore(snapshot(s))), snapshot(s));
    }
  }
  assert.deepEqual([...seen].sort(), Object.keys(LAYOUTS).sort());
});
test("known traps never cut off any part of a floor", () => {
  for (let seed = 0; seed < 150; seed++)
    for (const floor of [2, 6, 10]) {
      const s = floorRun(seed, floor);
      assert.ok(s.traps.length);
      assert.equal(reach(s, s.traps).size, reach(s).size - s.traps.length);
    }
});
test("vaults are sealed until the cracked wall is broken", () => {
  let found = 0;
  for (let seed = 0; seed < 60; seed++) {
    const s = floorRun(seed, 5);
    if (!s.secret) continue;
    found++;
    const open = reach(s),
      { room } = s.secret,
      spot = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]
        .map(([dx, dy]) => ({ x: s.secret.x + dx, y: s.secret.y + dy }))
        .find((p) => open.has(p.y * WIDTH + p.x));
    assert.ok(spot, "the crack borders open floor");
    assert.ok(!open.has(room.y * WIDTH + room.x));
    s.enemies = [];
    s.traps = [];
    Object.assign(s.player, spot);
    updateVisibility(s);
    assert.ok(s.secret.hinted);
    assert.ok(
      act(s, {
        type: "move",
        dx: s.secret.x - spot.x,
        dy: s.secret.y - spot.y,
      }),
    );
    assert.ok(reach(s).has(room.y * WIDTH + room.x));
    const hoard = s.features.find((f) => f.type === "hoard");
    Object.assign(s.player, { x: hoard.x, y: hoard.y });
    act(s, { type: "interact" });
    assert.ok(s.player.gold > 0);
    assert.equal(s.choice.type, "loot");
    assert.ok(restore(snapshot(s)));
  }
  assert.ok(found > 25);
});
test("traps are spotted before they can be reached, and tapped walks avoid them", () => {
  const s = arena();
  s.traps = [trap("spikes", 20, 12)];
  updateVisibility(s);
  assert.equal(s.traps[0].known, false);
  act(s, { type: "move", dx: 1, dy: 0 });
  assert.equal(s.traps[0].known, true);
  s.player.x = 19;
  updateVisibility(s);
  assert.notDeepEqual(stepToward(s, { x: 22, y: 12 }), [1, 0]);
  assert.deepEqual(stepToward(s, { x: 20, y: 12 }), [1, 0]);
});
test("each trap does its own harm, once", () => {
  for (const type of Object.keys(TRAPS)) {
    const s = arena();
    s.traps = [trap(type, 16, 12)];
    act(s, { type: "move", dx: 1, dy: 0 });
    assert.ok(s.traps[0].sprung);
    assert.ok(s.player.hp < 60, type);
    assert.equal(s.player.poison > 0, type === "gas");
    assert.equal(s.hazards.length > 0, type === "rune");
    Object.assign(s.player, { hp: 60, poison: 0 });
    s.hazards = [];
    act(s, { type: "wait" });
    assert.equal(s.player.hp, 60);
  }
});
test("walking monsters set off traps, flying ones do not", () => {
  for (const [sprite, hurt] of [
    ["Target", true],
    ["Bat", false],
  ]) {
    const s = arena(),
      e = foe(s, 18, 12, { sprite });
    s.traps = [trap("spikes", 17, 12)];
    act(s, { type: "wait" });
    assert.equal(e.x, 17);
    assert.equal(e.hp < 50, hurt, sprite);
  }
});
test("slain monsters drop gold; the merchant sells, buys and can be left", () => {
  const s = arena();
  foe(s, 16, 12, { hp: 1 });
  act(s, { type: "move", dx: 1, dy: 0 });
  assert.ok(s.player.gold > 0);
  s.player.gold = 50;
  s.player.inventory = ["spear", "potion"];
  encounter(s, "merchant", { stock: ["potion", "axe"] });
  assert.equal(s.choice.type, "shop");
  assert.equal(act(s, { type: "wait" }), false, "the dungeon waits");
  assert.ok(restore(snapshot(s)));
  assert.ok(choose(s, 1));
  assert.equal(s.player.gold, 50 - priceOf("axe"));
  assert.equal(choose(s, 0), false, "too poor");
  assert.equal(sell(s, 1), false, "vials are not bought back");
  assert.ok(sell(s, 0));
  assert.ok(choose(s, 0));
  assert.deepEqual(s.player.inventory, ["potion", "axe", "potion"]);
  assert.ok(leave(s));
  assert.equal(s.choice, null);
  assert.equal(s.features[0].used, false, "the stall stays open");
});
test("every item a merchant can stock has a price", () => {
  for (let floor = 1; floor <= 12; floor++)
    for (const id of lootPool(floor)) assert.ok(priceOf(id) > 0, id);
  for (const id of ["potion", "greater"]) assert.ok(priceOf(id) > 0);
});
test("events charge what they say and can be declined", () => {
  for (const type of Object.keys(EVENTS)) {
    const s = arena();
    encounter(s, type);
    assert.ok(restore(snapshot(s)), type);
    assert.ok(leave(s));
    assert.equal(s.features[0].used, false);
  }
  const s = arena(),
    before = stats(s);
  encounter(s, "altar");
  assert.equal(affordable(s, EVENTS.altar.options[1]), false);
  assert.equal(choose(s, 1), false);
  assert.ok(choose(s, 0));
  assert.equal(s.player.hp, 50);
  assert.equal(stats(s).attack, before.attack + 1);
  assert.ok(s.features[0].used);
  s.player.gold = 40;
  encounter(s, "altar");
  assert.ok(choose(s, 1));
  assert.equal(s.player.gold, 0);
  assert.equal(stats(s).defense, before.defense + 1);
});
test("captive, tome and fountain outcomes", () => {
  const a = arena();
  encounter(a, "captive");
  assert.ok(choose(a, 0));
  assert.equal(a.choice.type, "loot");
  assert.equal(a.enemies.length, 2);
  assert.ok(a.enemies.every((e) => distance(e, a.player) > 2));
  const b = arena();
  b.traps = [trap("gas", 25, 3)];
  encounter(b, "captive");
  assert.ok(choose(b, 1));
  assert.ok(b.explored.every(Boolean) && b.traps[0].known);
  assert.equal(b.player.inventory.length, 0);
  const c = arena();
  encounter(c, "tome");
  assert.ok(choose(c, 0));
  assert.equal(c.player.level, 2);
  assert.equal(c.player.maxHp, 60 - 8 + 4);
  assert.ok(restore(snapshot(c)));
  const results = new Set();
  for (let i = 0; i < 40; i++) {
    const d = arena("Mage");
    d.rng = i * 99991;
    d.player.hp = 20;
    encounter(d, "fountain");
    assert.ok(choose(d, 0));
    results.add(
      d.player.poison ? "poison" : d.player.maxHp > 60 ? "sturdy" : "healed",
    );
    assert.ok(restore(snapshot(d)));
  }
  assert.equal(results.size, 3);
});
test("difficulty changes monsters, vials and crowds", () => {
  const total = (id) => {
    let hp = 0,
      count = 0;
    for (let seed = 0; seed < 30; seed++) {
      const s = floorRun(seed, 6, "Fighter", id);
      assert.equal(restore(snapshot(s)).difficulty, id);
      count += s.enemies.length;
      hp += s.enemies.reduce((n, e) => n + e.maxHp, 0) / s.enemies.length;
    }
    return { hp, count };
  };
  const [easy, normal, hard] = Object.keys(DIFFICULTIES).map(total);
  assert.ok(easy.hp < normal.hp && normal.hp < hard.hp);
  assert.ok(easy.count === normal.count && normal.count < hard.count);
  assert.equal(createRun("Mage", "x", 0, "easy").player.inventory.length, 3);
  assert.throws(() => createRun("Mage", "x", 0, "constructor"));
});
test("saves from before this update still load; broken new fields do not", () => {
  const text = snapshot(floorRun("old", 6)),
    old = JSON.parse(text);
  old.features = old.features.filter((f) => f.type !== "merchant");
  for (const k of ["traps", "secret", "layout", "told", "difficulty"])
    delete old[k];
  delete old.player.gold;
  const loaded = restore(JSON.stringify(old));
  assert.ok(loaded);
  assert.equal(loaded.difficulty, "normal");
  assert.ok(act(loaded, { type: "wait" }));
  for (const change of [
    (s) => (s.player.gold = -1),
    (s) => (s.difficulty = "constructor"),
    (s) => (s.traps[0].type = "toString"),
    (s) => (s.secret = { x: 0, y: 0, room: { x: 0, y: 0, w: 99, h: 1 } }),
    (s) => (s.features.find((f) => f.type === "merchant").stock = ["nope"]),
    (s) => (s.choice = { type: "shop", options: ["glaive"] }),
  ]) {
    const bad = JSON.parse(text);
    change(bad);
    assert.equal(restore(JSON.stringify(bad)), null);
  }
});
test("everything placed on a floor is painted", () => {
  for (const id of [
    ...Object.keys(EVENTS),
    ...Object.keys(TRAPS).flatMap((t) => [t, `${t}Sprung`]),
    ...Object.keys(ITEMS),
    "merchant",
    "hoard",
    "crack",
    "coin",
  ])
    assert.ok(ITEM_ART[id], id);
});
test("tapping one of two neighbouring features uses that one", () => {
  const s = arena();
  s.features = [
    { x: 15, y: 11, type: "shrine", used: false },
    { x: 16, y: 12, type: "merchant", used: false, stock: ["potion"] },
  ];
  act(s, { type: "interact", x: 16, y: 12 });
  assert.equal(s.choice.type, "shop");
  assert.equal(s.features[0].used, false);
});
