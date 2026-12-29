import { E, blob, curve, dark, lit, poly } from "./kit.mjs";

// Colours and building blocks shared by everyday gear and rare relics.
export const GOLD = "#e8b54a",
  STEEL = "#c3d0dc",
  WOOD = "#80542f",
  LEATHER = "#8a5634";
export const star = (x, y, r) =>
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
export const both = (k, fn) => {
  for (const s of [-1, 1]) k.at(0, 0, 0, [s, 1], () => fn(s));
};
export const tilt = (k, fn, r = 0.65) => k.at(0, 0, r, 1, fn);
export function ring(k, color, gem) {
  k.line(E(0, 7, 14, 15), dark(GOLD, 0.8), 10)
    .line(E(0, 7, 14, 15), GOLD, 6)
    .line(curve(-13, 2, -8, -6, 0, -8), "#fff0b8", 2);
  k.glow(0, -13, 25, color, 0.6);
  gem();
}
export function armor(k, c, detail, pauldrons) {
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
