// ══════════════════════════════════════════════════════════════
// SLIME TALES — Main Game Engine
// ══════════════════════════════════════════════════════════════

import { levels, worlds, TILE } from './levels.js';
import { FixedStepClock } from './physics-clock.mjs';
import { SlimeBody } from './slime-body.mjs';
import { fitView, clampAxis } from './viewport.mjs';
import { TouchControls } from './touch.mjs';
import { MovingPlatform, CrumbleTiles } from './moving-parts.mjs';

// ═══════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════

// Visible world size. resize() changes it to suit the screen.
let CANVAS_W = 800;
let CANVAS_H = 560;
let uiScale = 1;
const TILE_SIZE = 32;

const GRAVITY = 0.55;
const JUMP_FORCE = -10.5;
const BOUNCE_FORCE = -15.8;
const MOVE_ACCEL = 0.9;
const FRICTION = 0.78;
const AIR_FRICTION = 0.84;
const MAX_FALL_SPEED = 14;
const MAX_H_SPEED = 6.5;
const DIAGONAL_BOOST = 1.0;

const SLIME_W = 36;
const SLIME_H = 38;
const SLIME_SHRINK_W = 48;
const SLIME_SHRINK_H = 22;
const SLIME_NARROW_W = 24;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// ═══════════════════════════════════════════════════════════════
// CANVAS & DOM
// ═══════════════════════════════════════════════════════════════

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.setAttribute('tabindex', '0');

// Overlay elements
const menuOverlay = document.getElementById('menu-overlay');
const levelSelectOverlay = document.getElementById('level-select-overlay');
const levelCompleteOverlay = document.getElementById('level-complete-overlay');
const levelGrid = document.getElementById('level-grid');
const pauseHint = document.getElementById('pause-hint');
const pauseOverlay = document.getElementById('pause-overlay');
const pauseButton = document.getElementById('pause-button');
const touchPads = document.getElementById('touch-pads');

// ═══════════════════════════════════════════════════════════════
// GAME STATE
// ═══════════════════════════════════════════════════════════════

let state = 'MENU'; // MENU | LEVEL_SELECT | PLAYING | PAUSED | LEVEL_COMPLETE
let playerCount = 1;
let currentLevelIndex = -1;
let unlockedLevel = 1;
// Storage can be blocked, e.g. in a private window; play on without it.
try { unlockedLevel = parseInt(localStorage.getItem('slimetales_unlocked')) || 1; } catch { /* not saved */ }
unlockedLevel = Math.max(1, Math.min(unlockedLevel, levels.length || 1));
let players = [];
let theme = worlds[0].theme;
let camera = { x: 0, y: 0 };
let touchControls = null;
let tileMap = null;
let levelData = null;
let particles = [];
let frameCount = 0;
let screenShake = 0;
let shakeX = 0, shakeY = 0;
let retryTimer = 0;
let movers = [];
let crumbles = new CrumbleTiles();
let checkpoint = -1; // index into levelData.revivalFlags, or -1 for the start
let levelTime = 0;
let deaths = 0;
let toast = { text: '', time: 0 };

// ═══════════════════════════════════════════════════════════════
// INPUT
// ═══════════════════════════════════════════════════════════════

const keys = {};
const physicsClock = new FixedStepClock();

function clearInput() {
    touchControls?.clear();
    for (const code of Object.keys(keys)) keys[code] = false;
    for (const player of players) {
        player.jumpHeld = false;
        player.jumpBuffer = 0;
        player.jumpPressed = false;
    }
    physicsClock.reset();
}
window.addEventListener('blur', clearInput);
document.addEventListener('visibilitychange', () => {
    clearInput();
    if (document.hidden && state === 'PLAYING') setState('PAUSED');
});

function pressKey(code) {
    if (!keys[code]) {
        for (const player of players) {
            if (code === player.controls.up) player.jumpPressed = true;
        }
    }
    keys[code] = true;
}

function releaseKey(code) {
    keys[code] = false;
}

window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
    }
    if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) {
        window.togglePause();
        return;
    }
    if (e.repeat) keys[e.code] = true;
    else pressKey(e.code);
});

window.addEventListener('keyup', (e) => releaseKey(e.code));

canvas.addEventListener('click', () => canvas.focus());

// ═══════════════════════════════════════════════════════════════
// TILE HELPERS
// ═══════════════════════════════════════════════════════════════

function getTile(col, row) {
    if (!tileMap || row < 0 || row >= tileMap.length || col < 0 || col >= tileMap[0].length) {
        return TILE.AIR;
    }
    return tileMap[row][col];
}

function isSolid(col, row) {
    const tile = getTile(col, row);
    return tile === TILE.SOLID || tile === TILE.BOUNCE;
}

// ═══════════════════════════════════════════════════════════════
// SLIME CLASS
// ═══════════════════════════════════════════════════════════════

class Slime {
    constructor(px, py, playerNum) {
        this.x = px;
        this.y = py;
        this.vx = 0;
        this.vy = 0;
        this.playerNum = playerNum;
        this.alive = true;

        this.width = SLIME_W;
        this.height = SLIME_H;
        this.shrunk = false;
        this.grounded = false;
        this.facing = 1;
        this.jumpHeld = false;
        this.jumpPressed = false;
        this.jumpBuffer = 0;
        this.coyoteTime = 0;
        this.wallSide = 0;
        this.wallJumpTime = 0;
        this.gripping = false;
        this.bouncing = false; // letting go of jump must not cut a mushroom's launch short
        this.ride = null;      // the moving platform underfoot
        this.body = new SlimeBody(this.width, this.height);

        // Face animation
        this.blinkTimer = 120 + Math.random() * 180;
        this.isBlinking = false;
        this.blinkDuration = 0;

        // Colors
        if (playerNum === 1) {
            this.colorBase = '#ff00ff';
            this.colorLight = '#ff88ff';
            this.colorDark = '#aa00aa';
            this.colorGlow = 'rgba(255, 0, 255, 0.35)';
            this.controls = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
        } else {
            this.colorBase = '#00bfff';
            this.colorLight = '#88ddff';
            this.colorDark = '#0088bb';
            this.colorGlow = 'rgba(0, 191, 255, 0.35)';
            this.controls = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' };
        }
    }

    get centerX() { return this.x + this.width / 2; }
    get centerY() { return this.y + this.height / 2; }
    get bottom() { return this.y + this.height; }

    // ── Update ───────────────────────────────────────────────

    update() {
        if (!this.alive) return;

        this.followRide();
        this.handleInput();
        this.applyPhysics();
        this.resolveCollisions();
        this.checkHazards();
        this.animate();
    }

    // ── Input ────────────────────────────────────────────────

