// The version keeps a browser from pairing this file with older cached modules.
import { arenaSize, closestTarget, createClock, movePlayer, segmentHitsCircle, stickVector } from './physics.mjs?v=6';
import { drawArena, drawBuild, drawHangarShip, drawHero, drawUpgradeIcon } from './renderer.mjs?v=6';
import { COLORS } from './art.mjs?v=6';
import { BOSS_EVERY, crowdLimit, hazardHits, makeBoss, makeEnemy, shieldBlocks, spawnDelay, spread, stepBoss, stepEnemy, waveRoster } from './enemies.mjs?v=6';
import { MISSIONS, SHIPS, isDone, loadProgress, missionValue, record, saveProgress, shipById, stars, unlocked } from './progress.mjs?v=6';
import { SECTOR_SONGS, makeSound } from './sound.mjs?v=6';
import { chainFrom, makeArsenal, offer, shipStats, stepArsenal, upgradeInfo } from './upgrades.mjs?v=6';
import { SECTORS, sectorOf } from './scenery.mjs?v=6';
import { isHighScore, saveHighScore, generateLeaderboardHTML } from '../../assets/highscore.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const container = document.getElementById('game-container');
let WORLD_W = 800, WORLD_H = 600;
let worldScale = 1; // CSS pixels per world unit
const clock = createClock();
const storage = (() => { try { return window.localStorage; } catch { return null; } })();
const progress = loadProgress(storage);
const sound = makeSound(progress);
let hullLost = false; // since this wave began
let recentKills = []; // times of the kills in the last second
let toasts = [], toastTime = 0;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const scoreElement = document.getElementById('score-val');
const levelElement = document.getElementById('level-val');
const healthElement = document.getElementById('health-val');
const gameOverElement = document.getElementById('game-over');
const finalScoreElement = document.getElementById('final-score');
const startScreenElement = document.getElementById('start-screen');
const startLeaderboardElement = document.getElementById('start-leaderboard');
const gameOverLeaderboardElement = document.getElementById('game-over-leaderboard');
const hsInputSection = document.getElementById('hs-input-section');
const hsInitials = document.getElementById('hs-initials');
const hsSubmitBtn = document.getElementById('hs-submit-btn');
const mainMenuBtn = document.getElementById('main-menu-btn');

// Game State
const STICK_RADIUS = 52; // CSS pixels
let gameStarted = false;
let gameOver = false;
let score = 0;
let level = 1;
let lastTime = 0;
let animationId;
let paused = false;
let elapsed = 0;
let effectTime = 0;
let damageFlash = 0;
let announcement = '';
let announcementTime = 0;
let announcementDetail = '';
let quality = 1, slowTime = 0; // lowers the resolution on devices that cannot keep up
let shake = 0;
let ripples = []; // shock waves that bend the floor grid
let trailTimer = 0;
let labels = [];
const pauseOverlay = document.getElementById('pause-screen');
const dashButton = document.getElementById('dash-btn');
const pauseButton = document.getElementById('pause-btn');
function clearKeys() {
    for (const key of Object.keys(keys)) keys[key] = false;
    stick = null; mouse.firing = false;
}
function setInputMode(mode) {
    if (inputMode === mode) return;
    inputMode = mode;
    container.dataset.input = mode;
    if (mode !== 'touch') stick = null;
}
function moveInput() {
    if (stick) return stickVector((stick.x - stick.originX) * worldScale, (stick.y - stick.originY) * worldScale);
    return {
        x: Number(keys.KeyD || keys.ArrowRight) - Number(keys.KeyA || keys.ArrowLeft),
        y: Number(keys.KeyS || keys.ArrowDown) - Number(keys.KeyW || keys.ArrowUp)
    };
}
function aimAngle() {
    if (mouse.aiming) return Math.atan2(mouse.y - player.y, mouse.x - player.x);
    const target = closestTarget(player, enemies);
    return target ? Math.atan2(target.y - player.y, target.x - player.x) : Math.atan2(player.aimY, player.aimX);
}
function announce(text, detail = '') { announcement = text; announcementDetail = detail; announcementTime = 2; }
function setPaused(value) {
    if (!gameStarted || gameOver || choosing) return;
    paused = value;
    clearKeys(); clock.reset(); lastTime = performance.now();
    pauseOverlay.hidden = !paused;
    pauseButton.textContent = paused ? 'Resume' : 'Pause';
    sound.hush(paused);
    if (paused) drawBuild(document.getElementById('pause-build'), owned);
    if (paused) document.getElementById('resume-btn').focus();
    else canvas.focus();
}
function dash() {
    if (!gameStarted || gameOver || paused || player.dashCooldown > 0) return;
    const { x: dx, y: dy } = moveInput();
    const length = Math.hypot(dx, dy);
    player.dashX = length ? dx / length : player.aimX;
    player.dashY = length ? dy / length : player.aimY;
    player.dashTime = .16;
    player.dashCooldown = stats.dashTime;
    if (owned.nova) {
        const radius = 75 + owned.nova * 30;
        cutShots(player.x, player.y, radius);
        blast(player.x, player.y, radius, (30 + owned.nova * 30) * stats.power, '#ff6fd0');
    }
    player.invulnerable = Math.max(player.invulnerable, .22);
    sound.effect(owned.nova ? 'nova' : 'dash');
    createParticles(player.x, player.y, '#69fff1', 12);
    ripple(player.x, player.y, 9);
}

// Input Handling
// Physical key codes, so WASD works in every keyboard language.
const keys = {
    KeyW: false, KeyA: false, KeyS: false, KeyD: false,
    ArrowUp: false, ArrowLeft: false, ArrowDown: false, ArrowRight: false,
    Space: false
};
let inputMode = window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard';
container.dataset.input = inputMode;
let stick = null; // floating joystick, in world units
const mouse = { x: 0, y: 0, firing: false, aiming: false };

