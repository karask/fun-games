import { meetBox } from './creatures.mjs';

// One boss waits at the end of each world. Everything a boss remembers sits in
// `s` as plain data, and nothing is random, so a fight can be learned.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toward = (v, goal, step) => v + clamp(goal - v, -step, step);

export const BOSSES = {
    thornback: { name: 'Old Thornback', hp: 3, tip: 'Let it hit the wall, then jump on it' },
    duchess: { name: 'Duchess Dust', hp: 3, tip: 'Bounce up and land on her' },
    boiler: { name: 'Big Boiler', hp: 3, tip: 'When it is stuck, slam its lid: tap ↓ twice in the air' },
    shellking: { name: 'The Shell King', hp: 3, tip: 'Slam it while its claws are down' },
    shadow: { name: 'The Shadow Slime', hp: 4, tip: 'Wait until it tires, then jump on it' },
};

export class Boss {
    constructor(kind, { left, right, floor }) {
        this.kind = kind;
        this.info = BOSSES[kind];
        this.left = left; this.right = right; this.floor = floor;
        this.mid = (left + right) / 2;
        this.events = [];
        this.reset();
    }

    reset() {
        const { hp } = this.info;
        this.s = { hp, mode: 'wake', t: 0, x: this.right - 90, y: this.floor, vx: 0, vy: 0, dir: -1, beat: 0, turned: false, shots: [], waves: [], over: 0 };
        if (this.kind === 'duchess') this.s.y -= 130;
        if (this.kind === 'boiler') { this.s.y -= 215; this.s.x = this.mid; }
        if (this.kind === 'shadow') this.s.bodies = [this.shade(this.right - 100, 0)];
        this.events.length = 0;
    }

    save() { return JSON.stringify(this.s); }
    load(text) { this.s = JSON.parse(text); this.events.length = 0; }

    get lost() { return this.info.hp - this.s.hp; }
    get beaten() { return this.s.hp <= 0; }

    say(type, x = this.s.x, y = this.s.y) { this.events.push({ type, x, y }); }
    go(mode) { this.s.mode = mode; this.s.t = 0; }

    step(slimes) {
        const { s } = this;
        s.t++; s.beat++;
        if (this.beaten) { s.over++; s.shots = []; s.waves = []; return; }
        const alive = slimes.filter(p => p.alive);
        const near = alive.sort((a, b) => Math.abs(a.centerX - s.x) - Math.abs(b.centerX - s.x))[0];
        this[this.kind](near ? near.centerX : this.mid);
        for (const shot of s.shots) {
            if (shot.wait-- > 0) continue;
            shot.vy += shot.g; shot.x += shot.vx; shot.y += shot.vy;
            if (shot.y > this.floor - shot.r) { shot.done = true; this.say('splash', shot.x, this.floor); }
        }
        s.shots = s.shots.filter(shot => !shot.done && shot.x > this.left - 20 && shot.x < this.right + 20);
        for (const wave of s.waves) { wave.x += wave.v; wave.life--; }
        s.waves = s.waves.filter(wave => wave.life > 0 && wave.x > this.left && wave.x < this.right);
    }

    shoot(x, y, vx, vy, g, r = 9, wait = 0) { this.s.shots.push({ x, y, vx, vy, g, r, wait }); }
    ripple(x, speed = 3.6, life = 80) { this.s.waves.push({ x: x - 30, v: -speed, life }, { x: x + 30, v: speed, life }); }

    // ── World 1: charges, and stuns itself on the wall ───────
    thornback(target) {
        const { s, lost } = this;
        if (s.mode === 'wake' && s.t > 75) this.go('ready');
        else if (s.mode === 'ready') {
            s.dir = Math.sign(target - s.x) || 1;
            if (s.t > 52 - lost * 9) { this.go('charge'); s.turned = false; }
        } else if (s.mode === 'charge') {
            s.x += s.dir * Math.min(4 + lost * 0.7, s.t * 0.35);
            const edge = s.dir < 0 ? this.left + 40 : this.right - 40;
            if ((s.x - edge) * s.dir < 0) return;
            s.x = edge;
            this.say('slam', edge + s.dir * 38, this.floor - 20);
            if (lost) for (const off of [-110, 0, 110]) this.shoot(clamp(target + off, this.left + 20, this.right - 20), this.floor - 330, 0, 0, 0.16, 11, 24);
            if (lost === 2 && !s.turned) { s.turned = true; s.dir = -s.dir; s.t = 0; }
            else this.go('dizzy');
        } else if (s.mode === 'dizzy') {
            if (s.t < 12) s.x -= s.dir * 2;
            if (s.t > 165 - lost * 15) this.go('ready');
        } else if (s.mode === 'hurt' && s.t > 55) this.go('ready');
    }

