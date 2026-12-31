import { E, alpha, blob, createKit, dark, lit, mix } from "../../tinydungeon/art/kit.mjs";
import { TILE } from "../data.mjs";
import { COLS, ROWS, measure } from "../realms.mjs";
import { SCENERY } from "./scenery.mjs";
import { THEMES, noise } from "./themes.mjs";

/** Map coordinates to picture coordinates: wide screens lay the realm on its side. */
export const project = (wide, x, y) => (wide ? { x: y, y: x } : { x, y });
export const boardSize = (wide) =>
  wide ? { w: ROWS * TILE, h: COLS * TILE } : { w: COLS * TILE, h: ROWS * TILE };

/**
 * Paint everything that never moves. The context is already in world units with
 * (0,0) at the board corner; area is the visible rectangle around the board.
 */
export function paintTerrain(c, realm, wide, area, { trees = true } = {}) {
  const T = THEMES[realm.theme],
    { w: W, h: H } = boardSize(wide),
    { x0, y0, x1, y1 } = area,
    P = (x, y) => project(wide, x, y),
    kit = createKit(c, 0.1);
  const seedBase = realm.index * 97 + 5;
  let n = 0;
  const rnd = () => noise(seedBase + n++ * 1.37, 3.1);
  const soft = (x, y, r, color, a) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, alpha(color, a));
    g.addColorStop(1, alpha(color, 0));
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  c.fillStyle = T.ground;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < 150; i++)
    soft(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 26 + rnd() * 62, rnd() > 0.5 ? T.high : T.low, 0.2 + rnd() * 0.16);
  // Broad painted patches give the ground body.
  for (let i = 0; i < 46; i++) {
    const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), r = 9 + rnd() * 20;
    kit.fill(blob(x - r, y, x - r * 0.5, y - r * 0.45, x + r * 0.4, y - r * 0.4, x + r, y + r * 0.1, x + r * 0.3, y + r * 0.45, x - r * 0.6, y + r * 0.35), i % 2 ? T.high : T.low, 0.2);
  }
  // Faint plots show where the tiles are.
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) {
      if (realm.tiles[row][col] !== null) continue;
      const p = P(col * TILE, row * TILE);
      c.fillStyle = alpha((row + col) % 2 ? T.high : T.low, 0.11);
      c.beginPath();
      c.roundRect(p.x + 1.5, p.y + 1.5, TILE - 3, TILE - 3, 8);
      c.fill();
    }
  paintWater(kit, realm, T, P, rnd);
  paintRoads(c, kit, realm, T, P);

  // Tufts, pebbles and petals, kept off the road and water.
  const free = (x, y) => {
    const col = Math.floor((wide ? y : x) / TILE), row = Math.floor((wide ? x : y) / TILE), tile = realm.tiles[row]?.[col];
    return tile !== "road" && tile !== "water" && tile !== "castle";
  };
  for (let i = 0; i < 420; i++) {
    const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), kind = rnd();
    if (!free(x, y)) continue;
    if (kind < 0.72) {
      const color = kind < 0.4 ? dark(T.low, 0.12) : lit(T.high, 0.12);
      kit.line(`M${x - 3} ${y}L${x - 4.4} ${y - 4}M${x} ${y}L${x} ${y - 5.5}M${x + 3} ${y}L${x + 4.6} ${y - 4}`, color, 1.3, 0.75);
    } else if (kind < 0.85) kit.part(E(x, y, 1.6 + rnd() * 2, 1.2 + rnd()), T.rock, { line: 0.8 });
    else if (kind < 0.97) for (let j = 0; j < 3; j++) kit.fill(E(x + j * 3.4 - 3, y + (j % 2) * 2.6, 1.3), T.bloom[i % T.bloom.length], 0.95);
  }
  // A wild border frames the board when the screen has room to spare.
  if (trees) {
    const wild = { valley: ["tree", "pine", "tree", "bush"], forest: ["pine", "pine", "tree"], snow: ["pine", "pine", "rock"], marsh: ["deadtree", "tree", "reed"], ember: ["rock", "deadtree", "crystal"], keep: ["rock", "pine", "crystal"] }[realm.theme];
    const items = [];
    for (let y = Math.floor(y0 / 27) * 27; y < y1 + 60; y += 27)
      for (let x = Math.floor(x0 / 30) * 30; x < x1 + 30; x += 30) {
        const px = x + (noise(x, y) - 0.5) * 18, py = y + (noise(y, x) - 0.5) * 14;
        const inside = px > -20 && px < W + 20 && py > -8 && py < H + 46;
        const gate = realm.roads.some((r) => { const e = P(...r.points[0]); return wide ? px < 0 && Math.abs(py - e.y) < 40 : py < 0 && Math.abs(px - e.x) < 34; });
        if (!inside && !gate) items.push({ x: px, y: py, kind: wild[Math.floor(noise(x + 1, y + 2) * wild.length)], seed: noise(x, y + 9) });
      }
    c.fillStyle = alpha(T.edge, 0.4);
    c.beginPath();
    c.rect(x0, y0, x1 - x0, y1 - y0);
    c.roundRect(-6, -6, W + 12, H + 12, 18);
    c.fill("evenodd");
    for (const it of items.sort((a, b) => a.y - b.y)) {
      soft(it.x + 3, it.y, 17, "#0c0a1c", 0.35);
      kit.at(it.x, it.y, 0, 0.44 + it.seed * 0.12, () => SCENERY[it.kind](kit, T, it.seed));
    }
  }
  // Late sun from the top left, dusk in the far corner.
  const sun = c.createLinearGradient(x0, y0, x1, y1);
  sun.addColorStop(0, alpha(T.light, 0.16));
  sun.addColorStop(0.45, alpha(T.light, 0));
  sun.addColorStop(1, alpha("#1a1040", 0.24));
  c.fillStyle = sun;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
}

