import { DIFFICULTY, ENEMIES, SPELLS, TILE, TOWERS, statsOf } from "./data.mjs";
import { COLS, ROWS, buildRealm } from "./realms.mjs";

export const LIVES = 20,
  STEP = 1 / 60;
const FREEZE_REST = 1.3;
export const centre = (col, row) => ({ x: (col + 0.5) * TILE, y: (row + 0.5) * TILE });
const near = (a, b, r) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= r * r;

/**
 * A battle without a screen. Commands return an error string or "" on success,
 * and everything worth seeing or hearing is reported through `events`.
 */
export function createBattle(realmIndex, difficulty = "normal", random = Math.random) {
  const realm = buildRealm(realmIndex);
  return {
    realm,
    difficulty,
    random,
    gold: realm.gold,
    lives: LIVES,
    earned: 0,
    waves: 0, // How many waves have been called.
    groups: [],
    enemies: [],
    towers: [],
    shots: [],
    spells: { meteor: 0, frost: 0 },
    meteors: [],
    result: null,
    time: 0,
    nextId: 1,
    events: [],
  };
}
const emit = (s, type, data = {}) => s.events.push({ type, ...data });
export const fighting = (s) => s.groups.length > 0 || s.enemies.length > 0;

export function enemyHp(s, type, wave) {
  const growth = 1 + 0.055 * wave;
  return Math.round(
    ENEMIES[type].hp * (ENEMIES[type].boss ? 1 : s.realm.power * growth) * DIFFICULTY[s.difficulty].hp,
  );
}

// ── Waves ─────────────────────────────────────────────────────────────────
export function canCall(s) {
  return !s.result && s.waves < s.realm.waves.length && s.groups.length === 0;
}
/** Gold for calling the next wave while enemies are still on the field. */
export const rushBonus = (s) =>
  s.enemies.length && s.waves ? Math.min(60, 10 + 4 * s.enemies.length) : 0;
export function callWave(s) {
  if (!canCall(s)) return "The road is still busy.";
  const bonus = rushBonus(s),
    wave = s.waves++;
  s.gold += bonus;
  s.groups = s.realm.waves[wave].map(([type, count, gap, delay = 0, road = 0]) => ({
    type, left: count, gap, timer: delay + 0.4, road, wave,
  }));
  emit(s, "wave", { wave, bonus });
  return "";
}
export function spawn(s, type, wave, { road = 0, dist = 0, share = 1, gold } = {}) {
  const def = ENEMIES[type],
    hp = enemyHp(s, type, wave) * share,
    e = {
      id: s.nextId++, type, def, wave, road, dist, hp, maxHp: hp, gold: gold ?? def.gold,
      side: def.boss ? 0 : (s.random() - 0.5) * 16, x: 0, y: 0, dx: 0, dy: 1,
      frozen: 0, rest: 0, slow: 0, slowBy: 1, burn: 0, burnBy: 0, stun: 0, hex: 0, hexBy: 1,
      timer: 4, charge: 0, down: 0, risen: false, hurt: 0,
    };
  locate(s, e);
  s.enemies.push(e);
  emit(s, "spawn", { enemy: type, x: e.x, y: e.y, boss: !!def.boss });
  return e;
}
const roadOf = (s, e) => (e.def.fly ? s.realm.flights : s.realm.roads)[e.road];
function locate(s, e) {
  Object.assign(e, roadOf(s, e).at(e.dist, e.side));
}

// ── Tower commands ────────────────────────────────────────────────────────
export function placementError(s, type, col, row) {
  if (!(col >= 0 && row >= 0 && col < COLS && row < ROWS)) return "Choose a tile inside the realm.";
  const tile = s.realm.tiles[row][col];
  if (tile === "road") return "Keep the road clear.";
  if (tile === "castle") return "The castle stands here.";
  if (tile) return tile === "water" ? "Towers would sink here." : "Something is in the way here.";
  if (s.towers.some((t) => t.col === col && t.row === row)) return "A tower already stands here.";
  const short = type ? TOWERS[type].tiers[0].cost - s.gold : 0;
  return short > 0 ? `You need ${short} more gold.` : "";
}
export function build(s, type, col, row) {
  const error = s.result ? "The battle is over." : placementError(s, type, col, row);
  if (error) return error;
  const cost = TOWERS[type].tiers[0].cost;
  s.gold -= cost;
  s.towers.push({
    id: s.nextId++, type, col, row, ...centre(col, row), tier: 0, path: null, paid: cost,
    wait: 0, priority: "first", face: 1, shot: 0, stunned: 0, kills: 0, born: s.time,
  });
  emit(s, "build", centre(col, row));
  return "";
}
/** What the next upgrade offers: one tier, two paths, or nothing. */
export function upgradesFor(t) {
  const def = TOWERS[t.type];
  if (t.path != null) return [];
  return t.tier < 2 ? [def.tiers[t.tier + 1]] : def.paths;
}
export function upgrade(s, t, choice = 0) {
  const next = upgradesFor(t)[choice];
  if (s.result || !next || !s.towers.includes(t)) return "This tower is finished.";
  if (s.gold < next.cost) return `You need ${next.cost - s.gold} more gold.`;
  s.gold -= next.cost;
  t.paid += next.cost;
  if (t.tier < 2) t.tier++;
  else t.path = choice;
  emit(s, "upgrade", { x: t.x, y: t.y });
  return "";
}
export const sellValue = (t) => Math.floor(t.paid * 0.6);
export function sell(s, t) {
  if (s.result || !s.towers.includes(t)) return "This tower is gone.";
  s.gold += sellValue(t);
  s.towers = s.towers.filter((o) => o !== t);
  emit(s, "sell", { x: t.x, y: t.y });
  return "";
}

