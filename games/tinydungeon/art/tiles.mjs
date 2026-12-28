import {
  E,
  alpha,
  blob,
  createKit,
  curve,
  dark,
  lit,
  mix,
  poly,
} from "./kit.mjs";

// All tile art is authored in 32-unit squares, matching the world grid.
export const PALETTES = [
  {
    floor: "#66745f",
    wall: "#7c8a74",
    gap: "#232c2a",
    top: "#2b3634",
    light: "#ffbd66",
    mote: "#c9e58a",
    banner: "#3f7a4b",
  },
  {
    floor: "#5d6987",
    wall: "#7480a3",
    gap: "#1d2338",
    top: "#272d48",
    light: "#7fd4ff",
    mote: "#9fdcff",
    banner: "#35619a",
  },
  {
    floor: "#7c5a50",
    wall: "#9a6c5b",
    gap: "#2f1b1f",
    top: "#3c2429",
    light: "#ff8d42",
    mote: "#ff9b4a",
    banner: "#a63a2f",
  },
  {
    floor: "#675b88",
    wall: "#8372a6",
    gap: "#221a38",
    top: "#2e2449",
    light: "#d08bff",
    mote: "#d6a0ff",
    banner: "#7b3a9c",
  },
];
export const FLOOR_VARIANTS = 8,
  WALL_VARIANTS = 4;
