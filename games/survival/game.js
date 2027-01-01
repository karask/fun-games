// The version keeps a browser from pairing this file with older cached modules.
import { arenaSize, closestTarget, createClock, movePlayer, segmentHitsCircle, stickVector } from './physics.mjs?v=3';
import { drawArena, drawHero } from './renderer.mjs?v=3';
import { COLORS } from './art.mjs';
import { SECTORS, sectorOf } from './scenery.mjs';
import { isHighScore, saveHighScore, generateLeaderboardHTML } from '../../assets/highscore.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const container = document.getElementById('game-container');
let WORLD_W = 800, WORLD_H = 600;
let worldScale = 1; // CSS pixels per world unit
const clock = createClock();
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
    if (!gameStarted || gameOver) return;
    paused = value;
    clearKeys(); clock.reset(); lastTime = performance.now();
    pauseOverlay.hidden = !paused;
    pauseButton.textContent = paused ? 'Resume' : 'Pause';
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
    player.dashCooldown = 2;
    player.invulnerable = Math.max(player.invulnerable, .22);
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

let enemySpawnTimer = 0;
let baseEnemySpawnRate = 1.0; // seconds

function initGame() {
    gameStarted = false;
    gameOver = false;
    score = 0;
    level = 1;
    paused = false; elapsed = 0; effectTime = 0; damageFlash = 0;
    labels = []; trailTimer = 0;
    clearKeys(); clock.reset();
    pauseOverlay.hidden = true;
    pauseButton.textContent = 'Pause';
    announce('ARENA ONLINE', SECTORS[0].name);
    shake = 0; ripples = []; player.heading = -Math.PI / 2; player.muzzle = 0;
    player.vx = 0; player.vy = 0; player.aimX = 1; player.aimY = 0;
    player.dashTime = 0; player.dashCooldown = 0; player.invulnerable = 0;

    player.x = WORLD_W / 2;
    player.y = WORLD_H / 2;
    player.health = 100;
    player.cooldown = 0;
    player.powerups = { rapidFireTimer: 0, multiShotTimer: 0 };

    enemies = [];
    bullets = [];
    particles = [];
    powerups = [];

    enemySpawnTimer = 1;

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
    paused = false; pauseOverlay.hidden = true; clearKeys();
    startScreenElement.style.display = 'flex';
    startLeaderboardElement.innerHTML = generateLeaderboardHTML('survival');
    enemies = []; bullets = []; particles = []; powerups = []; labels = [];
    announcementTime = 0; damageFlash = 0;
    player.x = WORLD_W / 2; player.y = WORLD_H / 2;
    document.querySelector('.start-button').focus();
}
window.showMenu = showMenu;

function updateUI() {
    scoreElement.textContent = score;
    levelElement.textContent = level;
    healthElement.textContent = Math.max(0, Math.floor(player.health));
    document.getElementById('health-meter').value = player.health;
    document.getElementById('time-val').textContent = Math.floor(elapsed / 60) + ':' + String(Math.floor(elapsed % 60)).padStart(2, '0');
    document.getElementById('dash-status').textContent = player.dashCooldown > 0 ? 'DASH ' + player.dashCooldown.toFixed(1) + 's' : 'DASH READY';
    document.getElementById('dash-meter').value = 2 - player.dashCooldown;
    dashButton.style.setProperty('--charge', 1 - player.dashCooldown / 2);
    document.getElementById('level-meter').value = score % 200;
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
        player.cooldown = player.fireRate * fireRateMod;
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

    // Spawn Enemies
    enemySpawnTimer -= dt;
    let currentSpawnRate = Math.max(0.2, baseEnemySpawnRate - (level * 0.05));
    if (enemySpawnTimer <= 0) {
        spawnEnemy();
        enemySpawnTimer = currentSpawnRate;
    }

    // Update Enemies & Check Collisions
    for (let i = enemies.length - 1; i >= 0; i--) {
        let e = enemies[i];

        e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.spawnTime > 0) { e.spawnTime -= dt; continue; }
        // Move towards player
        let edx = player.x - e.x;
        let edy = player.y - e.y;
        let dist = Math.sqrt(edx * edx + edy * edy);

        if (dist > 0) {
            e.x += (edx / dist) * e.speed * dt;
            e.y += (edy / dist) * e.speed * dt;
        }

        // Use positions after movement and allow a brief recovery after a hit.
        dist = Math.hypot(player.x - e.x, player.y - e.y);
        if (dist < player.size + e.size && player.invulnerable <= 0) {
            player.health = Math.max(0, player.health - e.damage);
            player.invulnerable = .85;
            damageFlash = .25;
            labels.push({x:player.x,y:player.y-28,text:'−'+e.damage,color:'#ff91a4',life:.8});
            updateUI();
            explode(e.x, e.y, e.color, e.size);
            shake = 1;
            enemies.splice(i, 1); // destroyed on impact
            if (player.health <= 0) {
                triggerGameOver();
                return;
            }
            continue; // skip other updates for this enemy
        }

        // Check collision with bullets
        for (let j = bullets.length - 1; j >= 0; j--) {
            let b = bullets[j];
            if (segmentHitsCircle(b.previousX, b.previousY, b.x, b.y, e.x, e.y, e.size + b.size)) {
                // Hit!
                e.health -= b.damage;
                e.hitFlash = .09;
                bullets.splice(j, 1);
                createParticles(b.x, b.y, e.color, 5);

                if (e.health <= 0) {
                    // Enemy dies
                    explode(e.x, e.y, e.color, e.size);
                    shake = Math.max(shake, .35);
                    score += e.scoreValue;
                    labels.push({x:e.x,y:e.y,text:'+'+e.scoreValue,color:'#a4eee3',life:.7});
                    checkLevelUp();
                    updateUI();

                    // Drop chance - increases with difficulty (level)
                    let dropChance = 0.1 + (level * 0.03); // Base 13% at lvl 1, +3% per level
                    if (Math.random() < Math.min(0.5, dropChance)) spawnPowerup(e.x, e.y);

                    enemies.splice(i, 1);
                    break;
                }
            }
        }
    }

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

        if (pDist < 90 && pDist > 0) {
            const pull = Math.min(pDist, 180 * dt);
            p.x += pdx / pDist * pull; p.y += pdy / pDist * pull;
        }
        if (pDist < player.size + p.size) {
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
    const isMulti = player.powerups.multiShotTimer > 0;
    player.muzzle = .07;
    const bulletCount = isMulti ? 3 : 1;
    const spreadAngle = 0.2; // roughly 11 degrees

    const baseAngle = aimAngle();

    for (let i = 0; i < bulletCount; i++) {
        let angle = baseAngle;
        if (isMulti) {
            angle = baseAngle - spreadAngle + (i * spreadAngle);
        }

        bullets.push({
            x: player.x,
            y: player.y,
            dx: Math.cos(angle),
            dy: Math.sin(angle),
            speed: 600,
            size: 4,
            damage: 25,
            color: '#fff'
        });
    }
}

