import { E, blob, curve, dark, lit, poly } from "./kit.mjs";
import {
  GOLD,
  LEATHER,
  STEEL,
  armor,
  both,
  ring,
  star,
  tilt,
} from "./shapes.mjs";

// Rare relics and the icons of the second class abilities.
const spark = (k, x, y, r, phase, color = "#fff6cf") =>
  k.fill(star(x, y, r * (0.8 + k.wave(phase) * 0.25)), color);

export const RELICS = {
  emberbrand: (k) =>
    tilt(k, () => {
      k.glow(0, -14, 34, "#ff6a24", 0.8);
      for (const [x, y, s, p] of [
        [-6, -4, 13, 0.1],
        [7, -8, 13, 0.5],
        [-5, -18, 12, 0.8],
        [5, -23, 11, 0.3],
      ])
        k.flame(x, y, s, "#ff5a1e", "#ffc04a", p);
      k.part(
        "M-5 6C-8 -4 -3 -10 -6 -18C-4 -26 0 -32 3 -39C4 -31 8 -26 5 -17C8 -9 4 -3 5 6Z",
        "#ffb04a",
        {
          light: 1,
          depth: 4,
          to: "#d8391f",
        },
      ).line(curve(0, 4, -1, -8, 1, -20, 1, -29), "#fff2b0", 2.4);
      k.part("M-16 1C-10 7 10 7 16 1L14 11C6 9 -6 9 -14 11Z", "#3a2430", {
        line: 2,
      })
        .limb([0, 10, 0, 24], 6, 6, "#6b2430")
        .part(E(0, 27, 5), "#ff7a2c", { light: 1 });
      k.ember(0, 6, 2.6, "#ffb347", 0);
    }),
  frostfang: (k) => {
    k.glow(5, -8, 40, "#7fdcff", 0.7);
    tilt(k, () => {
      k.part(
        poly(
          -6,
          5,
          -9,
          -8,
          -4,
          -14,
          -6,
          -23,
          3,
          -37,
          6,
          -22,
          10,
          -15,
          6,
          -6,
          7,
          5,
        ),
        "#a9ebff",
        {
          light: 1,
          depth: 5,
          to: "#3f8fd0",
        },
      );
      k.fill(
        poly(-3, 3, -4, -9, 0, -16, 2, -30, 2, -12, 1, 3),
        "#effcff",
        0.85,
      );
      k.part(poly(-15, 2, -7, 5, 7, 5, 15, 2, 10, 11, -10, 11), "#5d87c4", {
        line: 2,
      })
        .limb([0, 11, 0, 23], 6, 5, "#2f3d6b")
        .part(poly(0, 21, 5, 27, 0, 33, -5, 27), "#8fe6ff", {
          light: 1,
          line: 1.8,
        });
    });
    spark(k, -19, -14, 6, 0, "#e6fbff");
    spark(k, 22, 13, 5, 0.4, "#e6fbff");
    spark(k, -12, -28, 4, 0.7, "#e6fbff");
  },
  oathaxe: (k) => {
    k.glow(4, -12, 38, "#e0304a", 0.55);
    tilt(
      k,
      () => {
        k.limb([0, 34, 0, -31], 6.5, 6, "#3b2a3a");
        for (const y of [10, 17, 24])
          k.line(`M-3 ${y}L3 ${y + 3}`, "#a8394a", 2.4);
        both(k, () =>
          k
            .part(
              "M1 -27C9 -27 16 -34 21 -39C31 -24 30 -8 20 4C16 -5 9 -8 1 -8Z",
              "#8d99ad",
              {
                light: 0.95,
                depth: 6,
              },
            )
            .line(curve(22, -35, 27, -20, 20, 0), "#ff5a6e", 2.6)
            .line("M8 -21L15 -23M8 -15L16 -13", "#3a2736", 1.8),
        );
        k.part(
          blob(-7, -20, -6, -29, 0, -32, 6, -29, 7, -20, 4, -12, -4, -12),
          "#e6dab8",
          {
            line: 2,
          },
        );
        k.ember(-3, -22, 2.3, "#ff4055", 0.25).ember(
          3,
          -22,
          2.3,
          "#ff4055",
          -0.25,
        );
        k.line("M-2 -14.6L-2 -12M0 -15L0 -12M2 -14.6L2 -12", "#5b4450", 1);
      },
      0.35,
    );
  },
  stormstaff: (k) => {
    tilt(
      k,
      () => {
        k.limb([0, 35, 0, -8], 6, 6, "#33406e");
        for (const y of [22, 10])
          k.part(poly(-4.5, y, 4.5, y, 4.5, y + 4, -4.5, y + 4), GOLD, {
            line: 1.4,
          });
        k.part(
          "M0 -6C-16 -9 -19 -25 -9 -36C-11 -24 -7 -17 0 -15C7 -17 11 -24 9 -36C19 -25 16 -9 0 -6Z",
          GOLD,
          {
            depth: 4,
          },
        );
        k.glow(0, -26, 34, "#8fd0ff", 0.9).part(E(0, -26, 9), "#4aa0ff", {
          light: 1,
        });
        k.fill(
          poly(2, -34, -5, -25, -1, -25, -3, -18, 5, -28, 1, -28),
          "#fffbd0",
        );
      },
      0.45,
    );
    const zap = k.wave(0, 2) > 0 ? 1 : -1;
    for (const d of [
      `M20 -30L${27 + zap} -24L23 -21L32 -13`,
      `M1 -29L-7 ${-26 + zap}L-6 -21L-15 -17`,
      `M22 -12L${25 + zap} -5L21 -3L25 6`,
    ])
      k.line(d, "#4aa0ff", 5, 0.45).line(d, "#e8f8ff", 2);
  },
  thornmail: (k) => {
    both(k, () => {
      for (const [x, y, r] of [
        [24, -17, 0.5],
        [27, -8, 1.2],
        [18, 8, 1.4],
        [16, 18, 1.8],
      ])
        k.at(x, y, r, 1, () =>
          k.part(poly(-4, 3, 0, -13, 4, 3), "#d9c68e", { line: 1.8 }),
        );
    });
    armor(
      k,
      "#4d6b45",
      () => {
        k.line(
          curve(-13, 16, -4, 8, -9, -2, 2, -8, 10, -15),
          "#2b2b1f",
          5.5,
        ).line(curve(-13, 16, -4, 8, -9, -2, 2, -8, 10, -15), "#8a6a3c", 3);
        k.line(curve(13, 17, 5, 9, 9, 0, 1, -5), "#2b2b1f", 5).line(
          curve(13, 17, 5, 9, 9, 0, 1, -5),
          "#a07c46",
          2.6,
        );
        for (const [x, y, r] of [
          [-7, 5, -1],
          [-5, -4, 0.8],
          [7, 6, 1],
          [3, -9, -0.4],
          [-10, 14, 0.6],
        ])
          k.at(x, y, r, 1, () =>
            k.part(poly(-2.4, 2, 0, -7, 2.4, 2), "#e6d6a4", { line: 1.2 }),
          );
        k.part(E(1, 1, 4.2), "#e2475c", { line: 1.6, light: 1 });
      },
      true,
    );
  },
  mistcloak: (k) => {
    const w = k.wave() * 2;
    k.glow(0, 0, 42, "#b9c8ff", 0.5);
    k.part(
      blob(
        -10,
        -29,
        0,
        -35,
        10,
        -29,
        20,
        -14,
        24 + w,
        18,
        15,
        24,
        8,
        19,
        0,
        27,
        -8,
        19,
        -15,
        24,
        -24 + w,
        18,
        -20,
        -14,
      ),
      "#6d7fb8",
      { depth: 9, light: 0.8, to: "#3b3f78" },
    );
    k.fill(blob(-8, -21, 0, -29, 8, -21, 6, -12, 0, -8, -6, -12), "#171230");
    k.line(curve(-11, -8, -14, 5, -13, 18), "#a9b9ee", 2, 0.8)
      .line(curve(11, -8, 13, 4, 14, 17), "#4a5590", 2.4)
      .line(curve(1, -4, 2, 8, 0, 21), "#4a5590", 2.2);
    k.part(poly(0, -11, 5, -6, 0, -1, -5, -6), "#cfe0ff", {
      light: 1,
      line: 1.6,
    });
    for (const [y, x, p] of [
      [13, -5, 0],
      [21, 6, 0.4],
      [28, -2, 0.75],
    ]) {
      const m = x + k.wave(p) * 4;
      k.line(
        curve(m - 27, y, m - 12, y - 4, m + 2, y + 1, m + 15, y - 3, m + 26, y),
        "#e9eeff",
        4.2,
        0.55,
      );
    }
  },
  phoenix: (k) => {
    k.glow(0, -4, 42, "#ff8a2c", 0.75 + k.wave() * 0.08);
    k.at(0, 2, 0.35, 1, () => {
      k.part("M-2 27C-19 12 -21 -14 1 -38C20 -17 19 11 2 27Z", "#ff5a2c", {
        depth: 7,
        light: 1,
        to: "#b3182f",
      });
      k.part("M-1 20C-12 8 -12 -9 1 -26C13 -9 12 8 1 20Z", "#ffa13a", {
        line: 0,
        depth: 4,
      });
      k.fill("M0 13C-6 5 -6 -5 1 -16C7 -5 6 5 0 13Z", "#fff0a0");
      for (const y of [-14, -4, 6, 15])
        k.line(
          `M0 ${y + 4}L-11 ${y - 4}M0 ${y + 4}L11 ${y - 4}`,
          "#9a1f2a",
          1.4,
          0.7,
        );
      k.line("M0 -30L0 36", "#7a1a28", 4.2).line("M0 -28L0 35", "#ffe28a", 2);
    });
    k.flame(-17, -9, 8, "#ff6a24", "#ffe58a", 0.2).flame(
      20,
      10,
      8,
      "#ff6a24",
      "#ffe58a",
      0.6,
    );
    spark(k, -14, 20, 5, 0.3);
    spark(k, 21, -20, 5, 0.8);
  },
  midas: (k) => {
    k.glow(0, 0, 40, "#ffd23a", 0.45);
    ring(k, "#ffd23a", () => {
      // A greedy little face for a setting.
      k.part(
        blob(-13, -14, -10, -27, 0, -31, 10, -27, 13, -14, 7, -4, -7, -4),
        "#ffcf4a",
        {
          depth: 5,
          light: 1,
        },
      );
      k.ember(-5, -19, 3, "#4be08a", 0.3).ember(5, -19, 3, "#4be08a", -0.3);
      k.fill("M-8 -13Q0 -9 8 -13Q6 -5 0 -5Q-6 -5 -8 -13Z", "#4a1f1c").teeth(
        -7,
        -12,
        7,
        -12,
        6,
        3.4,
      );
      both(k, () =>
        k.part(poly(8, -26, 15, -34, 13, -21), "#b9761e", { line: 1.6 }),
      );
    });
    spark(k, 20, 12, 5, 0.2);
    spark(k, -21, 2, 5, 0.6);
  },
  hourglass: (k) => {
    k.glow(0, 0, 38, "#b48cff", 0.55);
    k.part(
      "M-14 -22L14 -22C15 -8 5 -5 3 0C5 5 15 8 14 22L-14 22C-15 8 -5 5 -3 0C-5 -5 -15 -8 -14 -22Z",
      "#d6e6f6",
      {
        opacity: 0.92,
        light: 1,
        depth: 4,
      },
    );
    const sink = k.t * 5;
    k.fill(poly(-9, -14 + sink, 9, -14 + sink, 2, -2, -2, -2), "#c56cff");
    k.fill(
      poly(
        -12,
        21,
        12,
        21,
        8,
        15 - sink * 0.6,
        0,
        9 - sink,
        -8,
        15 - sink * 0.6,
      ),
      "#c56cff",
    );
    k.line("M0 -2L0 13", "#e9b8ff", 1.8);
    k.line("M8 -20L3 -13L8 -9L4 -4M9 8L5 12", "#53607c", 1.5);
    k.line(curve(-10, -19, -10, -11, -5, -6), "#fff", 2.2, 0.85);
    for (const y of [-27, 21])
      k.part(blob(-18, y, 18, y, 19, y + 6, -19, y + 6), GOLD, {
        line: 1.8,
        depth: 3,
      });
    both(k, () =>
      k.limb([16, -20, 18, 0, 16, 21], 3.6, 3.6, dark(GOLD, 0.15), {
        line: 1.6,
      }),
    );
    k.part(E(0, -31, 4), "#b48cff", { light: 1, line: 1.6 });
  },
  // Second class abilities.
  rush: (k) => {
    k.line("M-34 -14L-20 -14M-37 0L-22 0M-34 14L-20 14", "#ffe08a", 4, 0.85);
    k.at(7, 0, 0.1, 1, () => {
      k.part(
        "M-14 -24C-5 -23 3 -26 8 -29C15 -23 22 -20 24 -17C27 6 18 22 6 30C-8 22 -18 6 -14 -24Z",
        STEEL,
        {
          light: 1,
          depth: 7,
        },
      );
      k.part(
        "M-8 -17C-2 -17 4 -19 8 -21C13 -17 17 -15 19 -13C20 4 14 15 6 21C-4 15 -11 4 -8 -17Z",
        "#c23f4b",
        {
          line: 1.6,
          depth: 5,
        },
      );
      k.part(E(5, 0, 6), GOLD, { line: 1.8, light: 1 });
    });
    k.fill(poly(34, -20, 28, -12, 38, -10), "#fff0b0").fill(
      poly(40, 2, 31, 3, 39, 10),
      "#fff0b0",
    );
  },
  nova: (k) => {
    k.glow(0, 0, 42, "#7fdcff", 0.75);
    for (let i = 0; i < 6; i++)
      k.at(0, 0, (i * Math.PI) / 3, 1, () => {
        k.line(
          "M0 0L0 -31M0 -14L-8 -21M0 -14L8 -21M0 -22L-5 -28M0 -22L5 -28",
          "#1c3f78",
          6.5,
        );
      });
    for (let i = 0; i < 6; i++)
      k.at(0, 0, (i * Math.PI) / 3, 1, () => {
        k.line(
          "M0 0L0 -31M0 -14L-8 -21M0 -14L8 -21M0 -22L-5 -28M0 -22L5 -28",
          "#c8f4ff",
          3.2,
        );
      });
    k.part(poly(0, -9, 8, -4.5, 8, 4.5, 0, 9, -8, 4.5, -8, -4.5), "#8fe6ff", {
      light: 1,
      line: 1.8,
    });
  },
  sunburst: (k) => {
    k.glow(0, 0, 44, "#ffd24a", 0.85);
    for (let i = 0; i < 12; i++)
      k.at(0, 0, (i * Math.PI) / 6 + k.t * 0.5, 1, () =>
        k.part(
          poly(-4.5, -16, 4.5, -16, 0, i % 2 ? -27 : -36),
          i % 2 ? "#ff9a3a" : "#ffcf4a",
          {
            line: 1.6,
            depth: 2,
          },
        ),
      );
    k.part(E(0, 0, 17), "#ffe58a", { light: 1, depth: 6, to: "#ffb23a" });
    k.eye(-5.5, -2, 3, "#b3641c").eye(6.5, -2, 3, "#b3641c");
    k.line(curve(-5, 6, 0.5, 9.5, 6, 6), "#9a4c1c", 2);
  },
  smoke: (k) => {
    for (const [x, y, r, p] of [
      [-19, 10, 13, 0],
      [18, 12, 14, 0.3],
      [-13, -9, 13, 0.55],
      [14, -10, 14, 0.8],
      [0, 17, 14, 0.4],
    ])
      k.part(E(x + k.wave(p), y, r), "#8d93b0", {
        line: 1.8,
        depth: 7,
        light: 0.7,
      });
    k.part(E(0, 3, 14), "#3a3350", { light: 0.9 });
    k.part(poly(-5, -14, 5, -14, 5, -8, -5, -8), LEATHER, { line: 1.6 });
    k.line(curve(0, -14, 3, -22, 11, -23), "#c9a26a", 2.6);
    k.flame(12, -21, 9, "#ff8a2c", "#fff0a0");
    k.ember(-4.5, 3, 2.8, "#86ffcf", 0.3).ember(4.5, 3, 2.8, "#86ffcf", -0.3);
    k.fill(E(-6, -5, 3, 1.8), lit("#3a3350", 0.6), 0.7);
  },
};
