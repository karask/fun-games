// ══════════════════════════════════════════════════════════════
// SLIME TALES — Main Game Engine
// ══════════════════════════════════════════════════════════════

import { levels, worlds, solo, TILE } from './levels.js';
import { FixedStepClock } from './physics-clock.mjs';
import { SlimeBody } from './slime-body.mjs';
import { fitView, clampAxis } from './viewport.mjs';
import { TouchControls } from './touch.mjs';
import { Stage, drawBadge } from './art/stage.mjs';
import { drawSlime, rainbow, shades, SLIME_COLORS } from './art/slime.mjs';
import { drawGem } from './art/gems.mjs';
import { drawScene, paintSlime } from './art/pictures.mjs';
import { drawHearts } from './art/bosses.mjs';
import { MovingPlatform, CrumbleTiles } from './moving-parts.mjs';
import { Gadgets } from './gadgets.mjs';
import { Creature } from './creatures.mjs';
import { Boss } from './bosses.mjs';
import { createSound } from './sound.mjs';
import { clock, COLORS, gemsOf, goals, Record } from './rewards.mjs';
import { STORY } from './story.mjs';
import { buildMap, describeLevel } from './map.mjs';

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
const SLAM_SPEED = 13;
const CREATURE_MARGIN = 5;
const CREATURE_COLORS = { beetle: '#8fe05a', crab: '#7fdcff', moth: '#ffd49a', spider: '#c9a0ff', wisp: '#d79bff', spitter: '#c4f34f' };
const BOSS_COLORS = { thornback: '#8fe05a', duchess: '#ffb27a', boiler: '#a6f23c', shellking: '#8fe6ff', shadow: '#8a4bd6' };
const BOSS_SOUNDS = { slam: 'rumble', thud: 'land', throw: 'throw', hurt: 'bosshit', beaten: 'bossdown' };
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
const colorOverlay = document.getElementById('color-overlay');
const storyOverlay = document.getElementById('story-overlay');
const pauseButton = document.getElementById('pause-button');
const touchPads = document.getElementById('touch-pads');

// ═══════════════════════════════════════════════════════════════
// GAME STATE
// ═══════════════════════════════════════════════════════════════

let state = 'MENU'; // MENU | STORY | LEVEL_SELECT | COLORS | PLAYING | PAUSED | LEVEL_COMPLETE
let playerCount = 1;
let currentLevelIndex = -1;
let unlockedLevel = 1;
// Storage can be blocked, e.g. in a private window; play on without it.
try {
    // Older saves counted 20 levels, before each world gained a boss.
    const old = parseInt(localStorage.getItem('slimetales_unlocked')) || 1;
    unlockedLevel = parseInt(localStorage.getItem('slimetales_progress')) || old + Math.floor((old - 1) / 4);
} catch { /* not saved */ }
unlockedLevel = Math.max(1, Math.min(unlockedLevel, solo || 1));
let players = [];
let camera = { x: 0, y: 0 };
let touchControls = null;
let tileMap = null;
let levelData = null;
let stage = null;
let particles = [];
let frameCount = 0;
let screenShake = 0;
let shakeX = 0, shakeY = 0;
let retryTimer = 0;
let movers = [];
let crumbles = new CrumbleTiles();
let gadgets = new Gadgets();
let creatures = [];
let boss = null;
let checkpoint = -1; // index into levelData.revivalFlags, or -1 for the start
let levelTime = 0;
let deaths = 0;
let toast = { text: '', time: 0 };
let gems = []; // { x, y, big, found } for the level being played
let gemStreak = { count: 0, time: 0 };
let result = null; // what the last finished level earned
let story = { pages: [], page: 0, then: null };
const sound = createSound(window);
const record = new Record(typeof localStorage === 'undefined' ? null : localStorage);

// ═══════════════════════════════════════════════════════════════
// INPUT
// ═══════════════════════════════════════════════════════════════

const keys = {};
const physicsClock = new FixedStepClock();

function clearInput() {
    touchControls?.clear();
    heldKeys.clear();
    for (const code of Object.keys(keys)) keys[code] = false;
    for (const player of players) {
        player.jumpHeld = false;
        player.jumpBuffer = 0;
        player.jumpPressed = false;
        player.downPressed = 0;
    }
    physicsClock.reset();
}
window.addEventListener('blur', () => {
    clearInput();
    if (state === 'PLAYING') setState('PAUSED');
});
document.addEventListener('visibilitychange', () => {
    clearInput();
    sound.rest(document.hidden);
    if (document.hidden && state === 'PLAYING') setState('PAUSED');
});

function pressKey(code) {
    if (!keys[code]) {
        for (const player of players) {
            if (code === player.controls.up) player.jumpPressed = true;
            if (code === player.controls.down) player.downPressed++; // a slow frame may hold two taps
        }
    }
    keys[code] = true;
}

function releaseKey(code) {
    keys[code] = false;
}

