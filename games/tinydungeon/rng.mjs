/** Seeded randomness. The generator state lives in the run, so saves resume exactly. */
export function random(s) {
  s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0;
  return s.rng / 4294967296;
}
export const integer = (s, n) => Math.floor(random(s) * n);
export const pick = (s, list) => list[integer(s, list.length)];