// Entities
let player = {
    x: WORLD_W / 2,
    y: WORLD_H / 2,
    size: 15,
    vx: 0, vy: 0, aimX: 1, aimY: 0,
    dashTime: 0, dashCooldown: 0, invulnerable: 0,
    heading: -Math.PI / 2, muzzle: 0,
    speed: 250, // pixels per second
    color: '#00d2d3',
    health: 100,
    maxHealth: 100,
    cooldown: 0,
    fireRate: 0.2, // seconds between shots
    powerups: {
        rapidFireTimer: 0,
        multiShotTimer: 0
    }
};

let enemies = [];
let bullets = [];
let particles = [];
let powerups = [];

let owned = {}; // upgrades of this run and their levels
let stats = shipStats(owned);
let arsenal = makeArsenal();
let choosing = false, offers = [], offeredAt = 0;
let shots = []; // fired by enemies
let hazards = []; // blasts and beams that warn before they strike
let enemySpawnTimer = 0;
let spawnQueue = []; // the rest of this wave
let waveSize = 1;
let waveBreak = 0; // seconds until the next wave

function initGame() {
    gameStarted = false;
    gameOver = false;
    score = 0;
    level = 1;
    player.ship = progress.ship; owned = { ...shipById(progress.ship).start }; applyUpgrades(); arsenal = makeArsenal(); closeOffers();
    paused = false; elapsed = 0; effectTime = 0; damageFlash = 0;
    labels = []; trailTimer = 0;
    clearKeys(); clock.reset();
    pauseOverlay.hidden = true;
    pauseButton.textContent = 'Pause';
    shake = 0; ripples = []; player.heading = -Math.PI / 2; player.muzzle = 0;
    player.vx = 0; player.vy = 0; player.aimX = 1; player.aimY = 0;
    player.dashTime = 0; player.dashCooldown = 0; player.invulnerable = 0;

    player.x = WORLD_W / 2;
    player.y = WORLD_H / 2;
    player.health = player.maxHealth; hullLost = false; recentKills = [];
    player.cooldown = 0;
    player.powerups = { rapidFireTimer: 0, multiShotTimer: 0 };

    enemies = [];
    shots = []; hazards = [];
    bullets = [];
    particles = [];
    powerups = [];

    startWave();

    updateUI();
    gameOverElement.style.display = 'none';

    // Focus canvas to catch key events
    canvas.focus();

    if (animationId) cancelAnimationFrame(animationId);
    lastTime = performance.now();
    gameLoop(lastTime);
}

function startGame() {
    startScreenElement.style.display = 'none';
    initGame();
    gameStarted = true;
}
window.startGame = startGame;

function showMenu() {
    gameStarted = false;
    gameOver = false;
    gameOverElement.style.display = 'none';
    sound.hush(false); sound.song('title'); saveProgress(progress, storage); showHangar();
    paused = false; pauseOverlay.hidden = true; clearKeys(); closeOffers(); arsenal = makeArsenal();
    startScreenElement.style.display = 'flex';
    startLeaderboardElement.innerHTML = generateLeaderboardHTML('survival');
    enemies = []; shots = []; hazards = []; spawnQueue = []; bossUI(); bullets = []; particles = []; powerups = []; labels = [];
    announcementTime = 0; damageFlash = 0;
    player.x = WORLD_W / 2; player.y = WORLD_H / 2;
    document.querySelector('.start-button').focus();
}
window.showMenu = showMenu;

function updateUI() {
    scoreElement.textContent = score;
    levelElement.textContent = level;
    healthElement.textContent = Math.max(0, Math.floor(player.health));
    const hullMeter = document.getElementById('health-meter');
    hullMeter.max = player.maxHealth; hullMeter.value = player.health;
    document.getElementById('time-val').textContent = Math.floor(elapsed / 60) + ':' + String(Math.floor(elapsed % 60)).padStart(2, '0');
    document.getElementById('dash-status').textContent = player.dashCooldown > 0 ? 'DASH ' + player.dashCooldown.toFixed(1) + 's' : 'DASH READY';
    document.getElementById('dash-meter').value = 2 * (1 - player.dashCooldown / stats.dashTime);
    dashButton.style.setProperty('--charge', 1 - player.dashCooldown / stats.dashTime);
    document.getElementById('level-meter').value = waveBreak > 0 ? 1 : 1 - (spawnQueue.length + enemies.length) / Math.max(waveSize, spawnQueue.length + enemies.length);
    bossUI();
    document.getElementById('powerup-status').textContent = [
        player.powerups.rapidFireTimer > 0 ? 'RAPID ' + Math.ceil(player.powerups.rapidFireTimer) + 's' : '',
        player.powerups.multiShotTimer > 0 ? 'TRIPLE ' + Math.ceil(player.powerups.multiShotTimer) + 's' : ''
    ].filter(Boolean).join(' · ');
}

// ---------------------------
// Game Loop & Update Logic
// ---------------------------

function gameLoop(timestamp) {
    const dt = Math.max(0, (timestamp - lastTime) / 1000);
    lastTime = timestamp;
    stepToasts(Math.min(.1, dt));
    if (gameStarted && !gameOver && !paused) {
        clock.advance(dt, step => {
            if (!gameOver) update(step);
        });
        updateUI();
        // Two seconds of slow frames in a row: draw fewer pixels. Long stalls do not count.
        slowTime = dt > .024 && dt < .2 ? slowTime + dt : Math.max(0, slowTime - dt * 2);
        if (slowTime > 2 && quality > .5) { quality *= .8; slowTime = 0; resizeCanvas(); }
    }
    draw();
    animationId = requestAnimationFrame(gameLoop);
}

