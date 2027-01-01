import { COLORS, drawSprite, glow } from './art.mjs?v=6';
import { SHIP_LOOKS } from './ships-art.mjs?v=6';
import { drawScenery } from './scenery.mjs?v=6';
const TAU = Math.PI * 2;
const FONT = '"Exo 2", system-ui, sans-serif';
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
function text(ctx, value, x, y, color, size = 12) {
    ctx.font = `800 ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#050a14c0'; ctx.lineWidth = size / 4; ctx.strokeText(value, x, y);
    ctx.fillStyle = color; ctx.fillText(value, x, y);
}

function drawParticles(ctx, particles, reducedMotion) {
    for (const p of particles) {
        const life = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = reducedMotion ? .4 : 1;
        if (p.kind === 'ring') {
            const r = p.size * (1 - life * life);
            ctx.strokeStyle = p.color; ctx.globalAlpha *= life;
            ctx.lineWidth = 1 + life * 7; circle(ctx, p.x, p.y, r); ctx.stroke();
            ctx.strokeStyle = '#fff'; ctx.lineWidth = life * 2; circle(ctx, p.x, p.y, r); ctx.stroke();
        } else if (p.kind === 'flash') {
            if (!reducedMotion) { glow(ctx, p.x, p.y, p.size * (1.3 - life * .3), p.color, life); glow(ctx, p.x, p.y, p.size * .5, '#ffffff', life); }
        } else if (p.kind === 'trail') {
            glow(ctx, p.x, p.y, p.size * (.4 + life * .6), p.color, life * .8);
        } else {
            const length = 3 + p.speed * .055 * life;
            ctx.globalAlpha *= Math.min(1, life * 1.6); ctx.lineCap = 'round';
            ctx.strokeStyle = p.color; ctx.lineWidth = 2.6 * life + .6;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.dx * length, p.y - p.dy * length); ctx.stroke();
            ctx.strokeStyle = '#fff'; ctx.lineWidth = .9 * life; ctx.stroke();
        }
    }
    ctx.globalAlpha = 1;
}
function drawShards(ctx, particles) {
    for (const p of particles) {
        if (p.kind !== 'shard') continue;
        const life = Math.max(0, p.life / p.maxLife);
        ctx.save(); ctx.globalAlpha = Math.min(1, life * 2); ctx.translate(p.x, p.y); ctx.rotate(p.spin * p.life);
        ctx.fillStyle = '#1b1630'; ctx.strokeStyle = p.color; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(p.size, 0); ctx.lineTo(-p.size * .5, p.size * .7); ctx.lineTo(-p.size * .8, -p.size * .5); ctx.closePath();
        ctx.fill(); ctx.stroke(); ctx.restore();
    }
}

function drawShip(ctx, player, aimAngle, time, reducedMotion) {
    const { x, y, heading, size } = player, r = size * 1.12, look = SHIP_LOOKS[player.ship] || SHIP_LOOKS.vanguard;
    const thrust = Math.min(1, Math.hypot(player.vx, player.vy) / player.speed), dashing = player.dashTime > 0;
    const flicker = reducedMotion ? 1 : .86 + Math.sin(time * 61) * .08 + Math.sin(time * 37) * .06;
    ctx.save(); ctx.translate(x, y); ctx.rotate(heading);
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 0, 0, r * 3.1, look.glow, .42);
    for (const [jx, jy] of look.jets) {
        const length = r * (.45 + thrust * .95 + (dashing ? 2 : 0)) * flicker, ey = jy / 50 * r, ex = jx / 50 * r;
        for (const [width, color, reach] of [[.3, look.flame, 1], [.19, '#ffffff90', .78], [.09, '#ffffff', .5]]) {
            ctx.fillStyle = color; ctx.globalAlpha = .85;
            ctx.beginPath(); ctx.moveTo(ex, ey - r * width);
            ctx.quadraticCurveTo(ex - length * reach * .5, ey - r * width, ex - length * reach, ey);
            ctx.quadraticCurveTo(ex - length * reach * .5, ey + r * width, ex, ey + r * width); ctx.fill();
        }
        glow(ctx, ex, ey, r * .9, look.flame, .8);
    }
    ctx.restore();
    drawSprite(ctx, 'ship-' + (player.ship || 'vanguard'), x, y, r, heading);
    const tx = x - Math.cos(heading) * r * .32, ty = y - Math.sin(heading) * r * .32;
    drawSprite(ctx, 'turret', tx, ty, r * .8, aimAngle);
    if (player.muzzle > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        glow(ctx, tx + Math.cos(aimAngle) * r * .95, ty + Math.sin(aimAngle) * r * .95, r * 1.1, '#9ffff6', player.muzzle / .07);
        ctx.restore();
    }
    if (player.invulnerable > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = reducedMotion ? .7 : .55 + Math.sin(time * 18) ** 2 * .45;
        const shield = ctx.createRadialGradient(x, y, r * .9, x, y, r * 2);
        shield.addColorStop(0, '#5ff5ea00'); shield.addColorStop(.8, '#5ff5ea40'); shield.addColorStop(1, '#c9fffaa0');
        ctx.fillStyle = shield; circle(ctx, x, y, r * 2); ctx.fill();
        ctx.strokeStyle = '#e6fffc'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
    }
}

function drawEnemy(ctx, e, player, time, reducedMotion, W, H) {
    const color = COLORS[e.kind] || '#ffffff';
    if (e.spawnTime > 0) {
        // A rift opens where the enemy will break in.
        const x = Math.max(24, Math.min(W - 24, e.x)), y = Math.max(24, Math.min(H - 24, e.y)), k = 1 - e.spawnTime / .65;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        glow(ctx, x, y, 20 + k * 26, color, .35 + k * .5);
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.translate(x, y); ctx.rotate(reducedMotion ? 0 : time * 3);
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, 24 - k * 10, i * TAU / 3, i * TAU / 3 + 1.3); ctx.stroke(); }
        ctx.restore();
        text(ctx, '!', x, y + 6, '#fff', 17);
        return;
    }
    const angle = e.angle ?? Math.atan2(player.y - e.y, player.x - e.x), r = e.size * 1.15;
    const pace = { wasp: 5, stalker: 1.1, mite: 4, warden: 1.5, queen: 4, oracle: .6, colossus: .9, hydra: .8, emperor: .7 }[e.kind] || 2;
    if (e.tell > 0 && (e.lane || e.kind === 'wasp')) {
        // Where the lunge will go.
        const length = e.boss ? 330 : 280, half = e.size * (e.boss ? .9 : .7);
        ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(angle); ctx.globalCompositeOperation = 'lighter';
        const lane = ctx.createLinearGradient(0, 0, length, 0);
        lane.addColorStop(0, '#ff5a4f80'); lane.addColorStop(1, '#ff5a4f00');
        ctx.fillStyle = lane; ctx.globalAlpha = .3 + e.tell * .7; ctx.fillRect(0, -half, length * (.4 + e.tell * .6), half * 2);
        ctx.restore();
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, e.x, e.y, r * 2.7, color, .5);
    if (e.tell > 0) glow(ctx, e.x + Math.cos(angle) * r * .5, e.y + Math.sin(angle) * r * .5, r * (1 + e.tell * 1.6), COLORS.shot, e.tell);
    if (e.kind === 'wasp') for (let i = 1; i < 5; i++)
        glow(ctx, e.x - Math.cos(angle) * r * (1.1 + i * .75), e.y - Math.sin(angle) * r * (1.1 + i * .75), r * (1.1 - i * .17), '#ff6a3c', .6 - i * .11);
    ctx.restore();
    const flash = e.hitFlash > 0 && !reducedMotion;
    drawSprite(ctx, e.kind, e.x, e.y, r, angle, time * pace + e.phase, flash && !e.boss);
    if (flash && e.boss) { // hit many times a second, so only a faint glint
        ctx.save(); ctx.globalAlpha = e.hitFlash * 3; drawSprite(ctx, e.kind, e.x, e.y, r, angle, time * pace + e.phase, true); ctx.restore();
    }
    if (e.shield > 0) drawShield(ctx, e, angle, r, time);
    if (e.boss) return; // its health has a bar of its own
    if (e.health < e.maxHealth) {
        const w = r * 2, left = e.x - w / 2, top = e.y - r * 1.75;
        ctx.fillStyle = '#040812d0'; ctx.fillRect(left - 1.5, top - 1.5, w + 3, 6);
        ctx.fillStyle = color; ctx.fillRect(left, top, w * e.health / e.maxHealth, 3);
    }
}

function drawShield(ctx, e, angle, r, time) {
    const strength = e.shield / e.maxShield, hit = e.shieldFlash / .15;
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(angle); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    const field = ctx.createRadialGradient(0, 0, r * .9, 0, 0, r * 1.75);
    field.addColorStop(0, '#5aa2ff00'); field.addColorStop(.75, '#5aa2ff38'); field.addColorStop(1, '#bfe0ffb0');
    ctx.globalAlpha = .55 + hit * .45; ctx.fillStyle = field;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.75, -1.15, 1.15); ctx.arc(0, 0, r * .9, 1.15, -1.15, true); ctx.fill();
    ctx.globalAlpha = .35 + strength * .65; ctx.strokeStyle = hit > 0 ? '#ffffff' : '#9fd0ff'; ctx.lineWidth = 1.5 + strength * 2;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.75, -1.15, 1.15); ctx.stroke();
    ctx.lineWidth = 1; ctx.globalAlpha *= .5;
    for (const a of [-.77, -.38, 0, .38, .77]) { ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35); ctx.lineTo(Math.cos(a) * r * 1.75, Math.sin(a) * r * 1.75); ctx.stroke(); }
    ctx.restore();
}

function drawHazard(ctx, h, time, reducedMotion) {
    const ready = Math.min(1, h.age / h.warn), live = h.age >= h.warn, left = 1 - Math.max(0, h.age - h.warn) / (h.life - h.warn);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (h.type === 'blast') {
        if (live) glow(ctx, h.x, h.y, h.radius * 1.9, '#ffb14d', left);
        ctx.fillStyle = '#ff5a3c'; ctx.globalAlpha = .12 + ready * .2; circle(ctx, h.x, h.y, h.radius * ready); ctx.fill();
        ctx.strokeStyle = '#ff8a5c'; ctx.globalAlpha = .9; ctx.lineWidth = 2; ctx.translate(h.x, h.y); ctx.rotate(reducedMotion ? 0 : time);
        ctx.setLineDash([12, 8]); circle(ctx, 0, 0, h.radius); ctx.stroke();
    } else {
        ctx.translate(h.owner.x, h.owner.y); ctx.rotate(h.angle);
        if (!live) {
            ctx.strokeStyle = '#ff5f8f'; ctx.globalAlpha = .35 + ready * .5; ctx.lineWidth = 1.5;
            for (const s of [-1, 1]) { const y = s * h.width / 2 * (1.9 - ready * .9); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1600, y); ctx.stroke(); }
            ctx.fillStyle = '#ff2f6e'; ctx.globalAlpha = .08 + ready * .12; ctx.fillRect(0, -h.width / 2, 1600, h.width);
        } else {
            const open = Math.min(1, left * 4) * (reducedMotion ? 1 : .92 + Math.sin(time * 50) * .08);
            for (const [width, color, alpha] of [[2.4, '#ff2f6e', .28], [1.25, '#ff4f8a', .75], [.55, '#ffffff', 1]]) {
                ctx.fillStyle = color; ctx.globalAlpha = alpha; ctx.fillRect(0, -h.width * width * open / 2, 1600, h.width * width * open);
            }
            glow(ctx, 30, 0, h.width * 2.2, '#ff9fc0', 1);
        }
    }
    ctx.restore();
}

function drawArsenal(ctx, a, player, time, reducedMotion) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = ctx.lineJoin = 'round';
    for (const b of a.beams) {
        const k = b.life / b.maxLife;
        ctx.save(); ctx.translate(player.x, player.y); ctx.rotate(b.angle);
        for (const [width, color, alpha] of [[3.2, '#ff2f7e', .3], [1.5, '#ff6fa5', .8], [.6, '#ffffff', 1]]) {
            ctx.globalAlpha = alpha * Math.min(1, k * 2); ctx.fillStyle = color; ctx.fillRect(14, -b.width * width * k / 2, 1600, b.width * width * k);
        }
        ctx.restore(); glow(ctx, player.x + Math.cos(b.angle) * 20, player.y + Math.sin(b.angle) * 20, 40 * k, '#ff6fa5', 1);
    }
    for (const arc of a.arcs) {
        const k = arc.life / arc.maxLife, dx = arc.x2 - arc.x1, dy = arc.y2 - arc.y1, length = Math.hypot(dx, dy) || 1;
        ctx.globalAlpha = k; ctx.beginPath(); ctx.moveTo(arc.x1, arc.y1);
        for (let i = 1; i < 6; i++) {
            const off = Math.sin(i * 12.9 + arc.x1 + (reducedMotion ? 0 : Math.floor(time * 30) * 3)) * 11;
            ctx.lineTo(arc.x1 + dx * i / 6 - dy / length * off, arc.y1 + dy * i / 6 + dx / length * off);
        }
        ctx.lineTo(arc.x2, arc.y2);
        for (const [width, color] of [[7, '#3f7dff60'], [3, '#8fc4ff'], [1.2, '#ffffff']]) { ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke(); }
        glow(ctx, arc.x2, arc.y2, 26, '#7db8ff', k);
    }
    ctx.globalAlpha = 1;
    for (const b of a.blades) {
        for (let i = 1; i < 6; i++) { const t = b.angle - i * .11; glow(ctx, player.x + Math.cos(t) * 62, player.y + Math.sin(t) * 62, 17 - i * 1.6, '#b04dff', .6 - i * .1); }
        glow(ctx, b.x, b.y, 24, '#d98bff', .7);
    }
    for (const m of a.missiles) for (let i = 1; i < 6; i++) glow(ctx, m.x - Math.cos(m.angle) * i * 6, m.y - Math.sin(m.angle) * i * 6, 13 - i * 1.7, '#ff8a4d', .9 - i * .14);
    for (const d of a.drones) glow(ctx, d.x, d.y, 24, '#63f5a0', .5);
    ctx.restore();
    for (const b of a.blades) drawSprite(ctx, 'blade', b.x, b.y, 15, b.angle + Math.PI / 2);
    for (const m of a.missiles) drawSprite(ctx, 'missile', m.x, m.y, 9, m.angle);
    for (const d of a.drones) drawSprite(ctx, 'drone', d.x, d.y, 11, d.angle);
    if (a.shieldUp) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const r = 30 + (reducedMotion ? 0 : Math.sin(time * 4) * .8), g = ctx.createRadialGradient(player.x, player.y, r * .6, player.x, player.y, r);
        g.addColorStop(0, '#5aa2ff00'); g.addColorStop(1, '#5aa2ff66');
        ctx.fillStyle = g; ctx.strokeStyle = '#a9d0ff'; ctx.lineWidth = 1.6; ctx.beginPath();
        for (let i = 0; i < 6; i++) { const t = i / 6 * TAU + time * (reducedMotion ? 0 : .4); ctx.lineTo(player.x + Math.cos(t) * r, player.y + Math.sin(t) * r); }
        ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
}

/** A ship in the hangar; one that is still locked shows only its outline. */
export function drawHangarShip(canvas, id, locked) {
    const size = 220, c = canvas.getContext('2d');
    canvas.width = canvas.height = size;
    c.globalCompositeOperation = 'lighter'; if (!locked) glow(c, size / 2, size / 2, size / 2, SHIP_LOOKS[id].glow, .6);
    c.globalCompositeOperation = 'source-over';
    drawSprite(c, 'ship-' + id, size / 2 + 2, size / 2 + 6, 54, -Math.PI / 2);
    if (locked) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#16263af0'; c.fillRect(0, 0, size, size); }
}
/** Fill a small page canvas with one upgrade badge. */
export function drawUpgradeIcon(canvas, id) {
    const size = 200, c = canvas.getContext('2d');
    canvas.width = canvas.height = size;
    drawSprite(c, 'icon-' + id, size / 2, size / 2, 46);
}
/** Show every upgrade of the run in rows, with its level. */
export function drawBuild(canvas, owned) {
    const ids = Object.keys(owned), perRow = Math.min(8, Math.max(1, ids.length)), rows = Math.ceil(ids.length / perRow), cell = 44;
    canvas.hidden = !ids.length; canvas.width = perRow * cell * 2; canvas.height = Math.max(1, rows * (cell + 12) * 2);
    canvas.style.width = perRow * cell + 'px';
    const c = canvas.getContext('2d'); c.scale(2, 2);
    ids.forEach((id, i) => {
        const x = (i % perRow + .5) * cell, y = Math.floor(i / perRow) * (cell + 12) + cell / 2;
        drawSprite(c, 'icon-' + id, x, y, 10.5);
        text(c, String(owned[id]), x, y + cell / 2 + 7, '#cfe6ef', 11);
    });
}

function drawPickup(ctx, p, time, reducedMotion) {
    const calm = reducedMotion ? 0 : 1, blink = p.life < 2 ? .5 + .5 * (calm ? Math.sin(time * 10) ** 2 : 1) : 1;
    const y = p.y + Math.sin(time * 3 + p.x) * 2 * calm;
    ctx.save(); ctx.globalAlpha = blink; ctx.globalCompositeOperation = 'lighter';
    glow(ctx, p.x, y, 40, p.color, .6 + calm * Math.sin(time * 5) * .15);
    ctx.translate(p.x, y); ctx.rotate(calm * time * 1.2); ctx.strokeStyle = p.color; ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, 21, i * TAU / 3, i * TAU / 3 + 1.2); ctx.stroke(); }
    ctx.restore();
    ctx.save(); ctx.globalAlpha = blink; drawSprite(ctx, p.type, p.x, y, 13.5); ctx.restore();
}

export function drawArena(ctx, scene) {
    const { player, enemies, shots = [], hazards = [], bullets, particles, powerups, labels, time, reducedMotion,
        width: W, height: H, aimAngle, stick, shake = 0, ripples = [], level = 1 } = scene;
    ctx.save();
    if (shake > 0 && !reducedMotion) {
        const s = shake * shake * 11, grow = 1 + s * 2 / Math.min(W, H);
        ctx.translate(W / 2 + Math.sin(time * 83) * s, H / 2 + Math.cos(time * 71) * s);
        ctx.scale(grow, grow); ctx.translate(-W / 2, -H / 2);
    }
    drawScenery(ctx, { W, H, player, level, time, ripples, reducedMotion });

    for (const h of hazards) drawHazard(ctx, h, time, reducedMotion);
    for (const p of powerups) drawPickup(ctx, p, time, reducedMotion);
    drawShards(ctx, particles);
    for (const e of enemies) drawEnemy(ctx, e, player, time, reducedMotion, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (const b of bullets) {
        glow(ctx, b.x - b.dx * 6, b.y - b.dy * 6, 17, '#2fd9ff', .75);
        for (const [width, color, tail] of [[5, '#28b8ffb0', 20], [2.6, '#8ffcff', 15], [1.3, '#ffffff', 11]]) {
            ctx.strokeStyle = color; ctx.lineWidth = width;
            ctx.beginPath(); ctx.moveTo(b.x - b.dx * tail, b.y - b.dy * tail); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
    }
    for (const s of shots) {
        const beat = reducedMotion ? 1 : 1 + Math.sin(time * 16 + s.x) * .12;
        glow(ctx, s.x, s.y, s.size * 3.4 * beat, COLORS.shot, .9);
        ctx.fillStyle = COLORS.shot; circle(ctx, s.x, s.y, s.size * 1.05); ctx.fill();
        ctx.fillStyle = '#fff'; circle(ctx, s.x, s.y, s.size * .55); ctx.fill();
    }
    drawParticles(ctx, particles.filter(p => p.kind !== 'shard'), reducedMotion);
    ctx.restore();

    if (!scene.hidePlayer && scene.arsenal) drawArsenal(ctx, scene.arsenal, player, time, reducedMotion);
    if (!scene.hidePlayer) drawShip(ctx, player, aimAngle, time, reducedMotion);
    for (const [timer, color, radius] of [[player.powerups.rapidFireTimer, COLORS.rapidFire, 33], [player.powerups.multiShotTimer, COLORS.multiShot, 38]]) {
        if (timer <= 0) continue;
        ctx.strokeStyle = color + '30'; ctx.lineWidth = 2.5; circle(ctx, player.x, player.y, radius); ctx.stroke();
        ctx.strokeStyle = color; ctx.beginPath(); ctx.arc(player.x, player.y, radius, -Math.PI / 2, -Math.PI / 2 + TAU * timer / 10); ctx.stroke();
    }
    for (const label of labels) { ctx.globalAlpha = Math.min(1, label.life * 2); text(ctx, label.text, label.x, label.y, label.color, 14); }
    ctx.globalAlpha = 1;
    if (scene.announcementTime > 0) {
        const y = Math.max(118, H * .22), size = Math.min(34, W / 15);
        ctx.globalAlpha = Math.min(1, scene.announcementTime);
        text(ctx, scene.announcement, W / 2, y, '#eafffc', size);
        if (scene.announcementDetail) text(ctx, scene.announcementDetail, W / 2, y + size * .85, '#8ff5ee', size * .5);
        ctx.globalAlpha = 1;
    }
    const danger = Math.max(0, .35 - player.health / player.maxHealth) / .35 * .5 * (reducedMotion ? 1 : .75 + Math.sin(time * 6) * .25);
    const hurt = Math.max(reducedMotion ? 0 : scene.damageFlash * 3, scene.hidePlayer ? 0 : danger);
    if (hurt > 0) {
        const edge = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .42, W / 2, H / 2, Math.hypot(W, H) * .52);
        edge.addColorStop(0, '#ff2f5f00'); edge.addColorStop(1, '#ff2f5f');
        ctx.globalAlpha = Math.min(.8, hurt); ctx.fillStyle = edge; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (stick) {
        ctx.lineWidth = 2; ctx.strokeStyle = '#8ff5ee70'; ctx.fillStyle = '#65ede518';
        circle(ctx, stick.originX, stick.originY, stick.radius); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#8ff5ee90'; circle(ctx, stick.x, stick.y, stick.radius * .42); ctx.fill();
    }
}

/** The title picture: the same sprites and sky as the game, seen up close. */
export function drawHero(ctx, W, H, time, reducedMotion, shipId) {
    const t = reducedMotion ? 0 : time, wide = W > H * 1.7, k = H / 290;
    const ship = { x: W * (wide ? .67 : .7), y: H * (wide ? .55 : .66) };
    drawScenery(ctx, { W, H, player: ship, level: 1, time: t, ripples: [], reducedMotion, frame: false });
    const heading = -.5 + Math.sin(t * .6) * .05, x = ship.x, y = ship.y + Math.sin(t * 1.3) * 4;
    const swarm = [['mauler', .9, .2, 30], ['stalker', .93, .78, 27], ['wasp', .46, .22, 15], ['wasp', .8, .1, 11], ['mauler', .44, .84, 15], ['stalker', .6, .12, 13]];
    for (const [kind, ex, ey, size] of wide ? swarm : [['mauler', .9, .17, 27], ['stalker', .95, .82, 23], ['wasp', .57, .14, 11], ['wasp', .2, .9, 14], ['mauler', .44, .9, 11]]) {
        const sx = W * ex, sy = H * ey + Math.sin(t * 1.5 + ex * 20) * 4;
        drawEnemy(ctx, { kind, x: sx, y: sy, size: size * k, spawnTime: 0, hitFlash: 0, phase: ex, health: 1, maxHealth: 1 }, { x, y }, t, reducedMotion, W, H);
    }
    const aim = Math.atan2(H * .2 - y, W * .9 - x);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
        const d = 70 * k + ((t * 160 + i * 45) % 90) * (wide ? 1 : .5) * k, bx = x + Math.cos(aim) * d, by = y + Math.sin(aim) * d;
        glow(ctx, bx, by, 24 * k, '#2fd9ff', .9);
        for (const [w, c] of [[7, '#28b8ffb0'], [2.5, '#ffffff']]) { ctx.strokeStyle = c; ctx.lineWidth = w * k; ctx.beginPath(); ctx.moveTo(bx - Math.cos(aim) * 24 * k, by - Math.sin(aim) * 24 * k); ctx.lineTo(bx, by); ctx.stroke(); }
    }
    ctx.restore();
    drawShip(ctx, { x, y, heading, ship: shipId, size: (wide ? 40 : 34) * k, vx: 250, vy: 0, speed: 250, dashTime: 0, muzzle: 0, invulnerable: 0 }, aim, t, reducedMotion);
}
