// The arena is always 800 units wide. On an upright screen it grows taller, and
// bricks, ball, paddle and speeds grow with it so they stay readable and playable.
export const ARENA_W = 800;
export const MIN_H = 560;
export const MAX_H = 1400;

export function arenaFor(availableW, availableH) {
    const ratio = availableW > 0 && availableH > 0 ? availableH / availableW : 0;
    const tall = ratio > 1;
    const height = tall ? Math.round(Math.min(MAX_H, ARENA_W * ratio)) : MIN_H;
    const k = Math.min(1, (height - MIN_H) / 740);
    return {
        tall, height,
        brickH: Math.round(22 + 20 * k),
        brickY: Math.round(60 + 34 * k),
        ballR: 7 + 4 * k,
        paddleH: 12 + 8 * k,
        paddleScale: 1 + .25 * k,
        paddleGap: 28 + 14 * k,
        speed: 1 + .6 * k,
        ui: 1 + .9 * k,
    };
}

// Largest size at which the arena fits the space it is given.
export function fitArena(availableW, availableH, height) {
    const scale = Math.max(0, Math.min(availableW / ARENA_W, availableH / height));
    return { width: Math.floor(ARENA_W * scale), height: Math.floor(height * scale) };
}
