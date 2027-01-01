import { TILE } from './builder.mjs?v=5';

// How much of the world the screen shows. An upright phone fixes the width so
// the dog stays large, and steps back for a boss (`far`, from 0 to 1); every other
// screen fixes the height.
export function fitView(cssWidth, cssHeight, far = 0) {
    const w = Math.max(1, cssWidth), h = Math.max(1, cssHeight);
    const height = w < h ? (540 + 140 * far) * h / w : h < 520 ? 500 : 560;
    // Sideways phones show more ground, so the buttons cover that and not the dog.
    return { height, width: w * height / h, below: w >= h && h < 520 ? 160 : 110 };
}

// Where the camera wants to be: more room ahead of the dog than behind, and
// never past the ends of the level. During a boss fight it frames the arena.
export function cameraTarget(dog, view, level, boss = null) {
    const { arena } = level, floor = level.floor + view.below - view.height;
    if (boss && arena) { // keep both in sight, and the dog above all
        const left = arena.left - TILE, room = arena.right - left + TILE, dogAt = dog.x + dog.width / 2;
        const both = (dogAt + boss.x + boss.width / 2) / 2, edge = Math.min(150, view.width / 3);
        const centre = Math.max(dogAt + edge - view.width / 2, Math.min(dogAt - edge + view.width / 2, both));
        const x = room <= view.width ? left + (room - view.width) / 2 : Math.max(left, Math.min(left + room - view.width, centre - view.width / 2));
        return { x: Math.max(0, Math.min(level.width - view.width, x)), y: Math.min(arena.floor + view.below - view.height, dog.y - 90) };
    }
    const place = dog.facingRight ? 0.28 : 0.72;
    const x = dog.x + dog.width / 2 - view.width * place;
    return {
        x: Math.max(0, Math.min(level.width - view.width, x)),
        y: Math.min(floor, dog.y - view.height * 0.48)
    };
}