function paintWater(k, realm, T, P, rnd) {
  const hot = T.mood === "embers";
  for (const [col, row, size] of realm.water) {
    const a = P(col * TILE, row * TILE), s = size * TILE, x = a.x + s / 2, y = a.y + s / 2, r = s / 2 - 3;
    const ring = (scale) => {
      const pts = [];
      for (let i = 0; i < 9; i++) {
        const t = (i / 9) * Math.PI * 2, wob = r * scale * (0.92 + noise(col * 9 + i, row) * 0.2);
        pts.push(x + Math.cos(t) * wob, y + Math.sin(t) * wob * 0.94);
      }
      return blob(...pts);
    };
    k.fill(ring(1.1), dark(T.shore, 0.45), 0.7);
    k.part(ring(1.03), T.shore, { line: 0.8, shade: 0.2 });
    if (hot) k.glow(x, y, r * 1.8, T.water, 0.4);
    k.part(ring(0.86), T.water, { line: 1.6, to: dark(T.water, hot ? 0.1 : 0.28), light: 0, shade: 0.35, depth: 5 });
    k.fill(ring(0.62), lit(T.water, 0.25), 0.28);
    for (let i = 0; i < size * 3; i++) {
      const px = x + (rnd() - 0.5) * r * 1.1, py = y + (rnd() - 0.5) * r * 1.1;
      if (T.mood === "snow") k.part(blob(px - 7, py, px - 2, py - 5, px + 7, py - 2, px + 4, py + 4), "#f4fbff", { line: 0.8 });
      else if (hot) k.fill(blob(px - 6, py, px - 1, py - 3, px + 6, py, px, py + 3), dark(T.water, 0.6), 0.75);
      else if (i % 2) k.part(blob(px - 5, py, px, py - 3.4, px + 5, py, px, py + 3.4), T.leaf, { line: 0.8 }).fill(E(px + 1, py - 1.5, 1.6), "#ffd1e3");
    }
  }
}
function paintRoads(c, k, realm, T, P) {
  // The road comes from somewhere beyond the edge of the board.
  const roads = realm.roads.map(({ points: [[x, y], ...rest] }) => measure([[x, y - 560], [x, y], ...rest]));
  const line = (road) => {
    c.beginPath();
    road.points.forEach(([x, y], i) => {
      const p = P(x, y);
      if (i) c.lineTo(p.x, p.y);
      else c.moveTo(p.x, p.y);
    });
  };
  c.save();
  c.lineJoin = "round";
  c.lineCap = "butt";
  for (const [width, color, dy, a] of [[43, dark(T.low, 0.35), 2, 0.45], [38, T.roadEdge, 1, 1], [33, dark(T.road, 0.16), 0, 1], [26, T.road, 0, 1], [13, lit(T.road, 0.2), 0, 0.4]]) {
    c.strokeStyle = alpha(color, a);
    c.lineWidth = width;
    for (const road of roads) {
      c.save();
      c.translate(0, dy);
      line(road);
      c.stroke();
      c.restore();
    }
  }
  c.restore();
  // Worn paving stones follow the bends.
  const laid = [];
  roads.forEach((road, r) => {
    for (let d = 4, i = 0; d < road.length - 8; d += 8.4, i++)
      for (let lane = -1; lane <= 1; lane++) {
        const s = noise(i * 3 + lane, r + realm.index);
        if (s < 0.24) continue;
        const at = road.at(d + (lane % 2 ? 4 : 0), lane * 9.6 + (s - 0.5) * 3), p = P(at.x, at.y);
        if (laid.some((q) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < 50)) continue;
        laid.push(p);
        const w = 3.4 + s * 1.9, h = 2.8 + noise(i, lane) * 1.3;
        k.part(blob(p.x - w, p.y, p.x - w * 0.7, p.y - h, p.x + w * 0.7, p.y - h, p.x + w, p.y, p.x + w * 0.7, p.y + h, p.x - w * 0.7, p.y + h), mix(T.stone, T.road, s * 0.75), { line: 0.8, light: 0.6, rim: 0.9, depth: 1.6 });
      }
    // Grass leans over the verge.
    for (let d = 10, i = 0; d < road.length - 30; d += 7, i++) {
      const side = i % 2 ? 1 : -1, at = road.at(d, side * (18.5 + noise(i, r) * 2)), p = P(at.x, at.y);
      if (laid.some((q) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < 30)) continue;
      k.line(`M${p.x - 3} ${p.y + 2}L${p.x - 4} ${p.y - 2.6}M${p.x} ${p.y + 2}L${p.x + 0.4} ${p.y - 4}M${p.x + 3} ${p.y + 2}L${p.x + 4.4} ${p.y - 2.4}`, i % 3 ? T.low : T.high, 1.8);
    }
  });
}