function update(dt) {
    elapsed += dt;
    effectTime += dt;
    announcementTime = Math.max(0, announcementTime - dt);
    damageFlash = Math.max(0, damageFlash - dt);
    shake = Math.max(0, shake - dt * 2.2);
    player.muzzle = Math.max(0, player.muzzle - dt);
    for (const r of ripples) r.age += dt;
    ripples = ripples.filter(r => r.age < r.life);
    player.invulnerable = Math.max(0, player.invulnerable - dt);
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    const { x: dx, y: dy } = moveInput();
    movePlayer(player, dx, dy, dt, WORLD_W, WORLD_H);
    player.dashTime = Math.max(0, player.dashTime - dt);
    // The hull turns smoothly toward its course, the short way round.
    if (Math.hypot(player.vx, player.vy) > 20) {
        const turn = Math.atan2(player.vy, player.vx) - player.heading;
        player.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-14 * dt));
    }
    trailTimer -= dt;
    if (trailTimer <= 0 && Math.hypot(player.vx, player.vy) > 30) {
        trailTimer = .025;
        particles.push({x:player.x, y:player.y, dx:0, dy:0, speed:0,
            life:.25, maxLife:.25, color:'#3ea8ff', kind:'trail', size:player.dashTime > 0 ? 30 : 11});
    }
    for (const label of labels) { label.y -= 22 * dt; label.life -= dt; }
    labels = labels.filter(label => label.life > 0);

    if (stats.repair && player.health < player.maxHealth) player.health = Math.min(player.maxHealth, player.health + stats.repair * dt);

    // Powerup Timers
    if (player.powerups.rapidFireTimer > 0) player.powerups.rapidFireTimer -= dt;
    if (player.powerups.multiShotTimer > 0) player.powerups.multiShotTimer -= dt;

    // Player Shooting
    if (player.cooldown > 0) player.cooldown -= dt;

    // On touch the ship fires by itself whenever something can be hit.
    const firing = keys.Space || mouse.firing || inputMode === 'touch' && closestTarget(player, enemies);
    if (firing && player.cooldown <= 0) {
        shoot();
        const fireRateMod = player.powerups.rapidFireTimer > 0 ? 0.4 : 1;
        player.cooldown = stats.fireRate * fireRateMod;
    }

    // Update Bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
        let b = bullets[i];
        b.previousX = b.x; b.previousY = b.y;
        b.x += b.dx * b.speed * dt;
        b.y += b.dy * b.speed * dt;

        // Keep a margin so an edge collision is resolved before removal.
        if (b.x < -60 || b.x > WORLD_W + 60 || b.y < -60 || b.y > WORLD_H + 60) {
            bullets.splice(i, 1);
        }
    }

    stepWave(dt);

    const struck = [];
    // Update Enemies & Check Collisions. New arrivals join the end of the list.
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (!e) continue; // a boss took the rest of the list with it
        e.hitFlash = Math.max(0, e.hitFlash - dt);
        e.flashRest = Math.max(0, (e.flashRest || 0) - dt);
        e.shieldFlash = Math.max(0, (e.shieldFlash || 0) - dt);
        if (e.spawnTime > 0) { e.spawnTime -= dt; continue; }
        if (e.boss) stepBoss(e, arena, dt);
        else stepEnemy(e, arena, dt);

        // Use positions after movement and allow a brief recovery after a hit.
        if (player.invulnerable <= 0 && Math.hypot(player.x - e.x, player.y - e.y) < player.size + e.size) {
            if (!e.boss) { explode(e.x, e.y, e.color, e.size); enemies.splice(i, 1); } // destroyed on impact
            if (hurtPlayer(e.damage)) return;
            if (!e.boss) continue;
        }

        for (let j = bullets.length - 1; j >= 0; j--) {
            const b = bullets[j];
            if (!segmentHitsCircle(b.previousX, b.previousY, b.x, b.y, e.x, e.y, e.size + b.size + (e.shield > 0 ? 8 : 0))) continue;
            if (b.passed?.includes(e)) continue;
            const blocked = shieldBlocks(e, b);
            // A piercing bolt goes on to the next enemy, but never through a shield.
            if (b.pierce > 0 && !blocked) { b.pierce--; (b.passed ||= []).push(e); }
            else bullets.splice(j, 1);
            if (e.entering) continue;
            if (blocked) {
                e.shield -= b.damage; e.shieldFlash = .15;
                createParticles(b.x, b.y, '#9fd0ff', 4); sound.effect('block');
                if (e.shield <= 0) { achieve('shields'); sound.effect('shieldBreak'); ripple(e.x, e.y, 14); addEffect({ x: e.x, y: e.y, kind: 'ring', color: '#9fd0ff', size: 60, life: .4 }); }
                continue;
            }
            createParticles(b.x, b.y, e.color, 5); sound.effect('hit');
            if (owned.chain) struck.push(e);
            if (damageEnemy(e, b.damage)) break;
        }
    }
    const had = { arcs: arsenal.arcs.length, missiles: arsenal.missiles.length, beams: arsenal.beams.length, shield: arsenal.shieldUp };
    for (const e of struck) chainFrom(arsenal, owned, e, arena);
    if (arsenal.arcs.length > had.arcs) sound.effect('zap');
    stepArsenal(arsenal, owned, arena, dt);
    if (arsenal.missiles.length > had.missiles) sound.effect('missile');
    if (arsenal.beams.length > had.beams) sound.effect('laser');
    if (arsenal.shieldUp && !had.shield) sound.effect('shieldUp');
    spread(enemies, dt);

    for (const s of shots) { s.x += s.dx * s.speed * dt; s.y += s.dy * s.speed * dt; s.age += dt; }
    shots = shots.filter(s => s.x > -20 && s.x < WORLD_W + 20 && s.y > -20 && s.y < WORLD_H + 20);
    if (player.invulnerable <= 0) {
        // A little smaller than the ship, so a graze is forgiven.
        const hit = shots.findIndex(s => Math.hypot(s.x - player.x, s.y - player.y) < s.size + player.size * .7);
        if (hit >= 0) {
            const [s] = shots.splice(hit, 1);
            createParticles(s.x, s.y, COLORS.shot, 10);
            if (hurtPlayer(s.damage)) return;
        }
    }
    for (const h of hazards) {
        const before = h.age; h.age += dt;
        if (before < h.warn && h.age >= h.warn) {
            shake = Math.max(shake, .6); sound.effect(h.type === 'beam' ? 'beam' : 'explode', .6);
            if (h.type === 'blast') { explode(h.x, h.y, '#ff7a3c', h.radius * .42); }
        }
        if (player.invulnerable <= 0 && hazardHits(h, player) && hurtPlayer(h.damage)) return;
    }
    hazards = hazards.filter(h => h.age < h.life && !(h.owner && h.owner.health <= 0));

    // Update Powerups & Check Collisions
    for (let i = powerups.length - 1; i >= 0; i--) {
        let p = powerups[i];
        p.life -= dt;

        if (p.life <= 0) {
            powerups.splice(i, 1);
            continue;
        }

        let pdx = player.x - p.x;
        let pdy = player.y - p.y;
        let pDist = Math.sqrt(pdx * pdx + pdy * pdy);

        if (pDist < stats.magnet && pDist > 0) {
            const pull = Math.min(pDist, (90 + stats.magnet) * dt);
            p.x += pdx / pDist * pull; p.y += pdy / pDist * pull;
        }
        if (pDist < player.size + p.size) {
            achieve('pickups'); sound.effect('pickup');
            // Apply powerup
            if (p.type === 'health') {
                player.health = Math.min(player.maxHealth, player.health + 30);
            } else if (p.type === 'rapidFire') {
                player.powerups.rapidFireTimer = 10;
            } else if (p.type === 'multiShot') {
                player.powerups.multiShotTimer = 10;
            }
            labels.push({x:p.x,y:p.y-20,text:p.type === 'health' ? '+30 HP' : p.type === 'rapidFire' ? 'RAPID FIRE' : 'TRIPLE SHOT',color:p.color,life:1});
            createParticles(p.x, p.y, p.color, 15);
            addEffect({x:p.x, y:p.y, kind:'ring', color:p.color, size:46, life:.4});
            powerups.splice(i, 1);
            updateUI();
        }
    }

    // Update Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.dx * p.speed * dt;
        p.y += p.dy * p.speed * dt;
        p.life -= dt;

        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