function spawnEnemy() {
    // Determine spawn location outside canvas
    let edge = Math.floor(Math.random() * 4);
    let ex, ey;

    if (edge === 0) { ex = Math.random() * WORLD_W; ey = -30; } // top
    else if (edge === 1) { ex = WORLD_W + 30; ey = Math.random() * WORLD_H; } // right
    else if (edge === 2) { ex = Math.random() * WORLD_W; ey = WORLD_H + 30; } // bottom
    else { ex = -30; ey = Math.random() * WORLD_H; } // left

    // Randomize enemy type slightly based on level
    let isFast = Math.random() < Math.min(.45, level * 0.05);

    enemies.push({
        x: ex,
        y: ey,
        size: isFast ? 12 : 18,
        speed: isFast ? 220 : Math.min(190, 120 + (level * 7)),
        health: isFast ? 40 : Math.min(240, 60 + (level * 12)),
        maxHealth: isFast ? 40 : Math.min(240, 60 + (level * 12)),
        kind: isFast ? 'wasp' : Math.random() < .5 ? 'mauler' : 'stalker',
        isFast, spawnTime: .65, phase: Math.random(), hitFlash: 0,
        damage: 15,
        scoreValue: isFast ? 20 : 10,
    });
    const added = enemies[enemies.length - 1];
    added.color = COLORS[added.kind];
}

function spawnPowerup(x, y) {
    const types = [
        { type: 'health', color: COLORS.health },
        { type: 'rapidFire', color: COLORS.rapidFire },
        { type: 'multiShot', color: COLORS.multiShot }
    ];
    let pick = types[Math.floor(Math.random() * types.length)];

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

function checkLevelUp() {
    while (score >= level * 200) {
        level++;
        const sector = sectorOf(level);
        announce('LEVEL ' + level, sector !== sectorOf(level - 1) ? 'ENTERING ' + SECTORS[sector].name : 'THREAT RISING');
        updateUI();
    }
}

function triggerGameOver() {
    gameOver = true;
    clearKeys();
    finalScoreElement.textContent = score + ' points · Level ' + level + ' · ' + Math.floor(elapsed) + 's survived';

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
            drawHero(heroContext, W, H, performance.now() / 1000, reducedMotion.matches);
        }
    }
    drawArena(ctx, { player, enemies, bullets, particles, powerups, labels,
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
        for (const item of [player, ...enemies, ...bullets, ...particles, ...powerups, ...labels]) {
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
    if (gameStarted && !gameOver && ['KeyP', 'Escape'].includes(e.code)) {
        e.preventDefault(); if (!e.repeat) setPaused(!paused); return;
    }
    if (gameStarted && !gameOver && !paused && ['ShiftLeft', 'ShiftRight'].includes(e.code)) {
        e.preventDefault(); if (!e.repeat) dash(); return;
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
    if (document.hidden) { clearKeys(); setPaused(true); }
});

// Setup Initial Screen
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
