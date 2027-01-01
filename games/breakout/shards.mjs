// Cut a brick into uneven pieces of glass that fly away from the hit.
export function shatter(brick, color, ball, count, room, random = Math.random) {
    const rows = count > 6 ? 2 : 1, columns = Math.ceil(count / rows), w = brick.w / columns, h = brick.h / rows, pieces = [];
    const lean = ball ? { x: ball.vx * .25, y: ball.vy * .25 } : { x: 0, y: 0 };
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
        if (pieces.length >= Math.min(count, room)) return pieces;
        const x = brick.x + (column + .5) * w, y = brick.y + (row + .5) * h;
        const corner = (sx, sy) => [sx * w * (.25 + random() * .4), sy * h * (.25 + random() * .4)];
        const points = [corner(-1, -1), corner(1, -1), corner(1, 1)];
        if (random() < .55) points.push(corner(-1, 1));
        const side = (x - brick.x - brick.w / 2) / brick.w;
        pieces.push({ x, y, points, color, turn: 0, phase: random() * 6, spin: (random() - .5) * .34, life: .75 + random() * .45,
            vx: side * 5 + (random() - .5) * 2.4 + lean.x, vy: -1.6 - random() * 2.2 + lean.y });
    }
    return pieces;
}
