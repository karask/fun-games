import { E, blob, createKit, curve, dark, lit, poly } from "./kit.mjs";
import { HEROES } from "./heroes.mjs";
import { PLACES } from "./places.mjs";

const GOLD = "#e8b54a",
  STEEL = "#c3d0dc",
  WOOD = "#80542f",
  LEATHER = "#8a5634";
const star = (x, y, r) =>
  poly(
    x,
    y - r,
    x + r * 0.28,
    y - r * 0.28,
    x + r,
    y,
    x + r * 0.28,
    y + r * 0.28,
    x,
    y + r,
    x - r * 0.28,
    y + r * 0.28,
    x - r,
    y,
    x - r * 0.28,
    y - r * 0.28,
  );
const both = (k, fn) => {
  for (const s of [-1, 1]) k.at(0, 0, 0, [s, 1], () => fn(s));
};
const tilt = (k, fn, r = 0.65) => k.at(0, 0, r, 1, fn);
function flask(k, color, big) {
  k.glow(0, 5, 30, color, 0.35);
  k.part(
    blob(
      -5,
      -14,
      5,
      -14,
      6,
      -7,
      17,
      3,
      18,
      14,
      9,
      24,
      -9,
      24,
      -18,
      14,
      -17,
      3,
      -6,
      -7,
    ),
    "#c4dce4",
    { opacity: 0.95, light: 0.9 },
  );
  k.fill(
    blob(
      -14,
      5,
      -5,
      3 + k.wave(),
      5,
      6 - k.wave(),
      14,
      4,
      15,
      14,
      8,
      21,
      -8,
      21,
      -15,
      14,
    ),
    color,
  );
  k.fill(blob(-14, 5, 0, 2, 14, 4, 0, 8), lit(color, 0.45));
  for (const [x, y, r] of [
    [-4, 14, 2],
    [5, 11, 1.5],
    [2, 17, 1.2],
  ])
    k.fill(E(x, y + k.wave(x * 0.1) * 1.5, r), lit(color, 0.7));
  k.line(curve(-12, 13, -11, 6, -6, 0), "#fff", 2.6, 0.85);
  k.part(blob(-8, -19, 8, -19, 8, -13, -8, -13), GOLD, { line: 1.8 });
  k.part(poly(-5, -27, 5, -27, 4, -18, -4, -18), "#b27a4c", { line: 1.8 });
  if (big)
    both(k, () =>
      k.part(blob(9, -2, 19, -9, 23, 0, 18, 6), GOLD, { line: 1.8 }),
    );
}
function ring(k, color, gem) {
  k.line(E(0, 7, 14, 15), dark(GOLD, 0.8), 10)
    .line(E(0, 7, 14, 15), GOLD, 6)
    .line(curve(-13, 2, -8, -6, 0, -8), "#fff0b8", 2);
  k.glow(0, -13, 25, color, 0.6);
  gem();
}
const RUNE = "#76e6ff";
export const ITEM_ART = {
  ...PLACES,
  potion: (k) => flask(k, "#e33a58"),
  greater: (k) => flask(k, "#b349ea", true),
  sword: (k) =>
    tilt(k, () => {
      k.part(poly(-5, 6, 5, 6, 5, -24, 0, -33, -5, -24), STEEL, {
        light: 0.9,
        depth: 4,
      }).line("M0 4L0 -23", "#7e91a8", 1.8);
      k.part(blob(-13, 5, 13, 5, 14, 11, 0, 10, -14, 11), GOLD)
        .limb([0, 11, 0, 23], 5.5, 5.5, LEATHER)
        .part(E(0, 26, 4.6), "#dc4840");
    }),
  staff: (k) =>
    tilt(
      k,
      () => {
        k.limb([0, 30, -1, 5, 1, -15], 5.5, 5, WOOD);
        both(k, () => k.limb([1, -13, 9, -20, 6, -29], 4.5, 2, WOOD));
        k.glow(0, -23, 20, "#7bc6ff", 0.7).part(E(0, -23, 6), "#7bc6ff", {
          light: 1,
        });
      },
      0.5,
    ),
  runestaff: (k) =>
    tilt(
      k,
      () => {
        k.limb([0, 31, 0, -11], 6, 6, "#4e4672");
        for (const y of [20, 8, -4]) k.line(`M-2 ${y}L2 ${y - 4}`, RUNE, 2);
        both(k, () => k.limb([1, -9, 14, -16, 13, -29, 6, -34], 6, 2.5, GOLD));
        k.glow(0, -23, 26, "#c06cff", 0.85).part(
          poly(0, -34, 8, -23, 0, -12, -8, -23),
          "#c57aff",
          { light: 1 },
        );
      },
      0.5,
    ),
  mace: (k) =>
    tilt(k, () => {
      k.limb([0, 30, 0, -8], 5.5, 5.5, WOOD);
      both(k, () =>
        k.part(poly(3, -28, 15, -22, 15, -11, 3, -6), STEEL, { light: 0.8 }),
      );
      k.part(E(0, -17, 6.5, 12), GOLD).part(E(0, -31, 3), GOLD, { line: 1.6 });
    }),
  dagger: (k) =>
    tilt(k, () => {
      k.part("M-6 6C-8 -8 -4 -20 5 -29C7 -16 7 -4 5 6Z", STEEL, {
        light: 0.95,
      }).line("M0 3C-1 -7 1 -16 3 -21", "#59b594", 2.2);
      k.part(blob(-11, 5, 11, 5, 11, 10, -11, 10), GOLD)
        .limb([0, 10, 0, 22], 6, 5, "#5a3142")
        .part(E(0, 25, 3.8), "#4fc48d", { line: 1.7 });
    }),
  spear: (k) =>
    tilt(k, () => {
      k.limb([0, 34, 0, -14], 4.5, 4.5, WOOD)
        .part(blob(-5, -11, 5, -11, 7, -2, 0, 3, -7, -2), "#d2433e")
        .part(poly(0, -37, 7, -23, 3, -11, -3, -11, -7, -23), STEEL, {
          light: 0.9,
        })
        .line("M0 -31L0 -14", "#7e91a8", 1.7);
    }),
  glaive: (k) =>
    tilt(k, () => {
      k.limb([0, 34, 0, -8], 5, 5, "#46406b")
        .glow(5, -22, 27, "#8ab8ff", 0.5)
        .part("M-4 -8C-7 -23 1 -36 15 -38C9 -30 14 -20 5 -7Z", "#cfe2ff", {
          light: 1,
        })
        .line(curve(14, -36, 9, -27, 10, -18, 5, -8), "#7ba6ff", 2.2)
        .part(blob(-7, -9, 7, -9, 6, -2, -6, -2), GOLD);
    }),
  axe: (k) =>
    tilt(
      k,
      () => {
        k.limb([0, 31, 0, -27], 6, 6, WOOD)
          .part(
            "M0 -25C10 -27 17 -32 22 -36C30 -22 28 -6 17 4C14 -5 8 -8 0 -8Z",
            STEEL,
            { light: 0.9, depth: 5 },
          )
          .line(curve(23, -32, 26, -17, 18, 0), "#fff", 2)
          .part(poly(-2, -23, -15, -17, -2, -11), STEEL)
          .part(blob(-5, -27, 5, -27, 5, -6, -5, -6), "#4a3040");
      },
      0.4,
    ),
  leather: (k) =>
    armor(k, "#a06a3c", () =>
      k.line("M-7 -13L7 -3M7 -13L-7 -3M-7 -1L7 9M7 -1L-7 9", "#eac88d", 2),
    ),
  plate: (k) =>
    armor(
      k,
      "#9babc0",
      () => {
        k.line("M0 -14L0 20M-14 2Q0 9 14 2", "#4d5a72", 2);
        k.part(E(0, -4, 5), GOLD, { line: 1.7 });
      },
      true,
    ),
  mail: (k) =>
    armor(
      k,
      "#cfc9b4",
      () => {
        k.fill(
          poly(
            -4,
            -14,
            4,
            -14,
            4,
            -5,
            11,
            -5,
            11,
            2,
            4,
            2,
            4,
            18,
            -4,
            18,
            -4,
            2,
            -11,
            2,
            -11,
            -5,
            -4,
            -5,
          ),
          "#c23a4d",
        );
        k.line("M-14 14Q0 22 14 14", GOLD, 3);
      },
      true,
    ),
  ember: (k) =>
    ring(k, "#ff7a30", () => k.flame(0, -6, 15, "#ff5a26", "#ffe58a")),
  blood: (k) =>
    ring(k, "#ff3157", () =>
      k.part(
        "M0 -28C5 -19 10 -15 8 -8C5 -2 -5 -2 -8 -8C-10 -15 -5 -19 0 -28Z",
        "#e3264b",
        { light: 0.9 },
      ),
    ),
  focus: (k) =>
    ring(k, "#56cfff", () => {
      k.part(poly(0, -27, 9, -14, 0, -3, -9, -14), "#62d4ff", { light: 1 });
      k.fill(star(4, -19, 5), "#fff");
    }),
  life: (k) => {
    k.line(
      "M-17 -27C-17 -8 -8 -5 0 -3C8 -5 17 -8 17 -27",
      dark(GOLD, 0.75),
      6,
    ).line("M-17 -27C-17 -8 -8 -5 0 -3C8 -5 17 -8 17 -27", GOLD, 3);
    k.glow(0, 11, 30, "#71ed7c", 0.5)
      .part(E(0, 11, 15), GOLD)
      .part("M0 23C-13 15 -13 3 0 0C13 3 13 15 0 23Z", "#5fcf62", {
        light: 0.9,
      })
      .line("M0 21L0 5M0 14L-5 9M0 12L5 7", "#24603a", 1.8);
  },
  // Room features.
  camp: (k) => {
    for (const [x, y] of [
      [-20, 15],
      [-12, 21],
      [0, 23],
      [12, 21],
      [20, 15],
    ])
      k.part(E(x, y, 6, 4.6), "#8b8792", { line: 2 });
    k.limb([-15, 17, 13, 9], 7, 7, WOOD)
      .limb([15, 17, -13, 9], 7, 7, dark(WOOD, 0.1))
      .part(E(14, 9, 3, 3.6), "#d5a270", { line: 1.6 })
      .part(E(-14, 9, 3, 3.6), "#d5a270", { line: 1.6 });
    k.flame(-8, 12, 17, "#ff6a24", "#ffd768", 0.4)
      .flame(8, 12, 16, "#ff6a24", "#ffd768", 0.8)
      .flame(0, 13, 26, "#ff8428", "#fff0a0");
  },
  shrine: (k) => {
    k.part(blob(-23, 18, 23, 18, 25, 26, -25, 26), "#687386")
      .part(poly(-16, 9, 16, 9, 20, 19, -20, 19), "#8593a6")
      .part(poly(-9, -2, 9, -2, 13, 10, -13, 10), "#76839a");
    k.line("M-5 14L5 14M-14 22L-8 22M8 22L14 22", RUNE, 2);
    const y = k.wave() * 2.5;
    k.glow(0, -18 + y, 42, RUNE, 0.65)
      .part(poly(0, -42 + y, 10, -24 + y, 0, -4 + y, -10, -24 + y), RUNE, {
        light: 1,
      })
      .fill(poly(0, -37 + y, 0, -23 + y, -6, -23 + y), "#fff", 0.9);
    k.fill(star(-17, -20 - y, 4.5), "#dffcff").fill(
      star(17, -10 + y, 3.8),
      "#dffcff",
    );
  },
  treasure: (k) => chest(k, "#7c2438", "#ff4365", true),
  armory: (k) => chest(k, "#925f32", "#ffd76a", false),
  stairs: (k) => {
    k.part(poly(-27, -25, 27, -25, 27, 26, -27, 26), "#8d8a94", {
      light: 0.8,
      depth: 5,
    }).fill(poly(-21, -19, 21, -19, 21, 22, -21, 22), "#120e1d");
    for (let i = 0; i < 5; i++)
      k.part(
        poly(
          -20 + i * 2,
          21 - i * 8,
          20 - i * 2,
          21 - i * 8,
          19 - i * 2,
          14 - i * 8,
          -19 + i * 2,
          14 - i * 8,
        ),
        dark("#aaa3a6", i * 0.17),
        { line: 1.4, depth: 2 },
      );
    k.glow(0, -14, 26, "#8f7bff", 0.35 + k.wave() * 0.08);
    k.line(
      "M-7 -7L0 0L7 -7M-7 1L0 8L7 1",
      "#ffe39a",
      2.6,
      0.75 + k.wave() * 0.2,
    );
  },
  // Battlefield effects.
  fire: (k) => {
    k.glow(0, 8, 40, "#ff6a24", 0.45);
    k.fill(E(0, 19, 27, 9), "#2a1016", 0.55);
    k.flame(-15, 20, 19, "#ff5a1e", "#ffd45e", 0.3).flame(
      15,
      20,
      18,
      "#ff5a1e",
      "#ffd45e",
      0.7,
    );
    k.flame(-4, 24, 25, "#ff7a24", "#fff0a0").flame(
      7,
      25,
      17,
      "#ff8a2c",
      "#fff0a0",
      0.5,
    );
  },
  web: (k) => {
    for (const [color, w] of [
      ["#3b3550", 4],
      ["#f2f0fa", 1.8],
    ]) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + 0.2;
        k.line(
          `M0 0L${(Math.cos(a) * 34).toFixed(1)} ${(Math.sin(a) * 30).toFixed(1)}`,
          color,
          w,
        );
      }
      for (const r of [10, 19, 28]) {
        let d = "";
        for (let i = 0; i <= 8; i++) {
          const a = (i * Math.PI) / 4 + 0.2,
            m = a - Math.PI / 8,
            x = Math.cos(a) * r,
            y = Math.sin(a) * r * 0.9;
          d += i
            ? `Q${(Math.cos(m) * r * 0.78).toFixed(1)} ${(Math.sin(m) * r * 0.7).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`
            : `M${x.toFixed(1)} ${y.toFixed(1)}`;
        }
        k.line(d, color, w);
      }
    }
  },
  bones: (k) => {
    const B = "#eadfc0",
      bone = (x, y, r, l) =>
        k.at(x, y, r, 1, () => {
          k.limb([-l, 0, l, 0], 5.5, 5.5, B);
          for (const s of [-1, 1])
            k.part(E(s * l, -2.6, 3.6), B, { line: 1.8 }).part(
              E(s * l, 2.6, 3.6),
              B,
              { line: 1.8 },
            );
        });
    k.fill(E(0, 23, 30, 8), "#120a1c", 0.45);
    bone(-12, 18, 0.3, 14);
    bone(13, 18, -0.35, 14);
    bone(0, 21, 0.05, 15);
    k.part(
      blob(-15, 4, -11, -12, 0, -17, 12, -12, 16, 4, 9, 11, -8, 11),
      lit(B, 0.1),
    );
    k.ember(-5, 0, 2.8, "#ff8b3d", 0.2).ember(7, 0, 2.8, "#ff8b3d", -0.2);
    k.fill(poly(1, 3, 4, 8, -2, 8), "#25131f");
    k.part(
      "M-17 -3C-17 -20 -8 -24 1 -24C11 -24 18 -18 18 -3L8 -8L-7 -8Z",
      "#75808f",
      { light: 0.7 },
    );
  },
  // Action icons.
  pack: (k) => {
    k.line("M-9 -20C-9 -31 9 -31 9 -20", dark(LEATHER, 0.6), 6)
      .part(blob(-19, -16, 0, -23, 19, -16, 21, 17, 0, 25, -21, 17), LEATHER)
      .part(
        "M-19 -14C-10 -25 10 -25 19 -14L16 3Q0 12 -16 3Z",
        lit(LEATHER, 0.12),
      )
      .part(poly(-5, 1, 5, 1, 5, 13, -5, 13), GOLD, { line: 2 })
      .part(blob(-13, 13, 13, 13, 12, 21, -12, 21), dark(LEATHER, 0.1), {
        line: 1.8,
      });
  },
  wait: (k) => {
    k.part(
      "M-14 -21L14 -21C14 -8 4 -5 4 0C4 5 14 8 14 21L-14 21C-14 8 -4 5 -4 0C-4 -5 -14 -8 -14 -21Z",
      "#c4e0e6",
      { light: 0.9 },
    )
      .fill("M-9 -11L9 -11C7 -5 2 -4 0 2C-2 -4 -7 -5 -9 -11Z", "#f0b84d")
      .fill("M-11 19C-9 11 -3 10 0 7C3 10 9 11 11 19Z", "#f0b84d")
      .line("M0 0L0 9", "#f0b84d", 2);
    for (const y of [-24, 24])
      k.part(blob(-18, y - 4, 18, y - 4, 18, y + 4, -18, y + 4), GOLD);
  },
  hand: (k) => {
    const c = "#efbd90";
    for (const [x, y] of [
      [-10, -17],
      [-2, -23],
      [6, -20],
      [13, -12],
    ])
      k.limb([x * 0.8, 3, x, y], 7.5, 6.5, c);
    k.limb([-9, 12, -20, 1], 8, 6.5, c)
      .part(blob(-13, -1, 13, -1, 14, 12, 7, 21, -7, 21, -13, 12), c)
      .part(blob(-12, 18, 11, 18, 12, 28, -12, 28), "#3f7fae");
  },
  Fighter: (k) => {
    k.part(
      "M-22 -20C-10 -19 -4 -24 0 -28C4 -24 10 -19 22 -20C24 6 14 20 0 29C-14 20 -24 6 -22 -20Z",
      GOLD,
    )
      .part(
        "M-16 -14C-8 -14 -3 -17 0 -20C3 -17 8 -14 16 -14C17 4 10 15 0 22C-10 15 -17 4 -16 -14Z",
        "#2f69c2",
      )
      .part(star(0, -1, 12), "#ffe28a", { line: 1.5 });
  },
  Mage: (k) =>
    k
      .glow(0, 0, 38, "#54cfff", 0.7)
      .part(poly(5, -31, -15, 4, -2, 4, -7, 31, 17, -8, 3, -8), "#64dbff", {
        light: 1,
      })
      .fill(star(-17, -15, 5), "#fff")
      .fill(star(18, 13, 5), "#fff"),
  Priest: (k) => {
    k.glow(0, 0, 38, "#ffe07a", 0.7);
    for (let i = 0; i < 8; i++)
      k.at(0, 0, (i * Math.PI) / 4, 1, () =>
        k.fill(poly(-3, -19, 3, -19, 0, i % 2 ? -26 : -31), "#ffe79a"),
      );
    k.part(E(0, 0, 18), "#f7edcf").part(
      poly(
        -4,
        -12,
        4,
        -12,
        4,
        -4,
        11,
        -4,
        11,
        3,
        4,
        3,
        4,
        13,
        -4,
        13,
        -4,
        3,
        -11,
        3,
        -11,
        -4,
        -4,
        -4,
      ),
      "#d99b2f",
      { line: 1.6 },
    );
  },
  Rogue: (k) => {
    k.line("M-29 -8L-15 -8M-31 2L-17 2M-28 12L-16 12", "#86ffcf", 3, 0.85);
    k.part("M-7 -25L12 -25L11 -4C15 3 27 5 27 15L26 22L-10 22L-10 4Z", LEATHER)
      .part(poly(-10, -29, 15, -29, 14, -19, -9, -19), "#3b9a73")
      .line("M-10 18L26 18", dark(LEATHER, 0.6), 3)
      .line("M3 -12L11 -12M3 -5L11 -5", GOLD, 2.4);
  },
};
function armor(k, c, detail, pauldrons) {
  k.part(
    "M-13 -23C-8 -17 8 -17 13 -23L25 -14L19 0L15 -3L16 20Q0 29 -16 20L-15 -3L-19 0L-25 -14Z",
    c,
    { light: 0.75, depth: 7 },
  );
  detail();
  if (pauldrons)
    both(k, () =>
      k
        .part(blob(12, -22, 22, -22, 29, -10, 21, -5, 13, -11), lit(c, 0.12))
        .line(curve(14, -11, 21, -7, 27, -11), GOLD, 2.2),
    );
}
function chest(k, c, gem, cursed) {
  k.glow(0, -2, 38, gem, 0.3 + k.wave() * 0.06);
  k.part(poly(-24, -3, 24, -3, 22, 22, -22, 22), c, { depth: 6 }).part(
    "M-25 -2C-26 -23 -14 -25 0 -25C14 -25 26 -23 25 -2Z",
    lit(c, 0.08),
    { depth: 6 },
  );
  k.line("M-22 9L22 9M-8 -1L-8 21M8 -1L8 21", dark(c, 0.55), 1.8);
  both(k, () =>
    k.part(poly(13, -23, 20, -20, 21, 22, 14, 22), GOLD, { line: 1.8 }),
  );
  k.part(poly(-26, -6, 26, -6, 26, 0, -26, 0), GOLD, { line: 2 });
  k.part(blob(-7, -9, 7, -9, 8, 5, 0, 10, -8, 5), GOLD)
    .fill(E(0, -1, 3), "#2a1622")
    .fill(poly(-1.5, 0, 1.5, 0, 2.5, 6, -2.5, 6), "#2a1622");
  if (cursed) {
    both(k, () =>
      k.part(poly(15, -22, 23, -33, 24, -17), "#e9d9b2", { line: 1.8 }),
    );
    k.ember(-10, -14, 2.4, gem, 0.3).ember(10, -14, 2.4, gem, -0.3);
  }
}
export function paintItem(name, px, t = 0) {
  const canvas = document.createElement("canvas"),
    g = canvas.getContext("2d");
  canvas.width = canvas.height = Math.ceil(px);
  g.setTransform(px / 88, 0, 0, px / 88, px / 2, px / 2);
  ITEM_ART[name](createKit(g, t));
  return canvas;
}
/** Class portrait: head and shoulders of the full painting. */
export function paintPortrait(name, px) {
  const canvas = document.createElement("canvas"),
    g = canvas.getContext("2d"),
    s = px / 82;
  canvas.width = canvas.height = px;
  g.setTransform(s, 0, 0, s, px / 2, px * 1.28);
  HEROES[name](createKit(g, 0.1));
  return canvas;
}