    handleInput() {
        const wantLeft = keys[this.controls.left];
        const wantRight = keys[this.controls.right];
        const wantUp = keys[this.controls.up];
        const wantDown = keys[this.controls.down];

        this.wallJumpTime = Math.max(0, this.wallJumpTime - 1);
        // Give a wall jump a brief outward push before steering takes over.
        if (wantLeft && !this.wallJumpTime) {
            this.vx -= MOVE_ACCEL;
            this.facing = -1;
        }
        if (wantRight && !this.wallJumpTime) {
            this.vx += MOVE_ACCEL;
            this.facing = 1;
        }

        // A fresh press gets a short landing buffer and ledge grace period.
        if (this.grounded) this.coyoteTime = 6;
        else this.coyoteTime = Math.max(0, this.coyoteTime - 1);
        this.jumpBuffer = this.jumpPressed || (wantUp && !this.jumpHeld) ? 7 : Math.max(0, this.jumpBuffer - 1);
        this.jumpPressed = false;
        if (this.vy >= 0) this.bouncing = false;
        if (!wantUp && this.jumpHeld && this.vy < -4 && !this.bouncing) this.vy *= 0.5;
        this.jumpHeld = Boolean(wantUp);

        if (this.jumpBuffer > 0 && (this.coyoteTime > 0 || (this.gripping && !wantDown))) {
            if (!this.coyoteTime && this.gripping) {
                this.vx = -this.wallSide * 5.8;
                this.wallJumpTime = 9;
                this.facing = -this.wallSide;
            }
            this.body.jump();
            this.gripping = false;
            this.vy = wantUp ? JUMP_FORCE : JUMP_FORCE * 0.65;
            this.grounded = false;
            this.ride = null;
            this.coyoteTime = 0;
            this.jumpBuffer = 0;

            if (!this.wallJumpTime && wantRight) this.vx += DIAGONAL_BOOST;
            if (!this.wallJumpTime && wantLeft) this.vx -= DIAGONAL_BOOST;

            spawnLandParticles(this.centerX, this.bottom, this.colorBase);
        }

        this.reshape(Boolean(wantDown));
    }

    shapeFits(width, height) {
        const x = this.centerX - width / 2, y = this.bottom - height;
        if (x < 0 || y < 0 || (levelData && x + width > levelData.width * TILE_SIZE)) return false;
        for (let r = Math.floor(y / TILE_SIZE); r <= Math.floor((this.bottom - 0.01) / TILE_SIZE); r++) {
            for (let c = Math.floor(x / TILE_SIZE); c <= Math.floor((x + width - 0.01) / TILE_SIZE); c++) {
                if (isSolid(c, r)) return false;
            }
        }
        return true;
    }

    reshape(squeeze) {
        let targetW = squeeze ? SLIME_SHRINK_W : SLIME_W;
        let targetH = squeeze ? SLIME_SHRINK_H : SLIME_H;
        const belowRow = Math.floor((this.bottom + 1) / TILE_SIZE);
        const centerCol = Math.floor(this.centerX / TILE_SIZE);
        const narrowShaft = !isSolid(centerCol, belowRow) &&
            isSolid(centerCol - 1, belowRow) && isSolid(centerCol + 1, belowRow);
        // A tight shaft can compress sideways too. Never enlarge into terrain.
        if (squeeze && (narrowShaft || !this.shapeFits(targetW, targetH))) targetW = SLIME_NARROW_W;
        if (!squeeze && !this.shapeFits(targetW, targetH)) return;
        const approach = (value, target) => Math.abs(value - target) < 0.2 ? target : value + (target - value) * 0.3;
        const width = approach(this.width, targetW), height = approach(this.height, targetH);
        const center = this.centerX, bottom = this.bottom;
        // Reducing height first lets the sides spread beneath a low ceiling.
        if (this.shapeFits(this.width, height)) { this.height = height; this.y = bottom - height; }
        if (this.shapeFits(width, this.height)) { this.width = width; this.x = center - width / 2; }
        this.shrunk = squeeze || this.height < SLIME_H - 0.1 || this.width < SLIME_W - 0.1;
    }

    // Travel with the platform before moving, so standing still stays put.
    followRide() {
        const m = this.ride;
        this.ride = null;
        if (!m) return;
        const x = this.x;
        this.x += m.dx;
        this.y = m.y - this.height;
        if (!this.shapeFits(this.width, this.height)) this.x = x;
    }

    landOnMovers() {
        if (this.vy < 0) return;
        for (const m of movers) {
            if (this.x + this.width <= m.x || this.x >= m.x + m.width) continue;
            const bottom = this.y + this.height;
            // Compare with where both were a moment ago: only the top is firm.
            if (bottom < m.y || bottom - this.vy > m.y - m.dy + 2) continue;
            if (this.vy > 3) this.body.impact(this.vy);
            this.y = m.y - this.height;
            this.vy = 0;
            this.grounded = true;
            this.ride = m;
            return;
        }
    }

    applyPhysics() {
        this.vy += GRAVITY;
        if (this.vy > MAX_FALL_SPEED) this.vy = MAX_FALL_SPEED;

        const wantLeft = keys[this.controls.left];
        const wantRight = keys[this.controls.right];

        if (this.wallJumpTime) {
            this.vx *= 0.98;
        } else if (this.grounded) {
            this.vx *= FRICTION;
        } else {
            if (!wantLeft && !wantRight) {
                // Snappy stop in the air when releasing controls
                this.vx *= 0.80;
            } else {
                const isBrakingLeft = wantLeft && this.vx > 0;
                const isBrakingRight = wantRight && this.vx < 0;
                if (isBrakingLeft || isBrakingRight) {
                    // Extra responsiveness when trying to reverse/steer mid-air
                    this.vx *= 0.72;
                } else {
                    this.vx *= AIR_FRICTION;
                }
            }
        }

        if (this.vx > MAX_H_SPEED) this.vx = MAX_H_SPEED;
        if (this.vx < -MAX_H_SPEED) this.vx = -MAX_H_SPEED;
        if (Math.abs(this.vx) < 0.08) this.vx = 0;
    }

    // ── Collision ────────────────────────────────────────────

    resolveCollisions() {
        // Move X then resolve
        this.wallSide = 0;
        this.x += this.vx;
        this._resolveX();

        const towardWall = this.wallSide < 0 ? keys[this.controls.left] : this.wallSide > 0 && keys[this.controls.right];
        this.gripping = Boolean(this.wallSide && towardWall && !keys[this.controls.down] && !this.wallJumpTime && !this.grounded);
        if (this.gripping && this.vy > 0) this.vy = Math.min(this.vy, 1.2);

        // Move Y then resolve
        this.y += this.vy;
        this._resolveY();
        this.landOnMovers();

        // Level bounds
        if (this.x < 0) { this.x = 0; this.vx = 0; }
        if (levelData && this.x + this.width > levelData.width * TILE_SIZE) {
            this.x = levelData.width * TILE_SIZE - this.width;
            this.vx = 0;
        }
        if (this.y < 0) { this.y = 0; this.vy = 0; }

        // Fall out of level
        if (levelData && this.y > levelData.height * TILE_SIZE + 96) {
            this.pop();
        }
    }

    _resolveX() {
        const c1 = Math.floor(this.x / TILE_SIZE);
        const c2 = Math.floor((this.x + this.width - 0.01) / TILE_SIZE);
        const r1 = Math.floor(this.y / TILE_SIZE);
        const r2 = Math.floor((this.y + this.height - 0.01) / TILE_SIZE);

        for (let r = r1; r <= r2; r++) {
            for (let c = c1; c <= c2; c++) {
                if (!isSolid(c, r)) continue;
                if (this.vx > 0) {
                    this.wallSide = 1;
                    this.x = c * TILE_SIZE - this.width;
                } else if (this.vx < 0) {
                    this.wallSide = -1;
                    this.x = (c + 1) * TILE_SIZE;
                }
                this.vx = 0;
            }
        }
    }

