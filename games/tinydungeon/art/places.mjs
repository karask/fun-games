import { E, blob, curve, dark, lit, poly } from "./kit.mjs";

// Encounters, traps and hidden walls. Same 88-unit canvas as the item art.
const GOLD = "#e8b54a",
  STONE = "#7d8798",
  WOOD = "#80542f",
  IRON = "#69728a",
  SKIN = "#d9a273";
const shadow = (k, w = 30, y = 27) =>
  k.fill(E(0, y, w, w * 0.26), "#0d0716", 0.45);
function coin(k, x, y, r = 5) {
  k.part(E(x, y, r, r * 0.86), GOLD, { line: 1.5, light: 0.8 }).line(
    E(x, y, r * 0.55, r * 0.45),
    dark(GOLD, 0.4),
    1.1,
  );
}
function plate(k, color) {
  k.fill(poly(-31, -29, 31, -29, 31, 31, -31, 31), "#0c0715", 0.4);
  k.part(poly(-28, -28, 28, -28, 28, 28, -28, 28), color, {
    line: 2,
    depth: 5,
    light: 0.6,
  });
}
const holes = [-15, 0, 15].flatMap((y) => [-15, 0, 15].map((x) => [x, y]));
const cross = [
  [0, -18, 0, 18],
  [-18, 0, 18, 0],
  [-12, -12, 12, 12],
  [12, -12, -12, 12],
];
function sigil(k, color, opacity) {
  k.line(E(0, 0, 21), color, 2.4, opacity);
  k.line(E(0, 0, 14), color, 1.4, opacity * 0.8);
  k.line(poly(0, -21, 18, 10.5, -18, 10.5), color, 2, opacity);
  k.line("M0 8C-8 4 -4 -3 0 -9C1 -3 7 0 4 6C3 8 1 8 0 8Z", color, 2, opacity);
}

