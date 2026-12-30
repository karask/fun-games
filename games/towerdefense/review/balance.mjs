// Plays every realm with simple bots, to see whether the difficulty holds up.
// node games/towerdefense/review/balance.mjs [difficulty] [runs] [realm]
import * as E from "../engine.mjs";
import { TILE, TOWERS, statsOf } from "../data.mjs";
import { COLS, REALMS, ROWS } from "../realms.mjs";

export function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Share of the roads a tower on this tile could reach. */
const known = new Map();
function cover(s, col, row, range) {
  const key = [s.realm.index, col, row, range].join();
  if (!known.has(key)) known.set(key, measureCover(s, col, row, range));
  return known.get(key);
}
function measureCover(s, col, row, range) {
  const c = E.centre(col, row);
  let sum = 0;
  for (const road of s.realm.roads)
    for (let d = 0; d < road.length; d += 16) {
      const p = road.at(d);
      if (Math.hypot(p.x - c.x, p.y - c.y) < range * TILE) sum++;
    }
  return sum;
}
export const BOTS = {
  // Builds a sensible mix and upgrades what covers the most road.
  mixed: { order: ["archer", "archer", "magic", "cannon", "ice", "archer", "magic", "dragon", "cannon", "magic", "dragon", "archer"], spells: true },
  // Knows one trick.
  archers: { order: ["archer"], spells: false },
  // The mix, but never casts a spell.
  quiet: { order: ["archer", "archer", "magic", "cannon", "ice", "archer", "magic", "dragon", "cannon", "magic", "dragon", "archer"], spells: false },
};
export function play(realm, difficulty, bot, seed) {
  const random = seeded(seed),
    s = E.createBattle(realm, difficulty, random),
    pick = seeded(seed + 99);
  let n = 0;
  const spend = () => {
    if (!bot.order.length) return;
    for (let guard = 0; guard < 40; guard++) {
      const type = bot.order[n % bot.order.length];
      // After an opening, alternate between new towers and upgrades.
      const wantsUpgrade = s.towers.length >= 3 && (s.towers.length > 11 || n > s.towers.filter((t) => t.tier + (t.path != null) > 0).length * 1.5 + 2);
      if (wantsUpgrade) {
        const t = s.towers
          .filter((o) => E.upgradesFor(o).length)
          .sort((a, b) => cover(s, b.col, b.row, statsOf(b).range) / b.paid - cover(s, a.col, a.row, statsOf(a).range) / a.paid)[0];
        if (t) {
          const choice = t.tier === 2 ? Math.floor(pick() * 2) : 0;
          if (E.upgrade(s, t, choice)) return;
          continue;
        }
      }
      const spots = [];
      for (let y = 0; y < ROWS; y++)
        for (let x = 0; x < COLS; x++)
          if (!E.placementError(s, null, x, y)) spots.push([x, y, cover(s, x, y, TOWERS[type].tiers[0].range) * (0.85 + pick() * 0.3)]);
      spots.sort((a, b) => b[2] - a[2]);
      if (!spots.length || E.build(s, type, spots[0][0], spots[0][1])) return;
      n++;
    }
  };
  const trail = [];
  let guard = 0;
  while (!s.result && guard++ < 60 * 60 * 30) {
    if (guard % 15 === 1) spend();
    if (!E.fighting(s)) {
      trail.push(s.lives);
      E.callWave(s);
    }
    if (bot.spells && guard % 15 === 0 && s.enemies.length) {
      const lead = [...s.enemies].sort((a, b) => b.dist - a.dist)[0];
      const crowd = s.enemies.filter((e) => Math.hypot(e.x - lead.x, e.y - lead.y) < 80).length;
      if (!s.spells.meteor && (crowd > 3 || lead.def.boss || lead.dist > 900)) E.cast(s, "meteor", lead.x, lead.y);
      if (!s.spells.frost && lead.dist > s.realm.roads[0].length * 0.7) E.cast(s, "frost");
    }
    E.update(s, 1 / 30);
    s.events.length = 0;
  }
  return { won: s.result === "won", lives: s.lives, wave: s.waves, fallenTo: s.fallenTo, minutes: s.time / 60, towers: s.towers.length, trail, gold: s.gold };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const levels = process.argv[2] ? [process.argv[2]] : ["easy", "normal", "hard"],
    RUNS = Number(process.argv[3] || 8);
  for (const difficulty of levels)
    for (const [name, bot] of Object.entries(BOTS)) {
      const cells = REALMS.map((_, i) => {
        if (process.argv[4] && Number(process.argv[4]) !== i + 1) return "";
        const runs = Array.from({ length: RUNS }, (_, k) => play(i, difficulty, bot, k * 7 + 1)),
          won = runs.filter((r) => r.won);
        const mean = (list, f) => (list.length ? (list.reduce((a, r) => a + f(r), 0) / list.length).toFixed(1) : "-");
        return `${won.length}/${RUNS} ♥${mean(won, (r) => r.lives)} w${mean(runs, (r) => r.wave)} ${mean(runs, (r) => r.minutes)}m`;
      });
      console.log(difficulty.padEnd(7), name.padEnd(8), cells.join(" | "));
    }
}
