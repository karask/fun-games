import { light, dark, fade, mix, gradient, radial, shape, glow, surface } from './paint.mjs';
import { paintBackdrop, animateBackdrop } from './backdrops.mjs';
import { drawBoss, drawShots, drawHealth } from './boss-art.mjs';
import { paintBricks, PAD, ICONS } from './sprites.mjs';

// Draws one moment of the game. It only reads the view and never changes the game.
const W = 800;
const ballColor = (ball, world) => ball.fire ? '#ff6a1f' : ball.through ? '#b6ff4a' : world.accent;
export function createScene() {
    let backdrop = null, sprites = null, wanted = '', since = 0, built = '';

    // Repainting takes a moment, so while a window is being resized the old pictures are stretched.
    function prepare(view, scale, now) {
        const key = [view.world.id, view.H, view.brickH, Math.round(scale * 50), !!view.boss].join();
        if (key === built) return;
        if (key !== wanted) { wanted = key; since = now; }
        if (built && built.split(',')[0] === view.world.id && now - since < 180) return;
        backdrop = paintBackdrop(view.world, view.H, Math.min(scale, 1.6), !!view.boss);
        sprites = paintBricks(view.world, view.brickW, view.brickH, Math.max(1, scale));
        built = key;
    }

    function walls(g, { H, world, impactRings, danger, time }) {
        for (const x of [0, W]) {
            const dir = x ? -1 : 1;
            g.fillStyle = gradient(g, x, 0, x + dir * 5, 0, [0, '#0a0d16'], [1, '#39435a']); g.fillRect(x ? x - 5 : 0, 0, 5, H);
            g.fillStyle = light(world.accent, .35); g.fillRect(x ? x - 6 : 5, 0, 1, H);
        }
        g.fillStyle = light(world.accent, .35); g.fillRect(5, 0, W - 10, 1.5);
        g.save(); g.globalCompositeOperation = 'lighter';
        g.fillStyle = gradient(g, 5, 0, 32, 0, [0, fade(world.accent, .3)], [1, fade(world.accent, 0)]); g.fillRect(5, 0, 27, H);
        g.fillStyle = gradient(g, W - 5, 0, W - 32, 0, [0, fade(world.accent, .3)], [1, fade(world.accent, 0)]); g.fillRect(W - 32, 0, 27, H);
        g.fillStyle = gradient(g, 0, 0, 0, 24, [0, fade(world.accent, .28)], [1, fade(world.accent, 0)]); g.fillRect(5, 0, W - 10, 24);
        const warn = .16 + danger * (.3 + Math.sin(time * 9) * .12);
        g.fillStyle = gradient(g, 0, H - 30, 0, H, [0, '#ff2f5e00'], [1, fade('#ff2f5e', warn)]); g.fillRect(5, H - 30, W - 10, 30);
        for (const ring of impactRings) if (ring.wall) glow(g, ring.x, ring.y, 46 * ring.ui, world.accent, ring.life);
        g.restore();
    }

    // Thin tracks show which rows move and how far.
    function rails(g, view) {
        const rows = new Map();
        for (const b of view.bricks) if (b.slide) { const at = rows.get(b.row) || { y: b.y + b.h / 2, from: W, to: 0, span: b.slide[0] * (b.w + 5) }; at.from = Math.min(at.from, b.baseX); at.to = Math.max(at.to, b.baseX + b.w); rows.set(b.row, at); }
        g.fillStyle = fade(view.world.accent, .28);
        for (const { y, from, to, span } of rows.values()) { g.fillRect(from - span, y - .8, to - from + span * 2, 1.6); g.fillRect(from - span, y - 5, 2, 10); g.fillRect(to + span - 2, y - 5, 2, 10); }
    }
    // A living brick coming back.
    function sprout(g, view, b) {
        const grown = Math.max(0, 1 - b.regrow / view.regrowTime), s = .12 + grown ** 2 * .7, w = b.w + PAD * 2, h = b.h + PAD * 2;
        g.globalAlpha = .25 + grown * .45;
        g.drawImage(sprites.pick(b), b.x + b.w / 2 - w * s / 2, b.y + b.h / 2 - h * s / 2, w * s, h * s);
        g.globalAlpha = 1;
    }
    function portals(g, view) {
        g.globalAlpha = view.portalsRest ? .35 : 1;
        for (const p of view.portals) {
            const color = p.mark === 'A' ? '#4fc8ff' : '#ffa23a', turn = (view.still ? 0 : view.time * 2.4) + p.row, r = p.r * 1.25;
            g.fillStyle = radial(g, p.x, p.y, r, [0, '#03040a'], [.6, dark(color, .75)], [1, fade(color, .25)]); g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill();
            g.save(); g.globalCompositeOperation = 'lighter'; glow(g, p.x, p.y, r * 2.3, color, .6); g.lineCap = 'round';
            for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 9; i++) {
                const a = turn + arm * 2.094 + i * .34, d = r * (1 - i * .095);
                g.strokeStyle = fade(light(color, .5), .85 - i * .085); g.lineWidth = r * (.17 - i * .012);
                g.beginPath(); g.arc(p.x, p.y, d, a, a + .4); g.stroke();
            }
            g.strokeStyle = light(color, .55); g.lineWidth = 1.6; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.stroke();
            g.restore();
        }
        g.globalAlpha = 1;
    }

    function bricks(g, view) {
        const { time, still } = view, w = view.brickW + PAD * 2;
        rails(g, view);
        for (const b of view.bricks) {
            if (b.hits <= 0) { sprout(g, view, b); continue; }
            const h = b.h + PAD * 2, shake = b.flash > 0 && !still ? Math.sin(b.flash * 2.5) * b.flash * .35 : 0;
            g.drawImage(sprites.pick(b, view.gate > 0), b.x - PAD + shake, b.y - PAD, w, h);
            if (b.flash > 0) { g.globalAlpha = Math.min(.85, b.flash / 7); g.drawImage(sprites.flash, b.x - PAD + shake, b.y - PAD, w, h); g.globalAlpha = 1; }
            else if (!still && b.hits < Infinity && b.type !== 'living') {
                const sweep = (time * 620 - b.x - b.y * 1.3) % 4200, frame = Math.floor((sweep < 0 ? sweep + 4200 : sweep) / 26);
                if (frame < sprites.glints.length) { g.globalAlpha = .75; g.drawImage(sprites.glints[frame], b.x - PAD, b.y - PAD, w, h); g.globalAlpha = 1; }
            }
        }
        g.save(); g.globalCompositeOperation = 'lighter';
        for (const b of view.bricks) if (b.type === 'switch' && view.gate > 0) {
            // How long the gates stay open.
            g.fillStyle = '#5dffa0'; g.fillRect(b.x, b.y + b.h + 2, b.w * view.gate, 2.5);
        } else if (b.type === 'explosive') {
            const beat = still ? .5 : .5 + Math.sin(time * 4.2 + b.x * .02 + b.y * .03) * .5;
            glow(g, b.x + b.w / 2, b.y + b.h / 2, b.w * .62, '#ff8a2a', .25 + beat * .4);
        }
        // The balls and blasts light the wall around them.
        for (const ball of view.balls) glow(g, ball.x, ball.y, 105 * view.ui, ballColor(ball, view.world), .34);
        g.restore();
    }

    function effects(g, view) {
        for (const s of view.shards) {
            const c = Math.cos(s.turn), n = Math.sin(s.turn), face = Math.abs(Math.cos(s.turn * 1.7 + s.phase));
            g.globalAlpha = Math.min(1, s.life * 2.2);
            g.beginPath(); s.points.forEach(([x, y], i) => { const px = s.x + x * c - y * n * (.35 + face * .65), py = s.y + x * n + y * c * (.35 + face * .65); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath();
            g.fillStyle = face > .82 ? light(s.color, .75) : face > .4 ? s.color : dark(s.color, .35); g.fill();
            g.strokeStyle = light(s.color, .6); g.lineWidth = .8; g.stroke();
        }
        g.globalAlpha = 1;
        g.save(); g.globalCompositeOperation = 'lighter';
        for (const p of view.particles) glow(g, p.x, p.y, p.r * 2.9 * p.life, p.color, Math.min(1, p.life * 1.4));
        if (!view.still) for (const ring of view.impactRings) {
            if (ring.wall) continue;
            const t = 1 - ring.life;
            if (ring.blast) {
                glow(g, ring.x, ring.y, (70 + t * 110) * ring.ui, '#ff9a35', ring.life);
                glow(g, ring.x, ring.y, (40 + t * 50) * ring.ui, '#fff2c0', ring.life ** 2);
                g.strokeStyle = fade('#ffd9a0', ring.life * .8); g.lineWidth = 7 * ring.life; g.beginPath(); g.arc(ring.x, ring.y, (20 + 130 * Math.sqrt(t)) * ring.ui, 0, 7); g.stroke();
            } else {
                glow(g, ring.x, ring.y, (34 + t * 26) * ring.ui, ring.color, ring.life * .85);
                g.strokeStyle = fade(light(ring.color, .4), ring.life * .6); g.lineWidth = 2.4 * ring.life; g.beginPath(); g.arc(ring.x, ring.y, (8 + t * 40) * ring.ui, 0, 7); g.stroke();
            }
        }
        for (const strike of view.strikes) {
            const path = () => { g.beginPath(); strike.points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
            const [x, y] = strike.points.at(-1);
            g.globalAlpha = strike.life; g.lineJoin = 'round';
            for (const [width, color] of [[20, '#4fb8ff30'], [9, '#8fe0ff70'], [3, '#ffffff']]) { g.strokeStyle = color; g.lineWidth = width * view.ui; path(); }
            glow(g, x, y, 120 * view.ui, '#9fe4ff', strike.life);
        }
        g.globalAlpha = 1;
        for (const l of view.lasers) {
            glow(g, l.x, l.y + 10, 20 * view.ui, '#ff4a5e', .9);
            g.fillStyle = gradient(g, 0, l.y - 6, 0, l.y + 34, [0, '#ffffff'], [.25, '#ff8a96'], [1, '#ff2f4a00']); g.fillRect(l.x - 2 * view.ui, l.y - 6, 4 * view.ui, 40);
        }
        g.restore();
    }

    function balls(g, view) {
        for (const ball of view.balls) {
            const color = ballColor(ball, view.world), { x, y, r } = ball, trail = [{ x, y }, ...ball.trail];
            g.save(); g.globalCompositeOperation = 'lighter';
            if (!view.still && trail.length > 2) for (const [wide, tone, alpha] of [[1.15, color, .3], [.75, light(color, .25), .42], [.38, '#ffffff', .5]]) {
                // A tapered ribbon: one side forward, the other back.
                const left = [], right = [];
                for (let i = 0; i < trail.length; i++) {
                    const a = trail[Math.max(0, i - 1)], b = trail[Math.min(trail.length - 1, i + 1)], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1, s = r * wide * (1 - i / (trail.length - 1));
                    left.push([trail[i].x - dy / d * s, trail[i].y + dx / d * s]); right.unshift([trail[i].x + dy / d * s, trail[i].y - dx / d * s]);
                }
                const end = trail.at(-1);
                g.fillStyle = gradient(g, x, y, end.x, end.y + .01, [0, fade(tone, alpha)], [1, fade(tone, 0)]); shape(g, [...left, ...right]); g.fill();
            }
            glow(g, x, y, r * 4.6, color, .8);
            g.restore();
            g.fillStyle = radial(g, x - r * .3, y - r * .35, r * 1.4, [0, '#ffffff'], [.5, light(color, .8)], [.85, color], [1, dark(color, .4)]);
            g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
            g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x - r * .32, y - r * .42, r * .3, r * .18, -.6, 0, 7); g.fill();
        }
    }

    function rockets(g, view) {
        for (const m of view.rockets) {
            const a = Math.atan2(m.vy, m.vx) + Math.PI / 2, s = view.ui ** .7;
            g.save(); g.translate(m.x, m.y); g.rotate(a); g.scale(s, s);
            g.save(); g.globalCompositeOperation = 'lighter'; glow(g, 0, 12, 17, '#ffb04a', .9); g.fillStyle = gradient(g, 0, 8, 0, 34, [0, '#fff3c0'], [.3, '#ff9a2e'], [1, '#ff4a1c00']); shape(g, [[-3.5, 8], [3.5, 8], [0, view.still ? 26 : 27 + Math.sin(view.time * 40) * 6]]); g.fill(); g.restore();
            g.fillStyle = '#ff4fa0'; shape(g, [[-7, 10], [-3, 2], [3, 2], [7, 10]]); g.fill();
            g.fillStyle = gradient(g, -4, 0, 4, 0, [0, '#ffffff'], [.5, '#b9c4d8'], [1, '#56617a']); g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(5, -5, 4, 9); g.lineTo(-4, 9); g.quadraticCurveTo(-5, -5, 0, -12); g.fill();
            g.fillStyle = '#ff3d5a'; g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(3.6, -8, 4, -4); g.lineTo(-4, -4); g.quadraticCurveTo(-3.6, -8, 0, -12); g.fill();
            g.restore();
        }
    }
    // The shield under the paddle that sends lost balls back.
    function shield(g, view) {
        const left = view.boosts.SHIELD;
        if (!(left > 0)) return;
        const y = view.H - 9, blink = left < 120 && !view.still ? .45 + .55 * Math.abs(Math.sin(left * .12)) : 1, hit = view.shieldHit / 12;
        g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = blink;
        g.fillStyle = gradient(g, 0, y - 26, 0, y + 9, [0, '#5fe4ff00'], [.75, fade('#5fe4ff', .35 + hit * .4)], [1, '#5fe4ff22']); g.fillRect(5, y - 26, W - 10, 35);
        g.fillStyle = '#e4fbff'; g.fillRect(5, y - 1.5, W - 10, 3);
        g.strokeStyle = fade('#5fe4ff', .5); g.lineWidth = 1.2; g.beginPath(); for (let x = 12; x < W; x += 26) { g.moveTo(x, y); g.lineTo(x + 7, y - 9); g.lineTo(x + 19, y - 9); g.lineTo(x + 26, y); } g.stroke();
        g.restore();
    }

    // Points and combo steps float up from where they were earned.
    function popups(g, view) {
        g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
        for (const p of view.popups) {
            const age = 1 - p.life, pop = view.still ? 1 : age < .12 ? .5 + age * 5 : 1.1 - Math.min(.1, (age - .12) * .6), size = (p.big ? 34 : 15) * view.ui ** .75 * pop;
            g.globalAlpha = Math.min(1, p.life * 2.4); g.font = `900 ${size.toFixed(1)}px system-ui, sans-serif`;
            const y = p.y - (view.still ? 0 : age * 34 * view.ui);
            g.lineWidth = size * .2; g.strokeStyle = '#05070dcc'; g.strokeText(p.text, p.x, y); g.fillStyle = p.color; g.fillText(p.text, p.x, y);
        }
        g.restore();
    }

    function paddle(g, view) {
        const p = view.paddle, { world, time, still, H } = view, h = p.h * 1.25, w = p.w, flash = Math.min(1, (p.flash || 0) / 8);
        const color = view.jam > 0 ? '#ff5a3c' : view.boosts.MAGNET > 0 ? '#b79cff' : view.boosts.LASER > 0 ? '#ff5a6c' : world.accent, cap = h * 1.15;
        g.save(); g.translate(p.x, p.y - p.h / 2 + (still ? 0 : flash * 3));
        g.save(); g.globalCompositeOperation = 'lighter';
        g.save(); g.scale(1, .3); glow(g, 0, h * 2, w * .78, color, .6 + flash * .4); g.restore();
        // Thrusters hold it up.
        for (const side of [-1, 1]) {
            const length = h * (1.1 + (still ? 0 : Math.sin(time * 31 + side) * .22));
            g.fillStyle = gradient(g, 0, h * .8, 0, h * .8 + length, [0, '#ffffffd0'], [.3, fade(color, .7)], [1, fade(color, 0)]);
            shape(g, [[side * w * .3 - h * .36, h * .85], [side * w * .3 + h * .36, h * .85], [side * w * .3, h * .85 + length]]); g.fill();
        }
        g.restore();
        if (view.boosts.LASER > 0) for (const side of [-1, 1]) {
            const x = side * w / 4, b = h * .24;
            g.fillStyle = gradient(g, x - b, 0, x + b, 0, [0, '#dfe6f2'], [.5, '#7d879b'], [1, '#262c3a']); g.beginPath(); g.roundRect(x - b, -h * .62, b * 2, h * .8, 2); g.fill();
            g.fillStyle = '#ff5a6c'; g.fillRect(x - b * .55, -h * .62, b * 1.1, h * .2);
            g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, -h * .6, h * .8, '#ff3f58', .8);
            g.fillStyle = gradient(g, 0, -view.ui * 190, 0, -h * .6, [0, '#ff3f5800'], [1, '#ff3f5855']); g.fillRect(x - .8, -view.ui * 190, 1.6, view.ui * 190 - h * .6); g.restore();
        }
        // Hull.
        const hull = [[-w / 2, h * .3], [-w / 2 + h * .3, 0], [w / 2 - h * .3, 0], [w / 2, h * .3], [w / 2 - h * .1, h * .66], [w / 2 - cap, h], [-w / 2 + cap, h], [-w / 2 + h * .1, h * .66]];
        shape(g, hull); g.fillStyle = gradient(g, 0, 0, 0, h, [0, '#eef3fb'], [.16, '#a6b1c6'], [.5, '#515c74'], [.56, '#2c3448'], [1, '#12161f']); g.fill();
        g.strokeStyle = '#05070dcc'; g.lineWidth = .8; for (const x of [-w / 2 + cap, -w * .15, w * .15, w / 2 - cap]) { g.beginPath(); g.moveTo(x, h * .36); g.lineTo(x, h); g.stroke(); }
        // Glass strip on the striking face.
        g.fillStyle = gradient(g, 0, 0, 0, h * .34, [0, '#ffffff'], [.35, light(color, .45 + flash * .5)], [1, mix(color, '#000000', .1)]);
        g.beginPath(); g.roundRect(-w / 2 + h * .34, h * .05, w - h * .68, h * .3, h * .15); g.fill();
        for (const side of [-1, 1]) {
            // Bright tips mark where a hit sends the ball out sharply.
            shape(g, [[side * (w / 2 - 1), h * .32], [side * (w / 2 - h * .32), h * .05], [side * (w / 2 - cap * .9), h * .05], [side * (w / 2 - cap * .7), h * .5]]);
            g.fillStyle = gradient(g, side * w / 2, 0, side * (w / 2 - cap), 0, [0, '#ffffff'], [1, world.second]); g.fill();
        }
        g.fillStyle = '#0a0d15'; shape(g, [[-h * 1.15, h * .5], [-h * .8, h * .32], [h * .8, h * .32], [h * 1.15, h * .5], [h * .8, h * .88], [-h * .8, h * .88]]); g.fill();
        g.fillStyle = gradient(g, 0, h * .38, 0, h * .8, [0, '#ffffff'], [.4, light(color, .3)], [1, dark(color, .3)]); shape(g, [[-h * .85, h * .55], [-h * .62, h * .42], [h * .62, h * .42], [h * .85, h * .55], [h * .62, h * .78], [-h * .62, h * .78]]); g.fill();
        g.save(); g.globalCompositeOperation = 'lighter'; glow(g, 0, h * .58, h * 1.5, color, .5); if (flash) glow(g, 0, 0, w * .5, color, flash * .5);
        if (view.boosts.MAGNET > 0) for (let i = 0; i < 3; i++) { const k = still ? i / 3 : (i / 3 + time * .8) % 1; g.strokeStyle = fade('#cdb8ff', .75 * (1 - k)); g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, w * .48, h * (.4 + k * 2.6), 0, Math.PI, 0); g.stroke(); }
        g.restore();
        if (view.jam > 0) {
            // Sparks while the paddle is damaged.
            g.save(); g.globalCompositeOperation = 'lighter'; const beat = view.still ? 1 : Math.floor(time * 14);
            for (let i = 0; i < 3; i++) { const x = Math.sin(beat * 7.3 + i * 2.1) * w * .45, y = Math.cos(beat * 3.1 + i) * h * .4 + h * .4; glow(g, x, y, h * .7, '#ffd24a', .9); g.strokeStyle = '#fff2b0'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 7, y - 8); g.lineTo(x + 5, y - 15); g.stroke(); }
            g.restore();
        }
        g.restore();
    }

    function capsules(g, view) {
        for (const p of view.powerups) {
            const color = view.boostColors[p.type].color, h = p.r * 1.95, w = p.r * 3.3, tilt = view.still ? 0 : Math.sin(p.angle * 2) * .16;
            g.save(); g.translate(p.x, p.y);
            g.save(); g.globalCompositeOperation = 'lighter'; glow(g, 0, 0, p.r * 3.4, color, .75);
            g.fillStyle = gradient(g, 0, -p.r * 5, 0, 0, [0, fade(color, 0)], [1, fade(color, .4)]); shape(g, [[-w * .28, 0], [w * .28, 0], [0, -p.r * 5]]); g.fill(); g.restore();
            g.rotate(tilt);
            g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h / 2);
            g.fillStyle = gradient(g, 0, -h / 2, 0, h / 2, [0, light(color, .35)], [.45, dark(color, .42)], [1, dark(color, .1)]); g.fill();
            g.strokeStyle = light(color, .6); g.lineWidth = p.r * .13; g.stroke();
            g.fillStyle = '#ffffff85'; g.beginPath(); g.roundRect(-w * .36, -h * .41, w * .72, h * .17, h * .1); g.fill();
            const s = p.r / 11.5; g.scale(s, s); g.lineCap = g.lineJoin = 'round';
            g.strokeStyle = g.fillStyle = '#060910'; g.globalAlpha = .55; g.lineWidth = 4.6; g.save(); g.translate(0, 1); ICONS[p.type](g); g.restore();
            g.globalAlpha = 1; g.strokeStyle = g.fillStyle = '#ffffff'; g.lineWidth = 2.6; ICONS[p.type](g);
            g.restore();
        }
    }

    function aim(g, view) {
        const ball = view.balls.find(b => b.sticky);
        if (!ball) return;
        const step = 15 * view.ui, run = view.still ? 0 : view.time * 24 % step;
        g.save(); g.globalCompositeOperation = 'lighter';
        for (let i = 1; i < 9; i++) { const d = i * step + run + ball.r; glow(g, ball.x + Math.cos(view.aim) * d, ball.y + Math.sin(view.aim) * d, (6.5 - i * .45) * view.ui, light(view.world.accent, .5), 1 - i / 9); }
        g.restore();
    }

    return {
        draw(g, view, now) {
            const scale = g.canvas.width / W, sy = g.canvas.height / view.H;
            prepare(view, scale, now);
            g.setTransform(scale, 0, 0, sy, 0, 0);
            g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
            g.drawImage(backdrop, 0, 0, W, view.H);
            animateBackdrop(view.world, g, view.H, view.still ? 6 : view.time);
            if (view.shake > 0 && !view.still) g.translate(Math.sin(now * .09) * view.shake, Math.cos(now * .113) * view.shake);
            walls(g, view); portals(g, view);
            if (view.boss) drawBoss(g, view.boss, view);
            bricks(g, view); effects(g, view); capsules(g, view); drawShots(g, view); rockets(g, view); aim(g, view); shield(g, view); balls(g, view); paddle(g, view); popups(g, view);
            if (view.boss) drawHealth(g, view.boss, view);
        },
    };
}