function rand(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 3266489917) >>> 0;
    return ((s ^ (s >>> 13)) >>> 0) / 4294967296;
  };
}
function make(px, paint) {
  const canvas = document.createElement("canvas"),
    g = canvas.getContext("2d");
  canvas.width = canvas.height = Math.ceil(px);
  g.setTransform(canvas.width / 32, 0, 0, canvas.width / 32, 0, 0);
  paint(g, createKit(g));
  return canvas;
}
function slab(g, x, y, w, h, color, r = 2) {
  g.fillStyle = dark(color, 0.45);
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
  const grad = g.createLinearGradient(x, y, x + w * 0.5, y + h);
  grad.addColorStop(0, lit(color, 0.1));
  grad.addColorStop(1, dark(color, 0.16));
  g.fillStyle = lit(color, 0.26);
  g.beginPath();
  g.roundRect(x, y, w - 0.8, h - 1, r);
  g.fill();
  g.fillStyle = grad;
  g.beginPath();
  g.roundRect(x + 0.8, y + 0.9, w - 1.7, h - 2.1, r * 0.8);
  g.fill();
}
const LAYOUTS = [
  [[0, 0, 32, 32]],
  [[0, 0, 32, 32]],
  [
    [0, 0, 19, 32],
    [19, 0, 13, 15],
    [19, 15, 13, 17],
  ],
  [
    [0, 0, 32, 14],
    [0, 14, 13, 18],
    [13, 14, 19, 18],
  ],
  [
    [0, 0, 16, 16],
    [16, 0, 16, 16],
    [0, 16, 16, 16],
    [16, 16, 16, 16],
  ],
  [
    [0, 0, 32, 17],
    [0, 17, 20, 15],
    [20, 17, 12, 15],
  ],
];
export function paintFloor(biome, variant, px) {
  const p = PALETTES[biome];
  return make(px, (g, k) => {
    const r = rand(biome * 31 + variant * 7 + 5);
    g.fillStyle = p.gap;
    g.fillRect(0, 0, 32, 32);
    for (const [x, y, w, h] of LAYOUTS[variant % LAYOUTS.length])
      slab(
        g,
        x + 0.6,
        y + 0.6,
        w - 1.2,
        h - 1.2,
        mix(p.floor, r() > 0.5 ? "#ffffff" : "#1a1030", r() * 0.09),
      );
    for (let i = 0; i < 9; i++)
      k.fill(
        E(3 + r() * 26, 3 + r() * 26, 0.4 + r() * 0.7, 0.35 + r() * 0.4),
        r() > 0.5 ? lit(p.floor, 0.35) : dark(p.floor, 0.5),
        0.5,
      );
    if (variant === 1 || variant === 3 || variant === 6) {
      const crack = curve(
        5,
        9 + r() * 5,
        11,
        14,
        14,
        12,
        20,
        18,
        26,
        16 + r() * 8,
      );
      k.line(crack, dark(p.floor, 0.7), 1.1, 0.8);
      k.line("M14 12L17 7M20 18L18 24", dark(p.floor, 0.7), 0.8, 0.7);
      if (biome === 2) {
        k.line(crack, "#ff8a3a", 0.8);
        k.glow(16, 15, 13, "#ff6a24", 0.25);
      }
    }
    if (variant === 5 || variant === 7) {
      if (biome === 0) {
        k.fill(
          blob(1, 24, 8, 19, 15, 24, 20, 30, 10, 32, 1, 32),
          "#5d8a3c",
          0.75,
        );
        for (let i = 0; i < 12; i++)
          k.fill(
            E(2 + r() * 14, 23 + r() * 8, 0.9),
            i % 2 ? "#8fbd58" : "#466f34",
            0.8,
          );
        k.line("M9 22L8 18M12 23L14 19", "#8fbd58", 0.9);
      } else if (biome === 1) {
        k.fill(
          blob(6, 17, 15, 12, 26, 16, 27, 23, 17, 27, 7, 24),
          "#243a62",
          0.85,
        );
        k.line(curve(10, 18, 16, 15, 22, 17), "#a9dcff", 0.9, 0.8);
        k.line(curve(18, 23, 22, 22, 24, 20), "#a9dcff", 0.6, 0.6);
      } else if (biome === 2) {
        for (let i = 0; i < 9; i++)
          k.fill(
            E(6 + r() * 20, 14 + r() * 13, 1 + r() * 1.7, 0.8 + r()),
            "#2a1a20",
            0.75,
          );
        k.glow(16, 20, 9, "#ff6a24", 0.35)
          .fill(E(14, 20, 1.1), "#ffb45a")
          .fill(E(19, 22, 0.8), "#ffb45a");
      } else {
        k.line(E(16, 16, 9), "#c58bff", 0.9, 0.55).line(
          poly(16, 9, 22, 20, 10, 20),
          "#c58bff",
          0.8,
          0.55,
        );
        k.glow(16, 16, 14, "#a45cff", 0.22);
      }
    }
  });
}
/** Brick face of a wall whose southern neighbour is open floor. */
export function paintWallFace(biome, variant, px) {
  const p = PALETTES[biome];
  return make(px, (g, k) => {
    const r = rand(biome * 17 + variant * 13 + 3);
    g.fillStyle = p.gap;
    g.fillRect(0, 0, 32, 32);
    slab(g, 0, 0, 32, 8.5, lit(p.wall, 0.12), 1);
    for (let row = 0; row < 3; row++) {
      const y = 9 + row * 7.3;
      for (let x = row % 2 ? -8 : 0; x < 32; x += 16)
        slab(
          g,
          x + 0.4,
          y,
          15.2,
          6.7,
          dark(
            mix(p.wall, r() > 0.5 ? "#ffffff" : "#1a1030", r() * 0.13),
            row * 0.09,
          ),
          1.2,
        );
    }
    const shade = g.createLinearGradient(0, 8, 0, 32);
    shade.addColorStop(0, "rgba(10,6,24,.42)");
    shade.addColorStop(0.18, "rgba(10,6,24,0)");
    shade.addColorStop(1, "rgba(10,6,24,.4)");
    g.fillStyle = shade;
    g.fillRect(0, 8, 32, 24);
    if (variant === 1) {
      k.line("M9 12L12 17L10 22L14 27", dark(p.wall, 0.75), 1.1, 0.8);
      if (biome === 2) k.line("M9 12L12 17L10 22L14 27", "#ff9a46", 0.8);
    }
    if (variant === 2 && biome === 0) {
      for (const x of [4, 9, 25]) {
        k.line(curve(x, 7, x + 1.5, 14, x - 1, 20 + r() * 6), "#557d3a", 1.3);
        for (let i = 0; i < 4; i++)
          k.fill(
            E(x + (i % 2 ? 1.6 : -1.2), 10 + i * 3.6, 1.5, 1.1),
            "#7fae4b",
          );
      }
    }
    if (variant === 2 && biome === 1)
      for (const x of [6, 13, 27])
        k.fill(poly(x - 1.8, 8, x + 1.8, 8, x, 13 + r() * 6), "#cdeeff", 0.8);
    if (variant === 2 && biome === 3) {
      k.line("M16 13L20 18L16 24L12 18Z", "#d79bff", 1.2).glow(
        16,
        18,
        12,
        "#a45cff",
        0.35,
      );
    }
  });
}
export function paintWallTop(biome, px) {
  const p = PALETTES[biome];
  return make(px, (g) => {
    g.fillStyle = p.top;
    g.fillRect(0, 0, 32, 32);
    const r = rand(biome + 91);
    for (const [x, y, w, h] of [
      [1, 1, 17, 14],
      [19, 1, 12, 14],
      [1, 16, 11, 15],
      [13, 16, 18, 15],
    ]) {
      g.fillStyle = mix(p.top, r() > 0.5 ? "#ffffff" : "#000000", 0.05);
      g.beginPath();
      g.roundRect(x, y, w, h, 2);
      g.fill();
    }
  });
}
/** Flat floor dressing. Never drawn on tiles that hold something interactive. */
export const DECOR = [
  (k) => {
    k.at(12, 20, 0.5, 1, () =>
      k
        .part(blob(-6, -1.2, 6, -1.2, 6, 1.2, -6, 1.2), "#dccfae", {
          line: 0.8,
        })
        .part(E(-6.5, -1.3, 1.6), "#dccfae", { line: 0.8 })
        .part(E(-6.5, 1.3, 1.6), "#dccfae", { line: 0.8 })
        .part(E(6.5, -1.3, 1.6), "#dccfae", { line: 0.8 })
        .part(E(6.5, 1.3, 1.6), "#dccfae", { line: 0.8 }),
    );
    k.at(21, 13, 0.2, 1, () => {
      k.part(
        blob(-4, 0, -3.4, -4.6, 0, -6, 3.4, -4.6, 4, 0, 2.2, 2.8, -2.2, 2.8),
        "#e6dab8",
        { line: 0.9 },
      );
      k.fill(E(-1.6, -1, 1.2), "#2b1a24").fill(E(1.6, -1, 1.2), "#2b1a24");
    });
  },
  (k) => {
    for (const [x, y, r] of [
      [9, 20, 3.4],
      [15, 23, 2.4],
      [13, 17, 2],
      [23, 10, 2.6],
    ])
      k.part(
        poly(
          x - r,
          y + r * 0.6,
          x - r * 0.7,
          y - r * 0.6,
          x + r * 0.2,
          y - r,
          x + r,
          y - r * 0.1,
          x + r * 0.7,
          y + r * 0.7,
        ),
        "#8d8a92",
        { line: 0.8 },
      );
  },
  (k) => {
    k.part(poly(7, 22, 22, 9, 25, 12, 10, 25), "#7a5233", { line: 0.9 });
    k.part(poly(6, 11, 15, 14, 14, 17, 5, 14), "#8c6240", { line: 0.9 });
    k.fill(E(21, 12, 0.7), "#c7ced8");
  },
];
export function paintDecor(index, px) {
  return make(px, (g, k) => DECOR[index](k));
}
export function paintBanner(biome, px) {
  const c = PALETTES[biome].banner;
  return make(px, (g, k) => {
    k.limb([8, 5, 24, 5], 1.8, 1.8, "#c9a052", { line: 0.8 });
    k.part(poly(10, 5, 22, 5, 22, 25, 16, 21, 10, 25), c, {
      line: 1,
      depth: 2.5,
    });
    k.line("M12 7L12 22M20 7L20 22", lit(c, 0.4), 0.7);
    k.part(poly(16, 9, 19, 13, 16, 17, 13, 13), "#e8b54a", { line: 0.7 });
  });
}
export function paintSconce(px, t, color) {
  return make(px, (g, k) => {
    const kit = createKit(g, t);
    k.part(poly(12.5, 19, 19.5, 19, 17.5, 26, 14.5, 26), "#4e4450", {
      line: 1,
    });
    k.part(blob(10.5, 16.5, 21.5, 16.5, 20, 20.5, 12, 20.5), "#c08a41", {
      line: 1,
    });
    kit.flame(
      16,
      17.5,
      8.2,
      color === "#ffbd66" ? "#ff8a2b" : color,
      "#fff3b8",
    );
  });
}
export const rimColor = (biome) => alpha(lit(PALETTES[biome].wall, 0.25), 0.9);
