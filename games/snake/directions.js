export const DIRECTIONS = {
    up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
    left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
};
export const TURNED = { up: 'left', left: 'up', down: 'right', right: 'down' };
export const sameCell = (a, b) => a.x === b.x && a.y === b.y;

// Cells of a snake laid out straight behind its head. Upright boards mirror a level's positions.
export function layOut(game, [x, y], facing, length) {
    const upright = game.height > game.width, direction = upright ? TURNED[facing] : facing, { x: dx, y: dy } = DIRECTIONS[direction];
    if (upright) [x, y] = [y, x];
    return { segments: Array.from({ length }, (_, i) => ({ x: x - dx * i, y: y - dy * i })), direction, lastDirection: direction, turns: [], growPending: 0, tailFrom: null, dead: false, cause: '' };
}
