import assert from "node:assert/strict";
import test from "node:test";
import { ENEMIES, SPELLS, TILE, TOWERS, TOWER_ORDER } from "../data.mjs";
import * as E from "../engine.mjs";
import { COLS, REALMS, ROWS, buildRealm } from "../realms.mjs";
import { BOTS, play, seeded } from "../review/balance.mjs";

const battle = (realm = 0) => {
  const s = E.createBattle(realm, "normal", seeded(1));
  s.gold = 1e5;
  return s;
};
const run = (s, seconds) => {
  for (let t = 0; t < seconds; t += E.STEP) E.update(s, E.STEP);
};
/** Put an enemy on the first road next to a tower's tile. */
const beside = (s, type, col = 3, row = 3) => {
  const e = E.spawn(s, type, 0), c = E.centre(col, row);
  Object.assign(e, { x: c.x, y: c.y - TILE });
  return e;
};
const shot = (s, type, over = {}) => ({ st: { damage: 20, ...over }, tower: { type, kills: 0, path: null, tier: 0 } });
/** Land one hit of the given kind on an enemy, through a real shot. */
const land = (s, e, type, over) => {
  const { st, tower } = shot(s, type, over);
  E.update(s, 1e-6); // Settles the enemy onto its road.
  s.shots.push({ x: e.x, y: e.y, sx: e.x, sy: e.y, tx: e.x, ty: e.y, target: e, tower, st, type, path: null, travelled: 0 });
  E.update(s, 1e-6);
};