export const PLACES = {
  coin: (k) => {
    k.glow(0, 0, 36, "#ffcf5a", 0.4);
    coin(k, -11, 13, 13);
    coin(k, 13, 12, 13);
    coin(k, 1, -5, 15);
    k.fill(poly(1, -14, 5, -5, 1, 4, -3, -5), lit(GOLD, 0.7));
  },
  // A hooded trader behind a travelling stall.
  merchant: (k) => {
    const b = k.wave() * 0.9;
    shadow(k, 36, 31);
    k.glow(24, -17, 30, "#ffbf62", 0.45 + k.wave(0.3, 2) * 0.06);
    // Pack towering behind the shoulders.
    k.at(0, b * 0.5, 0, 1, () => {
      k.part(blob(-20, -24, 0, -34, 19, -24, 22, 6, -22, 6), "#7a5233", {
        depth: 7,
      });
      k.limb([-22, -27, 20, -29], 9, 9, "#4f8f86")
        .part(E(20, -29, 4.6, 5), lit("#4f8f86", 0.2), { line: 1.6 })
        .line(E(20, -29, 2), dark("#4f8f86", 0.4), 1.2);
      k.line("M-10 -32L-10 -23M9 -33L9 -24", GOLD, 2.4);
    });
    k.at(0, b, 0, 1, () => {
      // Robe, hood and beard.
      k.part(
        blob(-15, -12, 0, -18, 15, -12, 22, 24, 0, 27, -22, 24),
        "#6b3f86",
        {
          depth: 9,
        },
      );
      k.part(
        blob(-14, -17, -13, -31, 1, -39, 14, -31, 15, -17, 8, -8, -8, -8),
        "#7d4b9c",
        { depth: 6 },
      );
      k.fill(
        blob(-8, -17, -8, -27, 1, -31, 10, -27, 10, -17, 1, -11),
        "#1d1028",
      );
      k.part(blob(-6, -17, -6, -25, 1, -28, 8, -25, 8, -17, 1, -13), SKIN, {
        line: 1.2,
        depth: 3,
      });
      k.eye(-2, -21, 2.3, "#6a4a20").eye(5, -21, 2.3, "#6a4a20");
      k.line("M-5.5 -25L-0.5 -24.4M3 -24.4L8 -25.4", "#4b342a", 1.5);
      k.part(blob(-1, -19, 3, -20, 5, -16, 2, -14.5, -1, -16), "#c98a60", {
        line: 1,
      });
      k.part(
        blob(
          -7,
          -16,
          -2,
          -14.5,
          1.5,
          -15.5,
          5,
          -14.5,
          9,
          -16,
          8,
          -5,
          1,
          2,
          -5,
          -5,
        ),
        "#e9e0d2",
        { line: 1.5, depth: 4 },
      );
      k.line(curve(-1.5, -12.5, 1.2, -11.6, 4, -12.8), "#8e4f49", 1.4);
      k.part(poly(-3, -4, 3, -4, 4, 2, 0, 5, -4, 2), GOLD, { line: 1.4 });
    });
    // Lantern on a pole.
    k.limb([25, 20, 25, -31], 3.4, 3, WOOD, { line: 1.6 });
    k.line("M25 -30L31 -30L31 -26", dark(IRON, 0.2), 2);
    k.part(poly(27, -25, 35, -25, 36, -13, 26, -13), "#ffd27a", {
      line: 1.8,
      light: 1,
    });
    k.line("M31 -25L31 -13M26 -19L36 -19", "#5c4326", 1.3);
    k.glow(31, -19, 13, "#ffdf8c", 0.7);
    // Counter with a striped cloth and wares.
    k.part(poly(-33, 8, 33, 8, 31, 31, -31, 31), WOOD, { depth: 6 });
    k.line("M-30 24L30 24", dark(WOOD, 0.55), 1.6);
    k.part(
      "M-35 5L35 5L35 15Q29 21 23.5 15Q17.5 21 11.7 15Q6 21 0 15Q-6 21 -11.7 15Q-17.5 21 -23.5 15Q-29 21 -35 15Z",
      "#c23f4b",
      {
        depth: 4,
        inside: () => {
          for (const x of [-23.5, 0, 23.5])
            k.fill(
              poly(x - 5.8, 4, x + 5.8, 4, x + 5.8, 22, x - 5.8, 22),
              "#f2e3c2",
              0.92,
            );
        },
      },
    );
    k.part(poly(-27, -1, -19, -1, -18, 1, -16, 6, -30, 6, -28, 1), "#e33a58", {
      line: 1.6,
      light: 0.9,
    }).part(poly(-25.5, -5, -20.5, -5, -20.5, -1, -25.5, -1), "#b27a4c", {
      line: 1.3,
    });
    coin(k, 17, 4, 4.2);
    coin(k, 23, 4.5, 4.2);
    coin(k, 20, 1, 4.2);
    k.part(E(-8, 4, 4.6, 4.2), "#e6c19a", { line: 1.5 }).part(
      E(9, 4, 4.6, 4.2),
      "#e6c19a",
      { line: 1.5 },
    );
  },
  hoard: (k) => {
    shadow(k, 36);
    k.glow(0, -6, 44, "#ffcf5a", 0.5 + k.wave() * 0.08);
    k.part(poly(-25, 0, 25, 0, 23, 24, -23, 24), "#2f6b6d", { depth: 6 });
    k.part(
      "M-27 -10C-26 -30 -14 -33 0 -33C14 -33 26 -30 27 -10L22 -6L-22 -6Z",
      "#35797b",
      {
        depth: 6,
      },
    );
    k.fill(poly(-23, -8, 23, -8, 25, 2, -25, 2), "#170d1c");
    for (const [x, y] of [
      [-18, -1],
      [-9, -4],
      [1, -6],
      [11, -4],
      [19, -1],
      [-13, -8],
      [6, -10],
      [-4, -11],
    ])
      coin(k, x, y, 6);
    k.part(poly(14, -17, 19, -11, 14, -4, 9, -11), "#ff5a7a", {
      light: 1,
      line: 1.5,
    });
    for (const x of [-17, 17])
      k.part(poly(x - 4, 1, x + 4, 1, x + 3.6, 24, x - 3.6, 24), GOLD, {
        line: 1.7,
      });
    k.part(poly(-27, 0, 27, 0, 27, 6, -27, 6), GOLD, { line: 1.8 });
    k.part(blob(-6, 2, 6, 2, 7, 12, 0, 16, -7, 12), GOLD).fill(
      E(0, 8, 2.6),
      "#2a1622",
    );
    coin(k, -30, 24, 5);
    coin(k, 29, 25, 5);
    for (const [x, y, p] of [
      [-24, -24, 0],
      [22, -28, 0.4],
      [2, -21, 0.7],
    ]) {
      const r = 3.4 + k.wave(p) * 1.4;
      k.fill(
        poly(
          x,
          y - r,
          x + r * 0.3,
          y - r * 0.3,
          x + r,
          y,
          x + r * 0.3,
          y + r * 0.3,
          x,
          y + r,
          x - r * 0.3,
          y + r * 0.3,
          x - r,
          y,
          x - r * 0.3,
          y - r * 0.3,
        ),
        "#fff6cf",
      );
    }
  },
  fountain: (k) => {
    const w = k.wave();
    shadow(k, 36, 28);
    k.glow(0, -6, 44, "#5fe0ff", 0.45 + w * 0.07);
    k.part(blob(-31, 6, 0, -2, 31, 6, 28, 27, 0, 31, -28, 27), STONE, {
      depth: 8,
    });
    k.part(E(0, 7, 32, 11), lit(STONE, 0.12), { depth: 4 }).fill(
      E(0, 7, 26, 8),
      "#123b5e",
    );
    k.fill(E(0, 8, 24, 6.8), "#3fb9e6").fill(
      E(-3, 6.5, 15, 3.6),
      "#8ceaff",
      0.75,
    );
    k.line(E(0, 8, 13 + w * 3, 3.6 + w), "#e6fcff", 1.2, 0.75);
    // A stone serpent rises from the basin.
    k.limb([1, 9, 5, -1, 3, -9, -3, -18, 1, -30], 14, 10, "#6f7b90", {
      depth: 4,
    });
    k.line(curve(3, 2, 5, -4, -4, -12, -4, -19), dark(STONE, 0.4), 1.4, 0.8);
    k.part(
      blob(-9, -29, -4, -39, 7, -39, 14, -32, 13, -26, 3, -23),
      "#8490a4",
      { depth: 4 },
    );
    k.ember(5, -33, 2.3, "#7df0ff", 0.1);
    k.line(curve(12, -28, 19, -23, 20, -8, 19 + w, 6), "#bdf6ff", 4.2, 0.9);
    k.line(curve(12, -28, 18, -23, 19, -8, 18 + w, 6), "#ffffff", 1.5, 0.9);
    for (const [x, p] of [
      [15, 0],
      [23, 0.3],
      [19, 0.6],
    ])
      k.fill(E(x, 3 - Math.abs(k.wave(p)) * 6, 1.5), "#e6fcff");
    k.line(
      "M-23 20L-19 16L-15 20L-11 16M11 20L15 16L19 20L23 16",
      "#8ceaff",
      1.8,
      0.85,
    );
  },
  altar: (k) => {
    shadow(k, 36, 28);
    k.glow(0, -12, 42, "#ff5a6e", 0.42 + k.wave() * 0.08);
    k.part(poly(-30, 18, 30, 18, 33, 29, -33, 29), "#54495f", { depth: 4 });
    k.part(poly(-21, -2, 21, -2, 24, 19, -24, 19), "#665a74", { depth: 7 });
    k.part(poly(-30, -11, 30, -11, 27, 0, -27, 0), "#83758f", { depth: 4 });
    // Skull relief on the front face.
    k.part(
      blob(-7, 7, -5, 1, 5, 1, 7, 7, 4, 12, 3, 16, -3, 16, -4, 12),
      "#b9adb9",
      {
        line: 1.4,
        depth: 3,
      },
    );
    k.fill(E(-2.8, 7.4, 1.9), "#ff5a6e").fill(E(2.8, 7.4, 1.9), "#ff5a6e");
    k.line("M-1.4 13L-1.4 16M1.4 13L1.4 16", "#5c4b62", 1);
    // Offering bowl, candles, trickles of red.
    k.line("M-17 -9L-17 3M-11 -8L-11 -1M19 -8L19 5", "#b3253e", 2.6, 0.9);
    k.part("M-13 -21L13 -21C12 -12 7 -10 0 -10C-7 -10 -12 -12 -13 -21Z", GOLD, {
      depth: 4,
    });
    k.fill(E(0, -21, 12, 3.4), "#7c1229").fill(E(-2, -21.6, 7, 1.7), "#e8455f");
    for (const [x, h, p] of [
      [-24, 12, 0.1],
      [23, 9, 0.6],
      [17, 14, 0.35],
    ]) {
      k.part(
        poly(x - 2.8, -10 - h, x + 2.8, -10 - h, x + 3.2, -9, x - 3.2, -9),
        "#efe2c6",
        {
          line: 1.4,
          depth: 2,
        },
      );
      k.flame(x, -10 - h, 6.5, "#ff7a3a", "#fff0a0", p);
    }
  },
  // Prisoner gripping the bars of a hanging cage.
  captive: (k) => {
    const b = k.wave() * 0.8;
    shadow(k, 34, 30);
    k.part(poly(-28, 22, 28, 22, 31, 31, -31, 31), dark(IRON, 0.2), {
      depth: 4,
    });
    k.fill(poly(-25, -26, 25, -26, 27, 23, -27, 23), "#130b1d", 0.72);
    k.at(0, b, 0, 1, () => {
      k.part(blob(-14, -4, 0, -9, 14, -4, 18, 23, -18, 23), "#6f8f5a", {
        depth: 7,
      });
      k.line("M-8 10L-3 14M7 6L3 11", dark("#6f8f5a", 0.5), 1.6);
      k.part(blob(-11, -13, -10, -25, 0, -31, 11, -25, 12, -13, 1, -4), SKIN, {
        depth: 4,
      });
      k.part(
        blob(
          -13,
          -14,
          -14,
          -27,
          0,
          -36,
          14,
          -27,
          14,
          -13,
          10,
          -20,
          4,
          -25,
          -5,
          -23,
          -10,
          -19,
        ),
        "#a4552c",
        { depth: 4 },
      );
      k.eye(-4, -15, 3.3, "#3f7a9a").eye(6, -15, 3.3, "#3f7a9a");
      k.line("M-8 -20.6L-1.6 -19M3.4 -19L9.6 -20.8", "#6b3318", 1.6);
      k.fill(E(1, -8.2, 2.1, 1.5), "#6d2a2a");
    });
    for (const x of [-25, -13, 13, 25])
      k.limb([x * 0.94, -27, x, 23], 3.6, 3.6, IRON, { line: 1.5 });
    k.part(blob(-15.5, -1, -8.5, -1, -8.5, 6, -15.5, 6), SKIN, {
      line: 1.5,
    }).part(blob(8.5, -1, 15.5, -1, 15.5, 6, 8.5, 6), SKIN, { line: 1.5 });
    k.part("M-28 -25C-20 -39 20 -39 28 -25L28 -21L-28 -21Z", IRON, {
      depth: 4,
    });
    k.part(E(0, -38, 4, 3.6), GOLD, { line: 1.5 });
    k.part(poly(-29, 16, 29, 16, 30, 22, -30, 22), IRON, { depth: 3 });
    k.part(blob(-6, 13, 6, 13, 7, 23, 0, 26, -7, 23), GOLD, { line: 1.8 }).fill(
      E(0, 19, 2),
      "#2a1622",
    );
  },
  tome: (k) => {
    const w = k.wave();
    shadow(k, 32, 29);
    k.glow(0, -14, 42, "#b47bff", 0.5 + w * 0.08);
    k.part(poly(-17, 24, 17, 24, 22, 31, -22, 31), "#4d4157", { depth: 3 });
    k.limb([0, 26, 0, 2], 11, 9, "#6a5a4a").part(E(0, 13, 8, 4), GOLD, {
      line: 1.5,
    });
    k.part(poly(-28, -2, 28, -2, 22, 7, -22, 7), WOOD, { depth: 4 });
    // Open covers and curling pages.
    k.part("M-32 -20L0 -13L32 -20L32 0L0 7L-32 0Z", "#5a2a78", { depth: 5 });
    k.part("M-29 -24Q-13 -27 0 -17L0 3Q-13 -6 -29 -3Z", "#f4e8c8", {
      line: 1.5,
      depth: 4,
    });
    k.part("M29 -24Q13 -27 0 -17L0 3Q13 -6 29 -3Z", "#fbf1d6", {
      line: 1.5,
      depth: 4,
    });
    k.line(
      "M-25 -19Q-14 -20 -5 -14M-25 -14Q-14 -15 -5 -9M-25 -9Q-14 -10 -5 -4",
      "#8d6b9c",
      1.4,
    );
    k.line(E(15, -13, 6, 5), "#9a3fd6", 1.6).line(
      poly(15, -18, 19.4, -10.5, 10.6, -10.5),
      "#9a3fd6",
      1.2,
    );
    // A page mid-turn.
    k.part(
      `M0 -17Q${4 + w * 7} -33 ${15 + w * 6} -34Q${6 + w * 6} -22 0 1Z`,
      "#fff9e6",
      {
        line: 1.3,
        depth: 3,
      },
    );
    for (const x of [-22, 22]) {
      k.line(`M${x} -23L${x * 0.82} 6`, "#4a4458", 4.2).line(
        `M${x} -23L${x * 0.82} 6`,
        "#a9b2c4",
        2,
      );
    }
    for (const [x, p] of [
      [-17, 0.1],
      [-4, 0.45],
      [18, 0.8],
    ]) {
      const y = -31 + k.wave(p) * 4;
      k.line(
        `M${x - 3} ${y}L${x} ${y - 4}L${x + 3} ${y}L${x} ${y + 4}Z`,
        "#e3bcff",
        1.6,
      );
    }
  },
  spikes: (k) => {
    plate(k, "#6d6674");
    k.line(poly(-23, -23, 23, -23, 23, 23, -23, 23), dark("#6d6674", 0.5), 1.4);
    for (const [x, y] of holes)
      k.fill(E(x, y, 4.6, 3.6), "#160d1c").part(
        poly(x - 2.4, y + 1.6, x, y - 5.5, x + 2.4, y + 1.6),
        "#d6dee8",
        {
          line: 1,
          light: 0.9,
        },
      );
  },
  spikesSprung: (k) => {
    plate(k, "#6d6674");
    for (const [x, y] of holes)
      k.fill(E(x, y + 5, 5, 3.4), "#160d1c")
        .part(poly(x - 4, y + 6, x, y - 17, x + 4, y + 6), "#cdd7e3", {
          line: 1.5,
          light: 0.9,
        })
        .fill(poly(x - 1.3, y - 9, x, y - 17, x + 1.3, y - 9), "#d8354d", 0.85);
  },
  gas: (k) => {
    plate(k, "#5d6d5c");
    k.fill(E(0, 0, 19), "#101a12").glow(
      0,
      0,
      25,
      "#9be04a",
      0.4 + k.wave() * 0.12,
    );
    for (const [a, b, c, d] of cross)
      k.limb([a, b, c, d], 3.2, 3.2, "#8b967f", { line: 1.2 });
    k.part(E(0, 0, 6), "#a5b096", { line: 1.5 });
    k.line(E(0, 0, 19), "#93a086", 3);
    for (const [x, y] of [
      [-23, -23],
      [23, -23],
      [-23, 23],
      [23, 23],
    ])
      k.part(E(x, y, 2.4), "#b5bfa6", { line: 1 });
  },
  gasSprung: (k) => {
    plate(k, "#4c554b");
    k.fill(E(0, 0, 19), "#0c110d");
    for (const [a, b, c, d] of cross)
      k.limb([a, b, c, d], 3.2, 3.2, "#6b7362", { line: 1.2 });
    k.line(E(0, 0, 19), "#6f7867", 3);
  },
  rune: (k) => {
    plate(k, "#6b5450");
    k.glow(0, 0, 34, "#ff7a2c", 0.5 + k.wave() * 0.15);
    sigil(k, "#ff8a3a", 1);
    k.line(E(0, 0, 21), "#ffe2a0", 0.9, 0.8);
  },
  runeSprung: (k) => {
    plate(k, "#4b3d3e");
    sigil(k, "#1d1216", 0.9);
    k.line("M-24 -9L-10 -4L-4 6L9 11L22 25", "#1d1216", 2);
  },
  // Overlay for a wall that can be broken.
  crack: (k) => {
    k.glow(0, 4, 38, "#ffe0a0", 0.3 + k.wave() * 0.12);
    const seam = "M-5 -36L4 -20L-7 -7L7 6L-3 20L5 38",
      side =
        "M4 -20L20 -26M-7 -7L-25 -1M7 6L25 13M-3 20L-18 29M20 -26L27 -37M-25 -1L-33 -10";
    k.line(seam, "#120a1b", 7).line(side, "#120a1b", 4.4);
    k.line(seam, "#ffdf95", 2.2, 0.75 + k.wave() * 0.2).line(
      side,
      "#ffc870",
      1.2,
      0.65,
    );
    k.fill(poly(-15, 32, -7, 29, -4, 36, -13, 38), "#b5a99f").fill(
      poly(9, 31, 17, 33, 14, 38, 7, 37),
      "#93897f",
    );
  },
};