    // ── World 2: flies out of reach, dropping spores ─────────
    duchess(target) {
        const { s, lost } = this, high = this.floor - 122;
        if (s.mode === 'wake' && s.t > 75) this.go('hover');
        else if (s.mode === 'hover') {
            const swing = s.beat * (0.016 + lost * 0.004);
            s.x += (this.mid + Math.sin(swing) * (this.right - this.left) * 0.33 - s.x) * 0.05;
            s.y += (high + Math.sin(s.beat * 0.05) * 12 - s.y) * 0.08;
            if (s.t % (78 - lost * 14) === 30) this.shoot(s.x, s.y, 0, 1.4, 0.004, 10);
            if (s.t > 300 - lost * 40) this.go('aim');
        } else if (s.mode === 'aim') {
            if (s.t > 42) { this.go('swoop'); s.fromX = s.x; s.fromY = s.y; s.toX = clamp(target * 2 - s.x, this.left + 50, this.right - 50); }
        } else if (s.mode === 'swoop') {
            const long = 104 - lost * 10, k = s.t / long;
            s.x = s.fromX + (s.toX - s.fromX) * k;
            s.y = s.fromY + (this.floor - 6 - s.fromY) * Math.sin(k * Math.PI);
            if (s.t >= long) this.go('hover');
        } else if (s.mode === 'hurt') {
            s.y += (high - 40 - s.y) * 0.05;
            if (s.t > 110) this.go('hover');
        }
        s.dir = Math.sign(target - s.x) || 1;
    }

    // ── World 3: drops on you, then its lid is open ──────────
    boiler(target) {
        const { s, lost } = this, high = this.floor - 215;
        if (s.mode === 'wake' && s.t > 80) this.go('track');
        else if (s.mode === 'track') {
            s.vx = toward(s.vx, clamp((target - s.x) * 0.06, -2.5 - lost * 0.5, 2.5 + lost * 0.5), 0.14);
            s.x = clamp(s.x + s.vx, this.left + 46, this.right - 46);
            s.y += (high + Math.sin(s.beat * 0.07) * 5 - s.y) * 0.1;
            if (s.t > 115 - lost * 15) this.go('warn');
        } else if (s.mode === 'warn') {
            if (s.t > 28) { this.go('drop'); s.vy = 0; }
        } else if (s.mode === 'drop') {
            s.vy = Math.min(13, s.vy + 1); s.y += s.vy;
            if (s.y < this.floor) return;
            s.y = this.floor; s.vx = 0;
            this.go('stuck');
            this.say('slam');
            this.ripple(s.x);
            if (lost) for (const side of [-1, 1]) this.shoot(s.x + side * 30, s.y - 60, side * (1.6 + lost * 0.4), -6, 0.2);
        } else if (s.mode === 'stuck') {
            if (s.t > 150 - lost * 15) this.go('rise');
        } else if (s.mode === 'hurt') {
            if (s.t > 40) this.go('rise');
        } else if (s.mode === 'rise') {
            s.y += (high - s.y) * 0.06;
            if (s.t > 60) this.go('track');
        }
    }

    // ── World 4: armoured; guards, throws, and rolls when hit ─
    shellking(target) {
        const { s, lost } = this;
        if (s.mode === 'wake' && s.t > 75) this.go('walk');
        else if (s.mode === 'walk') {
            if (s.t % 30 === 1) s.dir = Math.sign(target - s.x) || 1;
            s.x = clamp(s.x + s.dir * (1.1 + lost * 0.25), this.left + 48, this.right - 48);
            if (s.t > 190 - lost * 20) this.go('guard');
        } else if (s.mode === 'guard') {
            if (s.t === 34) {
                const reach = clamp((target - s.x) / 56, -4.5, 4.5);
                for (const spread of lost ? [-1.3, 0, 1.3] : [-0.9, 0.9]) this.shoot(s.x, s.y - 50, reach + spread, -8.5, 0.3, 8);
                this.say('throw', s.x, s.y - 50);
            }
            if (s.t > 80) this.go('walk');
        } else if (s.mode === 'hurt') {
            if (s.t > 45) { this.go('roll'); s.turned = false; s.dir = target > s.x ? 1 : -1; }
        } else if (s.mode === 'roll') {
            s.x += s.dir * Math.min(3.8 + lost * 0.4, s.t * 0.12);
            const edge = s.dir < 0 ? this.left + 40 : this.right - 40;
            if ((s.x - edge) * s.dir < 0) return;
            s.x = edge;
            this.say('slam', edge + s.dir * 36, this.floor - 20);
            if (s.turned) this.go('walk');
            else { s.turned = true; s.dir = -s.dir; s.t = 0; }
        }
    }