function shoot() {
    player.muzzle = .07; sound.effect('shoot');
    const count = stats.bolts + (player.powerups.multiShotTimer > 0 ? 2 : 0), gap = count > 4 ? .13 : .17;
    const base = aimAngle();
    for (let i = 0; i < count; i++) addBolt(player.x, player.y, base + (i - (count - 1) / 2) * gap, stats.damage * stats.power, stats.pierce);
}
function addBolt(x, y, angle, damage, pierce = 0) {
    bullets.push({ x, y, previousX: x, previousY: y, dx: Math.cos(angle), dy: Math.sin(angle), speed: 600, size: 4, damage, pierce });
}

/** Returns true if the enemy died. */
function damageEnemy(e, amount) {
    if (e.health <= 0 || e.entering || e.spawnTime > 0 || !enemies.includes(e)) return false;
    e.health -= amount;
    // Blink rather than stay white under constant fire.
    if (!(e.flashRest > 0)) { e.hitFlash = .07; e.flashRest = .22; }
    // Half-way through a boss fight, a repair kit gives a second wind.
    if (e.boss && !e.halfway && e.health > 0 && e.health < e.maxHealth / 2) { e.halfway = true; spawnPowerup(WORLD_W / 2, WORLD_H / 2, 'health'); }
    if (e.health > 0) return false;
    killEnemy(e);
    return true;
}
function blast(x, y, radius, damage, color = '#ff8a4d') {
    addEffect({ x, y, kind: 'flash', color, size: radius * 1.5, life: .2 });
    addEffect({ x, y, kind: 'ring', color, size: radius, life: .35 });
    createParticles(x, y, color, 14); ripple(x, y, radius * .25);
    for (const e of [...enemies]) if (Math.hypot(e.x - x, e.y - y) < radius + e.size) damageEnemy(e, damage);
}
function cutShots(x, y, radius) {
    shots = shots.filter(s => {
        if (Math.hypot(s.x - x, s.y - y) > radius + s.size) return true;
        createParticles(s.x, s.y, COLORS.shot, 3);
        return false;
    });
}

// ---------------------------
// Upgrades
// ---------------------------

