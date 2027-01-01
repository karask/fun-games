// Physical key positions come first so WASD works on any keyboard layout, Greek included.
const CODES = {
    KeyW: ['up', 0], KeyS: ['down', 0], KeyA: ['left', 0], KeyD: ['right', 0],
    ArrowUp: ['up', 1], ArrowDown: ['down', 1], ArrowLeft: ['left', 1], ArrowRight: ['right', 1],
};
const KEYS = { w: CODES.KeyW, s: CODES.KeyS, a: CODES.KeyA, d: CODES.KeyD };

// Returns { direction, player } or null. In solo play every key steers the one snake.
export function readKey(event, mode) {
    if (event.ctrlKey || event.metaKey || event.altKey) return null;
    const match = CODES[event.code] || CODES[event.key] || (!event.code && KEYS[event.key?.toLowerCase()]);
    return match ? { direction: match[0], player: mode === 2 ? match[1] : 0 } : null;
}

// Tracks every finger separately: in a two-player game each player swipes on their own half.
export function createSwipes(steer, threshold = 18) {
    const fingers = new Map();
    return {
        start: (id, x, y, player) => fingers.set(id, { x, y, player }),
        move(id, x, y) {
            const finger = fingers.get(id);
            if (!finger) return;
            const dx = x - finger.x, dy = y - finger.y;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return;
            steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'), finger.player);
            finger.x = x; finger.y = y;
        },
        end: id => fingers.delete(id),
        clear: () => fingers.clear(),
    };
}
// P1 owns the side their snake starts on: left when sideways, top when upright.
export const swipeOwner = (x, y, width, height) => height > width ? (y < height / 2 ? 0 : 1) : (x < width / 2 ? 0 : 1);
