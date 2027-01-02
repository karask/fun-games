import { COURT, STEP, heatOf } from './engine.mjs?v=stage-5';
import { SKINS } from './skins.mjs?v=stage-5';
import { POWERS } from './powers.mjs?v=stage-5';
import { drawPowers, drawClouds, drawShots } from './power-art.mjs?v=stage-5';
import { figure } from './portraits.mjs?v=stage-5';
import { ARENAS, H as ARENA_H, paintArena } from './arenas.mjs?v=stage-5';
import { SIDES, drawBat, drawBall } from './sprites.mjs?v=stage-5';
import { drawZones, drawThings } from './obstacle-art.mjs?v=stage-5';
import { light, fade, gradient, surface, glow } from './paint.mjs?v=stage-5';

const L = COURT.width;

export class CourtRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.motion = matchMedia('(prefers-reduced-motion: reduce)');
        this.arena = ARENAS[0];
        this.colors = [...SIDES];
        this.skins = [SKINS[0], SKINS[0]];
        this.floor = surface(1, 1);
        this.time = 0;
        this.reset();
        this.resize(false, COURT.height);
    }

    // The far side takes the colour of a championship opponent.
    // A chosen paddle brings its own colour; the plain one keeps the colour of its side.
    setSides(foe, mine, theirs = SKINS[0]) {
        this.skins = [mine, foe ? SKINS[0] : theirs];
        const same = mine === theirs;
        const colors = [mine.color, foe?.color || (theirs === SKINS[0] || same ? SIDES[1] : theirs.color)];
        if (colors.join() !== this.colors.join()) { this.colors = colors; this.stale = true; }
    }

    // A trick's name floats up from where it was played.
    say({ x, y, text, gained, side }) {
        this.words.push({ x: x + (side ? -44 : 44), y, text: gained ? `${text} +${gained}` : text, big: !gained, color: light(this.colors[side], .35), life: 1 });
        if (this.words.length > 6) this.words.shift();
    }

    setArena(arena) {
        if (arena === this.arena && this.still) return;
        this.arena = arena;
        this.still = null;
        this.stale = true;
    }

    // `across` is the distance between the walls. An upright court is the same
    // court turned a quarter, which puts the left player's goal at the bottom.
    resize(upright, across) {
        const rect = this.canvas.getBoundingClientRect();
        const density = Math.min(devicePixelRatio || 1, 2);
        const width = Math.round(rect.width * density), height = Math.round(rect.height * density);
        if (this.canvas.width !== width || this.canvas.height !== height || this.across !== across) this.stale = true;
        if (this.canvas.width !== width) this.canvas.width = width;
        if (this.canvas.height !== height) this.canvas.height = height;
        this.across = across; this.upright = upright;
        this.view = upright
            ? [0, -height / L, width / across, 0, 0, height]
            : [width / L, 0, 0, height / across, 0, 0];
    }

    reset() {
        this.trails = new Map(); this.loom = 0; this.sparks = []; this.rings = []; this.words = []; this.pulse = [0, 0];
        this.goal = null; this.shake = 0; this.glowing = {}; this.glide = null;
    }

    toneOf(ball) { return ball.owner === null || ball.owner === undefined ? this.arena.line : this.colors[ball.owner]; }

    burst(x, y, color, count, speed, life, toward = null) {
        for (let i = 0; i < count; i++) {
            const angle = toward === null ? Math.random() * Math.PI * 2 : toward + (Math.random() - .5) * 2.4, v = speed * (.25 + Math.random() * .9);
            this.sparks.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, life, full: life, size: 1 + Math.random() * 1.6, color });
        }
        if (this.sparks.length > 160) this.sparks.splice(0, this.sparks.length - 160);
    }

    step(match) {
        const calm = this.motion.matches;
        if (!calm) this.time += STEP;
        this.pulse = this.pulse.map(value => Math.max(0, value - STEP * 5));
        this.shake = Math.max(0, this.shake - STEP * 2.6);
        for (const i in this.glowing) this.glowing[i] = Math.max(0, this.glowing[i] - STEP * 4);
        match.glowing = this.glowing;
        if (this.goal && (this.goal.life -= STEP * 1.1) <= 0) this.goal = null;
        this.loom = Math.max(0, this.loom - STEP * .9);
        if (match.boss.casting) this.loom = Math.min(1, this.loom + STEP * 3.5);
        for (const ball of this.trails.keys()) if (!match.balls.includes(ball)) this.trails.delete(ball);
        for (const ball of match.balls) {
            if (!this.trails.has(ball)) this.trails.set(ball, []);
            const trail = this.trails.get(ball);
            if (match.phase === 'playing' && !calm) {
                trail.push(ball.x, ball.y);
                if (trail.length > 64) trail.splice(0, 2);
                if (ball.base && Math.random() < .5) this.burst(ball.x, ball.y, Math.random() < .5 ? '#ffcf3d' : '#ff5a1c', 1, 110, .4);
            } else if (trail.length) trail.splice(0, 2);
        }
        const heat = Math.min(1.3, heatOf(match.ball));
        for (const event of match.events) {
            if (event.type === 'hit') {
                const color = this.colors[event.side];
                this.pulse[event.side] = 1;
                this.rings.push({ x: event.x, y: event.y, color, life: 1, size: 34 + heat * 46 });
                if (!calm) { this.burst(event.x, event.y, light(color, .4), 12 + Math.round(heat * 16), 150 + heat * 190, .45, event.side ? Math.PI : 0); this.shake = Math.max(this.shake, heat * .22); }
                if (event.smash) {
                    for (const size of [80, 150]) this.rings.push({ x: event.x, y: event.y, color: '#ffb02e', life: 1, size });
                    if (!calm) { this.burst(event.x, event.y, '#ffcf3d', 46, 420, .7, event.side ? Math.PI : 0); this.shake = .85; }
                }
            }
            if (['power', 'struck', 'shield', 'split', 'armed', 'cast'].includes(event.type)) {
                const tone = event.type === 'power' ? POWERS[event.kind].color : event.type === 'struck' ? (event.effect === 'freeze' ? '#8fe9ff' : '#ff6a2e') : event.type === 'shield' ? '#ffd84f' : event.type === 'armed' ? '#ff7a2e' : this.colors[1];
                const side = event.side ?? 1, bat = match.paddles[side], x = event.x ?? bat.x + 6, y = event.y ?? bat.y + bat.height / 2;
                for (const size of event.type === 'armed' ? [60] : [60, 120]) this.rings.push({ x, y, color: tone, life: 1, size });
                if (!calm) { this.burst(x, y, light(tone, .3), 26, 240, .6); if (event.type === 'struck') this.shake = .8; }
            }
            if (['bump', 'shatter', 'boost', 'portal'].includes(event.type)) {
                this.glowing[event.i] = 1;
                const tone = { bump: this.arena.line, shatter: '#c8f6ff', boost: '#ffb84f', portal: '#c9a0ff' }[event.type];
                this.rings.push({ x: event.x, y: event.y, color: tone, life: 1, size: event.type === 'bump' ? 30 : 60 });
                if (event.type === 'portal') { this.trails.clear(); this.rings.push({ x: event.toX, y: event.toY, color: tone, life: 1, size: 60 }); if (!calm) this.burst(event.toX, event.toY, tone, 16, 170, .5); }
                if (!calm) this.burst(event.x, event.y, tone, event.type === 'shatter' ? 34 : 10, event.type === 'shatter' ? 250 : 150, event.type === 'shatter' ? .7 : .4);
            }
            if (event.type === 'wall') {
                this.rings.push({ x: event.x, y: event.y < this.across / 2 ? 0 : this.across, color: this.arena.line, life: 1, size: 46, wall: true });
                if (!calm) this.burst(event.x, event.y, this.arena.line, 7, 130, .35, event.y < this.across / 2 ? Math.PI / 2 : -Math.PI / 2);
            }
            if (event.type === 'point') {
                const end = event.side ? 0 : L, y = event.y;
                this.trails.clear();
                this.goal = { end, y, color: this.colors[event.side], life: 1 };
                for (const size of [90, 170, 260]) this.rings.push({ x: end, y, color: this.colors[event.side], life: 1, size });
                if (!calm) { this.burst(end, y, light(this.colors[event.side], .35), 70, 460, .95, end ? Math.PI : 0); this.shake = 1; }
            }
        }
        this.words = this.words.filter(word => (word.life -= STEP * .9) > 0);
        this.rings = this.rings.filter(ring => (ring.life -= STEP * 2.4) > 0);
        this.sparks = this.sparks.filter(spark => (spark.life -= STEP) > 0);
        for (const spark of this.sparks) { spark.x += spark.vx * STEP; spark.y += spark.vy * STEP; spark.vx *= .985; spark.vy *= .985; }
    }

    // The arena, the glass over it and the painted lines: redrawn only when they change.
    layFloor() {
        this.stale = false;
        const { width, height } = this.canvas, { arena, across } = this, pixels = Math.max(width, height) / L;
        if (!width || !height) return;
        const scale = Math.max(.5, Math.min(2, Math.ceil(pixels * 2) / 2));
        if (!this.still || this.stillScale < scale) { this.still = paintArena(arena, scale); this.stillScale = scale; }
        this.floor.width = width; this.floor.height = height;
        const g = this.floor.getContext('2d');
        g.setTransform(...this.view);
        g.drawImage(this.still, 0, (across - ARENA_H) / 2, L, ARENA_H);
        this.overlay = surface(width, height);
        const o = this.overlay.getContext('2d');
        o.setTransform(...this.view);
        this.glass(o);
    }

    glass(g) {
        const { arena, across } = this, middle = across / 2, line = arena.line;
        g.fillStyle = fade(arena.glass, arena.dim); g.fillRect(0, 0, L, across);
        g.fillStyle = gradient(g, 0, 0, 0, across, [0, fade(arena.glass, .6)], [.16, fade(arena.glass, 0)], [.84, fade(arena.glass, 0)], [1, fade(arena.glass, .6)]); g.fillRect(0, 0, L, across);
        // Reflections across the sheet.
        for (const [x, w] of [[130, 70], [225, 22], [520, 110], [660, 16]]) {
            g.fillStyle = gradient(g, x, 0, x + w, 0, [0, '#ffffff00'], [.5, '#ffffff0e'], [1, '#ffffff00']);
            g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - across * .35, across); g.lineTo(x - across * .35, across); g.fill();
        }
        for (const side of [0, 1]) {
            const x = side ? L : 0, into = side ? -1 : 1, color = this.colors[side];
            g.fillStyle = gradient(g, x, 0, x + into * 150, 0, [0, fade(color, .5)], [.2, fade(color, .2)], [1, fade(color, 0)]); g.fillRect(side ? L - 150 : 0, 0, 150, across);
            // Chevrons that point at each goal.
            g.strokeStyle = fade(color, .28); g.lineWidth = 3; g.lineJoin = 'miter';
            for (let k = 0; k < 3; k++) { const c = x + into * (96 + k * 15); g.globalAlpha = 1 - k * .28; g.beginPath(); g.moveTo(c, middle - 26); g.lineTo(c - into * 13, middle); g.lineTo(c, middle + 26); g.stroke(); }
            g.globalAlpha = 1;
        }
        const neon = draw => {
            g.save(); g.globalCompositeOperation = 'lighter';
            for (const [width, alpha] of [[11, .07], [6, .13], [2, .85]]) { g.lineWidth = width; g.strokeStyle = fade(line, alpha); g.beginPath(); draw(); g.stroke(); }
            g.restore();
        };
        neon(() => { g.moveTo(L / 2, 0); g.lineTo(L / 2, middle - 66); g.moveTo(L / 2, middle + 66); g.lineTo(L / 2, across); });
        neon(() => g.arc(L / 2, middle, 66, 0, 7));
        g.save(); g.translate(L / 2, middle);
        g.fillStyle = fade(arena.glass, .45); g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill();
        g.strokeStyle = fade(line, .5); g.lineWidth = 1.2;
        for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, r = i % 4 ? 55 : 51; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * 59, Math.sin(a) * 59); g.stroke(); }
        // Two bats and a ball: the emblem reads the same from both ends.
        for (const side of [0, 1]) { g.save(); if (side) g.rotate(Math.PI); g.fillStyle = fade(this.colors[side], .75); g.beginPath(); g.moveTo(-30, -20); g.lineTo(-22, -26); g.lineTo(-22, 14); g.lineTo(-30, 20); g.fill(); g.restore(); }
        g.restore();
        for (const q of [.25, .75]) for (const y of [across * .2, across * .8]) { g.strokeStyle = fade(line, .4); g.lineWidth = 1.4; g.beginPath(); g.moveTo(L * q - 7, y); g.lineTo(L * q + 7, y); g.moveTo(L * q, y - 7); g.lineTo(L * q, y + 7); g.stroke(); }
        // Side rails.
        for (const y of [0, across]) {
            const into = y ? -1 : 1;
            g.fillStyle = gradient(g, 0, y, 0, y + into * 26, [0, fade(line, .38)], [1, fade(line, 0)]); g.fillRect(0, y ? across - 26 : 0, L, 26);
            g.fillStyle = light(line, .35); g.fillRect(0, y ? across - 2.4 : 0, L, 2.4);
        }
    }

    draw(match) {
        if (this.stale || !this.still) this.layFloor();
        const { ctx, across, time: t, arena } = this, { width, height } = this.canvas;
        if (!width || !height) return;
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(this.floor, 0, 0);
        ctx.setTransform(...this.view);
        ctx.save(); ctx.translate(0, (across - ARENA_H) / 2); arena.live(ctx, t); ctx.restore();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(this.overlay, 0, 0);
        if (match.foe?.boss) this.drawBoss(ctx, match, t);
        const jolt = this.shake ** 2 * 9;
        ctx.setTransform(...this.view); ctx.translate(Math.sin(t * 71) * jolt, Math.cos(t * 57) * jolt);
        ctx.globalCompositeOperation = 'lighter';
        // Lights that run along the rails, and the energy field in each goal.
        for (let i = 0; i < 6; i++) for (const y of [0, across]) { const x = ((i * L / 6 + t * 70) % L); glow(ctx, y ? L - x : x, y, 16, arena.line, .8); }
        for (const side of [0, 1]) {
            const x = side ? L : 0;
            for (let y = 10; y < across; y += 20) { const a = .22 + .2 * Math.sin(y * .05 + t * 3 * (side ? 1 : -1)); glow(ctx, x, y, 20, this.colors[side], a); }
        }
        if (this.goal) {
            const { end, color, life, y } = this.goal, far = end ? L - 420 : 0;
            ctx.fillStyle = gradient(ctx, end, 0, end ? L - 420 : 420, 0, [0, fade(color, .75 * life ** 2)], [1, fade(color, 0)]); ctx.fillRect(far, 0, 420, across);
            glow(ctx, end, y, 190 * (1.3 - life * .3), '#ffffff', life ** 3 * .9);
        }
        for (const ring of this.rings) {
            const grow = 1 - ring.life ** 2;
            ctx.strokeStyle = fade(ring.color, ring.life * .9); ctx.lineWidth = 1 + ring.life * 3.4;
            ctx.beginPath(); ctx.arc(ring.x, ring.y, 6 + ring.size * grow, 0, 7); ctx.stroke();
            if (ring.wall) { ctx.save(); ctx.translate(ring.x, ring.y); ctx.scale(1, .22); glow(ctx, 0, 0, 90, ring.color, ring.life); ctx.restore(); }
        }
        if (match.things.length) { ctx.globalCompositeOperation = 'source-over'; drawZones(ctx, match, arena.id, t); drawThings(ctx, match, arena.id, t); ctx.globalCompositeOperation = 'lighter'; }
        const ball = match.ball;
        for (const one of match.balls) this.drawTrail(ctx, one);
        ctx.globalCompositeOperation = 'source-over';
        for (const side of [0, 1]) drawBat(ctx, side, match.paddles[side], this.colors[side], this.pulse[side], t, this.skins[side]);
        drawPowers(ctx, match, this.colors, this.upright ? Math.PI / 2 : 0, t);
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        for (const spark of this.sparks) {
            ctx.strokeStyle = fade(spark.color, spark.life / spark.full); ctx.lineWidth = spark.size;
            ctx.beginPath(); ctx.moveTo(spark.x, spark.y); ctx.lineTo(spark.x - spark.vx * .03, spark.y - spark.vy * .03); ctx.stroke();
        }
        ctx.lineCap = 'butt';
        if (match.phase === 'serving' || match.beforePause === 'serving' && match.phase === 'paused') {
            // The serve charges up, and an arrow shows which way it will go.
            const wait = match.serveTime / 1.4, turn = Math.atan2(ball.vy, ball.vx);
            ctx.strokeStyle = fade(arena.line, .9); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(ball.x, ball.y, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - wait)); ctx.stroke();
            ctx.save(); ctx.translate(ball.x, ball.y); ctx.rotate(turn); ctx.fillStyle = '#ffffff';
            for (let i = 0; i < 3; i++) { ctx.globalAlpha = .25 + .75 * (Math.floor(t * 7) % 3 === i); const x = 34 + i * 11; ctx.beginPath(); ctx.moveTo(x, -6); ctx.lineTo(x + 8, 0); ctx.lineTo(x, 6); ctx.lineTo(x + 3, 0); ctx.fill(); }
            ctx.restore();
        }
        ctx.globalCompositeOperation = 'source-over';
        if (match.phase !== 'over') for (const one of match.balls) drawBall(ctx, one.x, one.y, one.base ? '#ff8a1c' : this.toneOf(one), Math.min(1.3, heatOf(one)), t);
        // Ink covers the ball; shots stay in sight.
        if (match.boss.clouds.length) drawClouds(ctx, match, t);
        if (match.boss.shots.length) drawShots(ctx, match, t);
        this.drawWords(ctx);
    }

    drawWords(g) {
        for (const word of this.words) {
            const size = word.big ? 34 : 19, rise = (1 - word.life) * 34;
            g.save(); g.translate(word.x, this.upright ? word.y : Math.max(62, word.y)); g.rotate(this.upright ? Math.PI / 2 : 0);
            g.font = `italic 900 ${size}px Inter, 'Segoe UI', sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round';
            // Keep the words off the walls.
            const half = g.measureText(word.text).width / 2 + 8, room = this.upright ? Math.max(half - word.y, 0) - Math.max(word.y + half - this.across, 0) : 0;
            g.globalAlpha = Math.min(1, word.life * 2.5); g.lineWidth = 5; g.strokeStyle = '#070616cc'; g.fillStyle = word.color;
            g.strokeText(word.text, room, -rise - (word.big ? 22 : 0)); g.fillText(word.text, room, -rise - (word.big ? 22 : 0)); g.restore();
        }
    }

    // A boss looms under its half of the glass and flares up before each move.
    drawBoss(g, match, t) {
        const size = 250 + this.loom * 26, angry = match.boss.angry;
        g.save(); g.setTransform(...this.view); g.translate(this.upright ? 628 : 640, this.across / 2); g.rotate(this.upright ? Math.PI / 2 : 0);
        // The view stretches nothing, so a plain quarter turn keeps the face upright.
        g.globalAlpha = .4 + this.loom * .32; g.globalCompositeOperation = 'lighter'; glow(g, 0, 0, size * .8, angry ? '#ff3d2e' : match.foe.color, .5 + this.loom * .5); g.globalCompositeOperation = 'source-over';
        g.drawImage(figure(match.foe, match.winner === 0 ? 'sad' : 'calm'), -size / 2, -size / 2 + Math.sin(t * 1.4) * 5, size, size); g.restore();
    }

    drawTrail(g, ball) {
        const points = this.trails.get(ball) || [], count = points.length / 2, heat = Math.min(1.3, heatOf(ball));
        if (count < 3) return;
        const color = ball.base ? '#ff5a1c' : this.toneOf(ball), wider = ball.base ? 1.7 : 1;
        for (const [wide, tone, alpha] of [[COURT.radius * (1.5 + heat) * wider, color, .3], [COURT.radius * wider, light(color, .3), .55], [COURT.radius * .45 * wider, ball.base ? '#ffe9a0' : '#ffffff', .8]]) {
            g.lineCap = 'round';
            for (let i = 2; i < count; i += 2) {
                const at = i / count;
                g.strokeStyle = fade(tone, alpha * at ** 1.6); g.lineWidth = wide * 2 * at;
                g.beginPath(); g.moveTo(points[i * 2 - 4], points[i * 2 - 3]); g.lineTo(points[i * 2], points[i * 2 + 1]); g.stroke();
            }
        }
        g.lineCap = 'butt';
    }
}
