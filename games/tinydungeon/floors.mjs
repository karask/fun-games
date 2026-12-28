// Floor plans. Every layout places the same six rooms in a 3 by 2 grid and joins
// them in a loop, so the elite is always optional and nothing is unreachable.
import { DIRS, HEIGHT, LAYOUTS, WIDTH } from "./data.mjs";
import { integer, pick, random } from "./rng.mjs";

const ROOMS = ["camp", "shrine", "treasure", "elite", "armory", "gate"],
  LOOP = [
    [0, 1],
    [1, 2],
    [2, 5],
    [0, 3],
    [3, 4],
    [4, 5],
  ];
const inside = (x, y) => x > 0 && y > 0 && x < WIDTH - 1 && y < HEIGHT - 1;

function place(s, index, col, row, arena) {
  let w, h;
  if (arena || s.layout === "caves") w = h = 8;
  else if (s.layout === "warrens") {
    w = 4 + integer(s, 3);
    h = 4 + integer(s, 2);
  } else {
    w = 6 + integer(s, 3);
    h = 6 + integer(s, 2);
  }
  let x = col * 10 + 1 + integer(s, 9 - w),
    y = row * 10 + 1 + integer(s, 9 - h);
  if (s.layout === "gallery" && col === 1)
    [x, y, w, h] = [11, row * 9 + 1, 8, 9];
  return {
    x,
    y,
    w,
    h,
    cx: x + Math.floor(w / 2),
    cy: y + Math.floor(h / 2),
    type: ROOMS[index],
  };
}
/** Wears away the edges of a room, keeping only what connects to its centre. */
function erode(s, r) {
  for (let y = r.y; y < r.y + r.h; y++)
    for (let x = r.x; x < r.x + r.w; x++) {
      const edge =
        Number(x === r.x || x === r.x + r.w - 1) +
        Number(y === r.y || y === r.y + r.h - 1);
      if (edge === 2 || (edge && random(s) < 0.5)) s.map[y][x] = 1;
      else if (
        random(s) < 0.07 &&
        Math.abs(x - r.cx) > 1 &&
        Math.abs(y - r.cy) > 1
      )
        s.map[y][x] = 1;
    }
  const kept = new Set([r.cy * WIDTH + r.cx]);
  for (const i of kept)
    for (const [dx, dy] of DIRS) {
      const x = (i % WIDTH) + dx,
        y = Math.floor(i / WIDTH) + dy;
      if (s.map[y][x] === 0) kept.add(y * WIDTH + x);
    }
  for (let y = r.y; y < r.y + r.h; y++)
    for (let x = r.x; x < r.x + r.w; x++)
      if (!kept.has(y * WIDTH + x)) s.map[y][x] = 1;
}
function shape(s, r, arena) {
  for (let y = r.y; y < r.y + r.h; y++)
    for (let x = r.x; x < r.x + r.w; x++) s.map[y][x] = 0;
  if (arena) return;
  if (s.layout === "caves") return erode(s, r);
  const block = (x, y) => {
    if (x !== r.cx && y !== r.cy) s.map[y][x] = 1;
  };
  if (s.layout === "gallery" && r.h === 9) {
    for (const x of [r.x + 2, r.x + 5])
      for (const y of [r.y + 2, r.y + 6]) block(x, y);
    return;
  }
  const style = s.layout === "halls" && r.w > 5 ? integer(s, 4) : 0;
  if (style === 1)
    for (const x of [r.x, r.x + r.w - 1])
      for (const y of [r.y, r.y + r.h - 1]) block(x, y);
  if (style === 2)
    for (const x of [r.x + 1, r.x + r.w - 2])
      for (const y of [r.y + 1, r.y + r.h - 2]) block(x, y);
}
function tunnel(s, a, b) {
  let { cx: x, cy: y } = a;
  const carve = (cx, cy) => {
    if (inside(cx, cy)) s.map[cy][cx] = 0;
  };
  const walk = (tx, ty) => {
    while (x !== tx) {
      carve(x, y);
      x += Math.sign(tx - x);
    }
    while (y !== ty) {
      carve(x, y);
      y += Math.sign(ty - y);
    }
    carve(x, y);
  };
  if (s.layout === "caves") {
    while (x !== b.cx || y !== b.cy) {
      carve(x, y);
      carve(x + 1, y);
      carve(x, y + 1);
      const across = Math.abs(b.cx - x),
        down = Math.abs(b.cy - y);
      if (random(s) * (across + down) < across) x += Math.sign(b.cx - x);
      else y += Math.sign(b.cy - y);
    }
    carve(x, y);
  } else {
    // Warrens bend at a random point; other corridors run straight.
    if (s.layout === "warrens") {
      const mx = Math.min(a.cx, b.cx) + integer(s, Math.abs(a.cx - b.cx) + 1),
        my = Math.min(a.cy, b.cy) + integer(s, Math.abs(a.cy - b.cy) + 1);
      walk(mx, my);
    }
    walk(b.cx, b.cy);
  }
}
/** Sets s.layout, s.map and s.rooms. Room 0 is the camp and room 5 the exit. */
export function carveFloor(s, boss) {
  const styles = Object.keys(LAYOUTS).filter((id) => id !== s.layout);
  s.layout = s.floor === 1 ? "halls" : pick(s, styles);
  s.map = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(1));
  const mirror = integer(s, 2),
    flip = integer(s, 2);
  s.rooms = ROOMS.map((_, i) => {
    const col = i % 3,
      row = Math.floor(i / 3);
    return place(
      s,
      i,
      mirror ? 2 - col : col,
      flip ? 1 - row : row,
      boss && i === 5,
    );
  });
  s.rooms.forEach((r, i) => shape(s, r, boss && i === 5));
  const links = [...LOOP];
  if (s.layout === "warrens" || integer(s, 3) === 0) links.push([1, 4]);
  for (const [a, b] of links) tunnel(s, s.rooms[a], s.rooms[b]);
}
/** A sealed vault in solid rock, one breakable wall away from open floor. */
export function hideVault(s) {
  const spots = [];
  const solid = (x, y) => s.map[y]?.[x] === 1;
  for (const [w, h] of [
    [3, 2],
    [2, 2],
    [2, 1],
  ]) {
    for (let y = 1; y + h < HEIGHT; y++)
      for (let x = 1; x + w < WIDTH; x++) {
        let sealed = true;
        for (let yy = y - 1; yy <= y + h && sealed; yy++)
          for (let xx = x - 1; xx <= x + w; xx++)
            if (!solid(xx, yy)) sealed = false;
        if (!sealed) continue;
        // A crack facing the player reads best, so doors open to the south first.
        for (let xx = x; xx < x + w; xx++) {
          if (s.map[y + h + 1]?.[xx] === 0)
            spots.push({ x: xx, y: y + h, room: { x, y, w, h }, facing: 2 });
          if (s.map[y - 2]?.[xx] === 0)
            spots.push({ x: xx, y: y - 1, room: { x, y, w, h }, facing: 0 });
        }
        for (let yy = y; yy < y + h; yy++) {
          if (s.map[yy][x - 2] === 0)
            spots.push({ x: x - 1, y: yy, room: { x, y, w, h }, facing: 0 });
          if (s.map[yy][x + w + 1] === 0)
            spots.push({ x: x + w, y: yy, room: { x, y, w, h }, facing: 0 });
        }
      }
    if (spots.length) break;
  }
  const best = spots.filter((p) => p.facing),
    spot = pick(s, best.length ? best : spots);
  return spot
    ? { x: spot.x, y: spot.y, room: spot.room, found: false, hinted: false }
    : null;
}
/** Open floor with room to step around, so no trap ever blocks the way. */
export function trapSpots(s) {
  const spots = [];
  for (const r of s.rooms.slice(1))
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++) {
        let open = 0;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++)
            if (s.map[y + dy]?.[x + dx] === 0) open++;
        if (s.map[y][x] === 0 && open >= 8) spots.push({ x, y });
      }
  return spots;
}