const upgradeScreen = document.getElementById('upgrade-screen');
function applyUpgrades() {
    stats = shipStats(owned, shipById(player.ship));
    player.speed = stats.speed; player.maxHealth = stats.maxHealth;
}
function openOffers() {
    announcementTime = 0;
    sound.hush(true);
    offers = offer(owned, Math.random, level === 1); choosing = paused = true; offeredAt = performance.now();
    [0, 1, 2].forEach(i => {
        const card = document.getElementById('offer-' + i), id = offers[i];
        card.hidden = !id;
        if (!id) return;
        const info = upgradeInfo(id), level = (owned[id] || 0) + 1;
        card.style.setProperty('--tint', info.color);
        document.getElementById('offer-name-' + i).textContent = info.name;
        document.getElementById('offer-level-' + i).textContent = level === 1 ? 'NEW' : 'LEVEL ' + level + (level === info.max ? ' · MAX' : '');
        document.getElementById('offer-text-' + i).textContent = info.text(level);
        drawUpgradeIcon(document.getElementById('offer-icon-' + i), id);
    });
    document.getElementById('upgrade-wave').textContent = 'WAVE ' + level + ' CLEARED';
    upgradeScreen.hidden = false;
    upgradeScreen.focus();
}
function closeOffers() { choosing = false; upgradeScreen.hidden = true; }
function choose(index) {
    // Ignore a tap or key press that was meant for the fight.
    if (!choosing || !offers[index] || performance.now() - offeredAt < 400) return;
    const id = offers[index];
    owned[id] = (owned[id] || 0) + 1;
    applyUpgrades(); sound.hush(false); sound.effect('choose');
    achieve('build', Object.keys(owned).length, true);
    if (owned[id] === upgradeInfo(id).max) achieve('maxed');
    if (id === 'hull') player.health = Math.min(player.maxHealth, player.health + 40);
    if (id === 'overdrive') player.health = Math.min(player.maxHealth, player.health + 20);
    if (id === 'shield') { arsenal.shieldWait = 0; }
    closeOffers();
    paused = false; clock.reset(); lastTime = performance.now();
    canvas.focus();
    level++; startWave();
}
[0, 1, 2].forEach(i => document.getElementById('offer-' + i).addEventListener('click', () => choose(i)));

// What enemies may see and do.
const arena = {
    player, random: Math.random,
    get W() { return WORLD_W; }, get H() { return WORLD_H; }, get wave() { return level; },
    shot(x, y, angle, speed, damage) {
        sound.effect('foeShot');
        if (shots.length < 220) shots.push({ x, y, dx: Math.cos(angle), dy: Math.sin(angle), speed, damage, size: 6, age: 0 });
    },
    spawn: addEnemy,
    hazard(h) { hazards.push({ ...h, age: 0 }); },
    // For the ship's own weapons.
    get enemies() { return enemies; }, get power() { return stats.power; },
    strike: damageEnemy, blast, cutShots, bolt: addBolt
};

function addEnemy(kind, x, y) {
    const e = makeEnemy(kind, level, x, y);
    e.color = COLORS[kind];
    enemies.push(e);
    return e;
}

function spawnEnemy() {
    const kind = spawnQueue.shift() || 'mauler';
    if (kind === 'boss') { enemies.push(makeBoss(level, WORLD_W)); return; }
    const edge = Math.floor(Math.random() * 4), along = Math.random();
    if (edge === 0) addEnemy(kind, along * WORLD_W, -30);
    else if (edge === 1) addEnemy(kind, WORLD_W + 30, along * WORLD_H);
    else if (edge === 2) addEnemy(kind, along * WORLD_W, WORLD_H + 30);
    else addEnemy(kind, -30, along * WORLD_H);
}

function startWave() {
    spawnQueue = waveRoster(level); waveSize = spawnQueue.length; waveBreak = 0;
    const boss = level % BOSS_EVERY === 0, sector = sectorOf(level);
    enemySpawnTimer = boss ? 1.6 : 1; hullLost = false;
    sound.song(boss ? 'boss' : SECTOR_SONGS[sector]);
    if (boss) sound.effect('warning');
    if (boss) announce('WARNING', makeBoss(level, WORLD_W).name);
    else announce('WAVE ' + level, level === 1 || sector !== sectorOf(level - 1) ? SECTORS[sector].name : '');
}

function stepWave(dt) {
    if (waveBreak > 0) {
        waveBreak -= dt;
        if (waveBreak <= 0) openOffers();
        return;
    }
    enemySpawnTimer -= dt;
    if (spawnQueue.length) {
        if (enemySpawnTimer <= 0 && enemies.length < crowdLimit(level)) { spawnEnemy(); enemySpawnTimer = spawnDelay(level); }
    } else if (!enemies.length) {
        waveBreak = 1.8; shots = []; hazards = [];
        const bonus = level * 10;
        score += bonus;
        announce('WAVE CLEARED', '+' + bonus); sound.effect('clear');
        if (level >= 3 && !hullLost) achieve('cleanWaves');
        if (level % BOSS_EVERY === 0 && !hullLost) achieve('cleanBosses');
        if (level >= 5 && player.health <= 20) achieve('brink');
        achieve('score', score, true); saveProgress(progress, storage);
        // A repair kit after every second wave, and always after a boss.
        if (level % 2 === 0 || level % BOSS_EVERY === 0) spawnPowerup(WORLD_W / 2, WORLD_H / 2, 'health');
    }
}

/** Returns true if the hit ended the run. */
function hurtPlayer(damage) {
    if (arsenal.shieldUp) {
        sound.effect('shieldBreak');
        arsenal.shieldUp = false; arsenal.shieldWait = 20 - owned.shield * 4;
        player.invulnerable = .7; shake = Math.max(shake, .5);
        addEffect({ x: player.x, y: player.y, kind: 'ring', color: '#5aa2ff', size: 80, life: .4 }); ripple(player.x, player.y, 14);
        return false;
    }
    player.health = Math.max(0, player.health - damage); hullLost = true; sound.effect('hurt');
    player.invulnerable = .85;
    damageFlash = .25; shake = Math.max(shake, 1);
    labels.push({ x: player.x, y: player.y - 28, text: '−' + damage, color: '#ff91a4', life: .8 });
    updateUI();
    if (player.health > 0) return false;
    explode(player.x, player.y, COLORS.ship, 30);
    sound.effect('explode', .9);
    triggerGameOver();
    return true;
}

