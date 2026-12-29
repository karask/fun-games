// Deterministic tactical bot: no stat, map, HP or RNG modifications.
// Omniscient navigation makes these regression/balance probes, not human win-rate estimates.
import {
  createRun,
  act,
  choose,
  perkOptions,
  stats,
  distance,
  walkable,
  visibleFrom,
  leave,
  affordable,
} from "../engine.mjs";
import {
  ITEMS,
  DIRS,
  CLASSES,
  DIFFICULTIES,
  EVENTS,
  POWER_LEVEL,
  priceOf,
} from "../data.mjs";
import { pathToFileURL } from "node:url";
let cachedState, cachedTurn, routes;
function path(s, target) {
  if (cachedState !== s || cachedTurn !== s.turn) {
    cachedState = s;
    cachedTurn = s.turn;
    routes = new Map();
    const p = s.player,
      q = [{ x: p.x, y: p.y, length: 0, first: null }],
      occupied = new Set(s.enemies.map((e) => `${e.x},${e.y}`)),
      traps = new Set(
        s.traps.filter((t) => !t.sprung).map((t) => `${t.x},${t.y}`),
      );
    routes.set(`${p.x},${p.y}`, { dx: 0, dy: 0, length: 0 });
    for (let i = 0; i < q.length; i++)
      for (const [dx, dy] of DIRS) {
        const n = { x: q[i].x + dx, y: q[i].y + dy },
          k = `${n.x},${n.y}`;
        if (
          !walkable(s, n) ||
          routes.has(k) ||
          (traps.has(k) && !occupied.has(k))
        )
          continue;
        const first = q[i].first || { dx, dy },
          length = q[i].length + 1;
        routes.set(k, { ...first, length });
        if (!occupied.has(k)) q.push({ ...n, first, length });
      }
  }
  return routes.get(`${target.x},${target.y}`) || null;
}
const FAVOURITES = [
    "resolve",
    "vigor",
    "might",
    "hunter",
    "bramble",
    "opening",
    "swift",
    "alchemist",
  ],
  rank = (id) => (FAVOURITES.indexOf(id) + 99) % 99;
const value = (id, c) => {
  const i = ITEMS[id];
  return (
    (i.attack || 0) * 2 +
    (i.defense || 0) * 3 +
    (i.maxHp || 0) * 0.4 +
    (i.leech || 0) * 3 +
    (c === "Mage" ? (i.bolt || 0) * 1.5 : 0) +
    (i.reach || 0) +
    (i.effect || i.thorns ? 5 : 0)
  );
};
// The cautious bot can back away from one foe forever. After this many turns
// without anyone losing health it stops dodging and fights.
const PATIENCE = 60,
  visits = new Map(),
  standoffs = new Map(),
  runOf = (s) => `${s.seed}:${s.player.class}:${s.difficulty}`;