// Space also jumps for player 1, and a lone player can use W A S D too.
const ALSO = { KeyW: 'ArrowUp', KeyS: 'ArrowDown', KeyA: 'ArrowLeft', KeyD: 'ArrowRight' };
const heldKeys = new Map(); // physical key -> the control it is holding down
const controlFor = code => code === 'Space' ? 'ArrowUp' : (playerCount === 1 && ALSO[code]) || code;

// Browsers only allow sound after a press. For a finger, that counts on lifting.
for (const type of ['pointerdown', 'pointerup', 'click', 'keydown']) window.addEventListener(type, () => sound.start(), true);

window.addEventListener('keydown', (e) => {
    // Leave browser shortcuts such as Ctrl+R alone.
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!e.repeat) {
        if (e.code === 'Escape' || e.code === 'KeyP') return goBack(e.code);
        if (e.code === 'KeyM') return window.toggleSound(sound.isOn('effects') || sound.isOn('music') ? 'off' : 'on');
        if (e.code === 'KeyF') return window.toggleFullScreen();
        if (e.code === 'KeyR' && (state === 'PLAYING' || state === 'PAUSED')) return window.restartLevel();
    }
    if (state !== 'PLAYING') return menuKey(e);
    if (/^(Arrow|Space$)/.test(e.code)) e.preventDefault();
    document.body.classList.add('using-keys');
    const control = controlFor(e.code);
    heldKeys.set(e.code, control);
    if (e.repeat) keys[control] = true;
    else pressKey(control);
});

window.addEventListener('keyup', (e) => {
    const control = heldKeys.get(e.code);
    heldKeys.delete(e.code);
    // Two keys can hold the same control; it ends when the last one is let go.
    if (control && ![...heldKeys.values()].includes(control)) releaseKey(control);
});

// The mouse pointer hides while the keyboard is in use.
window.addEventListener('mousemove', () => document.body.classList.remove('using-keys'));

function goBack(code) {
    if (state === 'PLAYING' || state === 'PAUSED') window.togglePause();
    else if (code !== 'Escape') return;
    else if (state === 'STORY') window.skipStory();
    else if (state === 'COLORS') window.goToLevelSelect();
    else if (state === 'LEVEL_SELECT') window.goToMenu();
    else if (state === 'LEVEL_COMPLETE') window.goToLevelSelect();
}