function killEnemy(e) {
    enemies.splice(enemies.indexOf(e), 1);
    explode(e.x, e.y, e.color, e.size); sound.effect('explode', e.boss ? 1 : e.size / 50);
    recentKills = recentKills.filter(t => t > elapsed - 1); recentKills.push(elapsed);
    achieve('kills'); achieve('burst', recentKills.length, true);
    if (e.boss) achieve(e.kind);
    shake = Math.max(shake, .35);
    score += e.scoreValue;
    labels.push({ x: e.x, y: e.y, text: '+' + e.scoreValue, color: '#a4eee3', life: .7 });
    if (e.kind === 'brood') for (let i = 0; i < 3; i++) {
        const a = i / 3 * Math.PI * 2 + Math.random();
        addEnemy('mite', e.x + Math.cos(a) * 16, e.y + Math.sin(a) * 16).spawnTime = 0;
    }
    if (e.boss) {
        // Its helpers and everything it fired go with it.
        for (const other of enemies) explode(other.x, other.y, other.color, other.size);
        for (let i = 0; i < 5; i++) explode(e.x + (Math.random() - .5) * 110, e.y + (Math.random() - .5) * 110, e.color, 22);
        // Emptied in place, because the caller is still walking through the list.
        enemies.length = 0; spawnQueue = []; shots = []; hazards = [];
        shake = 1.5;
        spawnPowerup(e.x - 30, e.y, 'rapidFire'); spawnPowerup(e.x + 30, e.y, 'multiShot');
    } else if (e.kind !== 'mite' && Math.random() < stats.drops) spawnPowerup(e.x, e.y);
    updateUI();
}

// ---------------------------
// Missions, hangar and sound settings
// ---------------------------

function achieve(stat, amount = 1, isBest = false) {
    const won = record(progress, stat, amount, isBest);
    for (const m of won.missions) toasts.push(['MISSION COMPLETE  ★', m.name]);
    for (const ship of won.ships) toasts.push(['NEW SHIP UNLOCKED', ship.name]);
    if (won.missions.length) { sound.effect('mission'); saveProgress(progress, storage); }
}
const toastBox = document.getElementById('toast');
function stepToasts(dt) {
    toastTime -= dt;
    if (toastTime > 0) return;
    const next = toasts.shift();
    toastBox.hidden = !next;
    if (!next) return;
    document.getElementById('toast-title').textContent = next[0];
    document.getElementById('toast-text').textContent = next[1];
    toastTime = 2.8;
}

let shownShip = SHIPS.findIndex(s => s.id === progress.ship);
function showHangar() {
    const ship = SHIPS[shownShip], open = unlocked(progress, ship), count = stars(progress);
    drawHangarShip(document.getElementById('hangar-art'), ship.id, !open);
    document.getElementById('ship-name').textContent = ship.name;
    document.getElementById('ship-text').textContent = open ? ship.text : `${ship.text} Unlocks at ${ship.stars} stars; you have ${count}.`;
    document.getElementById('ship-state').textContent = open ? `SHIP ${shownShip + 1} OF ${SHIPS.length}` : 'LOCKED';
    document.getElementById('missions-count').textContent = `★ ${count} / ${MISSIONS.length}`;
}
function browseShips(step) {
    shownShip = (shownShip + step + SHIPS.length) % SHIPS.length;
    // A locked ship can be looked at; the last one chosen still flies.
    if (unlocked(progress, SHIPS[shownShip])) { progress.ship = SHIPS[shownShip].id; saveProgress(progress, storage); }
    sound.effect('click'); showHangar();
}
document.getElementById('ship-back').addEventListener('click', () => browseShips(-1));
document.getElementById('ship-next').addEventListener('click', () => browseShips(1));

const missionScreen = document.getElementById('mission-screen');
function showMissions(open) {
    missionScreen.hidden = !open; sound.effect('click');
    if (!open) { document.getElementById('missions-btn').focus(); return; }
    document.getElementById('mission-list').innerHTML = MISSIONS.map(m => {
        const value = missionValue(progress, m), done = isDone(progress, m);
        return `<li class="${done ? 'done' : ''}"><span class="star" aria-hidden="true">★</span><div><strong>${m.name}</strong><span>${m.text}</span>${done || m.goal === 1 ? ''
            : `<progress max="${m.goal}" value="${value}"></progress>`}</div><small>${done ? 'Done' : m.goal === 1 ? '' : value.toLocaleString('en') + ' / ' + m.goal.toLocaleString('en')}</small></li>`;
    }).join('');
    const next = SHIPS.find(s => !unlocked(progress, s));
    document.getElementById('mission-note').textContent = next ? `Each mission earns a star. ${next.name} unlocks at ${next.stars} stars.` : 'Every ship is unlocked.';
    missionScreen.scrollTop = 0; document.getElementById('missions-close').focus();
}
document.getElementById('missions-btn').addEventListener('click', () => showMissions(true));
document.getElementById('missions-close').addEventListener('click', () => showMissions(false));

const soundButtons = [['music', 'Music'], ['effects', 'Sounds']].flatMap(([key, label]) => ['menu', 'pause'].map(place => {
    const button = document.getElementById(place + '-' + key);
    button.addEventListener('click', () => { progress[key] = !progress[key]; refreshSound(); sound.effect('click'); });
    return { button, key, label };
}));
function refreshSound() {
    for (const { button, key, label } of soundButtons) {
        button.textContent = label + (progress[key] ? ' on' : ' off');
        button.setAttribute('aria-pressed', String(progress[key]));
    }
    sound.refresh(); saveProgress(progress, storage);
}
// Browsers allow sound only after the player has touched the page.
for (const type of ['pointerup', 'keydown']) window.addEventListener(type, () => sound.unlock(), true);

