import test from "node:test";
import assert from "node:assert/strict";
import {
  act,
  createRun,
  distance,
  restore,
  snapshot,
  stats,
  traitOf,
} from "../engine.mjs";
import { HEIGHT, ITEMS, MONSTERS, TRAITS, WIDTH } from "../data.mjs";

function arena(className = "Fighter") {
  const s = createRun(className, "traits");
  s.map = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));
  s.rooms[0] = { ...s.rooms[0], x: 1, y: 1, w: 6, h: 6 };
  Object.assign(s.player, { x: 15, y: 12, hp: 200, maxHp: 200 });
  s.enemies = [];
  s.items = [];
  s.features = [];
  s.stairs = { x: 28, y: 18 };
  return s;
}
function add(s, sprite, x, y, extra = {}) {
  const [name, kind, color] = MONSTERS.find((m) => m[0] === sprite);
  const e = {
    id: s.nextId++,
    name,
    sprite,
    kind,
    color,
    x,
    y,
    hp: 60,
    maxHp: 60,
    attack: 8,
    defense: 0,
    xp: 1,
    intent: null,
    ...extra,
  };
  s.enemies.push(e);
  return e;
}
const wait = (s) => act(s, { type: "wait" });
const hit = (s, dx = 1, dy = 0) => act(s, { type: "move", dx, dy });