    _resolveY() {
        this.grounded = false;
        const c1 = Math.floor(this.x / TILE_SIZE);
        const c2 = Math.floor((this.x + this.width - 0.01) / TILE_SIZE);
        const r1 = Math.floor(this.y / TILE_SIZE);
        const r2 = Math.floor((this.y + this.height - 0.01) / TILE_SIZE);

        // Mushrooms first, so rock beside one cannot swallow the launch.
        if (this.vy > 0 && !keys[this.controls.down] && this.y - this.vy + this.height <= r2 * TILE_SIZE + 2) {
            for (let c = c1; c <= c2; c++) {
                if (getTile(c, r2) === TILE.BOUNCE && this.standsMostlyOn(r2)) { this.bounce(r2); return; }
            }
        }

        for (let r = r1; r <= r2; r++) {
            for (let c = c1; c <= c2; c++) {
                const tile = getTile(c, r);

                if (tile === TILE.SOLID || tile === TILE.BOUNCE) {
                    if (this.vy > 0) {
                        // Landing: squash effect
                        if (this.vy > 3) {
                            this.body.impact(this.vy);
                            spawnLandParticles(this.centerX, r * TILE_SIZE, this.colorBase);
                        }
                        this.y = r * TILE_SIZE - this.height;
                        this.vy = 0;
                        this.grounded = true;
                    } else if (this.vy < 0) {
                        this.body.impact(this.vy * 0.5);
                        this.y = (r + 1) * TILE_SIZE;
                        this.vy = 0;
                    }
                } else if (tile === TILE.PLATFORM || (tile === TILE.CRUMBLE && !crumbles.isGone(c, r))) {
                    if (this.vy > 0) {
                        const prevBottom = (this.y - this.vy) + this.height;
                        const tileTop = r * TILE_SIZE;
                        if (prevBottom <= tileTop + 2) {
                            if (this.vy > 3) this.body.impact(this.vy);
                            this.y = tileTop - this.height;
                            this.vy = 0;
                            this.grounded = true;
                            crumbles.stepOn(c, r, c1, c2, getTile);
                        }
                    }
                }
            }
        }
    }

    // A slime half on a mushroom and half on rock follows its middle.
    standsMostlyOn(row) {
        return getTile(Math.floor(this.centerX / TILE_SIZE), row) === TILE.BOUNCE ||
            !isSolid(Math.floor(this.centerX / TILE_SIZE), row);
    }

    bounce(row) {
        this.y = row * TILE_SIZE - this.height;
        this.vy = BOUNCE_FORCE;
        this.bouncing = true;
        this.coyoteTime = this.jumpBuffer = 0;
        this.body.impact(12);
        spawnLandParticles(this.centerX, this.bottom, '#ffd36b');
    }

    // ── Hazard Check ─────────────────────────────────────────

    checkHazards() {
        if (!this.alive) return;
        const margin = 4;
        const c1 = Math.floor((this.x + margin) / TILE_SIZE);
        const c2 = Math.floor((this.x + this.width - margin - 0.01) / TILE_SIZE);
        const r1 = Math.floor((this.y + margin) / TILE_SIZE);
        const r2 = Math.floor((this.y + this.height - margin - 0.01) / TILE_SIZE);

        for (let r = r1; r <= r2; r++) {
            for (let c = c1; c <= c2; c++) {
                const t = getTile(c, r);
                if (t === TILE.SPIKE_UP || t === TILE.SPIKE_DOWN || t === TILE.TOXIC) {
                    this.pop();
                    return;
                }
            }
        }
    }

    // ── Death ────────────────────────────────────────────────

    pop() {
        if (!this.alive) return;
        this.alive = false;
        deaths++;
        spawnDeathParticles(this.centerX, this.centerY, this.colorBase);
        screenShake = 18;
    }

    respawn(px, py) {
        this.x = px;
        this.y = py;
        this.vx = 0;
        this.vy = 0;
        this.alive = true;
        this.shrunk = false;
        this.width = SLIME_W;
        this.height = SLIME_H;
        this.grounded = false;
        this.jumpHeld = Boolean(keys[this.controls.up]);
        this.jumpPressed = false;
        this.jumpBuffer = this.coyoteTime = this.wallJumpTime = this.wallSide = 0;
        this.gripping = this.bouncing = false;
        this.ride = null;
        this.body = new SlimeBody(this.width, this.height);
        spawnReviveParticles(this.centerX, this.centerY);
    }

    // ── Animation ────────────────────────────────────────────

    animate() {
        this.body.step({ width: this.width, height: this.height, vx: this.vx, vy: this.vy,
            grounded: this.grounded, wall: this.gripping ? this.wallSide : 0, time: frameCount,
            reducedMotion: reducedMotion.matches }, point => this.projectBodyPoint(point));
        // Blinking
        this.blinkTimer--;
        if (this.blinkTimer <= 0) {
            this.isBlinking = true;
            this.blinkDuration = 7;
            this.blinkTimer = 120 + Math.random() * 200;
        }
        if (this.isBlinking) {
            this.blinkDuration--;
            if (this.blinkDuration <= 0) this.isBlinking = false;
        }

        // Trail particles
        if ((Math.abs(this.vx) > 1.2 || Math.abs(this.vy) > 2) && frameCount % 3 === 0) {
            spawnTrailParticle(this.centerX, this.bottom - 2, this.colorBase);
        }
    }

    projectBodyPoint(point) {
        // Trace from inside the clear collider to each outline point. Contact
        // flattens only that part of the skin, including under a low ceiling.
        const originY = -this.height / 2;
        const count = Math.max(1, Math.ceil(Math.hypot(point.x, point.y - originY) / 2));
        const blocked = p => isSolid(Math.floor((this.centerX + p.x) / TILE_SIZE), Math.floor((this.bottom + p.y) / TILE_SIZE));
        let previous = { x: 0, y: originY };
        for (let i = 1; i <= count; i++) {
            const t = i / count;
            const next = { x: point.x * t, y: originY + (point.y - originY) * t };
            if (blocked(next)) {
                // Refine the contact so the skin touches the surface instead
                // of hovering up to one ray-march step away from it.
                let inside = next;
                for (let j = 0; j < 5; j++) {
                    const middle = { x: (previous.x + inside.x) / 2, y: (previous.y + inside.y) / 2 };
                    if (blocked(middle)) inside = middle;
                    else previous = middle;
                }
                return previous;
            }
            previous = next;
        }
        return point;
    }

    // ── Draw ─────────────────────────────────────────────────