// ── Spells ────────────────────────────────────────────────────────────────
export const meteorDamage = (s) => Math.round(120 * s.realm.power * (1 + 0.07 * s.waves));
export function cast(s, spell, x, y) {
  if (s.result) return "The battle is over.";
  if (s.spells[spell] > 0) return `${SPELLS[spell].name} is still recharging.`;
  if (spell === "frost" && !s.enemies.length) return "There is nobody to freeze.";
  s.spells[spell] = SPELLS[spell].cooldown;
  if (spell === "meteor") {
    s.meteors.push({ x, y, fall: 0.55 });
    emit(s, "cast", { spell, x, y });
  } else {
    // Bosses that shrug off frost are still held, but only briefly.
    for (const e of s.enemies)
      e.stun = Math.max(e.stun, e.def.immune?.includes("freeze") ? 1 : SPELLS.frost.time);
    emit(s, "cast", { spell });
  }
  return "";
}

// ── Damage ────────────────────────────────────────────────────────────────
function harm(s, e, amount, { magic = false, tower = null, crit = false, quiet = false } = {}) {
  if (e.gone || e.down > 0) return;
  let armor = magic ? 0 : e.def.armor || 0;
  let dealt = Math.max(amount * 0.15, amount - armor);
  if (magic && e.def.ward) dealt *= e.def.ward;
  if (e.hex > 0) dealt *= e.hexBy;
  e.hp -= dealt;
  if (!quiet) e.hurt = 0.1;
  if (crit) emit(s, "crit", { x: e.x, y: e.y, amount: Math.round(dealt) });
  if (e.hp <= 0) fell(s, e, tower);
}
function fell(s, e, tower) {
  if (e.def.rise && !e.risen && !(e.burn > 0) && !(e.frozen > 0)) {
    e.risen = true;
    e.down = 1.6;
    e.hp = 0;
    emit(s, "bones", { x: e.x, y: e.y });
    return;
  }
  e.gone = true;
  const gold = e.gold * (tower ? statsOf(tower).greed || 1 : 1);
  s.gold += gold;
  s.earned += gold;
  if (tower) tower.kills++;
  emit(s, "kill", { x: e.x, y: e.y, enemy: e.type, boss: !!e.def.boss, gold, fly: !!e.def.fly });
  for (let i = 0; i < (e.def.brood || 0); i++)
    spawn(s, "spiderling", e.wave, { road: e.road, dist: Math.max(0, e.dist - 12 + i * 12) });
}
function afflict(s, e, st) {
  if (e.gone || e.down > 0) return;
  const safe = (k) => e.def.immune?.includes(k);
  if (st.slow) {
    e.slowBy = e.slow > 0 ? Math.min(e.slowBy, st.slow) : st.slow;
    e.slow = 1.8;
  }
  // A frozen enemy cannot be frozen again until it has walked for a moment.
  if (st.freeze && !safe("freeze") && e.frozen <= 0 && e.rest <= 0)
    e.frozen = st.freeze * (e.def.boss ? 0.5 : 1);
  if (st.burn && !safe("burn")) {
    e.burn = 3;
    e.burnBy = Math.max(e.burnBy, st.burn);
  }
  if (st.stun) e.stun = Math.max(e.stun, st.stun * (e.def.boss ? 0.4 : 1));
  if (st.hex) {
    e.hex = 4;
    e.hexBy = st.hex;
  }
}
function strike(s, e, shot) {
  if (e.def.dodge && !shot.st.splash && s.random() < e.def.dodge) {
    emit(s, "miss", { x: e.x, y: e.y });
    return;
  }
  const crit = shot.st.crit && s.random() < shot.st.crit,
    broken = shot.st.shatter && (e.frozen > 0 || e.stun > 0);
  const amount = shot.st.damage * (crit ? 2 : 1) * (broken ? shot.st.shatter : 1);
  afflict(s, e, shot.st);
  harm(s, e, amount, { magic: shot.tower.type === "magic", tower: shot.tower, crit: crit || broken });
}

