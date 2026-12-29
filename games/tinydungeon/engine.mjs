import {
  WIDTH,
  HEIGHT,
  SAVE_VERSION,
  DIRS,
  CLASSES,
  ITEMS,
  PERKS,
  MONSTERS,
  TRAITS,
  lootPool,
  DIFFICULTIES,
  EVENTS,
  LAYOUTS,
  POWER_LEVEL,
  RARES,
  priceOf,
  saleOf,
  TRAPS,
} from "./data.mjs";
import { carveFloor, hideVault, trapSpots } from "./floors.mjs";
import { integer, pick, random } from "./rng.mjs";
export { random };
const UNDEAD = /Skeleton|Zombie|Ghost|Vampire|Wraith|Lich|Archlich/;
const FLIERS = /Bat|Ghost|Wraith|Lich|Vampire/;
/** Signature ability name, or null for bosses, thralls and slimelings. */
export const traitOf = (e) =>
  !e.boss && !e.summoned && !e.small && Object.hasOwn(TRAITS, e.sprite || "")
    ? e.sprite
    : null;
const key = (p) => p.y * WIDTH + p.x;
const same = (a, b) => a.x === b.x && a.y === b.y;
export const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const walkable = (s, p) => s.map[p.y]?.[p.x] === 0;
export function message(s, text, tone = "info") {
  s.messages.push({ text, tone });
  s.messages = s.messages.slice(-4);
}
function event(s, type, p, text = "") {
  s.events.push({
    type,
    x: p.x,
    y: p.y,
    text,
    ...(p.dx !== undefined ? { dx: p.dx, dy: p.dy } : {}),
  });
}
/** Whether an equipped relic grants the named effect. */
export const worn = (s, effect) =>
  Object.values(s.player.equipment).some((id) => ITEMS[id]?.effect === effect);
const knows = (s, perk) => s.player.perks.includes(perk);
/** Turns until an ability is ready again; the turn being spent counts as one. */
const recharge = (s, turns, haste) =>
  Math.max(
    2,
    turns - (knows(s, "swift") ? haste : 0) - (worn(s, "time") ? 2 : 0),
  );
