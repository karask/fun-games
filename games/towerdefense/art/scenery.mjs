import { E, blob, curve, dark, lit, mix, poly } from "../../tinydungeon/art/kit.mjs";
import { noise } from "./themes.mjs";

// Upright scenery. Each painter stands on (0,0); a person is about 100 units tall.
const GOLD = "#e8b54a",
  STONE = "#a9a294",
  ROOF = "#4c5fa8";

/** A round stone wall seen from slightly above. */
export function drum(k, x, y, r, h, color, { top = lit(color, 0.18), bricks = true, line = 2.4 } = {}) {
  const q = r * 0.36,
    c = r * 0.55;
  k.part(
    `M${x - r} ${y - h}L${x - r} ${y}C${x - r} ${y + q * 0.7} ${x - c} ${y + q} ${x} ${y + q}C${x + c} ${y + q} ${x + r} ${y + q * 0.7} ${x + r} ${y}L${x + r} ${y - h}Z`,
    color,
    {
      line,
      depth: Math.min(10, r * 0.4),
      inside: () => {
        if (!bricks) return;
        const row = 11,
          edge = dark(color, 0.45);
        for (let j = 0, yy = y - 2; yy > y - h - 2; j++, yy -= row) {
          k.line(curve(x - r, yy - q * 0.2, x, yy + q * 0.75, x + r, yy - q * 0.2), edge, 1.1, 0.55);
          for (let i = -3; i <= 3; i++) {
            const a = (i + (j % 2) * 0.5) * 0.46;
            if (Math.abs(a) > 1.45) continue;
            const bx = x + Math.sin(a) * r,
              by = yy + Math.cos(a) * q * 0.75;
            k.line(`M${bx} ${by}L${bx} ${by - row}`, edge, 1, 0.5);
            if ((i * 7 + j * 5) % 4 === 0)
              k.fill(poly(bx + 1, by - 1.5, bx + r * 0.32, by - 1.5, bx + r * 0.32, by - row + 1.5, bx + 1, by - row + 1.5), lit(color, 0.35), 0.35);
          }
        }
      },
    },
  );
  if (top) k.part(E(x, y - h, r, q), top, { line, shade: 0, light: 0.25 });
}
/** Battlements around the rim of a drum. */
export function crown(k, x, y, r, color, front = true) {
  const q = r * 0.36;
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * Math.PI * 2,
      px = x + Math.cos(a) * r * 0.92,
      py = y + Math.sin(a) * q * 0.92;
    if (Math.sin(a) > 0 !== front) continue;
    const w = r * 0.19;
    k.part(poly(px - w, py - 9, px + w, py - 9, px + w, py + 3, px - w, py + 3), color, { line: 1.8, depth: 3 });
  }
}
export function cone(k, x, y, r, h, color) {
  const q = r * 0.36;
  k.part(`M${x} ${y - h}L${x + r} ${y}C${x + r * 0.7} ${y + q} ${x - r * 0.7} ${y + q} ${x - r} ${y}Z`, color, {
    depth: r * 0.45,
    inside: () => {
      for (const f of [0.35, 0.62, 0.86])
        k.line(curve(x - r * f, y - h * (1 - f), x, y - h * (1 - f) + q * f * 1.1, x + r * f, y - h * (1 - f)), dark(color, 0.5), 1.4, 0.6);
    },
  });
  k.part(E(x, y - h - 2, 3.4), GOLD, { line: 1.6 });
}
export function windowAt(k, x, y, s = 1, glow = "#ffc95a") {
  k.at(x, y, 0, s, () => {
    k.fill("M-5 7L-5 -2C-5 -9 5 -9 5 -2L5 7Z", "#2a2030");
    k.fill("M-3.2 6L-3.2 -1.6C-3.2 -6.4 3.2 -6.4 3.2 -1.6L3.2 6Z", glow);
    k.line("M0 -5L0 6M-3 1L3 1", "#2a2030", 1.1);
  }).glow(x, y, 13 * s, glow, 0.35);
}
export function flag(k, x, y, h, color, w = 24) {
  const f = k.wave(x * 0.01) * 3;
  k.line(`M${x} ${y}L${x} ${y - h}`, "#3a2a2e", 5).line(`M${x} ${y}L${x} ${y - h}`, "#b98a4e", 2.4);
  k.part(`M${x + 1} ${y - h + 2}C${x + w * 0.4} ${y - h - 3 + f} ${x + w * 0.6} ${y - h + 8 - f} ${x + w} ${y - h + 4 + f}L${x + w * 0.76} ${y - h + 10 + f * 0.5}L${x + w} ${y - h + 17 + f}C${x + w * 0.6} ${y - h + 20 - f} ${x + w * 0.4} ${y - h + 11 + f} ${x + 1} ${y - h + 16}Z`, color, { line: 1.8 });
  k.part(E(x, y - h, 3), GOLD, { line: 1.4 });
}