function impatient(s) {
  const sign = `${s.floor}:${s.enemies.reduce((n, e) => n + e.hp, 0)}`,
    old = standoffs.get(runOf(s));
  if (old?.sign !== sign) standoffs.set(runOf(s), { sign, turn: s.turn });
  const now = standoffs.get(runOf(s));
  if (s.turn - now.turn <= PATIENCE) return null;
  // Commit to one foe, or two equally near ones can pull the bot back and forth.
  now.foe ??= [...s.enemies].sort(
    (a, b) => distance(a, s.player) - distance(b, s.player),
  )[0]?.id;
  return now;
}
export function botAction(s, execute = act, select = choose, close = leave) {
  const p = s.player,
    st = stats(s);
  if (s.choice || s.pendingPerks) {
    if (!s.choice) perkOptions(s);
    const options = s.choice.options;
    if (s.choice.type === "shop") {
      const vials = p.inventory.filter((id) => ITEMS[id].heal).length,
        wanted = options.findIndex((id) =>
          ITEMS[id].heal
            ? vials < 4
            : value(id, p.class) >
              value(p.equipment[ITEMS[id].type] || "potion", p.class) + 2,
        );
      if (
        wanted < 0 ||
        priceOf(options[wanted]) > p.gold ||
        p.inventory.length > 17
      )
        close(s);
      else select(s, wanted);
      return;
    }
    if (s.choice.type === "event") {
      const [first, second] = EVENTS[s.choice.event].options.map((o) =>
          affordable(s, o),
        ),
        bold = p.hp > st.maxHp * 0.7 && s.choice.event !== "fountain";
      if (first && bold) select(s, 0);
      else if (second) select(s, 1);
      else close(s);
      return;
    }
    select(
      s,
      options.indexOf(
        [...options].sort((a, b) =>
          s.choice.type === "loot"
            ? value(b, p.class) - value(a, p.class)
            : rank(a) - rank(b),
        )[0],
      ),
    );
    return;
  }
  if (p.hp < st.maxHp * 0.5 && p.inventory.some((id) => ITEMS[id].heal)) {
    execute(s, { type: "potion" });
    return;
  }
  if (p.class === "Priest" && p.charges && p.hp <= st.maxHp - 10) {
    execute(s, { type: "ability" });
    return;
  }
  const weary = impatient(s),
    threats = s.enemies.flatMap((e) => e.intent?.tiles || []),
    danger = !weary && threats.some((t) => distance(t, p) === 0);
  const enemies = [...s.enemies].sort(
    (a, b) => (path(s, a)?.length ?? 999) - (path(s, b)?.length ?? 999),
  );
  if (p.level >= POWER_LEVEL && !p.cooldown2) {
    const close = s.enemies.filter(
      (e) => distance(e, p) <= 3 && s.visible[e.y * 30 + e.x],
    );
    if (p.class === "Fighter") {
      const e = close.find(
        (e) =>
          (e.x === p.x || e.y === p.y) &&
          distance(e, p) > 1 &&
          visibleFrom(s, p, e) &&
          !s.traps.some((t) => !t.sprung && distance(t, p) < 4),
      );
      if (e) {
        execute(s, {
          type: "power",
          dx: Math.sign(e.x - p.x),
          dy: Math.sign(e.y - p.y),
        });
        return;
      }
    } else if (
      close.length > 1 ||
      (close.length && (close[0].boss || p.hp < st.maxHp * 0.6))
    ) {
      execute(s, { type: "power" });
      return;
    }
  }
  const lethal = enemies.find(
    (e) =>
      distance(e, p) === 1 &&
      e.hp <= Math.max(1, Math.round(st.attack * 0.9) - e.defense),
  );
  if (lethal) {
    execute(s, { type: "move", dx: lethal.x - p.x, dy: lethal.y - p.y });
    return;
  }
  const counter = enemies.find((e) => distance(e, p) === 1);
  if (counter && (p.empowered || (danger && p.hp > st.maxHp * 0.7))) {
    execute(s, { type: "move", dx: counter.x - p.x, dy: counter.y - p.y });
    return;
  }
  if (danger) {
    const safe = DIRS.filter(([dx, dy]) => {
      const t = { x: p.x + dx, y: p.y + dy };
      return (
        walkable(s, t) &&
        !s.enemies.some((e) => distance(e, t) === 0) &&
        !threats.some((e) => distance(e, t) === 0)
      );
    }).sort(
      (a, b) =>
        distance({ x: p.x + a[0], y: p.y + a[1] }, enemies[0]) -
        distance({ x: p.x + b[0], y: p.y + b[1] }, enemies[0]),
    );
    if (safe.length) {
      const [dx, dy] = safe[0];
      execute(s, {
        type: p.class === "Rogue" && !p.cooldown ? "ability" : "move",
        dx,
        dy,
      });
      return;
    }
    if (p.class === "Fighter") {
      execute(s, { type: "ability" });
      return;
    }
  }
  const e = enemies.find((e) => e.id === weary?.foe) || enemies[0];
  if (e && distance(e, p) === 1) {
    if (
      p.class === "Fighter" &&
      !weary &&
      !p.empowered &&
      e.kind === "melee" &&
      e.hp > st.attack &&
      e.attack > st.defense + 3
    ) {
      execute(s, { type: "ability" });
      return;
    }
    execute(s, { type: "move", dx: e.x - p.x, dy: e.y - p.y });
    return;
  }
  if (p.class === "Mage" && p.charges) {
    const e = enemies.find(
      (e) =>
        (e.x === p.x || e.y === p.y) &&
        distance(e, p) <= 6 &&
        visibleFrom(s, p, e),
    );
    if (e) {
      execute(s, {
        type: "ability",
        dx: Math.sign(e.x - p.x),
        dy: Math.sign(e.y - p.y),
      });
      return;
    }
  }
  const better = p.inventory.findIndex(
    (id) =>
      !ITEMS[id].heal &&
      value(id, p.class) >
        value(p.equipment[ITEMS[id].type] || "potion", p.class),
  );
  if (better >= 0) {
    execute(s, { type: "use", index: better });
    return;
  }
  const recovery = s.features.filter(
    (f) =>
      !f.used &&
      ["camp", "shrine"].includes(f.type) &&
      (p.hp < st.maxHp * 0.75 ||
        (["Mage", "Priest"].includes(p.class) && p.charges === 0)),
  );
  const loot = s.features.filter(
    (f) =>
      !f.used &&
      p.inventory.length < 18 &&
      (["armory", "hoard"].includes(f.type) ||
        (Object.hasOwn(EVENTS, f.type) &&
          p.hp > st.maxHp * 0.7 &&
          EVENTS[f.type].options.some((o) => affordable(s, o))) ||
        (f.type === "merchant" &&
          visits.get(runOf(s) + s.floor) !== p.gold &&
          f.stock.some((id) => priceOf(id) <= p.gold))),
  );
  const targets = [...recovery, ...loot].sort(
    (a, b) => (path(s, a)?.length ?? 999) - (path(s, b)?.length ?? 999),
  );
  if (targets[0] && !weary) {
    if (distance(targets[0], p) <= 1) {
      if (targets[0].type === "merchant")
        visits.set(runOf(s) + s.floor, p.gold);
      execute(s, { type: "interact" });
      return;
    }
    const step = path(s, targets[0]);
    if (step) {
      execute(s, { type: "move", ...step });
      return;
    }
  }
  const target = e || s.stairs;
  if (distance(target, p) === 0) {
    execute(s, { type: "interact" });
    return;
  }
  const step = path(s, target);
  execute(s, step ? { type: "move", ...step } : { type: "wait" });
}
export function play(className, seed, difficulty = "normal", limit = 5000) {
  const s = createRun(className, seed, 0, difficulty);
  let actions = 0;
  while (s.status === "playing" && actions++ < limit) botAction(s);
  return s;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = {};
  for (const difficulty of Object.keys(DIFFICULTIES)) {
    report[difficulty] = {};
    for (const c of Object.keys(CLASSES)) {
      const results = [];
      for (let i = 1; i <= 20; i++) {
        const s = play(c, `balance-${i}`, difficulty);
        results.push({
          status: s.status,
          floor: s.floor,
          hp: s.player.hp,
          turns: s.turn,
          cause: s.cause,
        });
      }
      report[difficulty][c] = {
        wins: results.filter((r) => r.status === "won").length,
        stalled: results.filter((r) => r.status === "playing").length,
        meanFloor: results.reduce((n, r) => n + r.floor, 0) / results.length,
        results,
      };
    }
  }
  console.log(JSON.stringify(report, null, 2));
}