function earn(s, amount, at) {
  const gold = Math.round(
    amount *
      DIFFICULTIES[s.difficulty].gold *
      (1 + (knows(s, "fortune") ? 0.5 : 0) + (worn(s, "greed") ? 0.5 : 0)),
  );
  s.player.gold += gold;
  event(s, "coin", at, `+${gold}`);
  return gold;
}
/** A rare relic the hero does not have yet, or ordinary loot if none is left. */
function rareFind(s) {
  const p = s.player,
    had = [
      ...p.inventory,
      ...Object.values(p.equipment),
      ...s.items.map((i) => i.item),
    ],
    pool = RARES.filter(
      (id) =>
        !had.includes(id) &&
        (p.class === "Mage" || ITEMS[id].effect !== "storm"),
    );
  return pick(s, pool.length ? pool : lootPool(s.floor));
}
export function stats(s) {
  const p = s.player,
    result = {
      attack: p.attack,
      defense: p.defense,
      maxHp: p.maxHp,
      bolt: 0,
      leech: 0,
      reach: 1,
      opportunity: 0,
      thorns: 0,
      heavy: false,
    };
  for (const id of Object.values(p.equipment))
    if (id) {
      const item = ITEMS[id];
      for (const name of [
        "attack",
        "defense",
        "maxHp",
        "bolt",
        "leech",
        "opportunity",
        "thorns",
      ])
        result[name] += item[name] || 0;
      result.reach = Math.max(result.reach, item.reach || 1);
      result.heavy ||= !!item.heavy;
    }
  for (const id of p.perks) {
    const perk = PERKS[id];
    for (const name of ["attack", "defense", "maxHp", "leech", "thorns"])
      result[name] += perk[name] || 0;
  }
  if (worn(s, "greed")) result.attack += Math.min(5, Math.floor(p.gold / 50));
  if (p.weak) result.attack = Math.max(1, result.attack - 3);
  return result;
}
export function capacity(s) {
  return (
    CLASSES[s.player.class].charges +
    s.player.perks.filter((p) => p === "scholar").length * 2 +
    (CLASSES[s.player.class].charges && worn(s, "time") ? 2 : 0)
  );
}
export function createRun(
  className,
  seed = String(Date.now()),
  unlocks = 0,
  difficulty = "normal",
) {
  if (!Object.hasOwn(CLASSES, className)) throw new Error("Unknown adventurer");
  if (!Object.hasOwn(DIFFICULTIES, difficulty))
    throw new Error("Unknown difficulty");
  seed = String(seed).slice(0, 40);
  let rng = 2166136261;
  for (const c of seed) rng = Math.imul(rng ^ c.charCodeAt(0), 16777619) >>> 0;
  const c = CLASSES[className];
  const s = {
    version: SAVE_VERSION,
    seed,
    rng,
    unlocks,
    difficulty,
    status: "playing",
    floor: 1,
    turn: 0,
    totalXp: 0,
    kills: 0,
    guardians: 0,
    messages: [],
    events: [],
    pendingPerks: 0,
    choice: null,
    nextId: 1,
    cause: "",
    met: [],
    hazards: [],
    traps: [],
    secret: null,
    layout: "",
    told: [],
    player: {
      class: className,
      x: 0,
      y: 0,
      hp: c.hp,
      maxHp: c.hp,
      attack: c.attack,
      defense: c.defense,
      level: 1,
      xp: 0,
      nextXp: 12,
      equipment: { weapon: c.weapon, armor: null, accessory: null },
      inventory: Array(1 + DIFFICULTIES[difficulty].vials).fill("potion"),
      gold: 0,
      perks: [],
      charges: c.charges,
      cooldown: 0,
      cooldown2: 0,
      hidden: 0,
      mist: false,
      guard: false,
      evade: false,
      empowered: false,
      secondWind: false,
      poison: 0,
      web: 0,
      weak: 0,
    },
  };
  generateFloor(s);
  message(s, CLASSES[className].help);
  return s;
}
/** Monster strength for the current difficulty and depth. */
function menace(s) {
  const { hp, attack, depth, crowd } = DIFFICULTIES[s.difficulty],
    deeper = depth * (s.floor - 1);
  return { tough: hp + deeper, fierce: attack + deeper, crowd };
}
/** A regular monster suited to the current floor and difficulty. */
function spawn(s, at, elite = false) {
  const { tough, fierce } = menace(s),
    tier = Math.min(19, Math.max(0, (s.floor - 1) * 2 + integer(s, 4) - 1)),
    [name, kind, color, health, might] = MONSTERS[tier],
    hp = Math.round(((8 + s.floor * 3) * health + (elite ? 12 : 0)) * tough);
  return {
    id: s.nextId++,
    x: at.x,
    y: at.y,
    name: elite ? `Elite ${name}` : name,
    sprite: name,
    kind,
    color,
    hp,
    maxHp: hp,
    attack: Math.max(
      1,
      Math.round(
        (3 + might + Math.floor(s.floor * 0.8) + (elite ? 2 : 0)) * fierce,
      ),
    ),
    defense: Math.floor(s.floor / 3),
    xp: 4 + s.floor * 2 + (elite ? 10 : 0),
    elite,
    intent: null,
  };
}
function stockShop(s) {
  const gear = lootPool(s.floor + 2),
    stock = ["potion", s.floor > 3 ? "greater" : "potion"];
  while (stock.length < 4) {
    const id = pick(s, gear);
    if (!stock.includes(id)) stock.push(id);
  }
  if (s.floor > 5) {
    const id = rareFind(s);
    if (!stock.includes(id)) stock[3] = id;
  }
  return stock;
}
export function generateFloor(s) {
  const boss = [4, 8, 10].includes(s.floor),
    { tough, fierce, crowd } = menace(s);
  carveFloor(s, boss);
  s.explored = Array(WIDTH * HEIGHT).fill(false);
  s.visible = Array(WIDTH * HEIGHT).fill(false);
  s.enemies = [];
  s.items = [];
  s.features = [];
  s.hazards = [];
  s.traps = [];
  s.secret = null;
  s.choice = null;
  s.events = [];
  const start = s.rooms[0],
    end = s.rooms[5];
  s.player.x = start.cx;
  s.player.y = start.cy;
  s.stairs = { x: end.cx, y: end.cy };
  const occupied = new Set([key(s.player), key(s.stairs)]);
  function free(room) {
    const cells = [];
    for (let y = room.y; y < room.y + room.h; y++)
      for (let x = room.x; x < room.x + room.w; x++)
        if (walkable(s, { x, y }) && !occupied.has(key({ x, y })))
          cells.push({ x, y });
    const p = pick(s, cells);
    if (!p) throw new Error("Room allocation exhausted");
    occupied.add(key(p));
    return p;
  }
  for (const [index, type] of [
    [0, "camp"],
    [1, "shrine"],
    [2, "treasure"],
    [4, "armory"],
  ])
    s.features.push({ ...free(s.rooms[index]), type, used: false });
  s.items.push({ ...free(start), item: "potion" });
  for (const roomIndex of [1, 2, 3, 4, 5]) {
    let count = roomIndex === 3 ? 1 : 1 + (s.floor > 4 ? 1 : 0);
    if (roomIndex !== 3 && crowd && random(s) < crowd) count++;
    for (let n = 0; n < count; n++) {
      s.enemies.push(spawn(s, free(s.rooms[roomIndex]), roomIndex === 3));
    }
  }
  if (boss) {
    const name =
      s.floor === 4
        ? "Orc Chieftain"
        : s.floor === 8
          ? "Vampire Lord"
          : pick(s, ["Ancient Dragon", "Demon King", "Archlich"]);
    const kind =
      name === "Archlich"
        ? "summoner"
        : name.includes("Dragon")
          ? "breath"
          : name.includes("Demon")
            ? "charge"
            : s.floor === 4
              ? "slam"
              : "drain";
    const hp = Math.round(
      (s.floor === 10 ? 150 : s.floor === 8 ? 100 : 65) * tough,
    );
    s.enemies.push({
      id: s.nextId++,
      ...free(end),
      name,
      sprite: name,
      kind,
      color: "#df9378",
      hp,
      maxHp: hp,
      attack: Math.round((5 + s.floor) * fierce),
      defense: Math.floor(s.floor / 3),
      xp: s.floor === 10 ? 180 : s.floor * 15,
      boss: true,
      phase: 1,
      intent: null,
    });
  }
  if (s.floor % 3 === 0)
    s.features.push({
      ...free(s.rooms[pick(s, [1, 4])]),
      type: "merchant",
      used: false,
      stock: stockShop(s),
    });
  else if (s.floor > 1 && random(s) < 0.75) {
    const fresh = Object.keys(EVENTS).filter((id) => !s.told.includes(id));
    if (fresh.length) {
      const type = pick(s, fresh);
      s.told.push(type);
      s.features.push({
        ...free(s.rooms[pick(s, [1, 3, 4])]),
        type,
        used: false,
      });
    }
  }
  if (s.floor > 1) {
    let spots = trapSpots(s).filter((p) => !occupied.has(key(p)));
    for (let n = 2 + Math.floor(s.floor / 3); n && spots.length; n--) {
      const spot = pick(s, spots);
      // Keep traps apart so that two of them never close off a passage.
      spots = spots.filter(
        (p) => Math.max(Math.abs(p.x - spot.x), Math.abs(p.y - spot.y)) > 2,
      );
      s.traps.push({
        ...spot,
        type: pick(s, Object.keys(TRAPS)),
        known: false,
        sprung: false,
      });
    }
    if (random(s) < 0.7) s.secret = hideVault(s);
  }
  s.player.guard = false;
  s.player.evade = false;
  s.player.poison = s.player.web = s.player.weak = 0;
  s.player.cooldown = 0;
  s.player.cooldown2 = 0;
  s.player.hidden = 0;
  s.player.mist = worn(s, "mist");
  s.player.secondWind = false;
  s.player.charges = capacity(s);
  message(
    s,
    `Floor ${s.floor}, ${LAYOUTS[s.layout].name.toLowerCase()}. ${LAYOUTS[s.layout].text}`,
  );
  updateVisibility(s);
}
export function visibleFrom(s, a, b) {
  let x = a.x,
    y = a.y,
    dx = Math.abs(b.x - x),
    dy = -Math.abs(b.y - y),
    sx = x < b.x ? 1 : -1,
    sy = y < b.y ? 1 : -1,
    err = dx + dy;
  while (x !== b.x || y !== b.y) {
    const e = 2 * err,
      ox = x,
      oy = y;
    if (e >= dy) {
      err += dy;
      x += sx;
    }
    if (e <= dx) {
      err += dx;
      y += sy;
    }
    if (x !== ox && y !== oy && s.map[oy]?.[x] === 1 && s.map[y]?.[ox] === 1)
      return false;
    if (x === b.x && y === b.y) return true;
    if (s.map[y]?.[x] !== 0) return false;
  }
  return true;
}
export function updateVisibility(s) {
  s.visible.fill(false);
  const p = s.player;
  for (let y = Math.max(0, p.y - 7); y <= Math.min(HEIGHT - 1, p.y + 7); y++)
    for (let x = Math.max(0, p.x - 7); x <= Math.min(WIDTH - 1, p.x + 7); x++)
      if (Math.hypot(x - p.x, y - p.y) <= 7 && visibleFrom(s, p, { x, y })) {
        s.visible[y * WIDTH + x] = true;
        s.explored[y * WIDTH + x] = true;
      }
  // Traps show themselves a few steps away, never underfoot by surprise.
  for (const trap of s.traps)
    if (!trap.known && distance(trap, p) <= 4 && s.visible[key(trap)]) {
      trap.known = true;
      message(
        s,
        `You spot a ${TRAPS[trap.type].name}. ${TRAPS[trap.type].text}`,
      );
    }
  const { secret } = s;
  if (
    secret &&
    !secret.hinted &&
    distance(secret, p) <= 3 &&
    s.visible[key(secret)]
  ) {
    secret.hinted = true;
    message(
      s,
      "A cold draught seeps from a cracked wall. Walk into it.",
      "good",
    );
  }
}
export function grantXP(s, xp) {
  const p = s.player;
  p.xp += xp;
  s.totalXp += xp;
  while (p.xp >= p.nextXp) {
    p.xp -= p.nextXp;
    p.level++;
    p.nextXp = Math.ceil(p.nextXp * 1.38);
    p.maxHp += 4;
    p.attack++;
    if (p.level % 3 === 0) p.defense++;
    p.hp = Math.min(stats(s).maxHp, p.hp + 8);
    if (p.level % 2 === 0) s.pendingPerks++;
    if (p.level === POWER_LEVEL) {
      const { name, help } = CLASSES[p.class].power;
      message(s, `New ability: ${name}. ${help}`, "good");
    }
    message(s, `Level ${p.level}! +4 maximum HP, +1 attack.`, "good");
    event(s, "level", p);
  }
}
export function perkOptions(s) {
  if (s.choice?.type === "perk") return s.choice.options;
  const pool = Object.keys(PERKS).filter(
      (id) =>
        (!PERKS[id].unlock || s.unlocks >= PERKS[id].unlock) &&
        !(PERKS[id].once && s.player.perks.includes(id)),
    ),
    // One dependable stat, then two chances to build something.
    options = [pick(s, ["might", "vigor"])];
  while (options.length < 3)
    options.push(
      pick(
        s,
        pool.filter((id) => !options.includes(id)),
      ),
    );
  s.choice = { type: "perk", options };
  return options;
}
export function choose(s, index) {
  if (
    s.status !== "playing" ||
    !s.choice ||
    !Number.isInteger(index) ||
    !s.choice.options[index]
  )
    return false;
  const id = s.choice.options[index];
  if (s.choice.type === "shop") return buy(s, index);
  if (s.choice.type === "event") return resolveEvent(s, index);
  if (s.choice.type === "perk") {
    s.player.perks.push(id);
    if (id === "vigor") s.player.hp += 8;
    if (id === "scholar")
      s.player.charges = Math.min(capacity(s), s.player.charges + 2);
    s.pendingPerks--;
    message(s, `Learned ${PERKS[id].name}.`, "good");
  } else {
    if (s.player.inventory.length >= 20) {
      message(s, "Backpack full. Make room before claiming this reward.");
      return false;
    }
    s.player.inventory.push(id);
    message(s, `Claimed ${ITEMS[id].name}.`, "good");
    event(s, "loot", s.player);
  }
  s.choice = null;
  return true;
}
/** Closes a merchant or an event without taking anything. */
export function leave(s) {
  if (!["shop", "event"].includes(s.choice?.type)) return false;
  s.choice = null;
  return true;
}
function buy(s, index) {
  const p = s.player,
    id = s.choice.options[index],
    shop = s.features.find((f) => f.type === "merchant");
  if (!shop || p.gold < priceOf(id) || p.inventory.length >= 20) return false;
  p.gold -= priceOf(id);
  p.inventory.push(id);
  shop.stock.splice(index, 1);
  s.choice.options = [...shop.stock];
  message(s, `Bought ${ITEMS[id].name}.`, "good");
  event(s, "coin", p);
  return true;
}
/** Sells one unworn piece of gear while the merchant's stall is open. */
export function sell(s, index) {
  const p = s.player,
    id = p.inventory[index],
    item = ITEMS[id],
    value = item && saleOf(id);
  if (s.choice?.type !== "shop" || !item || item.heal) return false;
  p.inventory.splice(index, 1);
  p.gold += value;
  message(s, `Sold ${item.name} for ${value} gold.`, "good");
  event(s, "coin", p);
  return true;
}
/** Whether the hero can pay what an event option asks. */
export function affordable(s, option) {
  const p = s.player;
  return (
    p.gold >= (option.gold || 0) &&
    (!option.hp || p.hp > option.hp) &&
    (!option.vial || p.inventory.some((id) => ITEMS[id].heal))
  );
}
function relics(s, pool, rare = false) {
  const options = rare ? [rareFind(s)] : [];
  while (options.length < 3) {
    const id = pick(s, pool);
    if (!options.includes(id)) options.push(id);
  }
  s.choice = { type: "loot", options };
}
function resolveEvent(s, index) {
  const p = s.player,
    type = s.choice.event,
    place = s.features.find((f) => f.type === type && !f.used);
  if (!place || !affordable(s, EVENTS[type].options[index])) return false;
  const full = p.inventory.length >= 20;
  if (full && ["fountain1", "captive0"].includes(type + index)) {
    message(s, "Make room in your backpack first.");
    return false;
  }
  s.choice = null;
  place.used = true;
  const deed = {
    fountain0() {
      const luck = random(s);
      if (luck < 0.5) {
        p.hp = stats(s).maxHp;
        p.poison = p.weak = 0;
        event(s, "heal", p, "RESTORED");
        message(s, "Warmth floods through you. Full health!", "good");
      } else if (luck < 0.8) {
        p.maxHp += 4;
        p.hp += 4;
        event(s, "level", p);
        message(s, "You feel sturdier: +4 maximum HP.", "good");
      } else {
        p.poison = 5;
        message(s, "Foul water! You are poisoned.", "bad");
      }
    },
    fountain1() {
      p.inventory.push("potion");
      event(s, "loot", p);
      message(s, "You fill a Crimson vial.", "good");
    },
    altar0() {
      p.hp -= 10;
      p.attack++;
      event(s, "hurt", p, "10");
      message(s, "The altar drinks. +1 attack.", "good");
    },
    altar1() {
      p.gold -= 40;
      p.defense++;
      event(s, "level", p);
      message(s, "The gold melts away. +1 defense.", "good");
    },
    captive0() {
      relics(s, lootPool(s.floor + 1));
      const spots = [];
      for (let y = p.y - 5; y <= p.y + 5; y++)
        for (let x = p.x - 5; x <= p.x + 5; x++) {
          const spot = { x, y };
          if (
            distance(spot, p) > 2 &&
            vacant(s, spot) &&
            !inCamp(s, spot) &&
            nextStep(s, p, spot)
          )
            spots.push(spot);
        }
      for (let n = 0; n < 2 && spots.length; n++)
        s.enemies.push(spawn(s, spots.splice(integer(s, spots.length), 1)[0]));
      event(s, "danger", p);
      message(s, "The captive is free, and the guards heard it!", "bad");
    },
    captive1() {
      p.inventory.splice(
        p.inventory.findIndex((id) => ITEMS[id].heal),
        1,
      );
      for (let y = 0; y < HEIGHT; y++)
        for (let x = 0; x < WIDTH; x++)
          if (
            walkable(s, { x, y }) ||
            DIRS.some(([dx, dy]) => walkable(s, { x: x + dx, y: y + dy }))
          )
            s.explored[y * WIDTH + x] = true;
      for (const trap of s.traps) trap.known = true;
      event(s, "loot", p);
      message(s, "They sketch the whole floor, traps and all.", "good");
    },
    tome0() {
      p.maxHp -= 8;
      grantXP(s, p.nextXp - p.xp);
      p.hp = Math.min(p.hp, stats(s).maxHp);
      message(s, "Knowledge has its price: -8 maximum HP.", "bad");
    },
    tome1() {
      p.hp = Math.min(stats(s).maxHp, p.hp + 15);
      event(s, "heal", p, "+15");
      message(s, "It burns for a long time.", "good");
    },
  };
  deed[type + index]();
  return true;
}
/** Breaks the cracked wall and opens the vault behind it. */
function openVault(s) {
  const { secret } = s,
    { x, y, w, h } = secret.room;
  secret.found = true;
  s.map[secret.y][secret.x] = 0;
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) s.map[yy][xx] = 0;
  s.features.push({
    x: x + Math.floor(w / 2),
    y,
    type: "hoard",
    used: false,
  });
  event(s, "impact", secret);
  message(s, "The wall crumbles. A hidden vault!", "good");
}
/** Fires an armed trap under the hero or a monster. */
function spring(s, trap, foe) {
  const p = s.player;
  trap.sprung = trap.known = true;
  event(s, "trap", trap, "");
  if (trap.type === "rune")
    ignite(
      s,
      [[0, 0], ...DIRS]
        .map(([dx, dy]) => ({ x: trap.x + dx, y: trap.y + dy }))
        .filter((t) => walkable(s, t)),
    );
  if (foe) {
    message(s, `${foe.name} blunders into a ${TRAPS[trap.type].name}!`, "good");
    damageEnemy(
      s,
      foe,
      (8 + s.floor * 2) * (knows(s, "trapper") ? 2 : 1) + foe.defense,
      true,
    );
    return;
  }
  message(s, `You set off a ${TRAPS[trap.type].name}!`, "bad");
  if (trap.type === "spikes")
    hurtPlayer(
      s,
      stats(s).defense + 3 + Math.ceil(s.floor / 2),
      "a spike trap",
    );
  if (trap.type === "gas")
    p.poison = Math.max(p.poison, knows(s, "ironwill") ? 2 : 4);
}
/** The live trap the hero stands on, unless they know better. */
const underfoot = (s) => (knows(s, "trapper") ? undefined : armed(s, s.player));
const armed = (s, at) => s.traps.find((t) => !t.sprung && same(t, at));
const inCamp = (s, p) => {
  const camp = s.rooms[0];
  return (
    p.x >= camp.x &&
    p.x < camp.x + camp.w &&
    p.y >= camp.y &&
    p.y < camp.y + camp.h
  );
};
const vacant = (s, p) =>
  walkable(s, p) && !same(p, s.player) && !s.enemies.some((e) => same(e, p));
