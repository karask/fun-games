import { COLORS, drawSprite, glow } from './art.mjs';
import { drawScenery } from './scenery.mjs';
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
    const { x, y, heading, size } = player, r = size * 1.12;
    const thrust = Math.min(1, Math.hypot(player.vx, player.vy) / player.speed), dashing = player.dashTime > 0;
    const flicker = reducedMotion ? 1 : .86 + Math.sin(time * 61) * .08 + Math.sin(time * 37) * .06;
    ctx.save(); ctx.translate(x, y); ctx.rotate(heading);
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 0, 0, r * 3.1, '#1fb9c9', .42);
    for (const side of [-1, 1]) {
        const length = r * (.45 + thrust * .95 + (dashing ? 2 : 0)) * flicker, ey = side * r * .5, ex = -r * 1.32;
        for (const [width, color, reach] of [[.3, '#2b7dff', 1], [.19, '#5ff5ea', .78], [.09, '#ffffff', .5]]) {
            ctx.fillStyle = color; ctx.globalAlpha = .85;
            ctx.beginPath(); ctx.moveTo(ex, ey - r * width);
            ctx.quadraticCurveTo(ex - length * reach * .5, ey - r * width, ex - length * reach, ey);
            ctx.quadraticCurveTo(ex - length * reach * .5, ey + r * width, ex, ey + r * width); ctx.fill();
        }
        glow(ctx, ex, ey, r * .9, '#3ea8ff', .8);
    }
    ctx.restore();
    drawSprite(ctx, 'ship', x, y, r, heading);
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
    const color = COLORS[e.kind];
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
    const angle = Math.atan2(player.y - e.y, player.x - e.x), r = e.size * 1.15;
    const pace = e.kind === 'wasp' ? 5 : e.kind === 'stalker' ? 1.1 : 2;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, e.x, e.y, r * 2.7, color, .5);
    if (e.kind === 'wasp') for (let i = 1; i < 5; i++)
        glow(ctx, e.x - Math.cos(angle) * r * (1.1 + i * .75), e.y - Math.sin(angle) * r * (1.1 + i * .75), r * (1.1 - i * .17), '#ff6a3c', .6 - i * .11);
    ctx.restore();
    drawSprite(ctx, e.kind, e.x, e.y, r, angle, time * pace + e.phase, e.hitFlash > 0 && !reducedMotion);
    if (e.health < e.maxHealth) {
        const w = r * 2, left = e.x - w / 2, top = e.y - r * 1.75;
        ctx.fillStyle = '#040812d0'; ctx.fillRect(left - 1.5, top - 1.5, w + 3, 6);
        ctx.fillStyle = color; ctx.fillRect(left, top, w * e.health / e.maxHealth, 3);
    }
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
    const { player, enemies, bullets, particles, powerups, labels, time, reducedMotion,
        width: W, height: H, aimAngle, stick, shake = 0, ripples = [], level = 1 } = scene;
    ctx.save();
    if (shake > 0 && !reducedMotion) {
        const s = shake * shake * 11, grow = 1 + s * 2 / Math.min(W, H);
        ctx.translate(W / 2 + Math.sin(time * 83) * s, H / 2 + Math.cos(time * 71) * s);
        ctx.scale(grow, grow); ctx.translate(-W / 2, -H / 2);
    }
    drawScenery(ctx, { W, H, player, level, time, ripples, reducedMotion });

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
    drawParticles(ctx, particles.filter(p => p.kind !== 'shard'), reducedMotion);
    ctx.restore();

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
export function drawHero(ctx, W, H, time, reducedMotion) {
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
    drawShip(ctx, { x, y, heading, size: (wide ? 40 : 34) * k, vx: 250, vy: 0, speed: 250, dashTime: 0, muzzle: 0, invulnerable: 0 }, aim, t, reducedMotion);
}
