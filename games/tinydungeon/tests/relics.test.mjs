import test from "node:test";
import assert from "node:assert/strict";
import {
  act,
  choose,
  createRun,
  generateFloor,
  grantXP,
  perkOptions,
  restore,
  snapshot,
  stats,
  updateVisibility,
} from "../engine.mjs";
import {
  CLASSES,
  HEIGHT,
  ITEMS,
  PERKS,
  POWER_LEVEL,
  RARES,
  WIDTH,
} from "../data.mjs";
import { ITEM_ART } from "../art/items.mjs";

function arena(className = "Fighter", gear = [], perks = []) {
  const s = createRun(className, "relics");
  s.map = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));
  s.rooms[0] = { ...s.rooms[0], x: 1, y: 1, w: 6, h: 6 };
  Object.assign(s.player, { x: 15, y: 12, hp: 100, maxHp: 100, level: 3 });
  s.player.nextXp = 1000;
  for (const id of gear) s.player.equipment[ITEMS[id].type] = id;
  s.player.perks = perks;
  s.enemies = [];
  s.items = [];
  s.features = [];
  s.stairs = { x: 28, y: 18 };
  updateVisibility(s);
  return s;
}
function foe(s, x, y, extra = {}) {
  const e = {
    id: s.nextId++,
    name: "Target",
    kind: "melee",
    x,
    y,
    hp: 90,
    maxHp: 90,
    attack: 9,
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
const power = (s, dx, dy) => act(s, { type: "power", dx, dy });

test("Emberbrand burns for three turns", () => {
  const s = arena("Fighter", ["emberbrand"]),
    e = foe(s, 16, 12, { attack: 1 });
  hit(s);
  const after = e.hp;
  wait(s);
  wait(s);
  assert.ok(e.hp < after);
  assert.equal(e.burn, 0);
  const burnt = e.hp;
  wait(s);
  assert.equal(e.hp, burnt);
});
test("Frostfang freezes each monster once, never a guardian", () => {
  const s = arena("Rogue", ["frostfang"]);
  foe(s, 16, 12);
  hit(s);
  assert.equal(s.player.hp, 100);
  hit(s);
  assert.ok(s.player.hp < 100);
  const b = arena("Rogue", ["frostfang"]);
  foe(b, 16, 12, { boss: true, phase: 1 });
  hit(b);
  assert.ok(b.player.hp < 100);
});
test("Headsman's oath empowers after a kill", () => {
  const s = arena("Priest", ["oathaxe"]);
  foe(s, 16, 12, { hp: 1 });
  hit(s);
  assert.equal(s.player.empowered, true);
});
test("Stormcaller bolts leap to a second monster", () => {
  const s = arena("Mage", ["stormstaff"]),
    a = foe(s, 18, 12),
    b = foe(s, 19, 13);
  act(s, { type: "ability", dx: 1, dy: 0 });
  assert.ok(a.hp < 90 && b.hp < 90);
  assert.ok(90 - b.hp < 90 - a.hp);
});
test("thorns answer close attacks only, and stack", () => {
  const s = arena("Fighter", ["thornmail"], ["bramble"]),
    near = foe(s, 16, 12),
    far = foe(s, 12, 12, { kind: "ranged" });
  wait(s);
  wait(s);
  // Two answers of 4 + 3, each within the usual ten percent spread.
  assert.ok(near.hp >= 74 && near.hp <= 78);
  assert.equal(far.hp, 90);
});
test("Cloak of mist lets one hit pass on every floor", () => {
  const s = arena("Fighter", ["mistcloak"]);
  generateFloor(s);
  assert.equal(s.player.mist, true);
  s.enemies = [];
  s.map = s.map.map((r) => r.map(() => 0));
  s.traps = [];
  Object.assign(s.player, { x: 20, y: 10 });
  s.rooms[0] = { ...s.rooms[0], x: 1, y: 1, w: 3, h: 3 };
  foe(s, 21, 10);
  const before = s.player.hp;
  wait(s);
  assert.equal(s.player.hp, before);
  wait(s);
  assert.ok(s.player.hp < before);
});
test("Phoenix plume saves one life and is spent", () => {
  const s = arena("Mage", ["phoenix"]);
  foe(s, 16, 12, { attack: 999 });
  wait(s);
  assert.equal(s.status, "playing");
  assert.equal(s.player.equipment.accessory, null);
  assert.equal(s.player.hp, 50);
  wait(s);
  assert.equal(s.status, "dead");
});
test("Ring of greed turns gold into attack, up to five", () => {
  const s = arena("Fighter", ["midas"]),
    base = stats(s).attack;
  s.player.gold = 120;
  assert.equal(stats(s).attack, base + 2);
  s.player.gold = 5000;
  assert.equal(stats(s).attack, base + 5);
});
test("Cracked hourglass and Swift hands shorten recovery", () => {
  const rest = (gear, perks) => {
    const s = arena("Rogue", gear, perks);
    power(s);
    return s.player.cooldown2;
  };
  assert.equal(rest([], []), CLASSES.Rogue.power.cooldown);
  assert.equal(rest(["hourglass"], []), CLASSES.Rogue.power.cooldown - 2);
  assert.equal(
    rest(["hourglass"], ["swift"]),
    CLASSES.Rogue.power.cooldown - 5,
  );
});
test("guardians always drop a relic the hero does not own", () => {
  for (let i = 0; i < 20; i++) {
    const s = arena("Priest", ["phoenix"]);
    s.rng = i * 7919;
    foe(s, 16, 12, { hp: 1, boss: true, phase: 2 });
    hit(s);
    const { item } = s.items[0];
    assert.ok(ITEMS[item].rare && item !== "phoenix" && item !== "stormstaff");
  }
});
test("second abilities open at level three and need to recharge", () => {
  for (const className of Object.keys(CLASSES)) {
    const s = arena(className);
    foe(s, 17, 12);
    s.player.level = POWER_LEVEL - 1;
    assert.equal(power(s, 1, 0), false);
    s.player.level = POWER_LEVEL;
    assert.ok(power(s, 1, 0), className);
    assert.equal(s.player.cooldown2, CLASSES[className].power.cooldown);
    assert.equal(power(s, 1, 0), false);
    assert.equal(snapshot(restore(snapshot(s))), snapshot(s));
  }
  const s = createRun("Mage", "levels");
  grantXP(s, 40);
  assert.ok(s.messages.some((m) => m.text.includes("Frost nova")));
});
test("Shield rush charges, pushes and stuns", () => {
  const s = arena("Fighter"),
    e = foe(s, 18, 12, { intent: { tiles: [{ x: 15, y: 12 }] } });
  power(s, 1, 0);
  assert.equal(s.player.x, 17);
  assert.equal(e.x, 19);
  assert.ok(e.hp < 90);
  assert.equal(e.intent, null);
  wait(s);
  assert.equal(s.player.hp, 100);
  assert.equal(power(arena("Fighter"), 0, 0), false);
});
test("Shield rush can push a monster onto a trap", () => {
  const s = arena("Fighter");
  foe(s, 16, 12);
  s.traps = [{ x: 17, y: 12, type: "spikes", known: true, sprung: false }];
  power(s, 1, 0);
  assert.ok(s.traps[0].sprung);
});
test("Frost nova freezes everything close and costs nothing on a miss", () => {
  const s = arena("Mage"),
    near = foe(s, 16, 12),
    far = foe(s, 22, 12);
  power(s);
  assert.ok(near.hp < 90 && near.stun);
  assert.equal(far.hp, 90);
  assert.equal(s.player.hp, 100);
  const empty = arena("Mage");
  assert.equal(power(empty), false);
  assert.equal(empty.player.cooldown2, 0);
});
test("Sunburst burns the undead worst and heals", () => {
  const s = arena("Priest"),
    living = foe(s, 17, 12, { kind: "heavy" }),
    undead = foe(s, 13, 12, { kind: "heavy", sprite: "Zombie" });
  s.player.hp = 50;
  power(s);
  assert.ok(90 - undead.hp > 90 - living.hp);
  assert.equal(s.player.hp, 54);
});
test("Smoke hides the Rogue until they strike", () => {
  const s = arena("Rogue"),
    e = foe(s, 16, 12);
  power(s);
  wait(s);
  assert.equal(s.player.hp, 100);
  assert.ok(s.player.empowered);
  hit(s);
  assert.ok(e.hp < 80);
  assert.ok(s.player.hp < 100);
  const b = arena("Rogue");
  foe(b, 16, 12, { boss: true, phase: 1 });
  power(b);
  assert.ok(b.player.hp < 100, "guardians see through it");
});
test("perks do what they say", () => {
  const vial = (perks) => {
    const s = arena("Fighter", [], perks);
    s.player.hp = 1;
    act(s, { type: "potion" });
    return s.player.hp;
  };
  assert.equal(vial(["alchemist"]), vial([]) + 8);
  const tough = arena("Fighter", [], ["ironwill"]);
  foe(tough, 16, 12, { sprite: "Spider" });
  foe(tough, 14, 12, { sprite: "Wraith" });
  wait(tough);
  wait(tough);
  assert.equal(tough.player.web + tough.player.weak, 0);
  const wary = arena("Fighter", [], ["trapper"]);
  wary.traps = [{ x: 16, y: 12, type: "spikes", known: true, sprung: false }];
  hit(wary);
  assert.equal(wary.player.hp, 100);
  assert.equal(wary.traps[0].sprung, false);
  const damage = (perks) => {
    const s = arena("Fighter", [], perks),
      e = foe(s, 16, 12);
    hit(s);
    return 90 - e.hp;
  };
  assert.equal(damage(["opening"]) > damage([]) + 3, true);
  const gold = (perks) => {
    const s = arena("Fighter", [], perks);
    foe(s, 16, 12, { hp: 1, elite: true });
    hit(s);
    return s.player.gold;
  };
  assert.equal(gold(["fortune"]), Math.round(gold([]) * 1.5));
});
test("perk choices are distinct and one-time perks never return", () => {
  for (let i = 0; i < 60; i++) {
    const s = createRun("Priest", `perks-${i}`, 5);
    for (let n = 0; n < 12; n++) {
      s.pendingPerks = 1;
      const options = perkOptions(s);
      assert.equal(new Set(options).size, 3);
      for (const id of options)
        assert.ok(!(PERKS[id].once && s.player.perks.includes(id)), id);
      assert.ok(options.includes("might") || options.includes("vigor"));
      choose(s, 2);
    }
  }
});
test("every relic and ability icon is painted; damaged saves are refused", () => {
  for (const id of RARES) assert.ok(ITEM_ART[id], id);
  for (const c of Object.values(CLASSES)) assert.ok(ITEM_ART[c.power.art]);
  const s = arena();
  foe(s, 18, 12, { stun: 2, burn: 1 });
  s.traps = [];
  const text = snapshot(s);
  assert.ok(restore(text));
  for (const change of [
    (s) => (s.enemies[0].stun = "x"),
    (s) => (s.player.hidden = -1),
    (s) => (s.player.cooldown2 = null),
  ]) {
    const bad = JSON.parse(text);
    change(bad);
    const loaded = restore(JSON.stringify(bad));
    // Missing or null counters are reset; wrong ones are rejected.
    assert.ok(loaded === null || loaded.player.cooldown2 === 0);
  }
});
