// On-screen buttons. They press the same key codes as the keyboard, so both
// inputs share one controller. Fingers can slide between buttons in a group.
export class TouchControls {
    constructor(root, { press, release }) {
        this.root = root;
        this.press = press;
        this.release = release;
        this.fingers = new Map(); // pointerId -> { group, button }

        root.addEventListener('pointerdown', e => {
            const group = e.target.closest('.pad-group');
            if (!group) return;
            e.preventDefault();
            // Touch pointers are captured by their first target; the root
            // tracks them instead so they can slide to the next button.
            root.setPointerCapture?.(e.pointerId);
            this.move(e, { group, button: null });
        });
        root.addEventListener('pointermove', e => {
            const finger = this.fingers.get(e.pointerId);
            if (finger) this.move(e, finger);
        });
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            root.addEventListener(type, e => this.lift(e.pointerId));
        }
        root.addEventListener('contextmenu', e => e.preventDefault());
    }

    move(e, finger) {
        const button = nearestButton(finger.group.querySelectorAll('[data-code]'), e.clientX, e.clientY);
        const previous = finger.button;
        finger.button = button;
        this.fingers.set(e.pointerId, finger);
        if (button === previous) return;
        this.drop(previous);
        if (button) {
            button.classList.add('held');
            this.press(button.dataset.code);
        }
    }

    lift(pointerId) {
        const finger = this.fingers.get(pointerId);
        if (!finger) return;
        this.fingers.delete(pointerId);
        this.drop(finger.button);
    }

    // Two fingers may rest on one button; it stays down until both leave.
    drop(button) {
        if (!button || [...this.fingers.values()].some(f => f.button === button)) return;
        button.classList.remove('held');
        this.release(button.dataset.code);
    }

    clear() {
        const buttons = new Set([...this.fingers.values()].map(f => f.button));
        this.fingers.clear();
        for (const button of buttons) this.drop(button);
    }
}

// The closest button wins, with some reach past the edges for loose thumbs.
export function nearestButton(buttons, x, y, reach = 36) {
    let best = null, bestDistance = reach;
    for (const button of buttons) {
        const r = button.getBoundingClientRect();
        const distance = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
        if (distance < bestDistance) { best = button; bestDistance = distance; }
    }
    return best;
}