function thrall(s, tile) {
  s.enemies.push({
    ...tile,
    id: s.nextId++,
    name: "Bone thrall",
    sprite: "Skeleton",
    kind: "melee",
    color: "#d6caac",
    hp: 16,
    maxHp: 16,
    attack: 7,
    defense: 1,
    xp: 0,
    summoned: true,
    intent: null,
  });
}
function blink(s, e) {
  const spots = [];
  for (let y = e.y - 4; y <= e.y + 4; y++)
    for (let x = e.x - 4; x <= e.x + 4; x++) {
      const p = { x, y },
        d = distance(p, s.player);
      if (
        d > 1 &&
        d < 5 &&
        vacant(s, p) &&
        !inCamp(s, p) &&
        visibleFrom(s, s.player, p)
      )
        spots.push(p);
    }
  if (!spots.length) return;
  event(s, "blink", { x: e.x, y: e.y });
  const spot = pick(s, spots);
  e.x = spot.x;
  e.y = spot.y;
  event(s, "blink", { x: e.x, y: e.y });
}
function split(s, e) {
  const spots = [e, ...DIRS.map(([dx, dy]) => ({ x: e.x + dx, y: e.y + dy }))]
    .map(({ x, y }) => ({ x, y }))
    .filter((p) => vacant(s, p))
    .slice(0, 2);
  const hp = Math.max(3, Math.round(e.maxHp / 3));
  for (const spot of spots)
    s.enemies.push({
      ...spot,
      id: s.nextId++,
      name: "Slimeling",
      sprite: "Slime",
      kind: "melee",
      color: e.color,
      hp,
      maxHp: hp,
      attack: Math.max(1, e.attack - 2),
      defense: 0,
      xp: 1,
      small: true,
      intent: null,
      recovery: 1,
    });
}
function damageEnemy(s, e, amount, bolt = false) {
  if (s.status !== "playing" || e.hp <= 0) return;
  const trait = traitOf(e);
  if (trait === "Bat" && !bolt && !e.fluttered) {
    e.fluttered = true;
    event(s, "block", e, "MISS");
    return;
  }
  if (s.player.perks.includes("execution") && e.hp < e.maxHp / 2) amount += 4;
  if (knows(s, "opening") && e.hp === e.maxHp) amount += 5;
  if (e.kind === "summoner" && e.exposed) amount += 4;
  let damage = Math.max(
    1,
    Math.round(amount * (0.9 + random(s) * 0.2)) - e.defense,
  );
  if (trait === "Golem" && !e.recovery && !e.stun)
    damage = Math.ceil(damage / 2);
  e.hurtTurn = s.turn;
  e.hp = Math.max(0, e.hp - damage);
  event(s, "hit", e, String(damage));
  if (e.hp > 0) {
    if (trait === "Ghost") {
      e.blinks = !e.blinks;
      if (e.blinks) blink(s, e);
    }
    if (trait === "Orc" && !e.rage && e.hp < e.maxHp / 2) {
      e.rage = true;
      e.attack += 2;
      message(s, `${e.name} flies into a rage!`, "bad");
    }
    return;
  }
  if (trait === "Skeleton" && !e.risen) {
    e.risen = true;
    e.bones = 3;
    e.hp = 1;
    e.intent = null;
    message(s, `${e.name} collapses. Smash the bones before it rises!`);
    return;
  }
  s.enemies = s.enemies.filter((other) => other !== e);
  if (!e.small) s.kills++;
  if (e.loot) {
    s.items.push({ x: e.x, y: e.y, item: e.loot });
    message(s, `Your ${ITEMS[e.loot].name} lies where the thief fell.`, "good");
  }
  if (trait === "Slime") split(s, e);
  if (!e.small && !e.summoned) {
    earn(s, 1 + Math.ceil(s.floor / 3) + (e.boss ? 25 : e.elite ? 10 : 0), e);
  }
  grantXP(s, e.xp);
  s.player.hp = Math.min(stats(s).maxHp, s.player.hp + stats(s).leech);
  if (s.player.class === "Mage" && s.kills % 3 === 0)
    s.player.charges = Math.min(capacity(s), s.player.charges + 1);
  if (e.elite || e.boss) {
    const item =
      e.boss || random(s) < 0.35 ? rareFind(s) : pick(s, lootPool(s.floor));
    s.items.push({ x: e.x, y: e.y, item });
    message(s, `${e.name} defeated. A relic remains.`, "good");
  } else if (!e.summoned && !e.small && random(s) < 0.15)
    s.items.push({ x: e.x, y: e.y, item: s.floor > 5 ? "greater" : "potion" });
  if (e.boss) {
    s.guardians++;
    message(s, "The guardian seal is broken.", "good");
    if (s.floor === 10) {
      s.status = "won";
      s.cause = `Defeated ${e.name}`;
      s.choice = null;
      event(s, "victory", s.player);
    }
  }
}
/** Returns true when the blow lands unblocked, so its side effects apply. */
function hurtPlayer(s, amount, source) {
  const p = s.player;
  if (s.status !== "playing") return false;
  if (p.mist) {
    p.mist = false;
    event(s, "block", p, "MIST");
    message(s, "The blow passes through your cloak of mist.", "good");
    return false;
  }
  if (p.evade) {
    p.evade = false;
    p.empowered = true;
    event(s, "block", p, "DODGE");
    return false;
  }
  const guarded = p.guard;
  let damage = Math.max(1, amount - stats(s).defense);
  if (p.guard) {
    damage = Math.max(0, Math.floor(damage * 0.25));
    p.empowered = p.class === "Fighter";
    event(s, "block", p, "GUARD");
  }
  p.hp = Math.max(0, p.hp - damage);
  event(s, "hurt", p, String(damage));
  if (!p.hp && worn(s, "phoenix")) {
    p.equipment.accessory = null;
    p.hp = Math.ceil(stats(s).maxHp / 2);
    event(s, "phoenix", p);
    message(s, "The phoenix plume burns, and you rise from its ashes!", "good");
  }
  if (!p.hp && p.perks.includes("veteran") && !p.secondWind) {
    p.hp = 1;
    p.secondWind = true;
    message(s, "Second wind saved you. Reach a shrine!", "good");
  }
  if (!p.hp) {
    s.status = "dead";
    s.cause = source;
    s.choice = null;
    event(s, "death", p);
    message(s, `Felled by ${source}.`, "bad");
  }
  return !guarded && s.status === "playing";
}
/** Side effects of a monster's unblocked hit. */
function afflict(s, e) {
  const p = s.player,
    trait = traitOf(e),
    tough = knows(s, "ironwill");
  if (trait === "Zombie") {
    p.poison = Math.max(p.poison, tough ? 1 : 3);
    message(s, "Poisoned! Potions, camps and shrines cure it.", "bad");
  }
  if (trait === "Spider" && !tough) {
    p.web = 1;
    message(s, "Webbed! Your next move only tears you free.", "bad");
  }
  if (trait === "Wraith" && !tough) {
    p.weak = 3;
    message(s, "Weakened: -3 attack for three turns.", "bad");
  }
  if (trait === "Vampire") {
    const healed = Math.min(5, e.maxHp - e.hp);
    e.hp += healed;
    if (healed) event(s, "heal", e, `+${healed}`);
  }
  if (trait === "Goblin" && !e.loot) {
    const index = p.inventory.findIndex((id) => ITEMS[id].heal);
    if (index >= 0) {
      e.loot = p.inventory.splice(index, 1)[0];
      e.flee = 8;
      message(s, `${e.name} stole your ${ITEMS[e.loot].name}!`, "bad");
    }
  }
  if (trait === "Rat") retreat(s, e);
  if (trait === "Ogre") {
    const dx = Math.sign(p.x - e.x),
      dy = dx ? 0 : Math.sign(p.y - e.y);
    for (let n = 0; n < 2; n++) {
      const tile = { x: p.x + dx, y: p.y + dy };
      if (!vacant(s, tile)) {
        if (!walkable(s, tile)) hurtPlayer(s, stats(s).defense + 3, e.name);
        break;
      }
      p.x = tile.x;
      p.y = tile.y;
    }
    if (s.status === "playing") pickup(s);
  }
}
/** A monster's attack lands: harm, side effects, then thorns. */
function assault(s, e, amount) {
  const close = distance(e, s.player) === 1;
  if (hurtPlayer(s, amount, e.name)) afflict(s, e);
  const { thorns } = stats(s);
  if (close && thorns) damageEnemy(s, e, thorns + e.defense, true);
}
/** Freezes or stuns a monster and breaks its wind-up. Guardians shrug it off. */
function stun(s, e, turns) {
  if (e.boss || !s.enemies.includes(e)) return;
  e.stun = Math.max(e.stun || 0, turns);
  e.intent = null;
}
/** Step to the neighbouring tile farthest from the player. */
function retreat(s, e) {
  const best = DIRS.map(([dx, dy]) => ({ x: e.x + dx, y: e.y + dy }))
    .filter((t) => vacant(s, t) && !inCamp(s, t))
    .sort((a, b) => distance(b, s.player) - distance(a, s.player))[0];
  if (!best || distance(best, s.player) <= distance(e, s.player)) return false;
  e.x = best.x;
  e.y = best.y;
  return true;
}
function ignite(s, tiles) {
  for (const { x, y } of tiles) {
    const old = s.hazards.find((h) => h.x === x && h.y === y);
    if (old) old.turns = 3;
    else if (!same({ x, y }, s.stairs)) s.hazards.push({ x, y, turns: 3 });
  }
}
/** Poison, burning ground and fading weakness, after the player acts. */
function tickAilments(s) {
  const p = s.player;
  if (p.weak) p.weak--;
  if (p.poison) {
    p.poison--;
    // Poison wears you down but never lands the killing blow.
    if (p.hp > 1) {
      const loss = Math.min(2, p.hp - 1);
      p.hp -= loss;
      event(s, "hurt", p, String(loss));
    }
  }
  if (s.hazards.some((h) => same(h, p)))
    hurtPlayer(s, stats(s).defense + 3, "burning ground");
  s.hazards = s.hazards.filter((h) => --h.turns > 0);
}
function pickup(s) {
  for (const item of [...s.items])
    if (same(item, s.player) && s.player.inventory.length < 20) {
      s.player.inventory.push(item.item);
      s.items.splice(s.items.indexOf(item), 1);
      message(s, `Found ${ITEMS[item.item].name}.`, "good");
      event(s, "loot", s.player);
    }
  if (s.items.some((i) => same(i, s.player)))
    message(s, "Backpack full (20). Drop or use an item, then Use to collect.");
}
export function nextStep(s, from, to) {
  const blocked = new Set(s.enemies.filter((e) => e !== from).map(key));
  const seen = new Set([key(from)]),
    queue = [{ x: from.x, y: from.y, first: null }];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    for (const [dx, dy] of DIRS) {
      const n = { x: p.x + dx, y: p.y + dy };
      if (!walkable(s, n) || seen.has(key(n)) || blocked.has(key(n))) continue;
      const first = p.first || n;
      if (same(n, to)) return first;
      seen.add(key(n));
      queue.push({ ...n, first });
    }
  }
  return null;
}
function threat(s, e) {
  const p = s.player,
    dx = Math.sign(p.x - e.x),
    dy = Math.sign(p.y - e.y),
    trait = traitOf(e);
  if (trait === "Giant" && distance(e, p) > 1)
    return [[0, 0], ...DIRS]
      .map(([ox, oy]) => ({ x: p.x + ox, y: p.y + oy }))
      .filter((t) => walkable(s, t));
  if (trait === "Dragon Whelp") {
    const lane = [];
    for (let n = 1; n <= 3; n++) {
      const tile = { x: e.x + dx * n, y: e.y + dy * n };
      if (!walkable(s, tile)) break;
      lane.push(tile);
    }
    return lane;
  }
  if (trait === "Wolf") return [{ x: p.x, y: p.y }];
  if (["breath", "charge", "ranged"].includes(e.kind)) {
    if (e.kind === "ranged") return [{ x: p.x, y: p.y }];
    const horizontal = Math.abs(p.x - e.x) >= Math.abs(p.y - e.y),
      tiles = [];
    for (let n = 1; n <= 7; n++) {
      const tile = {
        x: e.x + (horizontal ? dx * n : 0),
        y: e.y + (horizontal ? 0 : dy * n),
      };
      if (!walkable(s, tile)) break;
      tiles.push(tile);
      if (e.phase === 2 && e.kind === "breath")
        for (const offset of [-1, 1]) {
          const side = {
            x: tile.x + (horizontal ? 0 : offset),
            y: tile.y + (horizontal ? offset : 0),
          };
          if (walkable(s, side)) tiles.push(side);
        }
    }
    return tiles;
  }
  if (e.kind === "summoner") return [];
  if (e.kind === "heavy") return [{ x: p.x, y: p.y }];
  const tiles = [];
  for (let y = e.y - 2; y <= e.y + 2; y++)
    for (let x = e.x - 2; x <= e.x + 2; x++)
      if (
        distance(e, { x, y }) <= (e.phase === 2 ? 2 : 1) &&
        walkable(s, { x, y })
      )
        tiles.push({ x, y });
  return tiles;
}
function enemyTurn(s) {
  for (const e of [...s.enemies]) {
    if (s.status !== "playing") break;
    if (!s.enemies.includes(e)) continue;
    if (e.boss && e.hp <= e.maxHp / 2 && e.phase === 1) {
      e.phase = 2;
      message(
        s,
        e.kind === "charge"
          ? `${e.name}: phase II! Charges are faster, with no recovery turn.`
          : `${e.name}: phase II! Larger threats, stronger attacks.`,
        "bad",
      );
      event(s, "danger", e);
    }
    const trait = traitOf(e);
    if (e.cool) e.cool--;
    if (e.burn && !e.bones) {
      e.burn--;
      damageEnemy(s, e, 3 + e.defense, true);
      if (s.status !== "playing") break;
      if (!s.enemies.includes(e)) continue;
    }
    if (e.bones) {
      if (--e.bones === 0) {
        e.hp = Math.ceil(e.maxHp / 2);
        event(s, "rise", e);
        message(s, `${e.name} pulls itself back together!`, "bad");
      }
      continue;
    }
    if (e.stun) {
      e.stun--;
      continue;
    }
    if (trait === "Troll" && e.hp < e.maxHp && e.hurtTurn !== s.turn - 1) {
      const healed = Math.min(3, e.maxHp - e.hp);
      e.hp += healed;
      event(s, "heal", e, `+${healed}`);
    }
    if (e.intent) {
      const intent = e.intent;
      e.intent = null;
      e.recovery = (e.kind === "charge" && e.phase === 2) || e.rage ? 0 : 1;
      if (e.kind === "summoner") {
        for (const [dx, dy] of DIRS) {
          const tile = { x: e.x + dx, y: e.y + dy };
          if (!vacant(s, tile)) continue;
          if (
            s.enemies.filter((other) => other.summoned).length >=
            (e.phase === 2 ? 4 : 2)
          )
            break;
          thrall(s, tile);
        }
        e.exposed = 3;
        message(s, "The Archlich is exposed: strikes deal +4 damage!");
      } else if (intent.raise) {
        const spots = DIRS.map(([dx, dy]) => ({
          x: e.x + dx,
          y: e.y + dy,
        })).filter((t) => vacant(s, t) && !inCamp(s, t));
        if (spots.length) {
          const spot = pick(s, spots);
          thrall(s, spot);
          event(s, "rise", spot);
          message(s, `${e.name} raises a bone thrall!`, "bad");
        }
        e.cool = 7;
      } else {
        if (trait === "Wolf") {
          // The leap ends beside the marked tile, or on it if the prey moved.
          const target = intent.tiles[0],
            dx = Math.sign(target.x - e.x),
            dy = Math.sign(target.y - e.y);
          while (
            !same(e, target) &&
            vacant(s, { x: e.x + dx, y: e.y + dy }) &&
            !inCamp(s, { x: e.x + dx, y: e.y + dy })
          ) {
            e.x += dx;
            e.y += dy;
          }
        }
        event(s, "strike", e);
        if (trait === "Giant" && intent.thrown)
          for (const t of intent.tiles) event(s, "impact", t);
        if (trait === "Demon" || trait === "Dragon Whelp")
          ignite(s, intent.tiles);
        if (intent.tiles.some((t) => same(t, s.player))) {
          assault(s, e, e.attack + (e.phase === 2 ? 2 : 0));
          if (e.kind === "drain") e.hp = Math.min(e.maxHp, e.hp + 6);
        }
        if (
          trait === "Minotaur" &&
          !intent.tiles.some((t) => same(t, s.player))
        ) {
          e.recovery = 3;
          event(s, "block", e, "CRASH");
        }
        if (e.kind === "charge" && s.status === "playing")
          for (const t of intent.tiles) {
            if (
              same(t, s.player) ||
              inCamp(s, t) ||
              s.enemies.some((o) => o !== e && same(o, t))
            )
              break;
            e.x = t.x;
            e.y = t.y;
          }
      }
      continue;
    }
    if (e.exposed) {
      e.exposed--;
      continue;
    }
    if (e.recovery) {
      e.recovery--;
      continue;
    }
    // The arrival chamber is a true sanctuary; enemies never pursue inside it.
    if (inCamp(s, s.player)) continue;
    if (s.player.hidden && !e.boss) continue;
    if (e.flee) {
      e.flee--;
      if (retreat(s, e) || distance(e, s.player) > 1) continue;
    }
    const d = distance(e, s.player);
    if (d > 10) continue;
    const sight = visibleFrom(s, e, s.player);
    const aligned = e.x === s.player.x || e.y === s.player.y;
    if (
      trait === "Lich" &&
      sight &&
      !e.cool &&
      s.enemies.filter((other) => other.summoned).length < 2
    ) {
      e.intent = { tiles: [], raise: true };
      event(s, "danger", e);
      continue;
    }
    const canThreat =
      trait === "Wolf"
        ? d > 1 && d < 4 && aligned && sight && !e.cool
        : trait === "Giant" && d > 1
          ? d < 6 && sight && !e.cool
          : trait === "Dragon Whelp"
            ? d < 4 && aligned && sight
            : trait === "Minotaur"
              ? d < 7 && aligned && sight
              : e.kind === "melee"
                ? false
                : e.kind === "heavy"
                  ? d === 1
                  : e.kind === "ranged"
                    ? d <= 5 && sight
                    : ["slam", "drain"].includes(e.kind)
                      ? d <= 2
                      : d <= 7 && sight;
    if (canThreat) {
      e.intent = { tiles: threat(s, e) };
      if (trait === "Giant" && d > 1) e.intent.thrown = true;
      if (trait === "Wolf" || e.intent.thrown) e.cool = 5;
      event(s, "danger", e);
      continue;
    }
    if (d === 1) {
      assault(s, e, e.attack);
      continue;
    }
    const next = nextStep(s, e, s.player);
    if (next && !inCamp(s, next)) {
      e.x = next.x;
      e.y = next.y;
    }
  }
  s.player.guard = false;
  s.player.evade = false;
  if (s.player.hidden) s.player.hidden--;
}
function melee(s, e) {
  const p = s.player,
    st = stats(s),
    empowered = p.empowered;
  p.empowered = false;
  const bonus = empowered
    ? 4 + st.opportunity + p.perks.filter((id) => id === "scholar").length * 3
    : 0;
  event(s, "lunge", { ...p, dx: e.x - p.x, dy: e.y - p.y });
  p.hidden = 0;
  damageEnemy(s, e, st.attack + bonus);
  if (s.enemies.includes(e)) {
    if (worn(s, "burn")) e.burn = 3;
    if (worn(s, "frost") && !e.frosted) {
      e.frosted = true;
      stun(s, e, 1);
    }
  } else if (worn(s, "oath")) p.empowered = true;
  if (empowered && p.class === "Fighter")
    for (const other of [...s.enemies])
      if (distance(p, other) === 1) damageEnemy(s, other, st.attack);
}
/** Second class ability. Returns false, for free, when it would do nothing. */
function usePower(s, dx, dy) {
  const p = s.player,
    st = stats(s),
    { name, cooldown } = CLASSES[p.class].power,
    inSight = (range) =>
      s.enemies.filter((e) => distance(e, p) <= range && s.visible[key(e)]);
  if (p.level < POWER_LEVEL) {
    message(s, `${name} opens at level ${POWER_LEVEL}.`);
    return false;
  }
  if (p.cooldown2) {
    message(s, `${name} ready in ${p.cooldown2} turns.`);
    return false;
  }
  if (p.class === "Fighter") {
    if (!dx && !dy) return false;
    let moved = 0,
      foe;
    while (moved < 4) {
      const tile = { x: p.x + dx, y: p.y + dy };
      foe = s.enemies.find((e) => same(e, tile));
      if (foe || !walkable(s, tile)) break;
      p.x = tile.x;
      p.y = tile.y;
      moved++;
      event(s, "step", p);
    }
    foe ??= s.enemies.find((e) => same(e, { x: p.x + dx, y: p.y + dy }));
    if (!moved && !foe) return false;
    p.web = 0;
    if (foe) {
      event(s, "lunge", { ...p, dx, dy });
      event(s, "bash", foe);
      damageEnemy(s, foe, st.attack + 4);
      const back = { x: foe.x + dx, y: foe.y + dy };
      if (
        s.enemies.includes(foe) &&
        !foe.boss &&
        vacant(s, back) &&
        !inCamp(s, back)
      ) {
        foe.x = back.x;
        foe.y = back.y;
        const trap = armed(s, back);
        if (trap && !FLIERS.test(foe.sprite || "")) spring(s, trap, foe);
      }
      stun(s, foe, 2);
    }
    pickup(s);
  } else if (p.class === "Rogue") {
    p.hidden = 3;
    p.empowered = true;
    for (const e of s.enemies) if (!e.boss) e.intent = null;
    event(s, "smoke", p);
    message(s, "You vanish in a cloud of smoke.", "good");
  } else {
    const frost = p.class === "Mage",
      struck = inSight(frost ? 3 : 4);
    if (!struck.length) {
      message(s, "No monster is close enough.");
      return false;
    }
    event(s, frost ? "nova" : "sunburst", p);
    for (const e of struck) {
      const holy = !frost && UNDEAD.test(e.sprite || "");
      damageEnemy(
        s,
        e,
        frost
          ? st.attack + Math.floor(st.bolt / 2)
          : (st.attack + 3) * (holy ? 1.5 : 1),
        true,
      );
      if (frost) stun(s, e, 2);
    }
    if (!frost && s.status === "playing") {
      const healed = Math.min(struck.length * 2, stats(s).maxHp - p.hp);
      p.hp += healed;
      if (healed) event(s, "heal", p, `+${healed}`);
    }
  }
  p.cooldown2 = recharge(s, cooldown + 1, 3);
  return true;
}
/** Explains a monster's ability the first time it is seen in a run. */
function introduce(s) {
  for (const e of s.enemies) {
    const trait = traitOf(e);
    if (!trait || s.met.includes(trait) || !s.visible[key(e)]) continue;
    s.met.push(trait);
    message(s, `${trait}: ${TRAITS[trait]}`);
  }
}
export function act(s, action) {
  if (s.status !== "playing" || s.choice || s.pendingPerks) return false;
  const p = s.player;
  s.events = [];
  let spent = false;
  const { type, dx = 0, dy = 0 } = action;
  if (
    ["move", "ability", "reach", "power"].includes(type) &&
    (dx || dy) &&
    !DIRS.some((d) => d[0] === dx && d[1] === dy)
  )
    return false;
  if (type === "move") {
    if (!dx && !dy) return false;
    const dest = { x: p.x + dx, y: p.y + dy };
    const crack = s.secret && !s.secret.found && same(dest, s.secret);
    if (!walkable(s, dest) && !crack) return false;
    const enemy = s.enemies.find((e) => same(e, dest));
    if (enemy) melee(s, enemy);
    else if (crack) openVault(s);
    else if (p.web) {
      p.web = 0;
      message(s, "You tear free of the web.");
      event(s, "wait", p);
    } else {
      p.x = dest.x;
      p.y = dest.y;
      pickup(s);
      event(s, "step", p);
    }
    spent = true;
  } else if (type === "wait") {
    spent = true;
    event(s, "wait", p);
  } else if (type === "reach") {
    if (!dx && !dy) return false;
    const st = stats(s);
    for (let n = 1; n <= st.reach; n++) {
      const tile = { x: p.x + dx * n, y: p.y + dy * n };
      if (!walkable(s, tile)) break;
      const e = s.enemies.find((e) => same(e, tile));
      if (e) {
        melee(s, e);
        spent = true;
        break;
      }
    }
    if (!spent) message(s, "No enemy in weapon range.");
  } else if (type === "ability") {
    if (p.class === "Fighter") {
      p.guard = true;
      spent = true;
      event(s, "block", p, "GUARD");
    }
    if (p.class === "Priest") {
      if (p.charges) {
        p.charges--;
        p.hp = Math.min(stats(s).maxHp, p.hp + 10);
        p.guard = true;
        spent = true;
        event(s, "heal", p, "WARD");
      } else message(s, "No sanctuary charges. Find a shrine.");
    }
    if (p.class === "Mage") {
      if (!p.charges) {
        message(
          s,
          "No arc charges. Shrines, new floors and every third kill restore them.",
        );
        return false;
      }
      if (!dx && !dy) return false;
      for (let n = 1; n <= 6; n++) {
        const tile = { x: p.x + dx * n, y: p.y + dy * n };
        if (!walkable(s, tile)) break;
        event(s, "bolt", tile);
        const e = s.enemies.find((e) => same(e, tile));
        if (e) {
          const force = stats(s).attack + stats(s).bolt + 4;
          p.hidden = 0;
          damageEnemy(s, e, force, true);
          const next =
            worn(s, "storm") &&
            s.enemies
              .filter(
                (o) =>
                  o !== e && distance(o, tile) < 4 && visibleFrom(s, tile, o),
              )
              .sort((a, b) => distance(a, tile) - distance(b, tile))[0];
          if (next) {
            event(s, "bolt", next);
            damageEnemy(s, next, Math.ceil(force / 2), true);
          }
          break;
        }
      }
      p.charges--;
      spent = true;
    }
    if (p.class === "Rogue") {
      if (p.cooldown) {
        message(s, `Shadowstep ready in ${p.cooldown} turns.`);
        return false;
      }
      if (!dx && !dy) return false;
      const threatened = s.enemies.some((e) =>
        e.intent?.tiles.some((tile) => same(tile, p)),
      );
      for (let n = 0; n < (stats(s).heavy ? 1 : 2); n++) {
        const tile = { x: p.x + dx, y: p.y + dy };
        if (!walkable(s, tile) || s.enemies.some((e) => same(e, tile))) break;
        p.x = tile.x;
        p.y = tile.y;
        spent = true;
      }
      if (spent) {
        p.evade = true;
        p.web = 0;
        if (threatened) p.empowered = true;
        p.cooldown = recharge(s, stats(s).heavy ? 5 : 4, 1);
        pickup(s);
        event(s, "dodge", p);
      }
    }
  } else if (type === "power") {
    if (!usePower(s, dx, dy)) return false;
    spent = true;
  } else if (type === "potion" || type === "use") {
    const index =
        type === "potion"
          ? p.inventory.findIndex((id) => ITEMS[id].heal)
          : action.index,
      item = ITEMS[p.inventory[index]];
    if (!item) return false;
    if (item.heal) {
      if (p.hp >= stats(s).maxHp) {
        message(s, "Already at full health.");
        return false;
      }
      const healing =
        item.heal +
        (p.class === "Priest" ? 4 : 0) +
        (knows(s, "alchemist") ? 8 : 0);
      p.hp = Math.min(stats(s).maxHp, p.hp + healing);
      p.inventory.splice(index, 1);
      p.poison = 0;
      event(s, "heal", p, `+${healing}`);
      spent = true;
    } else {
      const previous = p.equipment[item.type];
      p.equipment[item.type] = p.inventory[index];
      p.inventory.splice(index, 1);
      if (previous) p.inventory.push(previous);
      p.hp = Math.min(p.hp, stats(s).maxHp);
      message(s, `Equipped ${item.name}. One turn passes.`);
      spent = true;
    }
  } else if (type === "drop") {
    if (!p.inventory[action.index]) return false;
    s.items.push({
      x: p.x,
      y: p.y,
      item: p.inventory.splice(action.index, 1)[0],
    });
    message(s, "Item placed at your feet. Use picks it up.");
    spent = true;
  } else if (type === "interact") {
    if (same(p, s.stairs)) {
      if (s.enemies.some((e) => e.boss)) {
        message(s, "The guardian seals the descent. Defeat it first.", "bad");
        return false;
      }
      if (s.floor === 10) return false;
      s.floor++;
      s.turn++;
      p.hp = Math.min(stats(s).maxHp, p.hp + 6);
      generateFloor(s);
      event(s, "stairs", p);
      return true;
    }
    const close = s.features.filter((f) => distance(f, p) <= 1 && !f.used),
      f = close.find((f) => same(f, action)) || close[0];
    if (f) {
      if (f.type === "camp" || f.type === "shrine") {
        p.hp = Math.min(stats(s).maxHp, p.hp + (f.type === "camp" ? 12 : 20));
        p.charges = capacity(s);
        p.poison = p.weak = 0;
        event(s, "heal", p, "RESTORED");
        message(
          s,
          `${f.type === "camp" ? "Camp" : "Shrine"} restored health and ability charges. One use per floor.`,
          "good",
        );
      } else if (f.type === "merchant") {
        s.choice = { type: "shop", options: [...f.stock] };
      } else if (Object.hasOwn(EVENTS, f.type)) {
        s.choice = {
          type: "event",
          event: f.type,
          options: EVENTS[f.type].options.map((o) => o.name),
        };
      } else {
        if (p.inventory.length >= 20) {
          message(s, "Make room in your backpack before claiming a reward.");
          return false;
        }
        if (f.type === "treasure") {
          if (p.hp <= 6) {
            message(s, "The blood chest demands 6 HP. Recover first.");
            return false;
          }
          p.hp -= 6;
          message(s, "Paid 6 HP to open the blood chest.");
        }
        if (f.type === "hoard") {
          const gold = earn(s, 12 + s.floor * 3, p);
          message(s, `The vault holds ${gold} gold and a relic.`, "good");
        }
        relics(
          s,
          lootPool(s.floor + (f.type === "hoard" ? 3 : 0)),
          f.type === "hoard",
        );
      }
      // Merchants stay, and an event can be declined and revisited.
      if (!s.choice || s.choice.type === "loot") f.used = true;
      spent = true;
    } else if (s.items.some((i) => same(i, p))) {
      pickup(s);
      spent = true;
    } else {
      message(
        s,
        "Stand beside a shrine, chest or camp; stand on stairs to descend.",
      );
      return false;
    }
  }
  if (spent) {
    s.turn++;
    if (p.cooldown > 0) p.cooldown--;
    if (p.cooldown2 > 0) p.cooldown2--;
    const snare = underfoot(s);
    if (snare) spring(s, snare);
    if (s.status === "playing") tickAilments(s);
    if (s.status === "playing") {
      const before = new Map(s.enemies.map((e) => [e, key(e)])),
        from = key(p);
      enemyTurn(s);
      // Knockback can throw the hero onto a trap, and careless monsters walk in.
      const thrown = key(p) !== from && underfoot(s);
      if (thrown && s.status === "playing") spring(s, thrown);
      for (const [e, was] of before)
        if (
          s.status === "playing" &&
          s.enemies.includes(e) &&
          key(e) !== was &&
          !e.boss &&
          !FLIERS.test(e.sprite || "")
        ) {
          const trap = armed(s, e);
          if (trap) spring(s, trap, e);
        }
    }
    updateVisibility(s);
    introduce(s);
  }
  return spent;
}
export function snapshot(s) {
  const copy = { ...s, events: [] };
  return JSON.stringify(copy);
}
export function restore(text) {
  try {
    if (typeof text !== "string" || text.length > 200000) return null;
    const s = JSON.parse(text),
      p = s.player;
    // Runs saved before monsters had abilities lack these fields.
    s.met ??= [];
    s.hazards ??= [];
    if (p) {
      for (const name of [
        "poison",
        "web",
        "weak",
        "gold",
        "cooldown2",
        "hidden",
      ])
        p[name] ??= 0;
      p.mist ??= false;
    }
    // Nor did runs from before floor layouts, traps and difficulty levels.
    s.traps ??= [];
    s.secret ??= null;
    s.layout ??= "halls";
    s.told ??= [];
    s.difficulty ??= "normal";
    if (
      s.version !== SAVE_VERSION ||
      s.status !== "playing" ||
      !Object.hasOwn(CLASSES, p?.class) ||
      !Number.isInteger(s.floor) ||
      s.floor < 1 ||
      s.floor > 10 ||
      !Number.isInteger(s.rng) ||
      !Number.isInteger(s.turn) ||
      s.turn < 0
    )
      return null;
    if (
      !Array.isArray(s.map) ||
      s.map.length !== HEIGHT ||
      s.map.some(
        (row) =>
          !Array.isArray(row) ||
          row.length !== WIDTH ||
          row.some((t) => t !== 0 && t !== 1),
      )
    )
      return null;
    const point = (p) =>
      p && Number.isInteger(p.x) && Number.isInteger(p.y) && walkable(s, p);
    if (
      !point(p) ||
      !point(s.stairs) ||
      !Array.isArray(s.rooms) ||
      s.rooms.length !== 6 ||
      !Array.isArray(s.enemies) ||
      !Array.isArray(s.items) ||
      !Array.isArray(s.features)
    )
      return null;
    const vault = s.secret?.room;
    if (
      !Object.hasOwn(DIFFICULTIES, s.difficulty) ||
      !Object.hasOwn(LAYOUTS, s.layout) ||
      !Number.isInteger(p.gold) ||
      p.gold < 0 ||
      p.gold > 1e6 ||
      !Array.isArray(s.told) ||
      s.told.some((id) => !Object.hasOwn(EVENTS, id)) ||
      !Array.isArray(s.traps) ||
      s.traps.some((t) => !point(t) || !Object.hasOwn(TRAPS, t.type)) ||
      (s.secret &&
        (![s.secret.x, s.secret.y].every(Number.isInteger) ||
          s.map[s.secret.y]?.[s.secret.x] !== (s.secret.found ? 0 : 1) ||
          !vault ||
          ![vault.x, vault.y, vault.w, vault.h].every(Number.isInteger) ||
          vault.x < 1 ||
          vault.y < 1 ||
          vault.w < 1 ||
          vault.h < 1 ||
          vault.x + vault.w >= WIDTH ||
          vault.y + vault.h >= HEIGHT))
    )
      return null;
    if (
      !Array.isArray(s.met) ||
      s.met.some((name) => !Object.hasOwn(TRAITS, name)) ||
      !Array.isArray(s.hazards) ||
      s.hazards.some((h) => !point(h) || !Number.isInteger(h.turns)) ||
      ["poison", "web", "weak"].some(
        (name) => !Number.isInteger(p[name]) || p[name] < 0 || p[name] > 9,
      ) ||
      s.enemies.some(
        (e) =>
          (e?.loot && !ITEMS[e.loot]?.heal) ||
          [e?.burn, e?.stun].some((n) => n && !(n > 0 && n < 10)),
      )
    )
      return null;
    if (
      !Array.isArray(p.inventory) ||
      p.inventory.length > 20 ||
      p.inventory.some((id) => !Object.hasOwn(ITEMS, id)) ||
      !p.equipment ||
      Object.entries(p.equipment).some(
        ([slot, id]) =>
          !["weapon", "armor", "accessory"].includes(slot) ||
          (id && ITEMS[id]?.type !== slot),
      ) ||
      !Array.isArray(p.perks) ||
      p.perks.some((id) => !Object.hasOwn(PERKS, id))
    )
      return null;
    if (
      !Number.isFinite(p.hp) ||
      p.hp <= 0 ||
      !Number.isFinite(p.maxHp) ||
      !Number.isFinite(p.attack) ||
      !Number.isFinite(p.defense) ||
      !Number.isFinite(p.xp) ||
      !Number.isFinite(p.nextXp) ||
      p.nextXp <= 0
    )
      return null;
    if (
      s.enemies.some(
        (e) =>
          !point(e) ||
          !Number.isFinite(e.hp) ||
          e.hp <= 0 ||
          !Number.isFinite(e.attack) ||
          !Number.isFinite(e.defense) ||
          !Number.isFinite(e.xp) ||
          ![
            "melee",
            "heavy",
            "ranged",
            "slam",
            "drain",
            "breath",
            "charge",
            "summoner",
          ].includes(e.kind) ||
          (e.intent &&
            (!Array.isArray(e.intent.tiles) ||
              e.intent.tiles.some((t) => !point(t)))),
      )
    )
      return null;
    if (
      s.items.some((i) => !point(i) || !Object.hasOwn(ITEMS, i.item)) ||
      s.features.some(
        (f) =>
          !point(f) ||
          !(
            [
              "camp",
              "shrine",
              "treasure",
              "armory",
              "hoard",
              "merchant",
            ].includes(f.type) || Object.hasOwn(EVENTS, f.type)
          ) ||
          (f.type === "merchant" &&
            (!Array.isArray(f.stock) ||
              f.stock.some((id) => !Object.hasOwn(ITEMS, id) || !priceOf(id)))),
      )
    )
      return null;
    if (
      !Array.isArray(s.explored) ||
      s.explored.length !== WIDTH * HEIGHT ||
      !Array.isArray(s.messages) ||
      !Number.isInteger(s.pendingPerks) ||
      s.pendingPerks < 0
    )
      return null;
    const finite = (value, min = 0, max = 1e9) =>
      Number.isFinite(value) && value >= min && value <= max;
    if (
      typeof s.seed !== "string" ||
      s.seed.length > 40 ||
      !finite(s.totalXp) ||
      !finite(s.kills) ||
      !finite(s.guardians) ||
      !finite(s.nextId, 1) ||
      !finite(s.unlocks) ||
      s.pendingPerks > 100
    )
      return null;
    if (
      [
        "level",
        "xp",
        "nextXp",
        "maxHp",
        "attack",
        "defense",
        "charges",
        "cooldown",
        "cooldown2",
        "hidden",
      ].some((k) => !finite(p[k])) ||
      p.level < 1 ||
      p.hp > stats(s).maxHp
    )
      return null;
    if (
      ["weapon", "armor", "accessory"].some(
        (slot) => !Object.hasOwn(p.equipment, slot),
      )
    )
      return null;
    if (
      s.rooms.some(
        (r) =>
          !Number.isInteger(r.x) ||
          !Number.isInteger(r.y) ||
          !Number.isInteger(r.w) ||
          !Number.isInteger(r.h) ||
          r.x < 1 ||
          r.y < 1 ||
          r.w < 1 ||
          r.h < 1 ||
          r.x + r.w >= WIDTH ||
          r.y + r.h >= HEIGHT,
      )
    )
      return null;
    if (
      s.enemies.length > 100 ||
      s.enemies.some(
        (e) =>
          !finite(e.maxHp, 1) ||
          e.hp > e.maxHp ||
          typeof e.name !== "string" ||
          !finite(e.id, 1),
      ) ||
      new Set(s.enemies.map(key)).size !== s.enemies.length
    )
      return null;
    if (
      s.messages.length > 4 ||
      s.messages.some(
        (m) => !m || typeof m.text !== "string" || typeof m.tone !== "string",
      ) ||
      s.explored.some((v) => typeof v !== "boolean")
    )
      return null;
    if (s.choice) {
      const { type, options, event: id } = s.choice;
      if (!Array.isArray(options)) return null;
      const valid = {
        perk: () =>
          options.length === 3 && options.every((o) => Object.hasOwn(PERKS, o)),
        loot: () =>
          options.length === 3 && options.every((o) => Object.hasOwn(ITEMS, o)),
        shop: () =>
          s.features.some(
            (f) => f.type === "merchant" && String(f.stock) === String(options),
          ),
        event: () =>
          Object.hasOwn(EVENTS, id) &&
          options.length === EVENTS[id].options.length,
      };
      if (!Object.hasOwn(valid, type) || !valid[type]()) return null;
    }
    s.visible = Array(WIDTH * HEIGHT).fill(false);
    s.events = [];
    updateVisibility(s);
    return s;
  } catch {
    return null;
  }
}