// Arrow keys or W A S D move between menu buttons; Enter or Space presses one.
function menuKey(e) {
    const press = e.code === 'Space' || e.code === 'Enter';
    // A jump still held when the level ended must not press a button.
    if (press && e.repeat) return e.preventDefault();
    const way = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[ALSO[e.code] || e.code];
    if ((!way && !press) || e.repeat) return;
    const buttons = [...document.querySelectorAll('.overlay:not(.hidden) button:not(:disabled):not(.hidden)')]
        .filter(button => button.offsetParent);
    const now = document.activeElement;
    if (!buttons.includes(now)) {
        // Focus was lost, e.g. to a click on the background or the hub's page.
        e.preventDefault();
        const start = document.querySelector(menuStart);
        if (press) start?.click();
        else start?.focus();
        return;
    }
    if (press) return; // the browser presses the focused button
    e.preventDefault();
    const middle = el => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    const [x, y] = middle(now);
    let best = null, bestCost = Infinity;
    for (const button of buttons) {
        const [bx, by] = middle(button), dx = bx - x, dy = by - y;
        const ahead = dx * way[0] + dy * way[1], aside = Math.abs(dx * way[1]) + Math.abs(dy * way[0]);
        // The trail on the map zigzags, so its steps may lean sideways.
        const trail = now.matches('.level-btn') && button.matches('.level-btn');
        if (ahead < 4 || (way[0] && aside > (trail ? ahead * 1.2 : 20))) continue;
        const cost = ahead + aside * (trail ? 0.5 : 2);
        if (cost < bestCost) { best = button; bestCost = cost; }
    }
    best?.focus();
}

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
    return tile === TILE.SOLID || tile === TILE.BOUNCE || (tile >= TILE.CRACKED && gadgets.solid(col, row, tile));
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
        this.hanging = false;  // clinging to a sticky ceiling
        this.slamming = false;
        this.downPressed = 0;
        this.downHeld = false;
        this.downTap = 0;      // time left for the second tap of a slam
        this.body = new SlimeBody(this.width, this.height);

        // Face animation
        this.blinkTimer = 120 + Math.random() * 180;
        this.isBlinking = false;
        this.blinkDuration = 0;

        this.controls = playerNum === 1
            ? { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }
            : { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' };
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
            sound.play(!this.coyoteTime && this.gripping ? 'walljump' : 'jump');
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

        // Two quick taps of down in the air slam the slime into the ground.
        const tapped = this.downPressed || (wantDown && !this.downHeld), twice = this.downPressed > 1;
        this.downPressed = 0;
        this.downHeld = Boolean(wantDown);
        this.downTap = Math.max(0, this.downTap - 1);
        if (this.grounded) { this.slamming = false; this.downTap = 0; }
        else if (twice || (tapped && this.downTap)) {
            this.slamming = true;
            this.downTap = 0;
            this.vy = Math.max(this.vy, SLAM_SPEED);
            this.bouncing = false;
        } else if (tapped) this.downTap = 18;

        this.reshape(Boolean(wantDown));
    }

    stickyAbove() {
        const row = Math.floor((this.y - 2) / TILE_SIZE);
        return getTile(Math.floor(this.centerX / TILE_SIZE), row) === TILE.STICKY;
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
        const wind = !this.slamming && gadgets.windAt(this.centerX, this.centerY);
        // Rising air lifts gently, and cushions a fall quickly.
        if (wind && this.vy > -5) this.vy = Math.max(-5, this.vy - (this.vy > 0 ? 1.5 : 1));
        // Holding up keeps hold of a sticky ceiling.
        if (this.hanging) {
            this.hanging = Boolean(keys[this.controls.up]) && this.stickyAbove();
            this.vy = this.hanging ? -1 : 0;
        }
        if (this.slamming) { this.vy = Math.max(this.vy, SLAM_SPEED); this.vx *= 0.6; }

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

        if (this.hanging) this.vx = Math.max(-3, Math.min(3, this.vx));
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

                if (isSolid(c, r)) {
                    if (this.vy > 0) {
                        if (this.slamming && this.slamInto(r, c1, c2)) return;
                        // Landing: squash effect
                        if (this.vy > 3) {
                            this.body.impact(this.vy);
                            if (this.vy > 5) sound.play('land');
                            spawnLandParticles(this.centerX, r * TILE_SIZE, this.colorBase);
                        }
                        this.y = r * TILE_SIZE - this.height;
                        this.vy = 0;
                        this.grounded = true;
                    } else if (this.vy < 0) {
                        this.body.impact(this.vy * 0.5);
                        this.y = (r + 1) * TILE_SIZE;
                        this.vy = 0;
                        if (keys[this.controls.up] && !this.shrunk && this.stickyAbove()) { this.hanging = true; this.bouncing = false; }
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
                            if (tile === TILE.CRUMBLE && !crumbles.tiles.has(`${c},${r}`)) sound.play('crystal');
                            crumbles.stepOn(c, r, c1, c2, getTile);
                        }
                    }
                }
            }
        }
    }

    // The end of a slam: breaks cracked rock, or shakes the ground. Returns
    // true if the way down is now open and the slam carries on.
    slamInto(row, c1, c2) {
        let broke = false;
        for (let c = c1; c <= c2; c++) {
            if (getTile(c, row) !== TILE.CRACKED || !isSolid(c, row)) continue;
            gadgets.break(c, row);
            spawnRubble(c * TILE_SIZE + 16, row * TILE_SIZE + 16);
            broke = true;
        }
        screenShake = Math.max(screenShake, 9);
        sound.play(broke ? 'crack' : 'slam');
        for (let c = c1; c <= c2; c++) if (isSolid(c, row)) broke = false;
        if (broke) return true;
        const floor = row * TILE_SIZE;
        for (const creature of creatures) if (creature.shaken(this.centerX, floor)) squash(creature);
        for (let i = 0; i < 8; i++) spawnLandParticles(this.centerX + (i - 3.5) * 14, floor, '#ffe9c4');
        return false;
    }

    // Thrown up again after landing on a creature; hold jump to go higher.
    boing() {
        this.vy = keys[this.controls.up] ? JUMP_FORCE : -7.5;
        this.bouncing = true;
        this.slamming = this.grounded = false;
        this.coyoteTime = this.jumpBuffer = 0;
        this.body.impact(12);
    }

    // A slime half on a mushroom and half on rock follows its middle.
    standsMostlyOn(row) {
        return getTile(Math.floor(this.centerX / TILE_SIZE), row) === TILE.BOUNCE ||
            !isSolid(Math.floor(this.centerX / TILE_SIZE), row);
    }

    bounce(row) {
        this.y = row * TILE_SIZE - this.height;
        this.vy = BOUNCE_FORCE;
        sound.play('bounce');
        this.bouncing = true;
        this.coyoteTime = this.jumpBuffer = 0;
        this.body.impact(12);
        stage?.bounced(Math.floor(this.centerX / TILE_SIZE), row, frameCount);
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
        for (const other of boss ? [boss, ...creatures] : creatures) {
            const result = other.meet(this, CREATURE_MARGIN);
            if (result === 'pop') { this.pop(); return; }
            if (!result) continue;
            if (result === 'squash' && other !== boss) squash(other);
            sound.play(result === 'boing' ? 'clank' : 'squash');
            this.boing();
        }
    }

    // ── Death ────────────────────────────────────────────────

    get colorBase() { return SLIME_COLORS[this.playerNum - 1].base; }

    pop() {
        if (!this.alive) return;
        this.alive = false;
        this.downFor = 0;
        sound.play('pop');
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
        this.gripping = this.bouncing = this.hanging = this.slamming = false;
        this.downHeld = Boolean(keys[this.controls.down]);
        this.downPressed = 0;
        this.downTap = 0;
        this.ride = null;
        this.body = new SlimeBody(this.width, this.height);
        spawnReviveParticles(this.centerX, this.centerY);
    }

    // ── Animation ────────────────────────────────────────────

    animate() {
        this.body.step({ width: this.width, height: this.height, vx: this.vx, vy: this.vy,
            grounded: this.grounded || this.hanging, wall: this.gripping ? this.wallSide : 0, time: frameCount,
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
        // Hanging, the same shape rests on the ceiling, upside down.
        const originY = -this.height / 2, base = this.hanging ? this.y : this.bottom, way = this.hanging ? -1 : 1;
        const count = Math.max(1, Math.ceil(Math.hypot(point.x, point.y - originY) / 2));
        const blocked = p => isSolid(Math.floor((this.centerX + p.x) / TILE_SIZE), Math.floor((base + p.y * way) / TILE_SIZE));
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

        const base = this.hanging ? this.y : this.bottom, way = this.hanging ? -1 : 1;
        const beside = side => isSolid(Math.floor((this.centerX + side * (this.width / 2 + 5)) / TILE_SIZE), Math.floor((base - 4 * way) / TILE_SIZE));
        const under = side => isSolid(Math.floor((this.centerX + side * (this.width / 2 + 3)) / TILE_SIZE), Math.floor((base + 4 * way) / TILE_SIZE));
        ctx.save();
        ctx.translate(this.centerX - camera.x, base - camera.y);
        // A slime that left a piece behind is smaller until it comes back.
        const size = gadgets.pieces[this.playerNum - 1] ? 0.8 : 1;
        ctx.scale(size, size * way);
        drawSlime(ctx, this.body, SLIME_COLORS[this.playerNum - 1], {
            time: frameCount, facing: this.facing, vy: this.hanging ? 0 : this.vy, grounded: this.grounded || this.hanging, blink: this.isBlinking,
            gripping: this.gripping ? this.wallSide : 0, mood: this.mood(),
            wallLeft: beside(-1) || !under(-1), wallRight: beside(1) || !under(1)
        });
        ctx.restore();
    }

    // What the face should show.
    mood() {
        if (this.gripping || this.slamming) return 'effort';
        if (this.vy > 5) {
            const col = Math.floor(this.centerX / TILE_SIZE), row = Math.floor(this.bottom / TILE_SIZE);
            for (let r = row; r < row + 5; r++) {
                const tile = getTile(col, r);
                if (tile === TILE.TOXIC || tile === TILE.SPIKE_UP) return 'scared';
                if (tile !== TILE.AIR) break;
            }
            if (this.vy > 11) return 'scared';
        }
        if (this.height < 30) return 'squeezed';
        if (toast.time > 0) return 'happy';
        return 'calm';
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

function spawnRubble(x, y, color = '#9a93b8') {
    for (let i = 0; i < 9; i++) {
        addParticle(x + (Math.random() - 0.5) * 24, y + (Math.random() - 0.5) * 20,
            (Math.random() - 0.5) * 6, -1 - Math.random() * 4, 2.5 + Math.random() * 4, color, 1, 0.02, 0.28);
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
        if (p.r * p.life > 2.4) {
            ctx.beginPath();
            ctx.arc(sx - p.r * p.life * 0.3, sy - p.r * p.life * 0.35, p.r * p.life * 0.24, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            ctx.fill();
        }
    }
    ctx.globalAlpha = 1;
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
        ctx.font = `500 ${14 * uiScale}px Fredoka, system-ui, sans-serif`;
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

        ctx.globalAlpha = Math.min(1, alpha * 1.6);

        // Background pill
        ctx.fillStyle = 'rgba(14, 6, 30, 0.82)';
        roundRect(ctx, sx - tw / 2, sy - boxH / 2 + bob, tw, boxH, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 170, 240, 0.7)';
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
    ctx.font = '500 15px Fredoka, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(boss || levelData.coop ? levelData.name : `Level ${levelData.id}: ${levelData.name}`, 12, 10);

    if (toast.time > 0) {
        ctx.font = '600 21px Fredoka, system-ui, sans-serif';
        ctx.globalAlpha = Math.min(1, toast.time / 25);
        ctx.fillStyle = '#ffd77a';
        ctx.textAlign = 'center';
        ctx.fillText(toast.text, CANVAS_W / uiScale / 2, 62);
        ctx.globalAlpha = 1;
    }

    if (boss) drawHearts(ctx, CANVAS_W / uiScale / 2, 24, boss);

    // Gems and time
    ctx.textAlign = 'left';
    ctx.font = '500 13px Fredoka, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    let line = clock(levelTime / 60);
    if (gems.length) line = `◆ ${gems.filter(gem => gem.found).length}/${gems.length}   ${line}`;
    if (deaths) line += `   Pops: ${deaths}`;
    ctx.fillText(line, 12, 31);

    // Player indicators
    // Leave the corner free for the pause button.
    const indicatorStartX = CANVAS_W / uiScale - 78 - (playerCount - 1) * 40;
    for (let i = 0; i < playerCount; i++) {
        const p = players[i];
        const ix = indicatorStartX + i * 40;
        const iy = 18;

        drawBadge(ctx, ix, iy, SLIME_COLORS[i], p.alive);

        // Label
        ctx.font = '500 10px Fredoka, system-ui, sans-serif';
        ctx.fillStyle = p.alive ? '#ccc' : '#555';
        ctx.textAlign = 'center';
        ctx.fillText(`P${i + 1}`, ix, iy + 14);
    }

    ctx.restore();
}

// ═══════════════════════════════════════════════════════════════
// CAMERA
// ═══════════════════════════════════════════════════════════════

function cameraTarget(centerX, centerY) {
    // A boss room stays still so that everything in it can be seen.
    if (boss) centerX = (levelData.arena.left + levelData.arena.right) / 2;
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
    const lookDown = CANVAS_H < 500 && document.body.classList.contains('touch') ? 56 : 0;
    const target = cameraTarget((first.centerX + last.centerX) / 2 + lookAhead, (first.centerY + last.centerY) / 2 + lookDown);

    camera.x += (target.x - camera.x) * 0.08;
    camera.y += (target.y - camera.y) * 0.08;
}

// ═══════════════════════════════════════════════════════════════
// GAME LOGIC
// ═══════════════════════════════════════════════════════════════

function squash(creature) {
    creature.dead = true;
    spawnReviveParticles(creature.x, creature.y - creature.h / 2, CREATURE_COLORS[creature.kind]);
}

// Turn what a boss just did into shaking and splashes.
function showBossEvents() {
    for (const { type, x, y } of boss.events) {
        if (BOSS_SOUNDS[type]) sound.play(BOSS_SOUNDS[type]);
        if (type === 'slam') { screenShake = Math.max(screenShake, 12); spawnRubble(x, y); spawnRubble(x, y); }
        else if (type === 'splash' || type === 'thud') spawnLandParticles(x, y, BOSS_COLORS[boss.kind]);
        else if (type === 'throw') spawnRubble(x, y, BOSS_COLORS[boss.kind]);
        else if (type === 'hurt') {
            screenShake = Math.max(screenShake, 8);
            spawnReviveParticles(x, y, '#ffffff');
            // Hurting a boss brings back a popped partner.
            const { col, row } = levelData.spawnP1;
            for (const p of players) if (!p.alive) p.respawn(col * TILE_SIZE, row * TILE_SIZE - SLIME_H);
        }
        else if (type === 'beaten') { screenShake = 22; for (let i = 0; i < 4; i++) spawnDeathParticles(x, y, BOSS_COLORS[boss.kind]); }
    }
    boss.events.length = 0;
}

function checkWinCondition() {
    if (!levelData) return;
    if (boss) {
        if (boss.s.over > 110) levelComplete();
        return;
    }
    const flagX = levelData.endFlag.col * TILE_SIZE;
    const flagY = levelData.endFlag.row * TILE_SIZE;

    const home = players.filter(p => p.alive && Math.abs(p.centerX - flagX - 16) < (levelData.coop ? 60 : 28) && Math.abs(p.bottom - flagY) < 36);
    // Two-player levels end only when both are home.
    if (home.length >= (levelData.coop ? 2 : 1)) levelComplete();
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
            sound.play('flag');
            spawnReviveParticles(flagX + 16, flagY - 30, '#ffd36b');
        }
        const popped = players.find(p => !p.alive);
        if (popped && playerCount > 1) popped.respawn(flagX, flagY - SLIME_H);
    });
}

// When nobody is left, return to the last flag straight away.
function checkRetry() {
    // In a two-player level a popped slime comes back by itself.
    if (levelData.coop && players.some(p => p.alive)) {
        players.forEach((p, i) => {
            if (p.alive || ++p.downFor < 70) return;
            const spot = levelData.revivalFlags[checkpoint] || (i ? levelData.spawnP2 : levelData.spawnP1);
            p.respawn(spot.col * TILE_SIZE - 2, spot.row * TILE_SIZE - SLIME_H);
        });
    }
    if (players.some(p => p.alive)) { retryTimer = 0; return; }
    if (++retryTimer < 34) return;
    retryTimer = 0;
    placePlayers();
}

// Put back everything that a retry should find again.
function resetActors() {
    crumbles.reset();
    gadgets.recall();
    for (const creature of creatures) creature.dead = false;
    boss?.reset();
}

function placePlayers() {
    const flag = levelData.revivalFlags[checkpoint];
    resetActors();
    players.forEach((player, i) => {
        const spot = flag || (i === 0 ? levelData.spawnP1 : levelData.spawnP2);
        player.respawn(spot.col * TILE_SIZE - 2, spot.row * TILE_SIZE - SLIME_H);
        player.facing = 1;
    });
    snapCamera();
}

// A gem is kept the moment it is touched, even if the slime pops after.
function checkGems() {
    gemStreak.time = Math.max(0, gemStreak.time - 1);
    if (!gemStreak.time) gemStreak.count = 0;
    gems.forEach((gem, i) => {
        if (gem.taken || !players.some(p => p.alive && Math.hypot(p.centerX - gem.x, p.centerY - gem.y) < (gem.big ? 34 : 28))) return;
        gem.taken = true;
        sound.play(gem.big ? 'biggem' : 'gem', gem.big ? 0 : gemStreak.count * 2);
        gemStreak = { count: Math.min(7, gemStreak.count + 1), time: 150 };
        spawnReviveParticles(gem.x, gem.y, gem.big ? '#ff9ad0' : '#ffe27a');
        if (gem.found) return;
        gem.found = true;
        record.collect(levelData, i);
        if (gems.every(other => other.found)) toast = { text: 'Every gem found!', time: 110 };
        else if (gem.big) toast = { text: 'A big gem!', time: 90 };
    });
}

function levelComplete() {
    const nextLevel = Math.min(currentLevelIndex + 2, solo);
    result = { seconds: levelTime / 60, ...record.finish(levelData, { seconds: levelTime / 60, pops: deaths }) };
    sound.play('win');
    if (!levelData.coop && nextLevel > unlockedLevel) {
        unlockedLevel = nextLevel;
        try { localStorage.setItem('slimetales_progress', String(unlockedLevel)); } catch { /* not saved */ }
    }
    setState('LEVEL_COMPLETE');
}

function moveActors() {
    const before = gadgets.plates.map(plate => plate.down), gates = gadgets.gates.map(gate => gate.open);
    const news = gadgets.step(players);
    if (gadgets.plates.some((plate, i) => plate.down && !before[i])) sound.play('plate');
    if (gadgets.gates.some((gate, i) => gate.open !== gates[i])) sound.play('gate');
    for (const { player, what, plate } of news) {
        sound.play(what === 'left' ? 'split' : 'rejoin');
        const { col, row, w } = gadgets.plates[plate];
        const x = (col + w / 2) * TILE_SIZE, y = row * TILE_SIZE - 8;
        spawnReviveParticles(x, y, players[player].colorBase);
        if (what === 'back') spawnReviveParticles(players[player].centerX, players[player].centerY, players[player].colorBase);
    }
    for (const creature of creatures) creature.place(levelTime);
    boss?.step(players);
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
    moveActors();
    for (const p of players) p.update();
    if (boss) showBossEvents();

    // Particles
    updateParticles();

    // Camera
    updateCamera();

    // Game checks
    checkGems();
    checkWinCondition();
    checkRevivalFlags();
    checkRetry();
}

function render() {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.save();
    ctx.translate(Math.round(shakeX), Math.round(shakeY));

    stage.drawScenery(ctx, camera, frameCount);
    stage.drawWorld(ctx, camera, frameCount, { movers, crumbles, checkpoint, gadgets, creatures, boss, flags: levelData.revivalFlags });
    gems.forEach((gem, n) => {
        const x = gem.x - camera.x, y = gem.y - camera.y;
        if (!gem.taken && x > -40 && x < CANVAS_W + 40 && y > -40 && y < CANVAS_H + 40) drawGem(ctx, x, y, { ...gem, n }, frameCount);
    });
    drawParticles();
    dressPlayers();
    for (const p of players) p.draw();
    stage.drawVignette(ctx);
    drawHints();
    drawHUD();

    ctx.restore();
}

// Put the chosen colours on.
function dressPlayers() {
    record.data.colors.forEach((color, i) => { SLIME_COLORS[i] = COLORS[color].rainbow ? rainbow(frameCount) : shades(COLORS[color].base); });
}

function gameLoop(timestamp) {
    physicsClock.advance(timestamp, () => {
        if (state === 'PLAYING') update();
        else frameCount++;
    });
    if (state === 'PLAYING') watchPace(timestamp);
    if (state === 'PLAYING' || state === 'PAUSED') {
        render();
    } else if (state === 'STORY') {
        dressPlayers();
        const { scene, cast } = story.pages[story.page];
        stage.show(scene);
        drawScene(ctx, stage, cast, SLIME_COLORS[0], frameCount);
    } else {
        // The cave stays alive behind the menus.
        stage.drawScenery(ctx, { x: frameCount * 0.6, y: 0 }, frameCount);
    }
    requestAnimationFrame(gameLoop);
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
    colorOverlay.classList.add('hidden');
    storyOverlay.classList.add('hidden');
    sound.tune(newState === 'PLAYING' || newState === 'PAUSED' ? (boss ? 'boss' : levelData?.world ?? 0) : 'menu');
    showSoundButtons();
    pauseButton.classList.add('hidden');
    if (pauseHint) pauseHint.classList.add('hidden');

    switch (newState) {
        case 'MENU':
            menuOverlay.classList.remove('hidden');
            focusMenu(playerCount > 1 ? '#btn-2p' : '#btn-1p');
            break;

        case 'LEVEL_SELECT':
            buildLevelSelect();
            levelSelectOverlay.classList.remove('hidden');
            focusMenu('.level-btn.latest');
            break;

        case 'COLORS':
            buildColors();
            colorOverlay.classList.remove('hidden');
            focusMenu('.swatch.p1');
            break;

        case 'STORY':
            document.getElementById('story-text').textContent = story.pages[story.page].text;
            storyOverlay.classList.remove('hidden');
            focusMenu('#story-next');
            break;

        case 'PLAYING':
            if (pauseHint) pauseHint.classList.remove('hidden');
            pauseButton.classList.remove('hidden');
            canvas.focus();
            break;

        case 'PAUSED':
            pauseOverlay.classList.remove('hidden');
            focusMenu('#resume');
            break;

        case 'LEVEL_COMPLETE':
            showResult();
            levelCompleteOverlay.classList.remove('hidden');
            focusMenu('#level-complete-overlay .btn:not(.hidden)');
            break;
    }
}

// Give the keyboard a starting point on every menu.
let menuStart = '#btn-1p';
function focusMenu(selector) {
    menuStart = selector;
    document.querySelector(selector)?.focus({ preventScroll: true });
}

function showResult() {
    const last = currentLevelIndex === levels.length - 1, next = document.getElementById('next-level');
    next.classList.toggle('hidden', last);
    next.textContent = levelData.boss === 'shadow' ? 'What happened next →' : 'Next Level →';
    document.getElementById('complete-subtitle').textContent =
        `${clock(result.seconds)}${result.record ? ', a new best!' : ''}${deaths === 0 ? '  ·  Not a single pop' : `  ·  Popped ${deaths} time${deaths === 1 ? '' : 's'}`}`;
    const list = document.getElementById('complete-stars'), best = record.best(levelData);
    list.innerHTML = '';
    goals(levelData).forEach((goal, i) => {
        const row = document.createElement('li');
        row.className = `${best.stars[i] ? 'on' : ''}${result.fresh[i] ? ' fresh' : ''}`;
        row.textContent = goal + (goal === 'Find every gem' ? ` (${record.gemCount(levelData)}/${gems.length})` : '');
        list.appendChild(row);
        if (result.fresh[i]) setTimeout(() => sound.play('star', i * 2), 650 + i * 260);
    });
    const unlocked = document.getElementById('complete-unlock');
    unlocked.classList.toggle('hidden', !result.colors.length);
    unlocked.textContent = result.colors.length ? `New slime colour: ${result.colors.map(color => color.name).join(', ')}!` : '';
}

const isRows = () => innerWidth < innerHeight && innerWidth < 700;

function buildLevelSelect() {
    dressPlayers();
    const latest = levels[unlockedLevel - 1];
    const groups = worlds.map((world, w) => ({ name: world.name, color: world.color, scene: w, levels: levels.filter(level => level.world === w && !level.coop) }));
    if (playerCount > 1) groups.push({ name: 'Together', color: '#ff9ae6', scene: 0, together: true, levels: levels.slice(solo) });
    const describe = level => { document.getElementById('level-info').textContent = describeLevel(level, record); };
    buildMap(levelGrid, { groups, rows: isRows(), record, latest, describe, colors: SLIME_COLORS[0],
        isOpen: level => level.coop || levels.indexOf(level) < unlockedLevel,
        choose: level => window.selectLevel(levels.indexOf(level)) });
    describe(latest);
    document.getElementById('map-total').textContent = `★ ${record.stars}   ◆ ${record.gems}`;
}

function buildColors() {
    const list = document.getElementById('color-list');
    list.innerHTML = '';
    document.getElementById('color-stars').textContent = `You have ★ ${record.stars}. Stars open more colours.`;
    COLORS.forEach((color, i) => {
        const open = color.stars <= record.stars, wearer = record.data.colors.indexOf(i), worn = wearer >= 0 && (wearer === 0 || playerCount > 1);
        const button = document.createElement('button');
        button.className = `swatch${worn ? ` p${wearer + 1}` : ''}`;
        button.disabled = !open;
        const picture = paintSlime(color.rainbow ? rainbow(i * 60) : shades(color.base), 120);
        const label = document.createElement('span');
        label.textContent = open ? color.name : `★ ${color.stars}`;
        button.append(picture, label);
        button.setAttribute('aria-label', open ? `${color.name}${worn ? `, worn by player ${wearer + 1}` : ''}` : `${color.name}, opens at ${color.stars} stars`);
        if (worn) { const tag = document.createElement('b'); tag.textContent = playerCount > 1 ? `P${wearer + 1}` : '✓'; button.append(tag); }
        button.onclick = () => {
            record.wear(colorFor, i);
            sound.play('tick');
            buildColors();
            list.children[i].focus();
        };
        list.appendChild(button);
    });
    const who = document.getElementById('color-who');
    who.classList.toggle('hidden', playerCount < 2);
    who.textContent = `Choosing for player ${colorFor + 1}. Switch`;
}
let colorFor = 0;
window.switchColorPlayer = () => { colorFor = 1 - colorFor; buildColors(); };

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
    gadgets = new Gadgets(levelData);
    creatures = (levelData.creatures || []).map(spec => new Creature(spec));
    gems = gemsOf(levelData).map((gem, i) => ({ ...gem, found: Boolean(record.best(levelData).gems >> i & 1) }));
    gemStreak = { count: 0, time: 0 };
    boss = levelData.boss ? new Boss(levelData.boss, levelData.arena) : null;
    stage.show(levelData.world, levelData);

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
    if (record.firstTime('start')) tell(STORY.start, () => setState('LEVEL_SELECT'));
    else setState('LEVEL_SELECT');
};

