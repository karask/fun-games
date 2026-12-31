import { TILE } from "./data.mjs";

// The realm grid is upright, like a phone. Wide screens show it on its side;
// tiles are square, so distances and battles are identical either way.
export const COLS = 9,
  ROWS = 13;

// Waves: [enemy, count, seconds between, delay before the first, road].
export const REALMS = [
  {
    name: "The Misty Valley",
    theme: "valley",
    desc: "Goblins come down from the hills. Learn the ropes.",
    gold: 240,
    power: 1.1,
    roads: [[[2, -1], [2, 2], [6, 2], [6, 6], [2, 6], [2, 9], [6, 9], [6, 11]]],
    water: [[0, 4, 2]],
    decor: "tree@0,0 tree@4,0 pine@8,0 bush@8,3 tree@8,4 rock@4,4 pine@0,8 tree@0,9 bush@4,11 pine@0,12 tree@1,12 rock@8,8 flower@3,4 flower@7,8 flower@4,8 pine@4,12",
    waves: [
      [["goblin", 7, 1.3]],
      [["goblin", 11, 1]],
      [["goblin", 6, 1], ["wolf", 5, 1, 6]],
      [["orc", 4, 2.2], ["goblin", 8, 0.8, 5]],
      [["wolf", 10, 0.7], ["orc", 5, 1.8, 4]],
      [["goblin", 12, 0.7], ["chieftain", 1, 1, 5], ["orc", 5, 1.8, 7]],
    ],
  },
  {
    name: "The Dark Forest",
    theme: "forest",
    desc: "Wings above the trees, and something with too many legs.",
    gold: 320,
    power: 1.3,
    roads: [[[7, -1], [7, 3], [4, 3], [4, 1], [1, 1], [1, 6], [5, 6], [5, 8], [7, 8], [7, 10], [2, 10], [2, 11]]],
    water: [[7, 6, 2]],
    decor: "pine@0,0 pine@2,0 pine@5,0 pine@8,1 pine@8,2 tree@0,3 pine@0,5 mushroom@3,4 mushroom@5,2 stump@6,5 pine@0,8 pine@1,8 tree@0,9 rock@3,8 pine@8,9 pine@8,11 tree@7,12 pine@5,12 pine@8,12 mushroom@6,11 pine@8,4",
    waves: [
      [["goblin", 12, 0.8]],
      [["bat", 7, 1.2], ["goblin", 6, 1, 3]],
      [["spider", 5, 2.2], ["wolf", 6, 0.8, 7]],
      [["orc", 7, 1.6], ["bat", 8, 0.9, 5]],
      [["spider", 7, 1.6], ["wraith", 5, 1.6, 6]],
      [["wolf", 14, 0.5], ["orc", 7, 1.5, 5], ["bat", 8, 0.8, 9]],
      [["wraith", 7, 1.2], ["minotaur", 1, 1, 6], ["spider", 6, 1.6, 8]],
    ],
  },
  {
    name: "The Frozen Pass",
    theme: "snow",
    desc: "Two roads meet in the snow, and the dead do not stay down.",
    gold: 440,
    power: 1.45,
    roads: [
      [[1, -1], [1, 4], [4, 4], [4, 7], [1, 7], [1, 10], [6, 10], [6, 11]],
      [[7, -1], [7, 4], [4, 4], [4, 7], [1, 7], [1, 10], [6, 10], [6, 11]],
    ],
    water: [[7, 6, 2]],
    decor: "pine@0,0 pine@3,0 pine@4,0 rock@4,1 pine@8,0 pine@8,2 rock@0,5 pine@0,6 crystal@2,5 pine@8,5 pine@8,8 rock@3,8 pine@0,11 pine@0,12 pine@2,12 crystal@3,12 pine@8,9 pine@6,8 rock@5,2",
    waves: [
      [["skeleton", 5, 1.6], ["goblin", 7, 1, 2, 1]],
      [["wolf", 8, 0.8], ["wolf", 8, 0.8, 5, 1]],
      [["skeleton", 7, 1.3, 0, 1], ["bat", 8, 1, 4]],
      [["orc", 6, 1.7], ["orc", 6, 1.7, 1, 1]],
      [["shaman", 2, 5], ["skeleton", 10, 1, 1], ["wraith", 5, 1.5, 6, 1]],
      [["troll", 3, 4], ["wolf", 12, 0.6, 5, 1]],
      [["bat", 14, 0.6], ["troll", 2, 4, 2, 1], ["shaman", 2, 4, 4, 1]],
      [["skeleton", 10, 0.9], ["giant", 1, 1, 7, 1], ["orc", 8, 1.4, 9]],
    ],
  },
  {
    name: "The Sunken Marsh",
    theme: "marsh",
    desc: "Little dry ground. Every tower has to count.",
    gold: 580,
    power: 1.5,
    roads: [[[4, -1], [4, 1], [1, 1], [1, 4], [7, 4], [7, 7], [1, 7], [1, 10], [4, 10], [4, 11]]],
    water: [[7, 1, 2], [3, 2, 1], [4, 5, 2], [7, 9, 2], [3, 8, 2], [0, 5, 1], [0, 12, 1], [8, 12, 1]],
    decor: "deadtree@0,0 reed@6,0 deadtree@8,3 reed@0,3 mushroom@8,5 deadtree@8,8 reed@6,8 deadtree@0,8 reed@2,12 deadtree@7,11 mushroom@0,11 reed@5,2",
    waves: [
      [["spider", 6, 1.6]],
      [["skeleton", 8, 1.1], ["bat", 8, 0.9, 5]],
      [["orc", 8, 1.4], ["shaman", 2, 4, 3]],
      [["wraith", 10, 1], ["wolf", 10, 0.6, 7]],
      [["troll", 4, 3.2], ["spider", 7, 1.3, 4]],
      [["golem", 2, 6], ["bat", 14, 0.6, 5]],
      [["skeleton", 14, 0.7], ["shaman", 3, 3, 3], ["wraith", 8, 1, 9]],
      [["golem", 2, 6], ["lichking", 1, 1, 5], ["troll", 3, 3, 9]],
    ],
  },
  {
    name: "The Ember Canyon",
    theme: "ember",
    desc: "Two separate roads through the fire. Watch both.",
    gold: 900,
    power: 1.4,
    roads: [
      [[1, -1], [1, 3], [3, 3], [3, 6], [1, 6], [1, 9], [4, 9], [4, 11]],
      [[7, -1], [7, 2], [5, 2], [5, 5], [7, 5], [7, 9], [4, 9], [4, 11]],
    ],
    water: [[0, 4, 1], [8, 7, 1], [4, 0, 1], [1, 11, 2]],
    decor: "rock@0,0 deadtree@3,0 rock@8,0 crystal@8,3 rock@0,7 deadtree@5,7 rock@8,10 deadtree@0,10 rock@8,12 rock@6,12 crystal@3,1 rock@8,4 deadtree@6,10",
    waves: [
      [["orc", 6, 1.5], ["orc", 6, 1.5, 1, 1]],
      [["whelp", 4, 2.4], ["wolf", 12, 0.6, 3, 1]],
      [["skeleton", 10, 0.9], ["spider", 7, 1.3, 2, 1]],
      [["troll", 4, 3], ["shaman", 3, 3, 1], ["wraith", 8, 1, 4, 1]],
      [["golem", 2, 5], ["golem", 2, 5, 3, 1]],
      [["whelp", 8, 1.5], ["bat", 14, 0.5, 6]],
      [["orc", 12, 0.9], ["troll", 5, 2.4, 3, 1], ["shaman", 3, 3, 5, 1]],
      [["wraith", 14, 0.7], ["golem", 3, 4, 3, 1], ["wolf", 14, 0.4, 9]],
      [["whelp", 5, 2], ["demon", 1, 1, 6], ["skeleton", 14, 0.7, 8, 1]],
    ],
  },
  {
    name: "The Dragon's Keep",
    theme: "keep",
    desc: "The oldest fire in the kingdom is awake.",
    gold: 850,
    power: 1.85,
    roads: [[[4, -1], [4, 1], [7, 1], [7, 4], [1, 4], [1, 2], [0, 2], [0, 7], [4, 7], [4, 6], [7, 6], [7, 10], [2, 10], [2, 11]]],
    water: [[8, 8, 1]],
    decor: "crystal@0,0 rock@1,0 crystal@8,0 rock@2,1 pine@8,2 rock@8,5 crystal@2,5 rock@2,8 pine@0,9 rock@5,8 crystal@4,12 rock@8,11 pine@6,12 crystal@7,12 pine@0,10",
    waves: [
      [["skeleton", 10, 0.9], ["wolf", 8, 0.6, 6]],
      [["whelp", 5, 1.8], ["orc", 9, 1.1, 3]],
      [["spider", 12, 0.9], ["shaman", 3, 3, 3]],
      [["troll", 6, 2.2], ["bat", 16, 0.5, 5]],
      [["wraith", 16, 0.7], ["golem", 4, 4, 4]],
      [["chieftain", 1, 1], ["orc", 14, 0.8, 1], ["shaman", 3, 3, 4]],
      [["whelp", 10, 1.1], ["skeleton", 14, 0.7, 5]],
      [["golem", 7, 2.4], ["wolf", 20, 0.35, 8]],
      [["minotaur", 1, 1], ["troll", 7, 1.8, 3], ["shaman", 4, 2.5, 4], ["bat", 14, 0.5, 10]],
      [["golem", 3, 4], ["dragon", 1, 1, 6], ["whelp", 7, 2, 10], ["wraith", 12, 0.9, 12]],
    ],
  },
];

