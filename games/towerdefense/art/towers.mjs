import { E, blob, createKit, curve, dark, lit, poly } from "../../tinydungeon/art/kit.mjs";
import { MONSTERS } from "../../tinydungeon/art/monsters.mjs";
import { cone, crown, drum, flag, windowAt } from "./scenery.mjs";

// Towers stand on (0,0). A map tile is 100 units wide.
const GOLD = "#e8b54a",
  STONE = "#b9ad97",
  IRON = "#5e6878",
  WOOD = "#8a5a34";
const footing = (k, c = "#8d8778") => {
  k.fill(E(3, 8, 47, 18), "#120c20", 0.32);
  drum(k, 0, 5, 40, 9, c, { bricks: false });
};
const trims = (k, tier, r, y) => {
  if (tier > 0) k.line(curve(-r, y, 0, y + r * 0.36, r, y), dark(GOLD, 0.7), 6).line(curve(-r, y, 0, y + r * 0.36, r, y), GOLD, 3.2);
};
function archer(k, x, y, s, hood = "#3f8a4a") {
  k.at(x, y, 0, s, () => {
    const pull = k.a * 7;
    k.part(blob(-13, 0, -14, -20, -6, -30, 8, -30, 14, -18, 13, 0), dark(hood, 0.12), { depth: 6 });
    k.line("M-10 -24L10 -6", "#5d3a26", 4);
    k.part(blob(-13, -30, -13, -46, 1, -56, 14, -46, 13, -30, 0, -25), hood, { depth: 6 });
    k.part(blob(-5, -30, -6, -42, 5, -45, 12, -40, 10, -30, 3, -27), "#e9b98c", { line: 1.4, light: 0 });
    k.fill(E(3, -37, 1.6, 2.2), "#1b1020").fill(E(9, -37, 1.5, 2.2), "#1b1020");
    k.limb([8, -22, 22, -26], 8, 6, "#e9b98c");
    k.line(curve(20, -50, 31, -38, 32, -24, 24, -6), "#3a2417", 6).line(curve(20, -50, 31, -38, 32, -24, 24, -6), "#b97b42", 3);
    k.line(`M20 -50L${15 - pull} -26L24 -6`, "#f1e6cf", 1.3).line(`M${15 - pull} -26L40 -28`, "#f3e3bd", 2.2);
    k.limb([-6, -22, 4, -20, 13 - pull, -25], 8, 6, hood);
  });
}
const gem = (k, x, y, s, c) =>
  k.at(x, y, 0, s, () => {
    k.part(poly(0, -24, 13, -4, 0, 20, -13, -4), c, { depth: 8, light: 1 });
    k.fill(poly(0, -24, -13, -4, -2, -2), lit(c, 0.65), 0.7).fill(poly(-13, -4, -2, -2, 0, 20), lit(c, 0.35), 0.5);
    k.line("M0 -24L-2 -2L0 20M-13 -4L-2 -2L13 -4", lit(c, 0.85), 1.2, 0.9);
  });

