// How much of the world the screen shows. Desktop keeps the original 560-unit
// height; small screens zoom in so the slime and its hazards stay readable.
export function fitView(cssWidth, cssHeight, playerCount = 1, wholeRoom = false) {
    const w = Math.max(1, cssWidth), h = Math.max(1, cssHeight);
    let height;
    if (w < h) height = (wholeRoom ? 700 : playerCount > 1 ? 640 : 480) * h / w;
    else height = h < 520 ? 464 : 560;
    const scale = h / height;
    // Text keeps a readable size on screen when the world is drawn smaller.
    return { width: w / scale, height, scale, ui: Math.max(1, 1 / scale) };
}

// Levels shorter than the view sit at its bottom edge, with extra sky above.
export function clampAxis(target, levelSize, viewSize, alignEnd = false) {
    const max = levelSize - viewSize;
    if (max < 0) return alignEnd ? max : max / 2;
    return Math.max(0, Math.min(target, max));
}