const bossBar = document.getElementById('boss-bar');
function bossUI() {
    const boss = enemies.find(e => e.boss);
    bossBar.hidden = !boss;
    if (!boss) return;
    document.getElementById('boss-name').textContent = boss.name;
    const meter = document.getElementById('boss-meter');
    meter.max = boss.maxHealth; meter.value = Math.max(0, boss.health);
}

function spawnPowerup(x, y, wanted) {
    const types = [
        { type: 'health', color: COLORS.health },
        { type: 'rapidFire', color: COLORS.rapidFire },
        { type: 'multiShot', color: COLORS.multiShot }
    ];
    const pick = types.find(t => t.type === wanted) || types[Math.floor(Math.random() * types.length)];

    powerups.push({
        x: x,
        y: y,
        type: pick.type,
        color: pick.color,
        size: 10,
        life: 10 // disappears after 10 seconds
    });
}

// Looks only: nothing here changes how the game plays.
function addEffect(effect) {
    if (particles.length < 400) particles.push({ dx: 0, dy: 0, speed: 0, ...effect, maxLife: effect.life });
}
function ripple(x, y, power) {
    if (ripples.length > 9) ripples.shift();
    ripples.push({ x, y, power, age: 0, life: .9 });
}
function explode(x, y, color, size) {
    addEffect({ x, y, kind: 'flash', color, size: size * 4.5, life: .22 });
    addEffect({ x, y, kind: 'ring', color, size: size * 3.4, life: .42 });
    for (let i = 0; i < 6; i++) {
        const angle = Math.random() * Math.PI * 2;
        addEffect({ x, y, kind: 'shard', color, size: size * (.2 + Math.random() * .25), life: .4 + Math.random() * .4,
            dx: Math.cos(angle), dy: Math.sin(angle), speed: 50 + Math.random() * 130, spin: Math.random() * 16 - 8 });
    }
    createParticles(x, y, color, 22);
    ripple(x, y, size * .9);
}

function createParticles(x, y, color, count) {
    count = Math.min(count, Math.max(0, 400 - particles.length));
    for (let i = 0; i < count; i++) {
        let angle = Math.random() * Math.PI * 2;
        particles.push({
            x: x,
            y: y,
            dx: Math.cos(angle),
            dy: Math.sin(angle),
            speed: Math.random() * 150 + 50,
            life: Math.random() * 0.3 + 0.1,
            maxLife: 0.4,
            color: color
        });
    }
}

function triggerGameOver() {
    gameOver = true; sound.song('title'); sound.effect('over');
    achieve('score', score, true); saveProgress(progress, storage);
    drawBuild(document.getElementById('final-build'), owned);
    clearKeys();
    finalScoreElement.textContent = score + ' points · Wave ' + level + ' · ' + Math.floor(elapsed) + 's survived';

    // High Score logic
    if (isHighScore('survival', score)) {
        mainMenuBtn.style.display = 'none';
        document.getElementById('retry-btn').hidden = true;
        gameOverLeaderboardElement.style.display = 'none';
        hsInputSection.style.display = 'flex';
        hsInitials.value = '';

        hsSubmitBtn.onclick = () => {
            const initials = hsInitials.value.trim().toUpperCase().substring(0, 3);
            if (initials.length > 0) {
                saveHighScore('survival', initials, score);
                showPostGameLeaderboard();
            }
        };
    } else {
        showPostGameLeaderboard();
    }

    gameOverElement.style.display = 'flex';
    if (hsInputSection.style.display !== 'none') hsInitials.focus();
    else mainMenuBtn.focus();
}

function showPostGameLeaderboard() {
    hsInputSection.style.display = 'none';
    mainMenuBtn.style.display = 'block';
    document.getElementById('retry-btn').hidden = false;
    gameOverLeaderboardElement.style.display = 'block';
    gameOverLeaderboardElement.innerHTML = generateLeaderboardHTML('survival');
    document.getElementById('retry-btn').focus();
}

// ---------------------------
// Drawing Logic
// ---------------------------

const heroCanvas = document.getElementById('hero-art');
const heroContext = heroCanvas.getContext('2d');
function draw() {
    if (!gameStarted) {
        const W = heroCanvas.clientWidth, H = heroCanvas.clientHeight, density = Math.min(2, window.devicePixelRatio || 1);
        if (W && H) {
            if (heroCanvas.width !== Math.round(W * density) || heroCanvas.height !== Math.round(H * density)) {
                heroCanvas.width = Math.round(W * density); heroCanvas.height = Math.round(H * density);
            }
            heroContext.setTransform(density, 0, 0, density, 0, 0);
            drawHero(heroContext, W, H, performance.now() / 1000, reducedMotion.matches, progress.ship);
        }
    }
    drawArena(ctx, { arsenal, player, enemies, shots, hazards, bullets, particles, powerups, labels,
        width: WORLD_W, height: WORLD_H, aimAngle: aimAngle(),
        stick: stick && { ...stick, radius: STICK_RADIUS / worldScale },
        shake, ripples, level: gameStarted ? level : 1, announcementDetail,
        hidePlayer: !gameStarted || gameOver,
        time: effectTime, damageFlash, announcement, announcementTime,
        reducedMotion: reducedMotion.matches });
}