const PAINT = {
  archer(k, tier, path) {
    const h = [46, 58, 70][tier] + (path === 0 ? 18 : 0),
      r = path === 0 ? 25 : 29;
    footing(k);
    drum(k, 0, 0, r, h, STONE);
    windowAt(k, -8, -h * 0.42 + 4);
    if (tier > 0) windowAt(k, 13, -h * 0.68 + 4, 0.8);
    // Timber fighting platform.
    for (const x of [-r, r]) k.limb([x * 0.8, -h + 14, x * 1.25, -h - 1], 6, 5, WOOD);
    drum(k, 0, -h, r + 9, 9, WOOD, { bricks: false, top: lit(WOOD, 0.3) });
    trims(k, tier, r + 9, -h - 1);
    crown(k, 0, -h - 9, r + 8, path == null ? STONE : lit(STONE, 0.2), false);
    if (path === 0) {
      flag(k, -24, -h - 8, 60, "#3d6fc4", 26);
      archer(k, 1, -h - 6, 1.12, "#3d6fc4");
    } else if (path === 1) {
      archer(k, -19, -h - 10, 0.8, "#b5433f");
      archer(k, 17, -h - 12, 0.8, "#b5433f");
      archer(k, -2, -h - 3, 0.92, "#c9524a");
    } else {
      if (tier === 2) flag(k, -26, -h - 8, 46, "#3f8a4a");
      archer(k, 0, -h - 6, 0.98);
    }
    crown(k, 0, -h - 9, r + 8, path == null ? STONE : lit(STONE, 0.2), true);
  },
  magic(k, tier, path) {
    const c = path === 0 ? "#4d6ea8" : path === 1 ? "#4a7a5c" : "#6a5a94",
      glow = path === 0 ? "#6fd3ff" : path === 1 ? "#8dff6a" : "#c07bff",
      h = [52, 62, 72][tier],
      b = k.wave() * 3 - 4 - k.a * 3;
    footing(k, dark(c, 0.15));
    drum(k, 0, 0, 25, h, c);
    windowAt(k, 0, -h * 0.4, 1.15, glow);
    if (tier > 0) for (const s of [-1, 1]) {
      drum(k, s * 27, 4, 9, 26 + tier * 6, dark(c, 0.08), { bricks: false });
      cone(k, s * 27, -22 - tier * 6, 11, 20, dark(glow, 0.45));
    }
    drum(k, 0, -h, 31, 8, dark(c, 0.15), { bricks: false });
    trims(k, tier, 31, -h - 1);
    // Claws that hold the stone.
    for (const s of [-1, 1]) k.limb([s * 25, -h - 6, s * 31, -h - 26, s * 17, -h - 44], 9, 3, path == null ? GOLD : lit(c, 0.3));
    k.glow(0, -h - 40 + b, 50 + k.a * 22, glow, 0.6);
    if (path === 1) {
      k.at(0, -h - 38 + b, 0, 1, () => {
        k.part(E(0, 0, 20, 17), "#22372e", { light: 0.8 }).part(E(0, 0, 15, 12), glow, { line: 1.4 });
        k.fill(E(0, 0, 4, 11), "#10201a").fill(E(-6, -5, 2.6), "#ffffff");
      });
    } else gem(k, 0, -h - 40 + b, path === 0 ? 1.25 : 0.95 + tier * 0.12, glow);
    const ring = (rx, ry, y) => k.line(E(0, y + b, rx, ry), dark(GOLD, 0.7), 5).line(E(0, y + b, rx, ry), GOLD, 2.6);
    if (tier === 2) ring(27, 7, -h - 36);
    if (path === 0)
      for (let i = 0; i < 3; i++) {
        const a = (k.t + i / 3) * Math.PI * 2,
          x = Math.cos(a) * 26,
          y = -h - 40 + Math.sin(a) * 20;
        k.line(poly(0, -h - 40 + b, x * 0.5 + 4, y + 6, x * 0.6 - 3, y - 4, x, y).slice(0, -1), "#e6fbff", 2, 0.9);
      }
    k.line(curve(-31, -h - 4, 0, -h + 8, 31, -h - 4), lit(c, 0.4), 1.6, 0.5);
  },
  cannon(k, tier, path) {
    const h = [26, 32, 38][tier],
      kick = k.a * 6,
      c = path === 1 ? "#8d6a58" : path === 0 ? "#76806f" : "#8c8a88";
    footing(k, dark(c, 0.2));
    drum(k, 0, 0, 36, h, c);
    for (const x of [-18, 0, 18]) k.part(E(x, -h * 0.4 + 9 - Math.abs(x) * 0.12, 4), IRON, { line: 1.6 });
    k.line(curve(-36, -h + 5, 0, -h + 18, 36, -h + 5), dark(IRON, 0.6), 8).line(curve(-36, -h + 5, 0, -h + 18, 36, -h + 5), tier ? GOLD : IRON, 4.6);
    crown(k, 0, -h, 36, lit(c, 0.1), false);
    if (path === 0) {
      k.at(0, -h - 6 + kick * 0.6, 0, 1, () => {
        k.part("M-27 8C-31 -14 -24 -34 -21 -48L21 -48C24 -34 31 -14 27 8Z", "#465264", { depth: 13, light: 0.9 });
        k.line("M-26 -14Q0 -6 26 -14", dark(GOLD, 0.6), 8).line("M-26 -14Q0 -6 26 -14", GOLD, 4.6);
        k.part(E(0, -48, 26, 11), "#6b788d").part(E(0, -48, 18, 7), "#1b1622", { light: 0 });
        if (k.a) k.flame(0, -48, 22);
      });
    } else {
      const barrel = (x, y, s) =>
        k.at(x - kick, y + kick * 0.4, -0.32, s, () => {
          k.part("M-22 -13C-32 -8 -32 9 -22 13L38 10L38 -10Z", "#4a5567", { depth: 9, light: 0.9 });
          k.part(poly(34, -13, 46, -13, 46, 13, 34, 13), "#5e6a7e");
          k.fill(E(46, 0, 3.6, 10), "#17121e");
          for (const bx of [-10, 14]) k.line(`M${bx} -12L${bx} 12`, tier ? GOLD : "#8794a8", 4);
          k.part(E(-28, 0, 5), "#4a5567");
          if (k.a) k.at(54, 0, 1.57, 1, () => k.flame(0, 6, 20));
        });
      if (path === 1) {
        barrel(-4, -h - 30, 0.72);
        barrel(12, -h - 14, 0.72);
        barrel(-13, -h - 10, 0.72);
      } else {
        for (const s of [-1, 1]) k.part(poly(-18 + s * 4, -h + 2, -10, -h - 20, 8, -h - 18, 16 + s * 3, -h + 2), WOOD, { depth: 5 });
        barrel(0, -h - 20, 0.86 + tier * 0.09);
        k.part(E(-1, -h - 8, 8), IRON).part(E(-1, -h - 8, 3), GOLD, { line: 1.2 });
      }
    }
    crown(k, 0, -h, 36, lit(c, 0.1), true);
    if (path === 1) for (const s of [-1, 1]) k.part(poly(s * 34, -h + 12, s * 52, -h + 4, s * 35, -h - 2), "#c9d2dc", { line: 1.8 });
  },
  ice(k, tier, path) {
    const c = "#8fb4d0",
      I = "#7fd6f5",
      h = [24, 30, 36][tier],
      shard = (x, y, r, s) =>
        k.at(x, y, r, s, () => {
          k.part(poly(-10, 2, -13, -34, 0, -66, 12, -38, 10, 2), I, { depth: 9, light: 1 });
          k.fill(poly(-10, 2, -13, -34, -3, -30, -2, 2), "#eefcff", 0.65).line("M-3 -30L0 -64M-3 -30L12 -38M-3 -30L-2 2", "#ffffff", 1.4, 0.85);
        });
    footing(k, "#7d98b5");
    k.glow(0, -h - 26, 62, I, 0.4 + k.a * 0.3);
    drum(k, 0, 0, 32, h, c, { top: "#d9f2fb" });
    k.part(`M-34 ${-h}C-20 ${-h + 13} 20 ${-h + 13} 34 ${-h}L31 ${-h + 13}L25 ${-h + 10}L20 ${-h + 24}L13 ${-h + 13}L5 ${-h + 21}L-4 ${-h + 13}L-11 ${-h + 27}L-18 ${-h + 11}L-26 ${-h + 18}Z`, "#eefaff", { line: 1.6, shade: 0.25 });
    if (path === 0) {
      for (const s of [-1, 1]) shard(s * 24, -h + 2, s * 0.35, 0.62);
      const y = -h - 46 + k.wave() * 3;
      k.glow(0, y, 60, "#d8f6ff", 0.6);
      k.part(E(0, y, 23), "#bfeaff", { depth: 10, light: 1 });
      for (let i = 0; i < 6; i++)
        k.at(0, y, (i / 6 + k.t / 6) * Math.PI * 2, 1, () => k.line("M0 0L0 -17M0 -10L-5 -15M0 -10L5 -15", "#ffffff", 2.6));
      for (let i = 0; i < 7; i++) {
        const a = (k.t + i / 7) * Math.PI * 2;
        k.fill(E(Math.cos(a) * 37, y + Math.sin(a) * 13, 2.8), "#ffffff");
      }
    } else if (path === 1) {
      for (const [x, r, s] of [[-26, -0.75, 0.8], [27, 0.78, 0.82], [-14, -0.32, 1.05], [15, 0.36, 1.05]]) shard(x, -h + 3, r, s);
      shard(0, -h + 5, 0, 1.45 + k.a * 0.1);
      k.part(poly(-8, -h + 4, 0, -h - 6, 8, -h + 4, 0, -h + 14), GOLD, { line: 1.6 });
    } else {
      for (const [x, r] of tier === 0 ? [[-13, -0.3], [14, 0.34]] : [[-23, -0.5], [23, 0.5], [-11, -0.18], [13, 0.2]]) shard(x, -h + 3, r, 0.62 + tier * 0.06);
      shard(1, -h + 6, 0.03, 0.95 + tier * 0.14);
    }
    for (let i = 0; i < 3; i++) {
      const f = (k.t + i / 3) % 1;
      k.fill(E(-26 + i * 25 + f * 5, -h - 55 + f * 50, 2.2), "#ffffff", 1 - f);
    }
  },
  dragon(k, tier, path) {
    const c = path === 1 ? "#a08c62" : "#77605f",
      h = [34, 42, 50][tier];
    footing(k, dark(c, 0.2));
    drum(k, 0, 0, 32, h, c);
    k.part(`M-9 ${8}L-9 ${-9}C-9 ${-20} 9 ${-20} 9 ${-9}L9 ${8}Z`, "#3a2229", { light: 0 }).glow(0, 0, 22, "#ff7a2b", 0.7);
    for (const s of [-1, 1]) k.part(poly(s * 29, -h + 10, s * 47, -h - 12, s * 36, -h - 5, s * 27, -h - 4), "#e8dcc0", { line: 1.8 });
    drum(k, 0, -h, 37, 8, dark(c, 0.2), { bricks: false });
    trims(k, tier, 37, -h - 1);
    const straw = path === 1 ? GOLD : "#a9793f";
    k.part(blob(-36, -h - 8, -26, -h - 20, 0, -h - 23, 27, -h - 20, 36, -h - 8, 18, -h + 3, -18, -h + 3), dark(straw, 0.25), { depth: 6 });
    if (path === 1) for (let i = 0; i < 9; i++) k.part(E(-28 + i * 7, -h - 6 + (i % 3) * 3 - 3, 5, 4), GOLD, { line: 1.3 });
    k.at(0, -h - 8 - k.a * 3, 0, 0.62 + tier * 0.07, () => whelp(k, path));
    if (path !== 1) for (let i = 0; i < 6; i++) k.line(`M${-32 + i * 12} ${-h - 2 + (i % 2) * 3}l${11} ${i % 2 ? -7 : 5}`, lit(straw, 0.2), 3.4);
    if (path === 0) for (const s of [-1, 1]) k.flame(s * 42, -h - 8, 17, "#ff6a1f", "#ffe98a", s * 0.2);
    if (k.a) k.glow(20, -h - 48, 34, "#ff9a3a", 0.8);
  },
};
/** The roost's dragon, repainted red for Inferno and gold for Hoard. */
function whelp(k, path) {
  const paint = MONSTERS["Dragon Whelp"];
  if (path == null) return paint(k);
  const g = k.g,
    m = g.getTransform(),
    layer = document.createElement("canvas");
  layer.width = g.canvas.width;
  layer.height = g.canvas.height;
  const l = layer.getContext("2d");
  l.setTransform(m);
  paint(createKit(l, k.t, k.a));
  const mask = document.createElement("canvas");
  mask.width = layer.width;
  mask.height = layer.height;
  mask.getContext("2d").drawImage(layer, 0, 0);
  l.setTransform(1, 0, 0, 1, 0, 0);
  l.globalCompositeOperation = path === 1 ? "color" : "multiply";
  l.fillStyle = path === 1 ? "#ffc22e" : "#ff8f86";
  l.fillRect(0, 0, layer.width, layer.height);
  if (path === 1) {
    l.globalCompositeOperation = "soft-light";
    l.fillStyle = "#fff0b0";
    l.fillRect(0, 0, layer.width, layer.height);
  }
  l.globalCompositeOperation = "destination-in";
  l.drawImage(mask, 0, 0);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(layer, 0, 0);
  g.restore();
}
export const paintTower = (k, type, tier, path) => PAINT[type](k, tier, path);