    // ── World 5: hops, tires, and splits in two when hit ─────
    shade(x, size, wait = 80) {
        const [w, h] = [[94, 76], [62, 52], [46, 42]][size];
        return { x, y: this.floor, vx: 0, vy: 0, w, h, size, mode: 'rest', t: -wait, hops: 0, dir: -1 };
    }

    shadow(target) {
        const { s } = this;
        if (s.mode === 'wake' && s.t > 75) this.go('fight');
        for (const b of s.bodies) {
            b.t++;
            const [pause, hops, tired] = [[34, 3, 165], [40, 2, 170], [20, 4, 150]][b.size];
            if (b.mode === 'rest') {
                b.dir = Math.sign(target - b.x) || 1;
                if (b.t < pause) continue;
                const rise = 10.5 - b.size * 0.5;
                b.vy = -rise; b.vx = clamp((target - b.x) / (rise * 2 / 0.5), -5, 5);
                b.mode = 'hop'; b.t = 0;
            } else if (b.mode === 'hop') {
                b.vy += 0.5; b.y += b.vy;
                b.x = clamp(b.x + b.vx, this.left + b.w / 2, this.right - b.w / 2);
                if (b.y < this.floor) continue;
                b.y = this.floor; b.vx = b.vy = 0; b.t = 0;
                b.mode = ++b.hops >= hops ? 'tired' : 'rest';
                this.say(b.size ? 'thud' : 'slam', b.x, b.y);
                if (!b.size) this.ripple(b.x, 3.4, 60);
            } else if (b.mode === 'tired' && b.t > tired) { b.mode = 'rest'; b.t = 0; b.hops = 0; }
        }
        s.x = s.bodies[0].x; s.y = s.bodies[0].y;
    }

    // ── Being touched ────────────────────────────────────────
    parts() {
        const { s } = this;
        if (this.beaten || s.mode === 'hurt' || s.mode === 'wake') return [];
        const part = (w, h, weak, harmless = false) => [{ x: s.x, y: s.y, w, h, vy: s.mode === 'drop' ? s.vy : 0, weak, harmless }];
        switch (this.kind) {
            case 'thornback': return part(74, 46, s.mode === 'dizzy' ? 'stomp' : null, s.mode === 'dizzy');
            case 'duchess': return part(64, 44, 'stomp');
            case 'boiler': return part(82, 62, s.mode === 'stuck' ? 'slam' : null, s.mode === 'stuck' || s.mode === 'rise');
            case 'shellking': return part(80, 46, s.mode === 'walk' ? 'slam' : null);
            default: return s.bodies.map(b => ({ x: b.x, y: b.y, w: b.w - 6, h: b.h - 6, vy: b.vy, weak: b.mode === 'tired' ? 'stomp' : null, harmless: b.mode === 'tired', body: b }));
        }
    }

    // 'pop', 'boing' or 'squash', as for creatures. A squash costs it a heart.
    meet(slime, margin) {
        const { s } = this;
        for (const shot of s.shots) {
            if (shot.wait <= 0 && slime.x + margin < shot.x + shot.r && slime.x + slime.width - margin > shot.x - shot.r &&
                slime.y + margin < shot.y + shot.r && slime.bottom - margin > shot.y - shot.r) return 'pop';
        }
        for (const wave of s.waves) {
            if (Math.abs(slime.centerX - wave.x) < slime.width / 2 + 8 - margin && slime.bottom > this.floor - 16) return 'pop';
        }
        for (const part of this.parts()) {
            const result = meetBox(slime, part, margin, part.weak);
            if (!result || (result === 'pop' && part.harmless)) continue;
            if (result === 'squash') this.hurt(part);
            return result;
        }
        return null;
    }

    hurt(part) {
        const { s } = this;
        s.hp--;
        this.say('hurt', part.x, part.y - part.h);
        if (!part.body) this.go('hurt');
        else {
            const at = part.body, rest = s.bodies.filter(b => b !== at);
            if (at.size === 0) {
                rest.push(this.shade(clamp(at.x - 70, this.left + 40, this.right - 40), 1, 30), this.shade(clamp(at.x + 70, this.left + 40, this.right - 40), 1, 75));
            } else if (at.size === 1 && !rest.length) rest.push(this.shade(at.x < this.mid ? this.right - 60 : this.left + 60, 2, 60));
            if (rest.length) s.bodies = rest;
        }
        if (this.beaten) { this.say('beaten', part.x, part.y - part.h / 2); s.over = 0; }
    }
}