// ── Simulation ────────────────────────────────────────────────────────────
export function update(s, dt) {
  if (s.result) return;
  s.time += dt;
  for (const k in s.spells) s.spells[k] = Math.max(0, s.spells[k] - dt);
  spawnGroups(s, dt);
  moveEnemies(s, dt);
  if (s.result) return;
  for (const t of s.towers) fire(s, t, dt);
  flyShots(s, dt);
  for (const m of s.meteors) {
    m.fall -= dt;
    if (m.fall > 0) continue;
    emit(s, "boom", { x: m.x, y: m.y, r: SPELLS.meteor.radius * TILE, kind: "meteor" });
    for (const e of [...s.enemies])
      if (near(e, m, SPELLS.meteor.radius * TILE)) {
        harm(s, e, meteorDamage(s), { magic: true });
        afflict(s, e, { burn: 10 });
      }
  }
  s.meteors = s.meteors.filter((m) => m.fall > 0);
  s.enemies = s.enemies.filter((e) => !e.gone);
  if (s.paidWave !== s.waves && s.waves && !fighting(s)) {
    s.paidWave = s.waves;
    if (s.waves === s.realm.waves.length) {
      s.result = "won";
      emit(s, "won");
    } else {
      const gold = Math.round((25 + 8 * s.waves) * s.realm.power);
      s.gold += gold;
      emit(s, "cleared", { gold });
    }
  }
}
function spawnGroups(s, dt) {
  for (const g of s.groups) {
    g.timer -= dt;
    while (g.timer <= 0 && g.left > 0) {
      spawn(s, g.type, g.wave, { road: g.road });
      g.left--;
      g.timer += g.gap;
    }
  }
  s.groups = s.groups.filter((g) => g.left > 0);
}
function moveEnemies(s, dt) {
  const drummers = s.enemies.filter((e) => e.type === "chieftain");
  for (const e of [...s.enemies]) {
    if (e.gone) continue;
    for (const k of ["frozen", "rest", "slow", "burn", "stun", "hex", "hurt", "charge"]) {
      if (e[k] <= 0) continue;
      e[k] = Math.max(0, e[k] - dt);
      if (k === "frozen" && e.frozen === 0) e.rest = FREEZE_REST;
      if (k === "burn" && e.burn === 0) e.burnBy = 0;
    }
    if (e.down > 0) {
      e.down -= dt;
      if (e.down <= 0) {
        e.down = 0;
        e.hp = e.maxHp * e.def.rise;
      }
      continue;
    }
    if (e.burn > 0) {
      harm(s, e, e.burnBy * dt, { magic: true, quiet: true });
      if (e.gone || e.down > 0) continue;
    } else if (e.def.regen) e.hp = Math.min(e.maxHp, e.hp + e.def.regen * s.realm.power * dt);
    const held = e.frozen > 0 || e.stun > 0;
    if (!held) act(s, e, dt);
    if (held) continue;
    let speed = e.def.speed * (e.slow > 0 ? (e.def.boss ? (1 + e.slowBy) / 2 : e.slowBy) : 1);
    if (e.charge > 0) speed *= 3;
    if (e.def.enrage) speed *= 1 + 0.9 * (1 - e.hp / e.maxHp);
    if (!e.def.boss && drummers.some((d) => near(d, e, 110))) speed *= 1.35;
    e.dist += speed * dt;
    locate(s, e);
    if (e.dist >= roadOf(s, e).length) {
      e.gone = true;
      s.lives = e.def.boss ? 0 : Math.max(0, s.lives - 1);
      emit(s, "leak", { x: e.x, y: e.y, boss: !!e.def.boss });
      if (s.lives === 0) {
        s.result = "lost";
        s.fallenTo = e.type;
        emit(s, "lost");
        return;
      }
    }
  }
}
/** Things enemies do besides walking. */
function act(s, e, dt) {
  const d = e.def;
  if (!(d.heal || d.charge || d.stomp || d.summon || d.scorch)) return;
  e.timer -= dt;
  if (e.timer > 0) return;
  if (d.heal) {
    e.timer = 2;
    let used = false;
    for (const o of s.enemies)
      if (o !== e && !o.gone && !o.down && o.hp < o.maxHp && near(o, e, 100)) {
        o.hp = Math.min(o.maxHp, o.hp + d.heal * s.realm.power * (o.def.boss ? 2 : 1));
        used = true;
      }
    if (used) emit(s, "heal", { x: e.x, y: e.y });
  } else if (d.charge) {
    e.timer = 9;
    e.charge = 1.6;
    emit(s, "roar", { x: e.x, y: e.y });
  } else if (d.stomp) {
    e.timer = 7;
    for (const t of s.towers) if (near(t, e, 115)) t.stunned = 2.5;
    emit(s, "stomp", { x: e.x, y: e.y, r: 115 });
  } else if (d.summon) {
    e.timer = 6;
    for (let i = 0; i < 3; i++) spawn(s, d.summon, e.wave, { road: e.road, dist: e.dist + 14 * (i - 1), share: 0.6, gold: 2 });
    emit(s, "summon", { x: e.x, y: e.y });
  } else if (d.scorch) {
    e.timer = 6;
    const [t] = s.towers.filter((o) => near(o, e, 200) && !o.stunned).sort((a, b) => b.paid - a.paid);
    if (t) {
      t.stunned = 3.5;
      emit(s, "breath", { x: e.x, y: e.y, tx: t.x, ty: t.y });
    }
  }
}
const RANK = {
  first: (e, s) => e.dist - roadOf(s, e).length,
  strongest: (e) => e.hp,
  fastest: (e) => e.def.speed,
};
export function targetsFor(s, t) {
  const r = statsOf(t).range * TILE;
  return s.enemies
    .filter((e) => !e.gone && !e.down && !(e.def.fly && TOWERS[t.type].ground) && near(e, t, r))
    .sort((a, b) => RANK[t.priority](b, s) - RANK[t.priority](a, s));
}
function fire(s, t, dt) {
  t.shot = Math.max(0, t.shot - dt);
  if (t.stunned > 0) {
    t.stunned = Math.max(0, t.stunned - dt);
    return;
  }
  t.wait = Math.max(0, t.wait - dt);
  if (t.wait > 0) return;
  const st = statsOf(t),
    found = targetsFor(s, t);
  if (!found.length) return;
  t.wait = 1 / st.rate;
  t.shot = 0.22;
  const [first] = found;
  t.aim = { x: first.x, y: first.y };
  emit(s, "shot", { tower: t.type, path: t.path, x: t.x, y: t.y });
  if (st.pulse) {
    emit(s, "pulse", { x: t.x, y: t.y, r: st.range * TILE });
    for (const e of found) strike(s, e, { st, tower: t });
    return;
  }
  if (st.chain) {
    const hit = [first];
    while (hit.length <= st.chain) {
      const from = hit.at(-1),
        next = s.enemies
          .filter((e) => !e.gone && !e.down && !hit.includes(e) && near(e, from, 85))
          .sort((a, b) => (a.x - from.x) ** 2 + (a.y - from.y) ** 2 - (b.x - from.x) ** 2 - (b.y - from.y) ** 2)[0];
      if (!next) break;
      hit.push(next);
    }
    emit(s, "bolt", { x: t.x, y: t.y, points: hit.map((e) => ({ x: e.x, y: e.y, fly: e.def.fly })) });
    for (const e of hit) strike(s, e, { st, tower: t });
    return;
  }
  for (const e of found.slice(0, st.targets || 1))
    s.shots.push({ id: s.nextId++, x: t.x, y: t.y, sx: t.x, sy: t.y, tx: e.x, ty: e.y, target: e, tower: t, st, type: t.type, path: t.path, travelled: 0 });
}
function flyShots(s, dt) {
  for (const p of s.shots) {
    // A shot whose target has gone finishes its flight where it last saw it.
    if (p.target && !p.target.gone && !p.target.down) {
      p.tx = p.target.x;
      p.ty = p.target.y;
    } else p.target = null;
    const dx = p.tx - p.x,
      dy = p.ty - p.y,
      left = Math.hypot(dx, dy),
      move = TOWERS[p.type].speed * dt;
    if (left > move) {
      p.x += (dx / left) * move;
      p.y += (dy / left) * move;
      p.travelled += move;
      continue;
    }
    p.gone = true;
    const r = (p.st.splash || 0) * TILE;
    emit(s, "boom", { x: p.tx, y: p.ty, r, kind: p.type, path: p.path, fly: p.target?.def.fly });
    if (r) {
      for (const e of [...s.enemies])
        if (!e.gone && !(e.def.fly && TOWERS[p.type].ground) && near(e, { x: p.tx, y: p.ty }, r)) strike(s, e, p);
    } else if (p.target) strike(s, p.target, p);
  }
  s.shots = s.shots.filter((p) => !p.gone);
}

export const starsFor = (s) => (s.lives >= LIVES ? 3 : s.lives >= 14 ? 2 : 1);
export const scoreFor = (s) =>
  Math.round((s.earned + s.lives * 25 * s.realm.power) * DIFFICULTY[s.difficulty].score);