window.selectLevel = (index) => {
    // The first visit to a world opens with a page of the story.
    const opening = index < solo && index % 5 === 0 && `world${index / 5}`;
    if (STORY[opening] && record.firstTime(opening)) tell(STORY[opening], () => startLevel(index));
    else startLevel(index);
};

function tell(pages, then) {
    story = { pages, page: 0, then };
    setState('STORY');
}

window.nextPage = () => {
    sound.play('page');
    if (++story.page < story.pages.length) setState('STORY');
    else window.skipStory();
};
window.skipStory = () => {
    story.page = 0;
    story.then();
};
// The whole story so far, from the map.
window.replayStory = () => {
    const parts = ['start', 'world1', 'world2', 'world3', 'world4', 'end'].filter(part => record.data.seen.includes(part) || part === 'start');
    tell(parts.flatMap(part => STORY[part]), () => setState('LEVEL_SELECT'));
};

window.goToColors = () => { colorFor = 0; setState('COLORS'); };
window.toggleSound = (name) => {
    if (name === 'on' || name === 'off') {
        for (const part of ['effects', 'music']) if (sound.isOn(part) !== (name === 'on')) sound.toggle(part);
    } else sound.toggle(name);
    showSoundButtons();
    sound.play('tick');
};
function showSoundButtons() {
    for (const button of document.querySelectorAll('[data-sound]')) {
        const on = sound.isOn(button.dataset.sound);
        button.textContent = `${button.dataset.sound === 'music' ? 'Music' : 'Sound'}: ${on ? 'on' : 'off'}`;
        button.setAttribute('aria-pressed', String(on));
    }
}

