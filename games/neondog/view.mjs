import { LEVEL_WIDTH, WORLD_HEIGHT } from './run.mjs';

// How much of the world the screen shows. An upright phone fixes the width so
// the dog stays large; every other screen fixes the height.
export function fitView(cssWidth, cssHeight) {
    const w = Math.max(1, cssWidth), h = Math.max(1, cssHeight);
    const height = w < h ? 540 * h / w : h < 520 ? 500 : WORLD_HEIGHT;
    // Sideways phones show more ground, so the buttons cover that and not the dog.
    const bottom = w >= h && h < 520 ? WORLD_HEIGHT + 50 : WORLD_HEIGHT;
    return { height, width: w * height / h, bottom };
}

// Where the camera wants to be: more room ahead of the dog than behind, never
// past the ends of the level, and higher only when the dog climbs.
export function cameraTarget(dog, view) {
    const place = dog.facingRight ? 0.28 : 0.72;
    const x = dog.x + dog.width / 2 - view.width * place;
    return {
        x: Math.max(0, Math.min(LEVEL_WIDTH - view.width, x)),
        y: Math.min(view.bottom - view.height, dog.y - view.height * 0.32)
    };
}