const R = TILE * 0.62; // How far before a corner the road starts to turn.

/** Turn grid corners into a smooth road that can be walked by distance. */
export function buildRoad(corners) {
  const c = corners.map(([x, y]) => [(x + 0.5) * TILE, (y + 0.5) * TILE]);
  const points = [c[0]];
  for (let i = 1; i < c.length - 1; i++) {
    const [p, q, r] = [c[i - 1], c[i], c[i + 1]];
    const toward = (a, b) => {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
        k = Math.min(R, d / 2) / d;
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    };
    const a = toward(q, p),
      b = toward(q, r);
    for (let s = 0; s <= 6; s++) {
      const t = s / 6,
        u = 1 - t;
      points.push([0, 1].map((k) => u * u * a[k] + 2 * u * t * q[k] + t * t * b[k]));
    }
  }
  points.push(c[c.length - 1]);
  return measure(points);
}
export function measure(points) {
  const marks = [0];
  for (let i = 1; i < points.length; i++)
    marks.push(marks[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const length = marks.at(-1);
  return {
    points,
    length,
    /** Position and heading after walking d units; side shifts across the road. */
    at(d, side = 0) {
      const w = Math.max(0, Math.min(length, d));
      let i = 1;
      while (i < marks.length - 1 && marks[i] < w) i++;
      const span = marks[i] - marks[i - 1] || 1,
        t = (w - marks[i - 1]) / span,
        [a, b] = [points[i - 1], points[i]],
        dx = (b[0] - a[0]) / span,
        dy = (b[1] - a[1]) / span;
      return { x: a[0] + (b[0] - a[0]) * t - dy * side, y: a[1] + (b[1] - a[1]) * t + dx * side, dx, dy };
    },
  };
}

/** What stands on each tile: grass (null), road, water, castle or scenery. */
export function buildRealm(index) {
  const def = REALMS[index],
    tiles = Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
    put = (x, y, v) => {
      if (tiles[y]?.[x] === null) tiles[y][x] = v;
    };
  for (const road of def.roads)
    for (let i = 1; i < road.length; i++) {
      const [a, b] = [road[i - 1], road[i]];
      for (let y = Math.min(a[1], b[1]); y <= Math.max(a[1], b[1]); y++)
        for (let x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++) put(x, y, "road");
    }
  const [cx, cy] = def.roads[0].at(-1);
  for (let y = cy; y < ROWS; y++) for (let x = cx - 1; x <= cx + 1; x++) put(x, y, "castle");
  for (const [x, y, size] of def.water)
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) put(x + i, y + j, "water");
  const decor = [];
  for (const item of def.decor.split(" ")) {
    const [kind, at] = item.split("@"),
      [x, y] = at.split(",").map(Number);
    // Flowers are only pretty; everything else takes the tile.
    if (tiles[y][x] !== null) continue;
    if (kind !== "flower") tiles[y][x] = kind;
    decor.push({ kind, x, y });
  }
  const roads = def.roads.map(buildRoad),
    end = [(cx + 0.5) * TILE, (cy + 0.5) * TILE];
  const flights = roads.map(({ points: [p] }) => measure([[p[0], p[1]], end]));
  return { ...def, index, tiles, decor, roads, flights, castle: { x: end[0], y: end[1] } };
}
