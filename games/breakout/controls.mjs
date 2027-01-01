// Physical keys, so the game works the same with a Greek or any other keyboard layout.
const CODES = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'fire', KeyP: 'pause', Escape: 'pause' };
// Used only when a device sends no key code (some on-screen and remote keyboards).
const KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ' ': 'fire', p: 'pause', Escape: 'pause' };
export function actionFor(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return null;
    if (event.code) return CODES[event.code] || null;
    const key = event.key || '';
    return KEYS[key.length === 1 ? key.toLowerCase() : key] || null;
}

// Touch steers like a trackpad: the paddle follows the finger's movement, not its position,
// so the finger can rest anywhere and never has to cover the ball.
export const DRAG_GAIN = 1.25;
export function createDrag() {
    let active = null;
    return {
        get held() { return active !== null; },
        reset() { active = null; },
        down(id, x, y, time) {
            if (active) return 'tap';          // A second finger launches or fires.
            active = { id, x, startX: x, startY: y, time, moved: false };
            return null;
        },
        move(id, x, y, unitsPerPixel) {
            if (active?.id !== id) return 0;
            const delta = (x - active.x) * unitsPerPixel * DRAG_GAIN;
            active.x = x;
            if (Math.hypot(x - active.startX, y - active.startY) > 10) active.moved = true;
            return delta;
        },
        up(id, time) {
            if (active?.id !== id) return null;
            const tap = !active.moved && time - active.time < 400;
            active = null;
            return tap ? 'tap' : null;
        },
    };
}
