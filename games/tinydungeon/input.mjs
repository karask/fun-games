import { DIRS, HEIGHT, WIDTH } from "./data.mjs";
import { distance, walkable } from "./engine.mjs";

const same = (a, b) => a.x === b.x && a.y === b.y;
/** Swipe or aim vector to one of the four grid directions. */
export function toDirection(dx, dy) {
  if (!dx && !dy) return null;
  return Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
}
/**
 * First step of the shortest walk to a tapped tile, or null. Uses only tiles the
 * player has explored, so a tap never reveals a hidden route. Creatures and room
 * features are reached by stopping beside them.
 */
export function stepToward(s, target) {
  if (
    target.x < 0 ||
    target.y < 0 ||
    target.x >= WIDTH ||
    target.y >= HEIGHT ||
    !s.explored[target.y * WIDTH + target.x] ||
    !(walkable(s, target) || (s.secret && same(s.secret, target)))
  )
    return null;
  const seen = (p) => s.visible[p.y * WIDTH + p.x],
    foes = s.enemies.filter(seen),
    beside =
      foes.some((e) => same(e, target)) ||
      s.features.some((f) => !f.used && same(f, target)) ||
      !walkable(s, target),
    arrived = (p) => (beside ? distance(p, target) === 1 : same(p, target));
  if (arrived(s.player)) return null;
  // Walk around fire and known traps, unless that very tile was tapped.
  const fire = [
      ...s.hazards.filter(seen),
      ...s.traps.filter((t) => t.known && !t.sprung),
    ].filter((h) => !same(h, target)),
    blocked = new Set([...foes, ...fire].map((e) => e.y * WIDTH + e.x)),
    visited = new Set([s.player.y * WIDTH + s.player.x]),
    queue = [{ x: s.player.x, y: s.player.y, first: null }];
  for (const p of queue)
    for (const dir of DIRS) {
      const n = { x: p.x + dir[0], y: p.y + dir[1], first: p.first || dir },
        key = n.y * WIDTH + n.x;
      if (
        !walkable(s, n) ||
        visited.has(key) ||
        blocked.has(key) ||
        !s.explored[key]
      )
        continue;
      if (arrived(n)) return n.first;
      visited.add(key);
      queue.push(n);
    }
  return null;
}
/** What must stay the same for an automatic walk to continue. */
export function calm(s) {
  return (
    s.status === "playing" &&
    !s.choice &&
    !s.pendingPerks &&
    !s.enemies.some((e) => s.visible[e.y * WIDTH + e.x])
  );
}
/** Whether holding a direction key may take this step without a fresh press. */
export function easyStep(s, dx, dy) {
  const next = { x: s.player.x + dx, y: s.player.y + dy };
  return (
    calm(s) &&
    walkable(s, next) &&
    !s.hazards.some((h) => same(h, next)) &&
    !s.traps.some((t) => t.known && !t.sprung && same(t, next))
  );
}
/** The Latin letter on the pressed key, so shortcuts work in any language. */
export function keyName(e) {
  if (e.key.length !== 1) return e.key;
  const letter = /^Key([A-Z])$/.exec(e.code || "")?.[1];
  // Latin layouts such as AZERTY keep their own letters.
  if (letter && !/^[a-z]$/i.test(e.key)) return letter.toLowerCase();
  return e.key.toLowerCase();
}