window.restartLevel = () => {
    startLevel(currentLevelIndex);
};

window.nextLevel = () => {
    const next = currentLevelIndex + 1;
    if (levelData.boss === 'shadow') {
        record.firstTime('end');
        tell(STORY.end, () => setState('LEVEL_SELECT'));
    } else if (next < levels.length) {
        window.selectLevel(next);
    } else {
        setState('LEVEL_SELECT');
    }
};

window.togglePause = () => {
    if (state === 'PLAYING') setState('PAUSED');
    else if (state === 'PAUSED') setState('PLAYING');
};

window.toggleFullScreen = () => {
    const done = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    done?.catch(() => {}); // the browser or the page around the game may refuse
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

// Trade sharpness for smoothness on slow devices: if the last couple of
// seconds ran well below full speed, draw fewer pixels.
let sharpness = 2;
const pace = { last: 0, slow: 0, count: 0 };
function watchPace(timestamp) {
    const gap = timestamp - pace.last;
    pace.last = timestamp;
    if (gap <= 0 || gap > 250) return;
    pace.count++;
    if (gap > 23) pace.slow++;
    if (pace.count < 120) return;
    const struggling = pace.slow > 60;
    pace.count = pace.slow = 0;
    if (!struggling || sharpness <= 0.6) return;
    sharpness = Math.max(0.6, canvas.width / canvas.clientWidth * 0.75);
    resize();
}

// Match the drawing surface to its size on screen, at the device's sharpness.
function resize() {
    const width = canvas.clientWidth || 800, height = canvas.clientHeight || 560;
    // Very large screens get at most about four million pixels.
    const ratio = Math.min(sharpness, window.devicePixelRatio || 1, Math.sqrt(4e6 / (width * height)));
    const view = fitView(width, height, playerCount, Boolean(boss));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(view.scale * ratio, 0, 0, view.scale * ratio, 0, 0);
    stage.resize(view.width, view.height, view.scale * ratio);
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
    stage = new Stage();
    touchControls = new TouchControls(touchPads, { press: pressKey, release: releaseKey });
    setTouchMode(window.matchMedia('(pointer: coarse)').matches);
    // Follow whichever input is actually being used, e.g. a tablet keyboard.
    window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setTouchMode(true); }, true);
    window.addEventListener('keydown', e => { if (/^(Arrow|Key[WASD]$)/.test(e.code)) setTouchMode(false); });
    new ResizeObserver(() => {
        resize();
        // Turning the phone lays the map out afresh.
        if (state === 'LEVEL_SELECT' && levelGrid.classList.contains('rows') !== isRows()) buildLevelSelect();
    }).observe(canvas);
    resize();
    setState('MENU');
    requestAnimationFrame(gameLoop);
}

init();