test("every realm is well formed", () => {
  REALMS.forEach((def, i) => {
    const r = buildRealm(i);
    assert.ok(r.tiles.flat().filter((t) => t === null).length >= 35, `${def.name} has room for towers`);
    for (const road of def.roads) {
      for (let k = 1; k < road.length; k++) assert.ok(road[k][0] === road[k - 1][0] || road[k][1] === road[k - 1][1], `${def.name} has a slanted road`);
      assert.deepEqual(road.at(-1), def.roads[0].at(-1), "all roads end at the castle");
    }
    for (const wave of def.waves) for (const [type, count, gap, , road = 0] of wave) {
      assert.ok(ENEMIES[type], type);
      assert.ok(count > 0 && gap > 0 && def.roads[road]);
    }
    assert.ok(def.waves.at(-1).some(([t]) => ENEMIES[t].boss), `${def.name} ends with a boss`);
    // Scenery must not land on the road, or the map differs from its drawing.
    for (const item of def.decor.split(" ")) {
      const [kind, at] = item.split("@"), [x, y] = at.split(",").map(Number);
      assert.ok(r.decor.some((d) => d.kind === kind && d.x === x && d.y === y), `${def.name}: ${item} is covered up`);
    }
  });
});
test("roads can be walked from end to end without jumps", () => {
  for (let i = 0; i < REALMS.length; i++) for (const road of buildRealm(i).roads) {
    let last = road.at(0);
    for (let d = 2; d <= road.length; d += 2) {
      const p = road.at(d);
      assert.ok(Math.hypot(p.x - last.x, p.y - last.y) < 2.01);
      last = p;
    }
  }
});
test("towers need open ground and enough gold", () => {
  const s = battle();
  assert.match(E.build(s, "archer", 2, 1), /road/);
  assert.match(E.build(s, "archer", 0, 4), /sink/);
  assert.match(E.build(s, "archer", 6, 12), /castle/);
  assert.match(E.build(s, "archer", COLS, ROWS), /inside/);
  assert.equal(E.build(s, "archer", 3, 3), "");
  assert.match(E.build(s, "archer", 3, 3), /already/);
  s.gold = 10;
  assert.match(E.build(s, "archer", 3, 4), /60 more gold/);
  assert.equal(s.gold, 10);
});
test("every tower climbs three levels and then takes one of two paths", () => {
  for (const type of TOWER_ORDER) for (const path of [0, 1]) {
    const s = battle();
    E.build(s, type, 3, 3);
    const [t] = s.towers, def = TOWERS[type];
    assert.equal(E.upgrade(s, t), "");
    assert.equal(E.upgrade(s, t), "");
    assert.equal(E.upgradesFor(t).length, 2);
    assert.equal(E.upgrade(s, t, path), "");
    assert.equal(t.path, path);
    assert.notEqual(E.upgrade(s, t, 0), "");
    const paid = def.tiers.reduce((a, x) => a + x.cost, 0) + def.paths[path].cost;
    assert.equal(s.gold, 1e5 - paid);
    E.sell(s, t);
    assert.equal(s.gold, 1e5 - paid + Math.floor(paid * 0.6));
    assert.match(E.sell(s, t), /gone/);
  }
});
test("magic ignores armour and physical shots do not", () => {
  const s = battle(), a = beside(s, "orc"), b = beside(s, "orc");
  land(s, a, "archer");
  land(s, b, "magic");
  assert.equal(Math.round(a.maxHp - a.hp), 20 - ENEMIES.orc.armor);
  assert.equal(Math.round(b.maxHp - b.hp), 20);
});
test("cannons cannot reach flyers and archers can", () => {
  const s = battle(), e = beside(s, "bat");
  E.build(s, "cannon", 3, 3);
  E.build(s, "archer", 4, 3);
  assert.deepEqual(E.targetsFor(s, s.towers[0]), []);
  assert.deepEqual(E.targetsFor(s, s.towers[1]), [e]);
});
test("target priorities pick the right enemy in range", () => {
  const s = battle();
  E.build(s, "archer", 3, 3);
  const [t] = s.towers, lead = beside(s, "goblin"), strong = beside(s, "troll"), quick = beside(s, "wolf"), away = beside(s, "golem");
  lead.dist = 300;
  Object.assign(away, { x: 900, dist: 9999 });
  for (const [mode, e] of [["first", lead], ["strongest", strong], ["fastest", quick]]) {
    t.priority = mode;
    assert.equal(E.targetsFor(s, t)[0], e);
  }
});
test("a frozen enemy cannot be frozen again until it has walked", () => {
  const s = battle(), e = beside(s, "troll");
  land(s, e, "ice", { freeze: 1 });
  run(s, 0.5);
  const left = e.frozen;
  land(s, e, "ice", { freeze: 1 });
  assert.ok(Math.abs(e.frozen - left) < 0.001);
  run(s, 0.6);
  land(s, e, "ice", { freeze: 1 });
  assert.equal(e.frozen, 0);
  run(s, 1.4);
  land(s, e, "ice", { freeze: 1 });
  assert.ok(e.frozen > 0);
});
test("skeletons rise once, unless they burn", () => {
  const s = battle(), e = beside(s, "skeleton"), f = beside(s, "skeleton");
  land(s, e, "archer", { damage: 9999 });
  assert.ok(e.down > 0 && s.enemies.includes(e));
  land(s, f, "dragon", { damage: 9999, burn: 5 });
  assert.ok(!s.enemies.includes(f));
  run(s, 1.8);
  assert.ok(e.hp > 0 && !e.down);
  land(s, e, "archer", { damage: 9999 });
  assert.ok(!s.enemies.includes(e));
});
test("brood spiders leave three spiderlings and pay once", () => {
  const s = battle(), e = beside(s, "spider"), before = s.gold;
  land(s, e, "archer", { damage: 9999 });
  assert.equal(s.enemies.filter((o) => o.type === "spiderling").length, 3);
  assert.equal(s.gold - before, ENEMIES.spider.gold);
});
test("a hoard dragon's kills pay double", () => {
  const s = battle(), e = beside(s, "goblin"), before = s.gold;
  E.update(s, 1e-6);
  s.shots.push({ x: e.x, y: e.y, tx: e.x, ty: e.y, target: e, type: "dragon", path: 1, st: { damage: 999 }, tower: { type: "dragon", path: 1, tier: 2, kills: 0 } });
  E.update(s, 1e-6);
  assert.equal(s.gold - before, 2 * ENEMIES.goblin.gold);
});
test("an escaped enemy costs a life and an escaped boss ends the battle", () => {
  const s = battle();
  E.callWave(s);
  s.groups = [];
  E.spawn(s, "goblin", 0).dist = 1e6;
  E.update(s, E.STEP);
  assert.equal(s.lives, E.LIVES - 1);
  E.spawn(s, "chieftain", 0).dist = 1e6;
  E.update(s, E.STEP);
  assert.equal(s.result, "lost");
  assert.equal(s.fallenTo, "chieftain");
  assert.match(E.build(s, "archer", 3, 3), /over/);
});
test("waves can be called early for gold, but not on top of each other", () => {
  const s = battle();
  assert.equal(E.callWave(s), "");
  assert.notEqual(E.callWave(s), "");
  s.groups = [];
  const e = E.spawn(s, "goblin", 0), before = s.gold;
  assert.equal(E.rushBonus(s), 14);
  assert.equal(E.callWave(s), "");
  assert.equal(s.gold - before, 14);
  assert.ok(s.enemies.includes(e));
});
test("spells recharge, and a meteor strikes only where it lands", () => {
  const s = battle(), near = beside(s, "golem"), far = beside(s, "golem");
  far.dist = 700;
  assert.equal(E.cast(s, "meteor", near.x, near.y), "");
  assert.match(E.cast(s, "meteor", 0, 0), /recharging/);
  near.stun = far.stun = 5;
  const spot = s.meteors[0];
  Object.assign(far, { x: spot.x + 300 });
  run(s, 0.6);
  assert.ok(near.hp < near.maxHp && far.hp === far.maxHp);
  assert.equal(E.cast(s, "frost"), "");
  const at = near.dist;
  run(s, SPELLS.frost.time - 0.1);
  assert.equal(near.dist, at);
  s.enemies = [];
  s.spells.frost = 0;
  assert.match(E.cast(s, "frost"), /nobody/);
});
test("a stunned tower holds its fire", () => {
  const s = battle(), e = beside(s, "golem");
  e.stun = 9;
  E.build(s, "archer", 3, 3);
  s.towers[0].stunned = 1;
  run(s, 0.8);
  assert.equal(s.shots.length + (e.maxHp - e.hp), 0);
  run(s, 1.2);
  assert.ok(e.hp < e.maxHp);
});
test("a sensible defence holds the first and last realm on Normal, and no defence does not", () => {
  assert.equal(play(0, "normal", BOTS.mixed, 1).won, true);
  assert.equal(play(5, "normal", BOTS.mixed, 1).won, true);
  assert.equal(play(0, "easy", { order: [], spells: false }, 1).won, false);
});