function resizeCanvas() {
    const cssWidth = canvas.clientWidth, cssHeight = canvas.clientHeight;
    const next = arenaSize(cssWidth, cssHeight);
    if (next.width !== WORLD_W || next.height !== WORLD_H) {
        const turned = (next.width > next.height) !== (WORLD_W > WORLD_H);
        // Keep everything at the same relative place when the window changes shape.
        const sx = next.width / WORLD_W, sy = next.height / WORLD_H;
        for (const item of [player, ...enemies, ...shots, ...hazards, ...arsenal.missiles, ...arsenal.drones, ...bullets, ...particles, ...powerups, ...labels]) {
            item.x *= sx; item.y *= sy;
        }
        mouse.x *= sx; mouse.y *= sy;
        stick = null;
        WORLD_W = next.width; WORLD_H = next.height;
        if (turned) setPaused(true);
    }
    worldScale = cssWidth ? cssWidth / WORLD_W : 1;
    // Sharp on phones, but never more pixels than the glow effects can afford.
    const density = Math.min(2, window.devicePixelRatio || 1,
        Math.sqrt(3.6e6 / Math.max(1, cssWidth * cssHeight))) * quality;
    canvas.width = Math.round(WORLD_W * worldScale * density);
    canvas.height = Math.round(WORLD_H * worldScale * density);
    ctx.setTransform(worldScale * density, 0, 0, worldScale * density, 0, 0);
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// ---------------------------
// Input Listeners
// ---------------------------

window.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea')) return;
    if (e.code === 'KeyM' && !e.repeat) { // mute or unmute everything
        const on = !(progress.music || progress.effects);
        progress.music = progress.effects = on; refreshSound(); return;
    }
    if (!missionScreen.hidden) { if (e.code === 'Escape') showMissions(false); return; }
    if (gameStarted && !gameOver && ['KeyP', 'Escape'].includes(e.code)) {
        e.preventDefault(); if (!e.repeat) setPaused(!paused); return;
    }
    if (gameStarted && !gameOver && !paused && ['ShiftLeft', 'ShiftRight'].includes(e.code)) {
        e.preventDefault(); if (!e.repeat) dash(); return;
    }
    if (choosing) {
        if (!e.repeat && /^(Digit|Numpad)[123]$/.test(e.code)) choose(Number(e.code.slice(-1)) - 1);
        const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1, KeyA: -1, KeyD: 1 }[e.code];
        if (step) {
            e.preventDefault();
            if (!e.repeat) { const at = offers.findIndex((_, i) => document.activeElement?.id === 'offer-' + i); document.getElementById('offer-' + (at < 0 ? step > 0 ? 0 : offers.length - 1 : (at + step + offers.length) % offers.length)).focus(); }
        }
    }
    // A key still held from the fight must not press a button on the results or pause screen.
    if (paused || gameOver) {
        if (e.repeat && ['Space', 'Enter'].includes(e.code)) e.preventDefault();
        return;
    }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        if (gameStarted || e.target === canvas) {
            e.preventDefault(); // Keep gameplay keys from scrolling the page.
        }
    }

    if (!gameStarted && e.code === 'Space' && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        if (!gameOver) {
            startGame();
        }
        return;
    }

    if (!gameStarted || !(e.code in keys)) return;
    setInputMode('keyboard');
    if (e.code === 'Space') mouse.aiming = false;
    keys[e.code] = true;
});

window.addEventListener('keyup', (e) => {
    if (e.code in keys) keys[e.code] = false;
});

// Touch: drag anywhere on the arena to steer. The dash button takes a second finger.
function toWorld(e) {
    const box = canvas.getBoundingClientRect();
    return { x: (e.clientX - box.left) / worldScale, y: (e.clientY - box.top) / worldScale };
}
canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    e.preventDefault(); // no emulated mouse events, so a tap is never a mouse shot
    setInputMode('touch');
    mouse.aiming = false;
    if (stick || !gameStarted || paused || gameOver) return;
    const { x, y } = toWorld(e);
    stick = { id: e.pointerId, originX: x, originY: y, x, y };
    canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
    if (!stick || e.pointerId !== stick.id) return;
    Object.assign(stick, toWorld(e));
    // Drag the base along, so turning around never needs a long swipe back.
    const dx = stick.x - stick.originX, dy = stick.y - stick.originY;
    const extra = 1 - STICK_RADIUS / worldScale / Math.hypot(dx, dy);
    if (extra > 0) { stick.originX += dx * extra; stick.originY += dy * extra; }
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => {
    if (stick && e.pointerId === stick.id) stick = null;
});
dashButton.addEventListener('pointerdown', (e) => { e.preventDefault(); dash(); });

// Mouse: hold the left button to fire at the cursor, right button to dash.
canvas.addEventListener('mousedown', (e) => {
    if (!gameStarted || paused || gameOver) return;
    e.preventDefault(); canvas.focus();
    setInputMode('keyboard');
    if (e.button === 2) dash();
    if (e.button === 0) { Object.assign(mouse, toWorld(e)); mouse.firing = mouse.aiming = true; }
});
window.addEventListener('mousemove', (e) => { Object.assign(mouse, toWorld(e)); });
window.addEventListener('mouseup', (e) => { if (e.button === 0) mouse.firing = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

pauseButton.addEventListener('click', () => setPaused(!paused));
document.getElementById('retry-btn').addEventListener('click', startGame);
document.getElementById('skip-score-btn').addEventListener('click', showPostGameLeaderboard);
document.getElementById('resume-btn').addEventListener('click', () => setPaused(false));
document.getElementById('pause-menu-btn').addEventListener('click', showMenu);
window.addEventListener('blur', () => { clearKeys(); setPaused(true); });
document.addEventListener('visibilitychange', () => {
    sound.sleep(document.hidden);
    if (document.hidden) { clearKeys(); setPaused(true); }
});

// Setup Initial Screen
missionScreen.hidden = true; toastBox.hidden = true;
showHangar(); refreshSound(); sound.song('title');
startLeaderboardElement.innerHTML = generateLeaderboardHTML('survival');

// Setup Initials input handler
hsInitials.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
        hsSubmitBtn.click();
    }
});

// Start loop but don't play
if (animationId) cancelAnimationFrame(animationId);
lastTime = performance.now();
gameLoop(lastTime);
