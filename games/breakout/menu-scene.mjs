import { shatter } from './shards.mjs';
import { random } from './paint.mjs';
import { brickColor } from './sprites.mjs';

// A composed picture for the menu: the ball has just broken through the wall.
const ROWS = ['1234567123', '7s56x712s4', '61234x6.35', 'us7x5...6u', '.356....1.'];
export function menuMoment(world, H, time, still, boostColors) {
    const r = random(12), brickH = 34, top = Math.min(54, H * .08), rows = ROWS.slice(0, Math.max(3, Math.min(5, Math.floor((H - 190) / 62))));
    const bricks = rows.flatMap((row, ri) => [...row].flatMap((ch, ci) => ch === '.' ? [] : [{
        x: 27.5 + ci * 75, y: top + ri * 39, w: 70, h: brickH, row: ri, col: ci, flash: 0, colIdx: Number(ch) - 1, maxHits: 2, hits: ci === 1 ? 2 : 1,
        type: { s: 'strong', u: 'unbreakable', x: 'explosive' }[ch] || 'basic',
    }]));
    const hitY = top + rows.length * 39 - 30, ball = { x: 492, y: hitY + 34, r: 15 };
    const bob = still ? 0 : Math.sin(time * 1.1) * 4, paddleY = H - Math.max(34, H * .09);
    const shards = [0, 1, 2].flatMap(i => shatter({ x: 430 + i * 62, y: hitY - 20 + i % 2 * 34, w: 70, h: 34 }, brickColor({ type: 'basic', colIdx: [2, 0, 3][i] }, world), null, 9, 99, r))
        .map((s, i) => ({ ...s, x: s.x + s.vx * 11, y: s.y + s.vy * 9 + 24 + bob * (i % 3 - 1) * .5, turn: i * 1.3 + (still ? 0 : time * s.spin * 2), life: 1 }));
    const trail = Array.from({ length: 24 }, (_, i) => ({ x: ball.x - (i + 1) * 4.6, y: ball.y + bob + (i + 1) * (paddleY - ball.y) / 34 }));
    return {
        world, H, brickW: 70, brickH, ui: 1.5, time, still, shake: 0, danger: 0, bricks, shards, strikes: [], lasers: [],
        balls: [{ ...ball, y: ball.y + bob, trail }], paddle: { x: 340, y: paddleY, w: 170, h: 21, flash: 0 },
        particles: Array.from({ length: 26 }, () => ({ x: 400 + r() * 210, y: hitY - 30 + r() * 130, r: 1.5 + r() * 3.5, life: .8, color: world.colors[Math.floor(r() * 4)] })),
        impactRings: [{ x: 500, y: hitY, life: .55, color: world.accent, ui: 2 }],
        portals: [], popups: [], shots: [], rockets: [], jam: 0, shieldHit: 0, gate: 0, regrowTime: 1, powerups: H > 480 ? [{ type: 'MULTI', x: 655, y: H * .62 + bob * 2, r: 19, angle: time * .3 }] : [], boosts: {}, boostColors, aim: 0,
    };
}
