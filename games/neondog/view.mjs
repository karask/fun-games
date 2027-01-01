// How much of the world the screen shows. An upright phone fixes the width so
// the dog stays large; every other screen fixes the height.
export function fitView(cssWidth, cssHeight) {
    const w = Math.max(1, cssWidth), h = Math.max(1, cssHeight);
    const height = w < h ? 540 * h / w : h < 520 ? 500 : 560;
    // Sideways phones show more ground, so the buttons cover that and not the dog.
    return { height, width: w * height / h, below: w >= h && h < 520 ? 160 : 110 };
}

// Where the camera wants to be: more room ahead of the dog than behind, and
// never past the ends of the level.
export function cameraTarget(dog, view, level) {
    const place = dog.facingRight ? 0.28 : 0.72;
    const x = dog.x + dog.width / 2 - view.width * place;
    return {
        x: Math.max(0, Math.min(level.width - view.width, x)),
        y: Math.min(level.floor + view.below - view.height, dog.y - view.height * 0.48)
    };
}