    draw() {
        if (!this.alive) return;

        ctx.save();
        ctx.translate(this.centerX - camera.x, this.bottom - camera.y);
        // A small contact shadow gives the soft body weight on the floor.
        if (this.grounded) {
            ctx.fillStyle = this.colorGlow;
            ctx.beginPath();
            ctx.ellipse(0, 0, this.width * 0.58, 4, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        this.drawBody(ctx);
        ctx.restore();
    }

    drawBody(ctx) {
        const pts = this.body.points;
        const left = Math.min(...pts.map(p => p.x)), right = Math.max(...pts.map(p => p.x));
        const top = Math.min(...pts.map(p => p.y)), bottom = Math.max(...pts.map(p => p.y));
        const cx = (left + right) / 2, cy = (top + bottom) / 2;
        const rx = Math.max(1, (right - left) / 2), ry = Math.max(1, (bottom - top) / 2);
        this.body.trace(ctx);
        // Gradient fill
        const grad = ctx.createRadialGradient(
            cx - rx * 0.2, cy - ry * 0.3, 2,
            cx, cy + ry * 0.15, Math.max(rx, ry) * 1.15
        );
        grad.addColorStop(0, this.colorLight);
        grad.addColorStop(0.55, this.colorBase);
        grad.addColorStop(1, this.colorDark);
        ctx.fillStyle = grad;
        ctx.fill();

        // Keep the rim inside the body so it does not bleed through a wall.
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = this.colorLight;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(cx - rx * 0.23, cy - ry * 0.42, rx * 0.34, ry * 0.16, -0.3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx + rx * 0.49, cy + ry * 0.25, rx * 0.09, ry * 0.11, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fill();
        this.drawEyes(ctx, cx, top + (bottom - top) * 0.46, rx, ry);
        ctx.restore();
    }

    drawEyes(ctx, cx, cy, rx, ry) {
        const eyeW = Math.min(5.2, rx * 0.26);
        const eyeH = Math.min(7.2, ry * 0.42);
        const blink = this.isBlinking ? 0.1 : 1;
        const faceX = cx + this.body.faceX;
        for (const side of [-1, 1]) {
            const ex = faceX + side * rx * 0.38;
            ctx.beginPath();
            ctx.ellipse(ex, cy, eyeW, eyeH * blink, this.gripping ? this.wallSide * 0.12 : 0, 0, Math.PI * 2);
            ctx.fillStyle = '#fff7ff';
            ctx.fill();
            if (!this.isBlinking) {
                const px = ex + this.facing * eyeW * 0.22;
                const py = cy + Math.max(-1.5, Math.min(1.5, this.vy * 0.16));
                ctx.beginPath();
                ctx.ellipse(px, py, eyeW * 0.5, eyeH * 0.65, 0, 0, Math.PI * 2);
                ctx.fillStyle = '#27173c';
                ctx.fill();
                ctx.beginPath();
                ctx.arc(px - 0.7, py - 1.2, Math.min(1.3, eyeW * 0.22), 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
            }
        }
        // The mouth and eyes follow the same lagging center of mass.
        ctx.beginPath();
        ctx.arc(faceX, cy + eyeH * 0.85, Math.min(2.3, ry * 0.15), 0.1, Math.PI - 0.1);
        ctx.strokeStyle = this.colorDark;
        ctx.lineWidth = 1.2;
        ctx.stroke();
    }
}

// ═══════════════════════════════════════════════════════════════
// PARTICLE SYSTEM
// ═══════════════════════════════════════════════════════════════

function addParticle(x, y, vx, vy, radius, color, life, decay, grav) {
    particles.push({ x, y, vx, vy, r: radius, color, life, decay, gravity: grav || 0 });
}

function spawnDeathParticles(x, y, color) {
    for (let i = 0; i < 28; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 5.5;
        addParticle(
            x, y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed - 3,
            2.5 + Math.random() * 5,
            color, 1,
            0.01 + Math.random() * 0.015,
            0.18
        );
    }
}

function spawnTrailParticle(x, y, color) {
    addParticle(
        x + (Math.random() - 0.5) * 12, y,
        (Math.random() - 0.5) * 0.4,
        -Math.random() * 0.6,
        1.5 + Math.random() * 2,
        color, 0.6,
        0.02, 0
    );
}

function spawnLandParticles(x, y, color) {
    for (let i = 0; i < 6; i++) {
        const dir = (Math.random() - 0.5) * 2;
        addParticle(
            x + dir * 12, y,
            dir * 2, -0.5 - Math.random() * 1.5,
            1.5 + Math.random() * 2.5,
            color, 0.7,
            0.02, 0.08
        );
    }
}

function spawnReviveParticles(x, y, color = '#ff4444') {
    for (let i = 0; i < 22; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 4;
        addParticle(
            x, y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed - 2,
            2 + Math.random() * 3.5,
            color, 1,
            0.012, 0.06
        );
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.life -= p.decay;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

function drawParticles() {
    for (const p of particles) {
        const sx = p.x - camera.x;
        const sy = p.y - camera.y;
        if (sx < -20 || sx > CANVAS_W + 20 || sy < -20 || sy > CANVAS_H + 20) continue;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.5, p.r * p.life), 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

// ═══════════════════════════════════════════════════════════════
// RENDERING — BACKGROUND
// ═══════════════════════════════════════════════════════════════

function drawBackground() {
    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    grad.addColorStop(0, theme.sky[0]);
    grad.addColorStop(0.4, theme.sky[1]);
    grad.addColorStop(1, theme.sky[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Distant stars / particles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let i = 0; i < 35; i++) {
        const sx = ((i * 97 + 13) % 800) / 800 * CANVAS_W;
        const sy = ((i * 61 + 7) % 392) / 560 * CANVAS_H;
        const pulse = Math.sin(frameCount * 0.015 + i * 0.8) * 0.4 + 0.6;
        ctx.globalAlpha = 0.02 + pulse * 0.06;
        ctx.beginPath();
        ctx.arc(sx, sy, 0.5 + (i % 3) * 0.4, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Parallax cave layer 1 (distant)
    // Faint, so distant rock is never mistaken for thorns.
    drawParallaxLayer(0.06, 'rgba(0, 0, 0, 0.13)', 180, 90);

    // Parallax cave layer 2 (mid)
    drawParallaxLayer(0.15, 'rgba(0, 0, 0, 0.09)', 260, 55);
}

function drawParallaxLayer(factor, color, spacing, baseH) {
    const offset = camera.x * factor;
    ctx.fillStyle = color;

    for (let i = -1; i * spacing < CANVAS_W + spacing; i++) {
        const bx = i * spacing - (offset % spacing);
        const h = baseH + Math.sin(i * 2.1 + 0.7) * baseH * 0.5;

        // Stalagmite from bottom
        ctx.beginPath();
        ctx.moveTo(bx, CANVAS_H);
        ctx.lineTo(bx + spacing * 0.15, CANVAS_H - h);
        ctx.lineTo(bx + spacing * 0.3, CANVAS_H);
        ctx.closePath();
        ctx.fill();

        // Stalactite from top
        const th = h * 0.4 + Math.sin(i * 3.2) * 15;
        ctx.beginPath();
        ctx.moveTo(bx + spacing * 0.5, 0);
        ctx.lineTo(bx + spacing * 0.55, th);
        ctx.lineTo(bx + spacing * 0.6, 0);
        ctx.closePath();
        ctx.fill();
    }
}

// ═══════════════════════════════════════════════════════════════
// RENDERING — TILES
// ═══════════════════════════════════════════════════════════════

function drawTiles() {
    const startCol = Math.floor(camera.x / TILE_SIZE) - 1;
    const endCol = Math.ceil((camera.x + CANVAS_W) / TILE_SIZE) + 1;
    // Past the map's top and sides, solid rock continues; everything else is sky.
    const startRow = Math.floor(camera.y / TILE_SIZE) - 1;
    const endRow = Math.min(tileMap.length - 1, Math.ceil((camera.y + CANVAS_H) / TILE_SIZE) + 1);

    for (let r = startRow; r <= endRow; r++) {
        for (let c = startCol; c <= endCol; c++) {
            const tile = tileForDrawing(c, r);
            if (tile === TILE.AIR) continue;
            drawTile(c, r, tile);
        }
    }
}

function tileForDrawing(c, r) {
    const col = Math.max(0, Math.min(c, tileMap[0].length - 1));
    if (r >= 0 && col === c) return getTile(c, r);
    return isSolid(col, Math.max(0, r)) ? TILE.SOLID : TILE.AIR;
}

function drawTile(c, r, type) {
    const x = c * TILE_SIZE - camera.x;
    const y = r * TILE_SIZE - camera.y;

    switch (type) {
        case TILE.SOLID: {
            const isTop = tileForDrawing(c, r - 1) !== TILE.SOLID;
            const isLeft = tileForDrawing(c - 1, r) !== TILE.SOLID;
            const isRight = tileForDrawing(c + 1, r) !== TILE.SOLID;

            // Base
            // A slight overlap hides hairline seams when the view is scaled.
            ctx.fillStyle = isTop ? theme.rockTop : theme.rock;
            ctx.fillRect(x, y, TILE_SIZE + (isRight ? 0 : 0.6), TILE_SIZE);

            // Edges
            ctx.fillStyle = isTop ? theme.edgeTop : theme.edge;
            ctx.fillRect(x, y, TILE_SIZE, 2);
            if (isLeft) ctx.fillRect(x, y, 2, TILE_SIZE);

            ctx.fillStyle = theme.seam;
            ctx.fillRect(x, y + TILE_SIZE - 1, TILE_SIZE, 1);
            if (isRight) ctx.fillRect(x + TILE_SIZE - 1, y, 1, TILE_SIZE);

            // Surface moss / grass
            if (isTop) {
                ctx.fillStyle = theme.moss;
                ctx.fillRect(x, y, TILE_SIZE, 3);
                ctx.fillStyle = theme.mossLight;
                const seed = c * 7 + r * 13;
                if (seed % 5 < 2) ctx.fillRect(x + (seed % 7) * 4, y, 6, 2);
                if (seed % 3 < 1) ctx.fillRect(x + ((seed + 3) % 8) * 4, y + 1, 4, 2);
            }

            // Inner detail
            const detailSeed = c * 31 + r * 17;
            ctx.fillStyle = 'rgba(255,255,255,0.02)';
            if (detailSeed % 7 < 2) {
                ctx.fillRect(x + (detailSeed % 20) + 4, y + (detailSeed % 12) + 6, 3, 2);
            }
            break;
        }

        case TILE.SPIKE_UP: {
            // Metallic spike triangle
            ctx.beginPath();
            ctx.moveTo(x + TILE_SIZE / 2, y + 2);
            ctx.lineTo(x + 3, y + TILE_SIZE);
            ctx.lineTo(x + TILE_SIZE - 3, y + TILE_SIZE);
            ctx.closePath();

            const sGrad = ctx.createLinearGradient(x, y, x + TILE_SIZE, y + TILE_SIZE);
            sGrad.addColorStop(0, '#c0c0d8');
            sGrad.addColorStop(0.5, '#888898');
            sGrad.addColorStop(1, '#555568');
            ctx.fillStyle = sGrad;
            ctx.fill();

            // Highlight edge
            ctx.beginPath();
            ctx.moveTo(x + TILE_SIZE / 2, y + 2);
            ctx.lineTo(x + 3, y + TILE_SIZE);
            ctx.strokeStyle = 'rgba(255,255,255,0.3)';
            ctx.lineWidth = 1;
            ctx.stroke();

            // Tip glow
            ctx.beginPath();
            ctx.arc(x + TILE_SIZE / 2, y + 5, 3, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 100, 100, 0.25)';
            ctx.fill();
            break;
        }

        case TILE.TOXIC: {
            // Liquid body
            ctx.fillStyle = '#003916';
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

            // Animated surface
            ctx.beginPath();
            ctx.moveTo(x, y + 6);
            for (let px = 0; px <= TILE_SIZE; px += 2) {
                const wave = Math.sin(frameCount * 0.05 + (c * TILE_SIZE + px) * 0.08) * 3;
                ctx.lineTo(x + px, y + 3 + wave);
            }
            ctx.lineTo(x + TILE_SIZE, y);
            ctx.lineTo(x, y);
            ctx.closePath();
            ctx.fillStyle = '#00cc44';
            ctx.fill();

            // Body glow
            const tGrad = ctx.createLinearGradient(x, y, x, y + TILE_SIZE);
            tGrad.addColorStop(0, 'rgba(0, 200, 80, 0.25)');
            tGrad.addColorStop(1, 'rgba(0, 40, 15, 0.4)');
            ctx.fillStyle = tGrad;
            ctx.fillRect(x, y + 6, TILE_SIZE, TILE_SIZE - 6);

            // Glow above surface
            ctx.fillStyle = 'rgba(0, 255, 80, 0.04)';
            ctx.fillRect(x, y - 12, TILE_SIZE, 15);

            // Occasional bubble
            if ((frameCount + c * 13) % 50 < 4) {
                const bx = x + TILE_SIZE / 2 + Math.sin(frameCount * 0.1 + c) * 8;
                const by = y + Math.sin(frameCount * 0.15) * 4;
                ctx.beginPath();
                ctx.arc(bx, by, 1.5 + Math.sin(frameCount * 0.2) * 0.5, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(100, 255, 150, 0.45)';
                ctx.fill();
            }
            break;
        }

        case TILE.BOUNCE: {
            // A springy mushroom cap, continuous across neighbouring tiles.
            const first = getTile(c - 1, r) !== TILE.BOUNCE, last = getTile(c + 1, r) !== TILE.BOUNCE;
            ctx.fillStyle = '#d8c7a6';
            ctx.fillRect(x + (first ? 9 : 0), y + 12, TILE_SIZE - (first ? 9 : 0) - (last ? 9 : 0), TILE_SIZE - 12);
            const dip = Math.sin(frameCount * 0.06 + c) * 0.8;
            ctx.fillStyle = '#e8503f';
            ctx.beginPath();
            ctx.moveTo(x, y + 16);
            if (first) ctx.quadraticCurveTo(x, y + dip, x + 14, y + dip); else ctx.lineTo(x, y + dip);
            ctx.lineTo(x + (last ? TILE_SIZE - 14 : TILE_SIZE), y + dip);
            if (last) ctx.quadraticCurveTo(x + TILE_SIZE, y + dip, x + TILE_SIZE, y + 16); else ctx.lineTo(x + TILE_SIZE, y + 16);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#ffe9c9';
            ctx.beginPath();
            ctx.ellipse(x + 11, y + 6, 4, 3, 0, 0, Math.PI * 2);
            ctx.ellipse(x + 23, y + 10, 3, 2.2, 0, 0, Math.PI * 2);
            ctx.fill();
            break;
        }

        case TILE.CRUMBLE: {
            const { gone, shake } = crumbles.look(c, r);
            if (gone) {
                // A faint outline shows where it will grow back.
                ctx.strokeStyle = 'rgba(150, 230, 255, 0.2)';
                ctx.lineWidth = 1;
                ctx.strokeRect(x + 2, y + 1, TILE_SIZE - 4, 10);
                break;
            }
            const jx = shake ? Math.sin(frameCount * 1.7 + c) * 1.8 : 0;
            ctx.fillStyle = shake ? '#e6fbff' : '#8fdcf2';
            ctx.beginPath();
            ctx.moveTo(x + jx, y);
            ctx.lineTo(x + TILE_SIZE + jx, y);
            ctx.lineTo(x + 25 + jx, y + 11);
            ctx.lineTo(x + 17 + jx, y + 8);
            ctx.lineTo(x + 9 + jx, y + 14);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#2f7f9c';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(x + 8 + jx, y); ctx.lineTo(x + 13 + jx, y + 5); ctx.lineTo(x + 10 + jx, y + 11);
            ctx.moveTo(x + 24 + jx, y); ctx.lineTo(x + 20 + jx, y + 6);
            ctx.stroke();
            break;
        }

        case TILE.PLATFORM: {
            // Semi-transparent platform
            ctx.fillStyle = 'rgba(120, 140, 200, 0.55)';
            ctx.fillRect(x, y, TILE_SIZE, 6);
            ctx.fillStyle = 'rgba(160, 180, 240, 0.75)';
            ctx.fillRect(x, y, TILE_SIZE, 3);

            // Edge glow
            ctx.fillStyle = 'rgba(180, 200, 255, 0.15)';
            ctx.fillRect(x, y + 6, TILE_SIZE, 2);

            // Dashed underline hint
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(120, 140, 200, 0.25)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x, y + 7);
            ctx.lineTo(x + TILE_SIZE, y + 7);
            ctx.stroke();
            ctx.setLineDash([]);
            break;
        }
    }
}

// ═══════════════════════════════════════════════════════════════
// RENDERING — MOVING PLATFORMS AND FLAGS
// ═══════════════════════════════════════════════════════════════

function drawMovers() {
    for (const m of movers) {
        const x = m.x - camera.x, y = m.y - camera.y;
        if (x > CANVAS_W + 20 || x + m.width < -20) continue;
        // The dotted track shows where it goes.
        ctx.strokeStyle = 'rgba(255, 220, 130, 0.28)';
        ctx.lineWidth = 2;
        ctx.setLineDash([2, 8]);
        ctx.beginPath();
        ctx.moveTo(m.baseX + m.width / 2 - camera.x, m.baseY + 7 - camera.y);
        ctx.lineTo(m.baseX + m.rangeX + m.width / 2 - camera.x, m.baseY + m.rangeY + 7 - camera.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#6b5a35';
        roundRect(ctx, x, y, m.width, 14, 5);
        ctx.fill();
        ctx.fillStyle = '#e9b949';
        roundRect(ctx, x, y, m.width, 7, 3);
        ctx.fill();
        ctx.fillStyle = '#3d3220';
        for (const bx of [8, m.width - 8]) {
            ctx.beginPath(); ctx.arc(x + bx, y + 9, 2, 0, Math.PI * 2); ctx.fill();
        }
    }
}

function drawFlags() {
    if (!levelData) return;

    // Checkpoints: red until touched, then gold
    levelData.revivalFlags.forEach((rf, i) => {
        drawFlag(rf.col * TILE_SIZE, rf.row * TILE_SIZE, i <= checkpoint ? '#ffb52e' : '#c23a4a', false);
    });

    // End flag (green)
    drawFlag(levelData.endFlag.col * TILE_SIZE, levelData.endFlag.row * TILE_SIZE, '#33cc33', true);
}

function drawFlag(pixelX, pixelY, color, isEnd) {
    const x = pixelX - camera.x + 12;
    const y = pixelY - camera.y;

    // Pole shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(x + 2, y - 46, 5, 48);

    // Pole
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(x, y - 48, 4, 50);

    // Pole top ball
    ctx.beginPath();
    ctx.arc(x + 2, y - 49, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd700';
    ctx.fill();

    // Flag cloth (animated wave)
    const wave1 = Math.sin(frameCount * 0.07) * 4;
    const wave2 = Math.sin(frameCount * 0.07 + 1.2) * 3;

    ctx.beginPath();
    ctx.moveTo(x + 4, y - 48);
    ctx.quadraticCurveTo(x + 16 + wave1, y - 46, x + 28 + wave2, y - 42);
    ctx.lineTo(x + 26 + wave1 * 0.7, y - 32);
    ctx.quadraticCurveTo(x + 14 + wave2 * 0.5, y - 34, x + 4, y - 32);
    ctx.closePath();

    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Flag detail
    if (isEnd) {
        // Checkered pattern
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 10 + wave1 * 0.3, y - 46, 4, 4);
        ctx.fillRect(x + 18 + wave2 * 0.5, y - 42, 4, 4);
        ctx.fillRect(x + 10 + wave1 * 0.3, y - 38, 4, 4);

        // Glow effect for end flag
        ctx.save();
        ctx.shadowColor = '#33ff33';
        ctx.shadowBlur = 12 + Math.sin(frameCount * 0.06) * 5;
        ctx.beginPath();
        ctx.arc(x + 16, y - 40, 6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(50, 255, 50, 0.08)';
        ctx.fill();
        ctx.restore();
    } else {
        // White cross for revival
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 11 + wave1 * 0.4, y - 44, 8, 2);
        ctx.fillRect(x + 14 + wave1 * 0.4, y - 47, 2, 8);
    }
}

// ═══════════════════════════════════════════════════════════════
// RENDERING — TUTORIAL HINTS
// ═══════════════════════════════════════════════════════════════

function drawHints() {
    if (!levelData || !levelData.hints) return;

    for (const hint of levelData.hints) {
        const text = hint.text;
        const hintPixelX = hint.col * TILE_SIZE + TILE_SIZE / 2;
        const hintPixelY = (hint.row ?? 11) * TILE_SIZE;

        // Proximity check
        let nearestDist = Infinity;
        for (const p of players) {
            if (!p.alive) continue;
            const dist = Math.abs(p.centerX - hintPixelX);
            nearestDist = Math.min(nearestDist, dist);
        }

        const maxDist = 180;
        if (nearestDist > maxDist) continue;

        const alpha = Math.pow(1 - nearestDist / maxDist, 1.5);
        ctx.save();
        ctx.font = `${12 * uiScale}px Orbitron, sans-serif`;
        const tw = ctx.measureText(text).width + 20 * uiScale;
        const half = tw / 2 + 6;
        // Keep the whole hint on screen when the view is narrow.
        const sx = Math.max(half, Math.min(hintPixelX - camera.x, CANVAS_W - half));
        const boxH = 26 * uiScale;
        let sy = hintPixelY - camera.y;
        for (const player of players) {
            if (player.alive && Math.abs(player.centerX - hintPixelX) < 110 &&
                player.y - camera.y < sy + 18 && player.bottom - camera.y > sy - 18) {
                sy = player.y - camera.y - 28;
            }
        }
        const bob = Math.sin(frameCount * 0.04 + hint.col) * 4;

        ctx.globalAlpha = alpha * 0.9;

        // Background pill
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        roundRect(ctx, sx - tw / 2, sy - boxH / 2 + bob, tw, boxH, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 0, 255, 0.25)';
        ctx.lineWidth = 1;
        roundRect(ctx, sx - tw / 2, sy - boxH / 2 + bob, tw, boxH, 8);
        ctx.stroke();

        // Text
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, sx, sy + bob);

        ctx.restore();
    }
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
}

// ═══════════════════════════════════════════════════════════════
// RENDERING — HUD
// ═══════════════════════════════════════════════════════════════

function drawHUD() {
    ctx.save();
    ctx.scale(uiScale, uiScale);

    // Level name
    ctx.font = '13px Orbitron, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`Level ${levelData.id}: ${levelData.name}`, 12, 10);

    if (deaths > 0) {
        ctx.font = '11px Orbitron, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillText(`Pops: ${deaths}`, 12, 29);
    }
    if (toast.time > 0) {
        ctx.font = '16px Orbitron, sans-serif';
        ctx.globalAlpha = Math.min(1, toast.time / 25);
        ctx.fillStyle = '#ffd77a';
        ctx.textAlign = 'center';
        ctx.fillText(toast.text, CANVAS_W / uiScale / 2, 62);
        ctx.globalAlpha = 1;
    }

    // Player indicators
    // Leave the corner free for the pause button.
    const indicatorStartX = CANVAS_W / uiScale - 78 - (playerCount - 1) * 40;
    for (let i = 0; i < playerCount; i++) {
        const p = players[i];
        const ix = indicatorStartX + i * 40;
        const iy = 16;

        // Mini slime blob
        ctx.beginPath();
        ctx.ellipse(ix, iy, 10, 8, 0, 0, Math.PI * 2);
        ctx.fillStyle = p.alive ? p.colorBase : 'rgba(80, 80, 80, 0.4)';
        ctx.fill();

        if (!p.alive) {
            ctx.strokeStyle = '#ff4444';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(ix - 5, iy - 5);
            ctx.lineTo(ix + 5, iy + 5);
            ctx.moveTo(ix + 5, iy - 5);
            ctx.lineTo(ix - 5, iy + 5);
            ctx.stroke();
        }

        // Label
        ctx.font = '9px Orbitron, sans-serif';
        ctx.fillStyle = p.alive ? '#ccc' : '#555';
        ctx.textAlign = 'center';
        ctx.fillText(`P${i + 1}`, ix, iy + 14);
    }

    ctx.restore();
}

// ═══════════════════════════════════════════════════════════════
// TOXIC BUBBLE SPAWNER
// ═══════════════════════════════════════════════════════════════

function spawnToxicBubbles() {
    if (frameCount % 25 !== 0) return;
    const startCol = Math.max(0, Math.floor(camera.x / TILE_SIZE));
    const endCol = Math.min(tileMap[0].length, Math.ceil((camera.x + CANVAS_W) / TILE_SIZE));

    for (let c = startCol; c < endCol; c++) {
        for (let r = 0; r < tileMap.length; r++) {
            if (tileMap[r][c] === TILE.TOXIC && Math.random() < 0.12) {
                addParticle(
                    c * TILE_SIZE + Math.random() * TILE_SIZE,
                    r * TILE_SIZE,
                    0, -0.3 - Math.random() * 0.4,
                    1 + Math.random() * 2,
                    'rgba(80, 255, 120, 0.4)',
                    0.8, 0.012, 0
                );
            }
        }
    }
}

// ═══════════════════════════════════════════════════════════════
// CAMERA
// ═══════════════════════════════════════════════════════════════

function cameraTarget(centerX, centerY) {
    return {
        x: clampAxis(centerX - CANVAS_W / 2, levelData.width * TILE_SIZE, CANVAS_W),
        y: clampAxis(centerY - CANVAS_H / 2, levelData.height * TILE_SIZE, CANVAS_H, true)
    };
}

function snapCamera() {
    const alive = players.find(p => p.alive) || players[0];
    if (levelData && alive) camera = cameraTarget(alive.centerX, alive.centerY);
}

function updateCamera() {
    const alivePlayers = players.filter(p => p.alive);
    if (alivePlayers.length === 0) return;

    const first = alivePlayers[0], last = alivePlayers[alivePlayers.length - 1];
    // A narrow screen looks ahead of a lone slime so hazards appear in time.
    const lookAhead = alivePlayers.length === 1 && CANVAS_W < 600 ? first.facing * 70 : 0;
    // On a sideways phone the buttons cover the bottom corners, so aim lower.
    const lookDown = CANVAS_H < 500 ? 56 : 0;
    const target = cameraTarget((first.centerX + last.centerX) / 2 + lookAhead, (first.centerY + last.centerY) / 2 + lookDown);

    camera.x += (target.x - camera.x) * 0.08;
    camera.y += (target.y - camera.y) * 0.08;
}

// ═══════════════════════════════════════════════════════════════
// GAME LOGIC
// ═══════════════════════════════════════════════════════════════

function checkWinCondition() {
    if (!levelData) return;
    const flagX = levelData.endFlag.col * TILE_SIZE;
    const flagY = levelData.endFlag.row * TILE_SIZE;

    for (const p of players) {
        if (!p.alive) continue;
        const dx = Math.abs(p.centerX - flagX - 16);
        const dy = Math.abs(p.bottom - flagY);
        if (dx < 28 && dy < 36) {
            levelComplete();
            return;
        }
    }
}

// Touching a flag saves it as the place to return to. With two players it
// also brings back a popped partner.
function checkRevivalFlags() {
    if (!levelData) return;
    levelData.revivalFlags.forEach((rf, i) => {
        const flagX = rf.col * TILE_SIZE, flagY = rf.row * TILE_SIZE;
        const touching = players.find(p => p.alive &&
            Math.abs(p.centerX - flagX - 16) < 28 && Math.abs(p.bottom - flagY) < 36);
        if (!touching) return;
        if (i > checkpoint) {
            checkpoint = i;
            toast = { text: 'Checkpoint!', time: 80 };
            spawnReviveParticles(flagX + 16, flagY - 30, '#ffd36b');
        }
        const popped = players.find(p => !p.alive);
        if (popped && playerCount > 1) popped.respawn(flagX, flagY - SLIME_H);
    });
}

// When nobody is left, return to the last flag straight away.
function checkRetry() {
    if (players.some(p => p.alive)) { retryTimer = 0; return; }
    if (++retryTimer < 34) return;
    retryTimer = 0;
    placePlayers();
}

function placePlayers() {
    const flag = levelData.revivalFlags[checkpoint];
    crumbles.reset();
    players.forEach((player, i) => {
        const spot = flag || (i === 0 ? levelData.spawnP1 : levelData.spawnP2);
        player.respawn(spot.col * TILE_SIZE - 2, spot.row * TILE_SIZE - SLIME_H);
        player.facing = 1;
    });
    snapCamera();
}

function levelComplete() {
    const nextLevel = Math.min(currentLevelIndex + 2, levels.length);
    if (nextLevel > unlockedLevel) {
        unlockedLevel = nextLevel;
        try { localStorage.setItem('slimetales_unlocked', String(unlockedLevel)); } catch { /* not saved */ }
    }
    setState('LEVEL_COMPLETE');
}

// ═══════════════════════════════════════════════════════════════
// GAME LOOP
// ═══════════════════════════════════════════════════════════════

function update() {
    frameCount++;

    // Screen shake
    if (screenShake > 0) {
        screenShake--;
        shakeX = (Math.random() - 0.5) * screenShake * 0.8;
        shakeY = (Math.random() - 0.5) * screenShake * 0.8;
    } else {
        shakeX = 0;
        shakeY = 0;
    }

    // The world moves first, then the players react to it.
    levelTime++;
    if (toast.time > 0) toast.time--;
    for (const m of movers) m.step(levelTime);
    crumbles.step();
    for (const p of players) p.update();

    // Particles
    updateParticles();
    spawnToxicBubbles();

    // Camera
    updateCamera();

    // Game checks
    checkWinCondition();
    checkRevivalFlags();
    checkRetry();
}

function render() {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.save();
    ctx.translate(Math.round(shakeX), Math.round(shakeY));

    drawBackground();
    drawTiles();
    drawMovers();
    drawFlags();
    drawParticles();
    for (const p of players) p.draw();
    drawHints();
    drawHUD();

    ctx.restore();
}

function gameLoop(timestamp) {
    physicsClock.advance(timestamp, () => {
        if (state === 'PLAYING') update();
        else frameCount++;
    });
    if (state === 'PLAYING' || state === 'PAUSED') {
        render();
    } else {
        // Animate background behind overlays
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        drawBackground();

        // Animate a demo slime on the menu
        if (state === 'MENU') {
            drawMenuSlime();
        }
    }
    requestAnimationFrame(gameLoop);
}

// ── Demo slime for menu screen ──────────────────────────────

function drawMenuSlime() {
    const cx = CANVAS_W / 2;
    const cy = CANVAS_H / 2 + 30;
    const rx = 55;
    const ry = 45;
    const N = 10;
    const pts = [];

    for (let i = 0; i < N; i++) {
        const angle = (i / N) * Math.PI * 2 - Math.PI / 2;
        let rad = 1;
        if (Math.sin(angle) > 0.2) rad -= (Math.sin(angle) - 0.2) * 0.1;
        rad += Math.sin(frameCount * 0.06 + i * 1.2) * 0.05;
        pts.push({
            x: cx + Math.cos(angle) * rx * rad,
            y: cy + Math.sin(angle) * ry * rad
        });
    }

    ctx.save();
    ctx.globalAlpha = 0.12;

    ctx.beginPath();
    const last = pts[N - 1];
    ctx.moveTo((last.x + pts[0].x) / 2, (last.y + pts[0].y) / 2);
    for (let i = 0; i < N; i++) {
        const next = pts[(i + 1) % N];
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + next.x) / 2, (pts[i].y + next.y) / 2);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(cx - 10, cy - 15, 3, cx, cy, 60);
    grad.addColorStop(0, '#ff88ff');
    grad.addColorStop(0.6, '#ff00ff');
    grad.addColorStop(1, '#880088');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.shadowColor = 'rgba(255,0,255,0.4)';
    ctx.shadowBlur = 25;
    ctx.strokeStyle = '#ff00ff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
}

// ═══════════════════════════════════════════════════════════════
// STATE MANAGEMENT
// ═══════════════════════════════════════════════════════════════

function setState(newState) {
    state = newState;
    clearInput();

    // Hide all overlays
    menuOverlay.classList.add('hidden');
    levelSelectOverlay.classList.add('hidden');
    levelCompleteOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    pauseButton.classList.add('hidden');
    if (pauseHint) pauseHint.classList.add('hidden');

    switch (newState) {
        case 'MENU':
            menuOverlay.classList.remove('hidden');
            break;

        case 'LEVEL_SELECT':
            buildLevelSelect();
            levelSelectOverlay.classList.remove('hidden');
            break;

        case 'PLAYING':
            if (pauseHint) pauseHint.classList.remove('hidden');
            pauseButton.classList.remove('hidden');
            canvas.focus();
            break;

        case 'PAUSED':
            pauseOverlay.classList.remove('hidden');
            break;

        case 'LEVEL_COMPLETE':
            document.getElementById('complete-subtitle').textContent = currentLevelIndex === levels.length - 1
                ? 'You finished every level. You are the Slime Master!'
                : deaths === 0 ? 'Not a single pop. Perfect!' : `Popped ${deaths} time${deaths === 1 ? '' : 's'}`;
            levelCompleteOverlay.classList.remove('hidden');
            break;
    }
}

function buildLevelSelect() {
    levelGrid.innerHTML = '';

    worlds.forEach((world, w) => {
        const section = document.createElement('div');
        section.className = 'world';
        section.style.setProperty('--world', world.color);
        const title = document.createElement('h3');
        title.textContent = world.name;
        const row = document.createElement('div');
        row.className = 'world-levels';
        levels.forEach((level, i) => {
            if (level.world !== w) return;
            const open = i < unlockedLevel;
            const btn = document.createElement('button');
            btn.className = `level-btn ${open ? 'unlocked' : 'locked'}`;
            btn.textContent = open ? i + 1 : '🔒';
            btn.setAttribute('aria-label', `Level ${i + 1}: ${open ? level.name : 'locked'}`);
            btn.disabled = !open;
            if (open) btn.onclick = () => window.selectLevel(i);
            if (i === unlockedLevel - 1) btn.classList.add('latest');
            row.appendChild(btn);
        });
        section.append(title, row);
        levelGrid.appendChild(section);
    });
}

function startLevel(index) {
    currentLevelIndex = index;
    levelData = levels[index];
    tileMap = levelData.map;

    particles = [];
    screenShake = 0;
    retryTimer = 0;
    checkpoint = -1;
    levelTime = 0;
    deaths = 0;
    toast = { text: '', time: 0 };
    movers = (levelData.movers || []).map(m => new MovingPlatform(m, TILE_SIZE));
    crumbles.reset();
    theme = worlds[levelData.world].theme;

    // Create players
    players = [];
    const p1x = levelData.spawnP1.col * TILE_SIZE;
    const p1y = levelData.spawnP1.row * TILE_SIZE - SLIME_H;
    players.push(new Slime(p1x, p1y, 1));

    if (playerCount >= 2) {
        const p2x = levelData.spawnP2.col * TILE_SIZE;
        const p2y = levelData.spawnP2.row * TILE_SIZE - SLIME_H;
        players.push(new Slime(p2x, p2y, 2));
    }

    // Initial camera position
    resize();
    snapCamera();

    setState('PLAYING');
}

// ═══════════════════════════════════════════════════════════════
// WINDOW FUNCTIONS (called from HTML)
// ═══════════════════════════════════════════════════════════════

window.selectPlayers = (count) => {
    playerCount = count;
    document.body.classList.toggle('two-players', count > 1);
    setState('LEVEL_SELECT');
};

window.selectLevel = (index) => {
    startLevel(index);
};

window.restartLevel = () => {
    startLevel(currentLevelIndex);
};

window.nextLevel = () => {
    const next = currentLevelIndex + 1;
    if (next < levels.length) {
        startLevel(next);
    } else {
        setState('LEVEL_SELECT');
    }
};

window.togglePause = () => {
    if (state === 'PLAYING') setState('PAUSED');
    else if (state === 'PAUSED') setState('PLAYING');
};

window.goToMenu = () => {
    setState('MENU');
};

window.goToLevelSelect = () => {
    setState('LEVEL_SELECT');
};

// ═══════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════

// Match the drawing surface to its size on screen, at the device's sharpness.
function resize() {
    const width = canvas.clientWidth || 800, height = canvas.clientHeight || 560;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const view = fitView(width, height, playerCount);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(view.scale * ratio, 0, 0, view.scale * ratio, 0, 0);
    if (view.width === CANVAS_W && view.height === CANVAS_H) return;
    CANVAS_W = view.width;
    CANVAS_H = view.height;
    uiScale = view.ui;
    snapCamera();
}

function setTouchMode(on) {
    document.body.classList.toggle('touch', on);
}

function init() {
    touchControls = new TouchControls(touchPads, { press: pressKey, release: releaseKey });
    setTouchMode(window.matchMedia('(pointer: coarse)').matches);
    // Follow whichever input is actually being used, e.g. a tablet keyboard.
    window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setTouchMode(true); }, true);
    window.addEventListener('keydown', e => { if (/^(Arrow|Key[WASD]$)/.test(e.code)) setTouchMode(false); });
    new ResizeObserver(resize).observe(canvas);
    resize();
    setState('MENU');
    requestAnimationFrame(gameLoop);
}

init();