test("every regular monster has exactly one ability", () => {
  assert.deepEqual(
    Object.keys(TRAITS).sort(),
    MONSTERS.map((m) => m[0]).sort(),
  );
});
test("Slime splits once, and slimelings do not split again", () => {
  const s = arena();
  add(s, "Slime", 16, 12, { hp: 1 });
  hit(s);
  assert.equal(s.enemies.length, 2);
  assert.ok(s.enemies.every((e) => e.small && traitOf(e) === null));
  for (const e of s.enemies) e.hp = 1;
  const target = s.enemies.find((e) => distance(e, s.player) === 1);
  hit(s, target.x - s.player.x, target.y - s.player.y);
  assert.equal(s.enemies.length, 1);
});
test("Rat bites and darts away", () => {
  const s = arena(),
    e = add(s, "Rat", 16, 12);
  wait(s);
  assert.ok(s.player.hp < 200);
  assert.equal(distance(e, s.player), 2);
});
test("Bat dodges one close attack but never a bolt", () => {
  const s = arena(),
    e = add(s, "Bat", 16, 12);
  hit(s);
  assert.equal(e.hp, 60);
  hit(s);
  assert.ok(e.hp < 60);
  const m = arena("Mage"),
    other = add(m, "Bat", 18, 12);
  act(m, { type: "ability", dx: 1, dy: 0 });
  assert.ok(other.hp < 60);
});
test("Goblin runs with a potion and drops it when slain", () => {
  const s = arena(),
    e = add(s, "Goblin", 16, 12);
  wait(s);
  assert.equal(e.loot, "potion");
  assert.ok(!s.player.inventory.some((id) => ITEMS[id].heal));
  wait(s);
  assert.ok(distance(e, s.player) > 1);
  Object.assign(e, { x: 16, y: 12, hp: 1, flee: 0 });
  hit(s);
  assert.ok(s.items.some((i) => i.item === "potion"));
});
test("Skeleton rises once unless its bones are struck", () => {
  const s = arena(),
    e = add(s, "Skeleton", 16, 12, { hp: 1 });
  hit(s);
  assert.equal(s.enemies.length, 1);
  wait(s);
  wait(s);
  assert.equal(e.hp, 30);
  e.hp = 1;
  hit(s);
  assert.equal(s.enemies.length, 0);
  const t = arena();
  add(t, "Skeleton", 16, 12, { hp: 1 });
  hit(t);
  hit(t);
  assert.equal(t.enemies.length, 0);
});
test("Zombie poison wears off, is cured by potions and never kills", () => {
  const s = arena();
  add(s, "Zombie", 16, 12);
  wait(s);
  wait(s);
  assert.equal(s.player.poison, 3);
  s.enemies = [];
  s.player.hp = 2;
  wait(s);
  wait(s);
  assert.equal(s.player.hp, 1);
  act(s, { type: "potion" });
  assert.equal(s.player.poison, 0);
});
test("Spider web costs one move but still allows attacks", () => {
  const s = arena();
  const e = add(s, "Spider", 16, 12);
  wait(s);
  wait(s);
  assert.equal(s.player.web, 1);
  hit(s);
  assert.ok(e.hp < 60);
  s.enemies = [];
  hit(s, 0, 1);
  assert.deepEqual([s.player.x, s.player.y, s.player.web], [15, 12, 0]);
  hit(s, 0, 1);
  assert.equal(s.player.y, 13);
});
test("Orc rages below half health and stops resting", () => {
  const s = arena(),
    e = add(s, "Orc", 16, 12, { hp: 31 });
  hit(s);
  assert.equal(e.rage, true);
  assert.equal(e.attack, 10);
  wait(s);
  assert.equal(e.recovery, 0);
});
test("Wolf marks a tile, then leaps beside it", () => {
  const s = arena(),
    e = add(s, "Wolf", 18, 12);
  wait(s);
  assert.deepEqual(e.intent.tiles, [{ x: 15, y: 12 }]);
  wait(s);
  assert.ok(s.player.hp < 200);
  assert.equal(distance(e, s.player), 1);
  const t = arena();
  add(t, "Wolf", 18, 12);
  wait(t);
  hit(t, 0, 1);
  assert.equal(t.player.hp, 200);
});
test("Ghost blinks on every other wound", () => {
  const s = arena(),
    e = add(s, "Ghost", 16, 12);
  hit(s);
  assert.ok(e.hp < 60);
  assert.ok(distance(e, s.player) > 1);
  Object.assign(e, { x: 16, y: 12, intent: null, recovery: 5 });
  hit(s);
  assert.equal(distance(e, s.player), 1);
});
test("Troll heals only on turns it was not hit", () => {
  const s = arena(),
    e = add(s, "Troll", 16, 12, { hp: 30, recovery: 9 });
  hit(s);
  const wounded = e.hp;
  assert.ok(wounded < 30);
  wait(s);
  assert.equal(e.hp, wounded + 3);
});
test("Ogre throws the hero back, and a guard holds the line", () => {
  const s = arena();
  add(s, "Ogre", 16, 12);
  wait(s);
  wait(s);
  assert.equal(s.player.x, 13);
  const g = arena();
  add(g, "Ogre", 16, 12);
  wait(g);
  act(g, { type: "ability" });
  assert.equal(g.player.x, 15);
});
test("Vampire heals from an unblocked bite", () => {
  const s = arena(),
    e = add(s, "Vampire", 16, 12, { hp: 20 });
  wait(s);
  assert.equal(e.hp, 25);
});
test("Demon and Dragon Whelp leave fire that burns out", () => {
  for (const sprite of ["Demon", "Dragon Whelp"]) {
    const s = arena();
    add(s, sprite, 16, 12);
    wait(s);
    hit(s, 0, 1);
    assert.equal(s.player.hp, 200, sprite);
    assert.ok(
      s.hazards.some((h) => h.x === 15 && h.y === 12),
      sprite,
    );
    s.enemies = [];
    hit(s, 0, -1);
    assert.equal(s.player.hp, 197, sprite);
    hit(s, 0, 1);
    wait(s);
    assert.equal(s.hazards.length, 0, sprite);
  }
});
test("Golem takes half damage until its guard is open", () => {
  const s = arena(),
    e = add(s, "Golem", 16, 12);
  hit(s);
  const hard = 60 - e.hp;
  Object.assign(e, { hp: 60, recovery: 3, intent: null });
  hit(s);
  assert.ok(60 - e.hp > hard);
});
test("Wraith weakens three attacks", () => {
  const s = arena(),
    before = stats(s).attack;
  add(s, "Wraith", 16, 12);
  wait(s);
  wait(s);
  assert.equal(stats(s).attack, before - 3);
  s.enemies = [];
  for (let i = 0; i < 3; i++) wait(s);
  assert.equal(stats(s).attack, before);
});
test("Minotaur charges a marked lane that can be sidestepped", () => {
  const s = arena(),
    e = add(s, "Minotaur", 20, 12);
  wait(s);
  assert.ok(e.intent.tiles.length >= 5);
  hit(s, 0, 1);
  assert.equal(s.player.hp, 200);
  assert.ok(e.x < 15);
  assert.equal(e.recovery, 3, "a missed charge leaves it dazed");
});
test("Giant boulders cover a cross and need a two-tile escape or a guard", () => {
  const s = arena(),
    e = add(s, "Giant", 19, 12);
  wait(s);
  assert.equal(e.intent.tiles.length, 5);
  wait(s);
  assert.ok(s.player.hp < 200);
  wait(s);
  wait(s);
  assert.equal(e.intent, null, "no immediate second throw");
});
test("Lich keeps at most two thralls and thralls have no ability", () => {
  const s = arena();
  s.player.hp = 1e6;
  add(s, "Lich", 19, 12);
  for (let i = 0; i < 60; i++) wait(s);
  const thralls = s.enemies.filter((e) => e.summoned);
  assert.equal(thralls.length, 2);
  assert.equal(traitOf(thralls[0]), null);
});
test("abilities are introduced once, and older saves still load", () => {
  const s = arena();
  add(s, "Troll", 18, 12);
  wait(s);
  wait(s);
  assert.deepEqual(s.met, ["Troll"]);
  const old = JSON.parse(snapshot(createRun("Rogue", "old-save")));
  delete old.met;
  delete old.hazards;
  for (const name of ["poison", "web", "weak"]) delete old.player[name];
  const loaded = restore(JSON.stringify(old));
  assert.ok(loaded);
  assert.ok(act(loaded, { type: "wait" }));
  old.hazards = [{ x: 0, y: 0, turns: 2 }];
  assert.equal(restore(JSON.stringify(old)), null);
});
test("saves taken mid-fight with every ability in play resume identically", () => {
  for (const [sprite] of MONSTERS) {
    const a = arena("Mage");
    a.player.hp = a.player.maxHp = 500;
    add(a, sprite, 17, 12);
    for (let i = 0; i < 12; i++) {
      const b = restore(snapshot(a));
      assert.ok(b, `${sprite} turn ${i}`);
      const action =
        i % 3 ? { type: "wait" } : { type: "ability", dx: 1, dy: 0 };
      act(a, action);
      act(b, action);
      assert.equal(snapshot(a), snapshot(b), sprite);
    }
  }
});
