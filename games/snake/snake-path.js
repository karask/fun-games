// Turns a snake's cells into one smooth line. No drawing here, so it can be tested.
export const CELL = 20;
const center = value => value * CELL + CELL / 2;
const between = (from, to, t) => ({ x: center(from.x + (to.x - from.x) * t), y: center(from.y + (to.y - from.y) * t) });

// Corner points from the gliding head, through the cells, to the gliding tail. Portals and joined edges
// split the snake into several lines; each says how far along the snake it starts (offset).
// link(from, to) describes a jump between two cells that don't touch, or returns null.
export function snakeLines({ segments, tailFrom }, progress, link = () => null) {
    const first = link(segments[1], segments[0]), lines = [];
    let line, offset = 0;
    const open = (at, start) => { line = [at]; offset = start; };
    const close = () => {
        let length = 0;
        for (let i = 1; i < line.length; i++) length += Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y);
        if (length > .01) lines.push({ line, offset });
        return offset + length;
    };
    const put = point => line.push(point), at = cell => ({ x: center(cell.x), y: center(cell.y) });
    if (first) {
        // Crossing an edge shows the head on both sides at once; a portal swallows it on the near side.
        if (first.edge) { open(between(first.enter, segments[0], progress), 0); put(at(first.enter)); close(); }
        open(between(segments[1], first.leave, progress), 0);
    } else open(between(segments[1], segments[0], progress), 0);
    for (let i = 1; i < segments.length; i++) {
        put(at(segments[i]));
        const jump = i + 1 < segments.length && link(segments[i + 1], segments[i]);
        if (!jump) continue;
        if (jump.edge) put(at(jump.enter));
        const end = close();
        open(at(jump.leave), end - (jump.edge ? CELL : 0));
    }
    const last = segments.at(-1), tail = tailFrom && progress < 1 && link(tailFrom, last);
    if (tail) {
        if (tail.edge) put(at(tail.enter));
        const end = close();
        open(at(tail.leave), end - (tail.edge ? CELL : 0));
        put(between(tailFrom, tail.leave, progress));
    } else if (tailFrom && progress < 1) put(between(tailFrom, last, progress));
    const total = close();
    return { lines, total };
}

// Evenly spaced points along the line with rounded corners. Each has x, y and the angle towards the tail.
export function smoothPath(line, step = 2, radius = CELL * .48) {
    const dense = [line[0]];
    for (let i = 1; i < line.length - 1; i++) {
        const before = line[i - 1], corner = line[i], after = line[i + 1];
        const a = Math.hypot(before.x - corner.x, before.y - corner.y), b = Math.hypot(after.x - corner.x, after.y - corner.y);
        const cross = (corner.x - before.x) * (after.y - corner.y) - (corner.y - before.y) * (after.x - corner.x);
        if (Math.abs(cross) < .01) { if (a > .01) dense.push(corner); continue; }
        // Near the head and tail the curve grows with the distance travelled, so nothing jumps between steps.
        const r = Math.min(radius, a, b);
        const from = { x: corner.x + (before.x - corner.x) * r / a, y: corner.y + (before.y - corner.y) * r / a };
        const to = { x: corner.x + (after.x - corner.x) * r / b, y: corner.y + (after.y - corner.y) * r / b };
        for (let k = 0; k <= 8; k++) {
            const t = k / 8, u = 1 - t;
            dense.push({ x: u * u * from.x + 2 * u * t * corner.x + t * t * to.x, y: u * u * from.y + 2 * u * t * corner.y + t * t * to.y });
        }
    }
    if (line.length > 1) dense.push(line.at(-1));
    const points = [];
    let wanted = 0, walked = 0;
    for (let i = 1; i < dense.length; i++) {
        const p = dense[i - 1], q = dense[i], length = Math.hypot(q.x - p.x, q.y - p.y);
        if (length < 1e-6) continue;
        const angle = Math.atan2(q.y - p.y, q.x - p.x);
        while (wanted <= walked + length) {
            const t = (wanted - walked) / length;
            points.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, angle });
            wanted += step;
        }
        walked += length;
    }
    return { points, length: walked };
}

// The head swings round a corner over the first part of a step instead of snapping.
const ANGLES = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
export function headAngle({ direction, lastDirection }, progress) {
    const now = ANGLES[direction], before = ANGLES[lastDirection];
    const turn = Math.atan2(Math.sin(now - before), Math.cos(now - before)), t = Math.min(1, progress / .5);
    return now - turn * (1 - t * t * (3 - 2 * t));
}