const pine = (k, T, seed) => {
  const s = k.wave(seed) * 1.6,
    snow = T.mood === "snow",
    c = mix(T.pine, T.leaf, seed * 0.4);
  k.limb([0, 2, 0, -26], 13, 10, T.trunk);
  [[36, -16, 44], [29, -42, 42], [20, -68, 40]].forEach(([w, y, h], i) => {
    const o = s * (i + 1) * 0.5;
    k.part(
      `M${o} ${y - h}C${w * 0.25 + o} ${y - h * 0.55} ${w * 0.6} ${y - h * 0.25} ${w} ${y}C${w * 0.75} ${y + 5} ${w * 0.55} ${y - 1} ${w * 0.42} ${y + 5}C${w * 0.2} ${y + 9} ${w * 0.1} ${y + 2} 0 ${y + 8}C${-w * 0.15} ${y + 2} ${-w * 0.3} ${y + 9} ${-w * 0.46} ${y + 4}C${-w * 0.6} ${y - 1} ${-w * 0.8} ${y + 5} ${-w} ${y}C${-w * 0.6} ${y - h * 0.25} ${-w * 0.25 + o} ${y - h * 0.55} ${o} ${y - h}Z`,
      lit(c, i * 0.07),
      { depth: 11 },
    );
    if (snow) k.part(`M${o} ${y - h}C${w * 0.2} ${y - h * 0.6} ${w * 0.4} ${y - h * 0.4} ${w * 0.55} ${y - h * 0.28}C${w * 0.3} ${y - h * 0.2} ${w * 0.2} ${y - h * 0.4} 0 ${y - h * 0.24}C${-w * 0.25} ${y - h * 0.42} ${-w * 0.4} ${y - h * 0.14} ${-w * 0.66} ${y - h * 0.2}C${-w * 0.4} ${y - h * 0.45} ${-w * 0.2} ${y - h * 0.6} ${o} ${y - h}Z`, "#f6fbff", { line: 0, shade: 0.2 });
  });
};
const canopy = (k, T, seed, y, s) => {
  const o = k.wave(seed) * 1.5,
    c = mix(T.leaf, T.high, seed * 0.35);
  k.at(o, y, 0, s, () => {
    k.part(blob(-38, 0, -42, -18, -27, -32, -18, -48, 4, -54, 24, -46, 34, -30, 43, -14, 34, 4, 14, 8, -4, 11, -24, 10), dark(c, 0.16), { depth: 16 });
    k.part(blob(-30, -14, -28, -34, -8, -47, 10, -42, 15, -26, 4, -12, -14, -6), c, { line: 0, depth: 8, light: 0.55 });
    k.part(blob(6, -10, 10, -26, 26, -28, 34, -14, 25, -2, 12, -1), c, { line: 0, depth: 7, light: 0.5 });
    for (const [x, yy] of [[-20, -30], [-6, -36], [-14, -18], [20, -18], [2, -22], [-28, -8], [14, -34]])
      k.line(curve(x - 4, yy + 2, x, yy - 1.5, x + 4, yy + 2), lit(c, 0.4), 1.8, 0.7);
  });
};
export const SCENERY = {
  pine,
  tree(k, T, seed) {
    k.limb([0, 3, -1, -22, 2, -44], 16, 11, T.trunk).limb([0, -26, 14, -44], 8, 5, T.trunk);
    canopy(k, T, seed, -42, 1);
  },
  bush(k, T, seed) {
    canopy(k, T, seed, -2, 0.62);
    for (const [x, y] of [[-12, -14], [8, -20], [14, -6], [-4, -4]]) k.part(E(x, y, 2.6), T.bloom[0], { line: 1, light: 0 });
  },
  rock(k, T, seed) {
    const c = T.rock;
    k.at(0, 0, 0, [seed > 0.5 ? -1 : 1, 1], () => {
      k.part(poly(-34, 4, -30, -20, -12, -38, 10, -34, 25, -16, 32, 5, 8, 11, -18, 10), c, { depth: 13 });
      k.fill(poly(-28, -18, -12, -35, 9, -32, -2, -18, -18, -10), lit(c, 0.4), 0.6);
      k.line("M-2 -18L4 -4L-2 8M4 -4L18 -8", dark(c, 0.55), 1.8, 0.7);
      k.part(poly(16, 10, 20, -6, 32, -9, 41, 2, 36, 11), lit(c, 0.06), { depth: 6 });
      if (T.mood === "snow") k.part("M-31 -18L-12 -39L11 -35L20 -23C10 -26 6 -20 -2 -25C-12 -17 -18 -26 -31 -18Z", "#f6fbff", { line: 0, shade: 0.2 });
      else if (T.mood === "embers") k.line("M-16 6L-10 -8L-18 -18", T.light, 2, 0.8);
      else k.fill(blob(-33, 2, -22, -4, -12, 3, -16, 10, -28, 9), T.leaf, 0.85);
    });
  },
  stump(k, T) {
    k.part("M-20 -18L-24 4C-14 12 14 12 25 5L20 -18Z", T.trunk).part(E(0, -18, 20, 8), lit(T.trunk, 0.5), { shade: 0 });
    k.line(E(0, -18, 12, 4.6), dark(T.trunk, 0.1), 1.4).line(E(0, -18, 5, 2), dark(T.trunk, 0.1), 1.4);
    k.limb([18, -8, 30, -14], 7, 5, T.trunk);
  },
  mushroom(k, T, seed) {
    const cap = seed > 0.5 ? "#c94f6a" : "#7f6fd6";
    for (const [x, y, s] of [[12, 2, 0.6], [-14, 4, 0.75], [2, 0, 1.1]])
      k.at(x, y, 0, s, () => {
        k.part("M-6 0C-4 -12 -4 -16 -5 -24L5 -24C4 -16 5 -12 7 0Z", "#efe2c4");
        k.part("M-20 -22C-19 -42 19 -42 20 -22C10 -17 -10 -17 -20 -22Z", cap, { depth: 7 });
        k.fill(E(-7, -31, 3.4, 2.6), "#fff3da").fill(E(6, -34, 2.6, 2), "#fff3da").fill(E(10, -26, 2.8, 2), "#fff3da");
      });
    k.glow(0, -24, 34, lit(cap, 0.3), 0.3);
  },
  deadtree(k, T) {
    const c = T.trunk;
    for (const p of [[2, -40, 22, -56, 30, -78], [0, -46, -20, -60, -26, -84], [18, -54, 32, -58], [-16, -58, -32, -62]]) k.limb(p, 8, 2.5, c);
    k.part("M-14 5C-8 -8 -9 -30 -8 -52L-2 -92L7 -54C7 -30 9 -8 17 5C6 2 -4 2 -14 5Z", c, { depth: 7 });
    k.fill(E(-1, -34, 3.4, 5.4), dark(c, 0.7));
    if (T.mood === "embers") k.line("M4 -8L1 -22L6 -40", T.light, 2, 0.8);
  },
  reed(k, T, seed) {
    for (let i = 0; i < 7; i++) {
      const x = -20 + i * 7,
        h = 34 + ((i * 17 + seed * 30) % 22),
        o = k.wave(seed + i * 0.1) * 3;
      k.line(curve(x, 5, x + o * 0.4, -h * 0.5, x + o + (i - 3), -h), dark(T.leaf, 0.5), 5).line(curve(x, 5, x + o * 0.4, -h * 0.5, x + o + (i - 3), -h), lit(T.leaf, 0.12), 2.6);
      if (i % 2) k.part(E(x + o + (i - 3), -h, 3.6, 8), "#7a4a2c", { line: 1.4 });
    }
  },
  crystal(k, T) {
    const c = T.mood === "snow" ? "#7fd0f2" : T.mood === "embers" && T.water === "#ff7a26" ? "#ff8a3a" : "#b06cf0";
    k.glow(0, -24, 56, c, 0.45);
    for (const [x, r, s] of [[-14, -0.42, 0.7], [15, 0.45, 0.78], [0, 0.04, 1.15]])
      k.at(x, 3, r, s, () => {
        k.part(poly(-9, 0, -12, -30, 0, -54, 11, -32, 9, 0), c, { depth: 8, light: 0.8 });
        k.fill(poly(-9, 0, -12, -30, -2, -26, -1, 0), lit(c, 0.6), 0.6).line("M-2 -26L0 -52M-2 -26L-1 0M-2 -26L11 -32", lit(c, 0.8), 1.3, 0.8);
      });
    k.part(blob(-26, 4, -14, -5, 4, -2, 20, -6, 28, 5, 10, 11, -14, 11), T.rock, { depth: 6 });
  },
  flower(k, T, seed) {
    for (let i = 0; i < 6; i++) {
      const x = noise(i, seed) * 64 - 32,
        y = noise(seed, i) * 44 - 28;
      k.line(`M${x} ${y + 9}L${x} ${y}`, dark(T.leaf, 0.2), 2);
      for (let p = 0; p < 5; p++) k.fill(E(x + Math.cos(p * 1.257) * 3.6, y + Math.sin(p * 1.257) * 3, 2.7), T.bloom[i % T.bloom.length]);
      k.fill(E(x, y, 2), "#e0912f");
    }
  },
};

/** The crystal castle at the end of the road, three tiles wide. */
export function paintCastle(k) {
  const S = STONE,
    p = k.wave() * 2.5;
  // Rear towers and curtain wall.
  for (const s of [-1, 1]) {
    drum(k, s * 72, -44, 22, 62, dark(S, 0.12));
    crown(k, s * 72, -106, 22, S, false);
    cone(k, s * 72, -106, 25, 46, ROOF);
    windowAt(k, s * 72, -74);
    flag(k, s * 72, -152, 26, "#8e5bd0", 22 * s);
  }
  k.part(poly(-80, -52, 80, -52, 80, -6, -80, -6), dark(S, 0.08), { depth: 12, inside: () => {
    for (let y = -46; y < 0; y += 12) {
      k.line(`M-82 ${y}L82 ${y}`, dark(S, 0.5), 1.2, 0.5);
      for (let x = -80 + ((y / 12) & 1) * 9; x < 82; x += 18) k.line(`M${x} ${y}L${x} ${y + 12}`, dark(S, 0.5), 1.1, 0.45);
    }
  } });
  for (let x = -70; x <= 70; x += 20) k.part(poly(x - 6, -62, x + 6, -62, x + 6, -50, x - 6, -50), S, { line: 1.8, depth: 4 });
  // Keep.
  drum(k, 0, -40, 40, 82, S);
  for (const x of [-20, 20]) windowAt(k, x, -84, 1.25);
  windowAt(k, 0, -92, 1.25);
  crown(k, 0, -122, 42, lit(S, 0.05), false);
  // The crystal.
  k.glow(0, -158 + p, 88, "#b57bff", 0.6);
  k.at(0, -128 + p, 0, 1, () => {
    for (const s of [-1, 1]) k.at(s * 13, 4, s * 0.38, 0.6, () => k.part(poly(-9, 0, -12, -28, 0, -50, 11, -30, 9, 0), "#9a5ff0", { light: 0.8 }));
    k.part(poly(-12, 4, -18, -34, 0, -70, 18, -36, 12, 4), "#b57bff", { depth: 13, light: 1 });
    k.fill(poly(-12, 4, -18, -34, -3, -30, -2, 4), "#ead6ff", 0.7).line("M-3 -30L0 -68M-3 -30L-2 4M-3 -30L18 -36", "#fbf0ff", 1.8, 0.85);
  });
  crown(k, 0, -122, 42, lit(S, 0.05), true);
  // Front towers.
  for (const s of [-1, 1]) {
    drum(k, s * 84, 4, 25, 58, S);
    windowAt(k, s * 84, -22);
    crown(k, s * 84, -54, 27, lit(S, 0.06), false);
    k.flame(s * 84, -56, 15, "#ff8a2b", "#ffe98a", s * 0.2);
    crown(k, s * 84, -54, 27, lit(S, 0.06), true);
  }
  // Gatehouse.
  k.part("M-36 6L-36 -52L36 -52L36 6C14 12 -14 12 -36 6Z", lit(S, 0.04), { depth: 10 });
  for (const x of [-28, -9, 9, 28]) k.part(poly(x - 6, -62, x + 6, -62, x + 6, -49, x - 6, -49), lit(S, 0.1), { line: 1.8, depth: 4 });
  k.part("M-21 9L-21 -18C-21 -42 21 -42 21 -18L21 9Z", "#5a4038", { line: 2.4 });
  k.fill("M-16 9L-16 -16C-16 -35 16 -35 16 -16L16 9Z", "#2b1a24").glow(0, 2, 28, "#ffb347", 0.6);
  for (let x = -11; x <= 11; x += 5.5) k.line(`M${x} -28L${x} -10`, "#8b8f9c", 2.2);
  k.line("M-15 -16L15 -16", "#8b8f9c", 2.2);
  for (const s of [-1, 1]) k.flame(s * 28, -16, 9, "#ff8a2b", "#ffe98a", s * 0.3);
}
/** Dark standing stones where enemies come from. */
export function paintGate(k) {
  k.glow(0, -14, 70, "#a14bff", 0.45);
  for (const s of [-1, 1])
    k.at(s * 44, 0, 0, [s, 1], () => {
      k.part(poly(-11, 4, -9, -52, 2, -68, 12, -46, 14, 5), "#574d6c", { depth: 9 });
      k.line("M-2 -44L4 -36L-3 -28L5 -18", "#d08bff", 2.6).glow(0, -30, 20, "#c06bff", 0.6);
    });
}
