'use strict';
import { createSound } from './audio.mjs';
import { createClock, sweepCircleRect, paddleBounce, pointerPosition } from './physics.mjs';
import { arenaFor, fitArena } from './layout.mjs';
import { createProgress, count } from './progress.mjs';
import { actionFor, createDrag } from './controls.mjs';
import { WORLDS, LEVELS_PER_WORLD, worldOf } from './worlds.mjs';
import { waveData, waveWorld } from './endless.mjs';
import { createBoss, updateBoss, placeBoss, bossParts, hurtBoss, JAM_TIME } from './bosses.mjs';
import { LEVEL_DATA, levelLabel, COLS, typeOf, isTarget, isSolid, isThere, slideOffset } from './levels.mjs';
import { createScene } from './scene.mjs';
import { brickColor } from './sprites.mjs';
import { shatter } from './shards.mjs';
import { menuMoment } from './menu-scene.mjs';
import { getHighScores, isHighScore, saveHighScore, generateLeaderboardHTML } from '../../assets/highscore.js';

// ─────────────────────────────────────────────
//  CONSTANTS & CONFIG
// ─────────────────────────────────────────────
const W = 800;
// These follow the shape of the screen; see layout.mjs.
let arena = arenaFor(0, 0);
let H = arena.height;
let PADDLE_H = arena.paddleH;
let BALL_RADIUS = arena.ballR;
let BRICK_H = arena.brickH;
let BRICK_START_Y = arena.brickY;
const BRICK_W = 70, BRICK_GAP = 5;
const BRICK_START_X = (W - COLS * BRICK_W - (COLS - 1) * BRICK_GAP) / 2;
const MAX_LIVES = 3;
const MAX_LEVELS = LEVEL_DATA.length;
const HIGH_SCORE_KEY = 'neon_breakout_hs';
// When play stalls, lightning breaks a brick (times in 60 Hz frames).
const LAST_BRICKS = 3;
const STRIKE_AFTER = 20 * 60, STRIKE_AFTER_LAST = 12 * 60;
const GATE_TIME = 9 * 60, REGROW_TIME = 11 * 60;
const MAX_TRIPS = 4;
const STEER_RATE = .012;
// Every eight hits in a row add one to the multiplier.
const COMBO_STEP = 8, MAX_MULTIPLIER = 5;
const COMBO_COLORS = ['#ffffff', '#ffffff', '#ffe27a', '#ffb13d', '#ff6a9c', '#c78bff'];
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false });
const scene = createScene();
const menuScene = createScene();
const sound = createSound();
const clock = createClock();
const progress = createProgress(window.localStorage, MAX_LEVELS, MAX_LIVES);
const drag = createDrag();
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// ─────────────────────────────────────────────
//  SCORES & BOOSTS
// ─────────────────────────────────────────────
// Points for the brick colors 1 to 7; how they look depends on the world.
const COLOR_SCORES = [10, 20, 30, 50, 40, 25, 35];
const BOOSTS = {
    WIDE: { color: '#5b7cff', label: 'WIDE PADDLE' },
    SHIELD: { color: '#3fc8f0', label: 'SHIELD' },
    FIRE: { color: '#ff6a1f', label: 'FIREBALL' },
    ROCKET: { color: '#ffcf3a', label: 'ROCKETS' },
    SLOW: { color: '#2ed573', label: 'SLOW BALL' },
    MULTI: { color: '#ff5fc0', label: 'MULTI BALL' },
    LASER: { color: '#ff4757', label: 'LASER' },
    LIFE: { color: '#ff6b8a', label: '+ LIFE', weight: .5 },
    SMALL: { color: '#ffb02e', label: 'SMALL BALL' },
    THROUGH: { color: '#8fd62a', label: 'THROUGH BALL' },
    MAGNET: { color: '#a98bff', label: 'MAGNET' },
};

// ─────────────────────────────────────────────
//  GAME STATE
// ─────────────────────────────────────────────
let state = {
    phase: 'start',   // start | playing | paused | levelclear | gameover | victory
    level: 1,
    score: 0,
    lives: MAX_LIVES,
    highScore: 0,
    combo: 0, bestCombo: 0,
    endless: 0,             // The seed of an endless run; 0 in the normal game. Levels are then waves.
    replay: false,          // Playing an earlier level again, without touching the saved run.
    levelStart: 0, lostLife: false,
};
const gameId = () => state.endless ? 'breakout_endless' : 'breakout';
const highs = {
    breakout: Math.max(Number(localStorage.getItem(HIGH_SCORE_KEY) || 0), getHighScores('breakout')[0]?.score || 0),
    breakout_endless: getHighScores('breakout_endless')[0]?.score || 0,
};
state.highScore = highs.breakout;
const levelData = level => state.endless ? waveData(level, state.endless) : LEVEL_DATA[level - 1];
const worldAt = level => state.endless ? waveWorld(level) : worldOf(level);
const labelAt = level => state.endless ? String(level) : levelLabel(level);

let paddle, balls, bricks, particles, powerups, lasers, activePowerups;
let keys = {};
let mouseX = W / 2;
let usingKeyboard = false; // true while arrow keys are in use; prevents mouse snap
let animId = null;
let lastTime = 0;
let toastTime = 0;
let effectTime = 0;
let impactRings = [];
let pendingExplosions = [];
let launchDirection = 1;
let stallTime = 0;
let startingBricks = 0;
let strikes = [];
let shards = [];
let portals = [];
let levelTime = 0;
let gateTime = 0;
let boss = null;
let shots = [];
let rockets = [];
let jam = 0;           // Time left with a shrunken paddle.
let shieldHit = 0;
let popups = [];
let shake = 0;
let world = worldOf(1);
let sceneTime = 0;

// ─────────────────────────────────────────────
//  PARTICLE SYSTEM
// ─────────────────────────────────────────────
function spawnParticles(x, y, color, count = 12, speed = 3) {
    count = Math.min(count, Math.max(0, 350 - particles.length));
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const v = speed * (0.4 + Math.random() * 0.8);
        particles.push({
            x, y,
            vx: Math.cos(angle) * v,
            vy: Math.sin(angle) * v,
            r: 2 + Math.random() * 3,
            life: 1,
            decay: 0.025 + Math.random() * 0.03,
            color,
        });
    }
}

function spawnRingParticles(x, y, color, count = 20) {
    count = Math.min(count, Math.max(0, 350 - particles.length));
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const v = 2 + Math.random() * 4;
        particles.push({
            x, y,
            vx: Math.cos(angle) * v,
            vy: Math.sin(angle) * v,
            r: 2 + Math.random() * 2,
            life: 1,
            decay: 0.02 + Math.random() * 0.02,
            color,
        });
    }
}

// ─────────────────────────────────────────────
//  LEVEL BUILDER
// ─────────────────────────────────────────────
function buildBricks(levelIdx) {
    const { rows, slides } = levelData(levelIdx + 1);
    return rows.flatMap((line, row) => [...line].flatMap((mark, col) => {
        const type = typeOf(mark);
        if (!type) return [];
        const baseX = BRICK_START_X + col * (BRICK_W + BRICK_GAP), y = BRICK_START_Y + row * (BRICK_H + BRICK_GAP);
        const colIdx = type === 'basic' ? Number(mark) - 1 : -1;
        const hits = type === 'strong' ? 2 : type === 'unbreakable' || type === 'gate' || type === 'switch' ? Infinity : 1;
        const score = type === 'basic' ? COLOR_SCORES[colIdx] : { strong: 80, explosive: 60, living: 5 }[type] || 0;
        const brick = { x: baseX, baseX, y, w: BRICK_W, h: BRICK_H, row, col, type, hits, maxHits: hits, colIdx, score, slide: slides[row] };
        if (brick.slide) brick.x += slideOffset(brick.slide, 0, BRICK_W + BRICK_GAP);
        return [brick];
    }));
}
function buildPortals(levelIdx) {
    const found = levelData(levelIdx + 1).rows.flatMap((line, row) => [...line].flatMap((mark, col) => 'AB'.includes(mark) ? [{ mark, row, col }] : []));
    for (const portal of found) portal.to = found.find(other => other !== portal && other.mark === portal.mark);
    return placePortals(found);
}
function placePortals(list) {
    for (const portal of list) {
        portal.x = BRICK_START_X + portal.col * (BRICK_W + BRICK_GAP) + BRICK_W / 2;
        portal.y = BRICK_START_Y + portal.row * (BRICK_H + BRICK_GAP) + BRICK_H / 2;
        portal.r = 17 * arena.ui ** .6;
    }
    return list;
}

// ─────────────────────────────────────────────
//  BALL FACTORY
// ─────────────────────────────────────────────
function makeBall(x, y, angle, speed, sticky = false) {
    return {
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: BALL_RADIUS,
        sticky,
        trail: [],
        through: false,
        contacts: new Set(),
    };
}

// ─────────────────────────────────────────────
//  POWERUP FACTORY
// ─────────────────────────────────────────────
const POWERUP_TYPES = Object.keys(BOOSTS);

function spawnPowerup(x, y) {
    const weight = type => BOOSTS[type].weight || 1;
    let pick = Math.random() * POWERUP_TYPES.reduce((sum, type) => sum + weight(type), 0);
    const type = POWERUP_TYPES.find(type => (pick -= weight(type)) < 0) || POWERUP_TYPES[0];
    powerups.push({
        x, y,
        type,
        vy: 1.6 * arena.speed,
        r: 10 * arena.ui,
        life: 1,
        angle: 0,
    });
}

// ─────────────────────────────────────────────
//  GAME INITIALISATION
// ─────────────────────────────────────────────
function initLevel(levelIdx) {
    clock.reset(); keys = {}; mouseX = W / 2; usingKeyboard = false;
    state.combo = 0; toastTime = 0; effectTime = 0; popups = [];
    state.levelStart = state.score; state.lostLife = false;
    impactRings = []; pendingExplosions = []; launchDirection = 1;
    stallTime = 0; strikes = []; shards = []; shake = 0; drag.reset();
    world = worldAt(levelIdx + 1);
    document.getElementById('game-container').style.setProperty('--accent', world.accent);
    document.getElementById('powerup-toast').classList.remove('show');
    const lvl = levelData(levelIdx + 1);

    paddle = {
        x: W / 2,
        y: H - arena.paddleGap,
        w: basePaddleWidth(),
        h: PADDLE_H,
        speed: 13,
        laserCooldown: 0,
    };

    const speed = lvl.ballSpeed * arena.speed;
    state.ballSpeed = speed;
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.5;
    balls = [makeBall(paddle.x, paddle.y - PADDLE_H - BALL_RADIUS - 2, angle, speed, true)];

    levelTime = 0; gateTime = 0;
    boss = lvl.boss ? createBoss(lvl.boss, lvl.hpScale) : null;
    if (boss) placeBoss(boss, arena);
    shots = []; rockets = []; jam = 0; shieldHit = 0;
    bricks = buildBricks(levelIdx);
    portals = buildPortals(levelIdx);
    document.getElementById('level-name').textContent = state.endless ? `Wave ${levelIdx + 1}: ${lvl.name}` : lvl.name;
    document.getElementById('level-tip').textContent = lvl.tip;
    document.getElementById('level-goal').textContent = state.endless ? '' : `★ ${goalOf(levelIdx + 1).toLocaleString('en')} points · ★ lose no life`;
    sound.music(world.id, !!boss);
    startingBricks = countBreakable();
    particles = [];
    powerups = [];
    lasers = [];
    activePowerups = {
        WIDE: 0, SLOW: 0, MULTI: 0, LASER: 0, THROUGH: 0, MAGNET: 0, SMALL: 0, SHIELD: 0, FIRE: 0, ROCKET: 0
    };
}

// Points for the third star: more than the bricks are worth on their own, so it takes combos.
function goalOf(level) {
    const { boss: kind } = LEVEL_DATA[level - 1];
    const bricks = buildBricks(level - 1).filter(isTarget).reduce((sum, brick) => sum + brick.score, 0);
    const fight = kind ? createBoss(kind).maxHp * 50 : 0, prize = kind ? 1000 * (1 + WORLDS.indexOf(worldOf(level))) : 0;
    return Math.ceil(((bricks + fight) * (kind ? 1.3 : 1.6) + prize) / 50) * 50;
}
// The run on the Continue button. Playing an earlier level again leaves it alone.
function saveRun(level) {
    if (state.endless) progress.saveEndless({ wave: level, score: state.score, lives: state.lives, seed: state.endless });
    else if (state.replay && progress.run && level <= progress.run.level) progress.unlock(level);
    else { state.replay = false; progress.startLevel(level, state.score, state.lives); }
}
function saveLives() {
    if (state.endless) { const run = progress.endless.run; if (run) progress.saveEndless({ ...run, lives: state.lives }); }
    else if (!state.replay) progress.setLives(state.lives);
}
function startGame(level = 1, score = 0, lives = MAX_LIVES, { endless = 0, replay = false } = {}) {
    state.endless = endless; state.replay = replay; state.highScore = highs[gameId()];
    sound.setActive(true);
    void sound.unlock().then(() => { if (state.phase === 'playing') sound.play('start'); });
    state.phase = 'playing';
    state.level = level;
    state.score = score;
    state.lives = lives;
    state.combo = 0; state.bestCombo = 0;
    saveRun(level);
    showOverlay(null);
    updateHUD();
    resizeCanvas();
    initLevel(level - 1);
    updateLiveStatus(); lastTime=performance.now();
}
window.startGame = () => startGame();
function startEndless(fresh) {
    const run = fresh ? null : progress.endless.run;
    if (run) startGame(run.wave, run.score, run.lives, { endless: run.seed });
    else startGame(1, 0, MAX_LIVES, { endless: 1 + Math.floor(Math.random() * 1e8) });
}
window.startEndless = startEndless;
window.restartGame = () => state.endless ? startEndless(true) : startGame();
window.continueGame = () => {
    const run = progress.run;
    if (run) startGame(run.level, run.score, run.lives); else startGame();
};
window.retryLevel = () => startGame(state.level, 0, MAX_LIVES, { replay: state.replay });

// From the level clear screen: once more for the missing stars. The next level stays saved.
window.replayLevel = () => startGame(state.level, 0, MAX_LIVES, { replay: true });

function renderProgress() {
    const run = progress.run;
    document.getElementById('continue-btn').hidden = !run;
    document.getElementById('continue-label').textContent = !run ? '' : LEVEL_DATA[run.level - 1].boss ? 'Continue: ' + LEVEL_DATA[run.level - 1].name : 'Continue level ' + levelLabel(run.level);
    document.getElementById('start-label').textContent = run ? 'New game' : 'Start breaking';
    document.getElementById('start-btn').classList.toggle('btn-primary', !run);
    const { best, run: wave } = progress.endless;
    document.getElementById('endless-label').textContent = wave ? `Endless: wave ${wave.wave}` : 'Endless mode';
    document.getElementById('endless-best').textContent = best ? `Best: wave ${best}` : 'New waves every time';
    document.getElementById('endless-new').hidden = !wave;
    document.getElementById('star-total').textContent = `★ ${progress.stars} / ${MAX_LEVELS * 3}`;
    const grid = document.getElementById('level-grid');
    document.getElementById('game-container').style.setProperty('--accent', menuWorld().accent);
    grid.replaceChildren(...WORLDS.map((place, w) => {
        const row = document.createElement('div');
        row.className = 'world-row';
        row.style.setProperty('--world', place.accent);
        const name = document.createElement('span');
        name.textContent = place.name;
        row.append(name, ...Array.from({ length: LEVELS_PER_WORLD }, (_, k) => {
            const level = w * LEVELS_PER_WORLD + k + 1, open = level <= progress.unlocked;
            const button = document.createElement('button');
            button.textContent = levelLabel(level);
            button.classList.toggle('boss-level', !!LEVEL_DATA[level - 1].boss);
            button.disabled = !open;
            const earned = count(progress.starsOf(level)), stars = document.createElement('span');
            stars.className = 'mini-stars'; stars.textContent = '★'.repeat(earned).padEnd(3, '☆');
            if (open) button.append(stars);
            button.setAttribute('aria-label', (LEVEL_DATA[level - 1].boss ? 'Boss: ' + LEVEL_DATA[level - 1].name : 'Level ' + levelLabel(level)) + (open ? `, ${earned} of 3 stars` : ', locked'));
            button.addEventListener('click', () => startGame(level, 0, MAX_LIVES, { replay: !!progress.run && level <= progress.run.level }));
            return button;
        }));
        return row;
    }));
}

function menuRecords() {
    return generateLeaderboardHTML('breakout') + (getHighScores('breakout_endless').length ? '<h3 class="eyebrow">ENDLESS</h3>' + generateLeaderboardHTML('breakout_endless') : '');
}
function showStartScreen() {
    sound.setActive(false);
    state.phase = 'start'; keys = {}; clock.reset();
    pendingExplosions = []; toastTime = 0;
    document.getElementById('powerup-toast').classList.remove('show');
    document.getElementById('start-leaderboard').innerHTML = menuRecords();
    renderProgress();
    showOverlay('start-screen');
}
window.showStartScreen = showStartScreen;

function nextLevel() {
    if (state.level >= MAX_LEVELS) {
        showVictory();
        return;
    }
    // After playing an earlier level again, the saved run goes on where it was.
    if (state.replay && progress.run?.level === state.level + 1) { window.continueGame(); return; }
    state.level++;
    sound.play('start');
    showOverlay(null);
    state.phase = 'playing';
    updateHUD();
    resizeCanvas();
    initLevel(state.level - 1);
    updateLiveStatus();
}
window.nextLevel = nextLevel;

function showVictory() {
    sound.music(null); sound.play('victory');
    state.phase = 'victory';
    document.getElementById('win-score-val').textContent = state.score;
    
    const uiInputBtnContainerId = 'win-buttons';
    const uiInputSectionId = 'win-hs-input';
    const uiInitialsId = 'win-hs-initials';
    const uiSubmitId = 'win-hs-submit';
    const uiLeaderboardId = 'win-leaderboard';
    
    if (isHighScore(gameId(), state.score)) {
        document.getElementById(uiInputBtnContainerId).style.display = 'none';
        document.getElementById(uiLeaderboardId).style.display = 'none';
        document.getElementById(uiInputSectionId).style.display = 'flex';
        document.getElementById(uiInitialsId).value = '';
        
        document.getElementById(uiSubmitId).onclick = () => {
            const initials = document.getElementById(uiInitialsId).value.trim().toUpperCase().substring(0, 3);
            if (initials.length > 0) {
                saveHighScore(gameId(), initials, state.score);
                document.getElementById(uiInputSectionId).style.display = 'none';
                document.getElementById(uiInputBtnContainerId).style.display = 'flex';
                document.getElementById(uiLeaderboardId).style.display = 'block';
                document.getElementById(uiLeaderboardId).innerHTML = generateLeaderboardHTML(gameId());
            }
        };
    } else {
        document.getElementById(uiInputBtnContainerId).style.display = 'flex';
        document.getElementById(uiInputSectionId).style.display = 'none';
        document.getElementById(uiLeaderboardId).style.display = 'block';
        document.getElementById(uiLeaderboardId).innerHTML = generateLeaderboardHTML(gameId());
    }
    
    showOverlay('victory-screen');
    updateHUD();
}

function showGameOver() {
    sound.music(null); sound.play('gameover');
    state.phase = 'gameover';
    if (state.endless) progress.saveEndless(null); else if (!state.replay) progress.endRun();
    document.getElementById('go-level-label').textContent = state.endless ? 'WAVE REACHED' : 'LEVEL REACHED';
    document.getElementById('retry-btn').hidden = state.level === 1 || !!state.endless;
    document.getElementById('retry-btn').textContent = boss ? 'RETRY BOSS' : 'RETRY LEVEL ' + levelLabel(state.level);
    document.getElementById('go-score-val').textContent = state.score;
    document.getElementById('go-level-val').textContent = state.endless ? state.level : boss ? boss.name : levelLabel(state.level);
    
    const uiInputBtnContainerId = 'go-buttons';
    const uiInputSectionId = 'go-hs-input';
    const uiInitialsId = 'go-hs-initials';
    const uiSubmitId = 'go-hs-submit';
    const uiLeaderboardId = 'go-leaderboard';
    
    if (isHighScore(gameId(), state.score)) {
        document.getElementById(uiInputBtnContainerId).style.display = 'none';
        document.getElementById(uiLeaderboardId).style.display = 'none';
        document.getElementById(uiInputSectionId).style.display = 'flex';
        document.getElementById(uiInitialsId).value = '';
        
        document.getElementById(uiSubmitId).onclick = () => {
            const initials = document.getElementById(uiInitialsId).value.trim().toUpperCase().substring(0, 3);
            if (initials.length > 0) {
                saveHighScore(gameId(), initials, state.score);
                document.getElementById(uiInputSectionId).style.display = 'none';
                document.getElementById(uiInputBtnContainerId).style.display = 'flex';
                document.getElementById(uiLeaderboardId).style.display = 'block';
                document.getElementById(uiLeaderboardId).innerHTML = generateLeaderboardHTML(gameId());
            }
        };
    } else {
        document.getElementById(uiInputBtnContainerId).style.display = 'flex';
        document.getElementById(uiInputSectionId).style.display = 'none';
        document.getElementById(uiLeaderboardId).style.display = 'block';
        document.getElementById(uiLeaderboardId).innerHTML = generateLeaderboardHTML(gameId());
    }
    
    showOverlay('gameover-screen');
    updateHUD();
}

// Endless mode goes straight on. A beaten boss gives a life back.
function nextWave() {
    sound.play('clear');
    const combo = state.combo;
    if (boss && state.lives < MAX_LIVES) state.lives++;
    state.level++;
    saveRun(state.level);
    updateHUD(); initLevel(state.level - 1); updateLiveStatus();
    state.combo = combo; showCombo();
}
function showLevelClear() {
    if (state.endless) { nextWave(); return; }
    sound.play('clear');
    state.phase = 'levelclear';
    const points = state.score - state.levelStart, goal = goalOf(state.level);
    const bits = 1 | (state.lostLife ? 0 : 2) | (points >= goal ? 4 : 0), had = progress.starsOf(state.level);
    progress.addStars(state.level, bits);
    // Saved now, so leaving from this screen keeps the cleared level.
    if (state.level < MAX_LEVELS) saveRun(state.level + 1);
    else if (!state.replay) progress.endRun();
    ['Cleared', state.lostLife ? 'Lose no life' : 'No life lost', `${points.toLocaleString('en')} / ${goal.toLocaleString('en')} points`].forEach((text, i) => {
        const item = document.getElementById('clear-star-' + i), won = bits >> i & 1;
        item.classList.toggle('won', !!won); item.classList.toggle('had', !won && !!(had >> i & 1));
        document.getElementById('clear-goal-' + i).textContent = text;
        if (won) sound.play('star', count(bits & (1 << i) - 1) * 4, .45 + i * .28);
    });
    document.getElementById('clear-combo-val').textContent = state.bestCombo;
    document.getElementById('level-clear-title').textContent = boss ? 'BOSS DEFEATED!' : 'LEVEL CLEAR!';
    document.getElementById('next-btn').textContent = state.level < MAX_LEVELS ? LEVEL_DATA[state.level].boss ? 'FACE THE BOSS →' : 'NEXT LEVEL →' : 'FINISH →';
    document.getElementById('clear-score-val').textContent = state.score;
    document.getElementById('level-clear-info').textContent =
        state.level >= MAX_LEVELS ? 'THE VOID IS QUIET.' :
        LEVEL_DATA[state.level].boss ? `BOSS AHEAD: ${LEVEL_DATA[state.level].name.toUpperCase()}` :
        worldOf(state.level + 1) !== world ? `NEXT WORLD: ${worldOf(state.level + 1).name.toUpperCase()}` : `PREPARE FOR LEVEL ${levelLabel(state.level + 1)}`;
    showOverlay('level-clear-screen');
}

function togglePause() {
    if (state.phase !== 'playing' && state.phase !== 'paused') return;
    state.phase = state.phase === 'paused' ? 'playing' : 'paused';
    sound.setActive(state.phase === 'playing');
    if (state.phase === 'playing') void sound.unlock();
    keys = {}; drag.reset(); clock.reset(); lastTime = performance.now();
    showOverlay(state.phase === 'paused' ? 'pause-screen' : null);
}
window.togglePause = togglePause;

function showOverlay(id) {
    const ids = ['start-screen', 'level-clear-screen', 'gameover-screen', 'victory-screen', 'pause-screen'];
    document.getElementById('game-container').classList.toggle('is-menu', id === 'start-screen');
    document.getElementById('game-container').classList.toggle('is-covered', !!id);
    ids.forEach(i => {
        const el = document.getElementById(i);
        if (i === id) el.classList.remove('hidden');
        else el.classList.add('hidden');
    });
    if (id) {
        const controls = document.getElementById(id).querySelectorAll('input, button');
        [...controls].find(control => control.getClientRects().length)?.focus();
    }
    else canvas.focus();
}

function updateHUD() {
    document.getElementById('score-val').textContent = state.score;
    document.getElementById('level-val').textContent = labelAt(state.level);
    document.getElementById('level-label').textContent = state.endless ? 'Wave' : 'Level';
    document.getElementById('highscore-val').textContent = Math.max(state.highScore, state.score);
    showCombo();
    document.getElementById('lives-display').setAttribute('aria-label', state.lives + ' lives remaining');
    // lives
    for (let i = 0; i < MAX_LIVES; i++) {
        const el = document.getElementById('life-' + i);
        if (el) el.classList.toggle('lost', i >= state.lives);
    }
}

// ─────────────────────────────────────────────
//  POWERUP EFFECTS
// ─────────────────────────────────────────────
function applyPowerup(type) {
    sound.play('pickup');
    const toast = document.getElementById('powerup-toast');
    const cfg = BOOSTS[type];

    switch (type) {
        case 'WIDE':
            activePowerups.WIDE = 600;
            paddle.w = paddleWidth();
            break;
        case 'SLOW':
            activePowerups.SLOW = 500;
            balls.forEach(b => setBallSpeed(b, currentBallSpeed()));
            break;
        case 'MULTI':
            const origBalls = [...balls];
            origBalls.forEach(b => {
                if (balls.length < 6) {
                    const nb = Object.assign({}, b, { trail: [], contacts: new Set() });
                    nb.vx = -b.vx + (Math.random() - 0.5) * 2;
                    nb.vy = b.vy;
                    setBallSpeed(nb, currentBallSpeed());
                    balls.push(nb);
                }
            });
            break;
        case 'LASER':
            activePowerups.LASER = 500;
            break;
        case 'LIFE':
            if (state.lives < MAX_LIVES) { state.lives++; saveLives(); updateHUD(); }
            else { addScore(250); popup(paddle.x, paddle.y - 40 * arena.ui, '+250'); }
            break;
        case 'SMALL':
            activePowerups.SMALL = 500;
            balls.forEach(b => b.r = smallBallRadius());
            break;
        case 'THROUGH':
            activePowerups.THROUGH = 400;
            balls.forEach(b => b.through = true);
            break;
        case 'MAGNET':
            activePowerups.MAGNET = 300;
            break;
        case 'SHIELD':
            activePowerups.SHIELD = 720;
            break;
        case 'FIRE':
            activePowerups.FIRE = 420;
            balls.forEach(b => b.fire = true);
            break;
        case 'ROCKET':
            activePowerups.ROCKET = 200;
            break;
    }

    toast.textContent = cfg.label;
    toast.style.color = cfg.color;
    toast.style.borderColor = cfg.color;
    toast.style.boxShadow = `0 0 18px ${cfg.color}88`;
    toast.classList.toggle('low', !!boss);
    toast.classList.add('show');
    toastTime = 108;
}

// ─────────────────────────────────────────────
//  COLLISION HELPERS
// ─────────────────────────────────────────────
function basePaddleWidth() { return levelData(state.level).paddleW * arena.paddleScale; }
function widePaddleWidth() { return Math.min(160 * arena.paddleScale, basePaddleWidth() * 1.6); }
function paddleWidth() { return (activePowerups.WIDE > 0 ? widePaddleWidth() : basePaddleWidth()) * (jam > 0 ? .62 : 1); }
function smallBallRadius() { return BALL_RADIUS * 4 / 7; }
const levelDone = () => boss ? boss.dying === 1 : !countBreakable();
function countBreakable() { return bricks.filter(brick => isTarget(brick) && brick.hits > 0).length; }
function currentBallSpeed() { return state.ballSpeed * (activePowerups.SLOW > 0 ? .7 : 1); }
function setBallSpeed(ball, speed) {
    const magnitude = Math.hypot(ball.vx, ball.vy);
    if (magnitude > 0) { ball.vx *= speed / magnitude; ball.vy *= speed / magnitude; }
}
function launchBalls() {
    if (state.phase !== 'playing') return;
    for (const ball of balls) {
        if (!ball.sticky) continue;
        ball.sticky = false;
        sound.play('launch');
        const angle = -Math.PI / 2 + launchDirection * .22;
        ball.vx = Math.cos(angle) * currentBallSpeed();
        ball.vy = Math.sin(angle) * currentBallSpeed();
    }
    fireLaser();
}
// ─────────────────────────────────────────────
//  COMBO
// ─────────────────────────────────────────────
// Every brick or boss hit counts. The combo ends when a ball comes back to the paddle without one.
const multiplier = () => Math.min(MAX_MULTIPLIER, 1 + Math.floor(state.combo / COMBO_STEP));
function popup(x, y, text, color = '#ffffff', big = false) {
    if (popups.length > 20) popups.shift();
    const edge = (big ? 110 : 30) * arena.ui ** .75;
    popups.push({ x: Math.max(edge, Math.min(W - edge, x)), y, text, color, big, life: 1 });
}
function earn(points, x, y) {
    const before = multiplier();
    state.combo++; state.bestCombo = Math.max(state.bestCombo, state.combo);
    const times = multiplier();
    addScore(points * times);
    popup(x, y, '+' + points * times, COMBO_COLORS[times]);
    if (times > before) { popup(x, y - 34 * arena.ui, `COMBO ×${times}`, COMBO_COLORS[times], true); sound.play('combo', times * 2); }
    showCombo();
}
function endCombo() {
    if (!state.combo) return;
    if (multiplier() > 1) popup(paddle.x, paddle.y - 44 * arena.ui, 'combo over', '#b9c9d6');
    state.combo = 0; showCombo();
}
function showCombo() {
    const el = document.getElementById('combo-val'), times = multiplier();
    el.textContent = times > 1 ? '×' + times : '';
    el.style.color = COMBO_COLORS[times];
}
function damageBrick(brick, ball = null) {
    if (ball && brick.type !== 'unbreakable' && !(brick.type === 'gate')) ball.scored = true;
    if (brick.type === 'switch') { openGates(); brick.flash = 4; return; }
    if (isSolid(brick)) { sound.play('steel'); brick.flash = 2; return; }
    if (brick.hits <= 0) return;
    brick.hits--; brick.flash = 6;
    if (isTarget(brick)) stallTime = 0;
    if (brick.hits > 0) sound.play('armor'); else sound.play('brick', SCALE[Math.min(SCALE.length - 1, state.combo >> 1)]);
    const color = brickColor(brick, world);
    spawnParticles(brick.x + brick.w/2, brick.y + brick.h/2, color, 8, 3);
    if (!reducedMotion.matches) shards.push(...shatter(brick, color, ball, brick.hits > 0 ? 4 : 11, 170 - shards.length));
    if (brick.hits > 0) return;
    if (brick.type === 'living') {
        // Pays once; growing back gives no more points or boosts.
        brick.regrow = REGROW_TIME; brick.flash = 0;
        addScore(brick.score); brick.score = 0;
        return;
    }
    earn(brick.score, brick.x + brick.w/2, brick.y + brick.h/2);
    impactRings.push({x:brick.x+brick.w/2,y:brick.y+brick.h/2,life:1,color,ui:arena.ui});
    if (brick.type === 'explosive') pendingExplosions.push(brick);
    else if (ball?.fire) pendingExplosions.push({ ...brick, reach: 80 });
    if (Math.random() < levelData(state.level).powerupFreq) spawnPowerup(brick.x+brick.w/2,brick.y+brick.h/2);
}
function resolveExplosions() {
    while (pendingExplosions.length) {
        const source = pendingExplosions.pop();
        sound.play('explosion');
        shake = Math.min(9, shake + 5);
        impactRings.push({x:source.x+source.w/2,y:source.y+source.h/2,life:1,blast:true,ui:arena.ui});
        spawnRingParticles(source.x+source.w/2,source.y+source.h/2,'#ff9a35',20);
        for (const brick of bricks) {
            // Brick height varies with the arena, so measure rows at the original 27-unit pitch.
            const rows = (brick.y-source.y)/(BRICK_H+BRICK_GAP)*27;
            if (brick.hits > 0 && Math.hypot(brick.x-source.x,rows)<(source.reach||110)) damageBrick(brick);
        }
    }
    bricks = bricks.filter(brick => brick.hits > 0 || brick.type === 'living');
}
// Help with the end of a level: balls bend towards the last bricks they can see,
// and lightning breaks a brick when nothing has been hit for a while.
function steerToLastBricks(ball, dt) {
    const speed = Math.hypot(ball.vx, ball.vy);
    if (!speed) return;
    let best = null;
    // While gates are closed, their switch is worth hitting too.
    const locked = bricks.some(brick => brick.type === 'gate' && !brick.open);
    const targets = boss ? [{ x: boss.x, y: boss.y, w: 0, h: 0 }] : bricks.filter(brick => (isTarget(brick) || locked && brick.type === 'switch') && brick.hits > 0 && !ball.contacts.has(brick));
    for (const brick of targets) {
        const dx = brick.x + brick.w/2 - ball.x, dy = brick.y + brick.h/2 - ball.y;
        const distance = Math.hypot(dx, dy);
        const ahead = (dx*ball.vx + dy*ball.vy) / (distance * speed);
        if (ahead < .2 || (best && distance >= best.distance)) continue;
        if (bricks.some(other => other !== brick && isSolid(other) && isThere(other) && sweepCircleRect(ball.x, ball.y, dx, dy, ball.r, other))) continue;
        best = { dx, dy, distance };
    }
    if (!best) return;
    const turn = Math.atan2(ball.vx*best.dy - ball.vy*best.dx, ball.vx*best.dx + ball.vy*best.dy);
    const angle = Math.atan2(ball.vy, ball.vx) + Math.max(-STEER_RATE*dt, Math.min(STEER_RATE*dt, turn));
    const vy = Math.sin(angle) * speed;
    if (Math.abs(vy) < speed * .18) return;
    ball.vx = Math.cos(angle) * speed; ball.vy = vy;
}
const touching = (ball, brick) => {
    const dx = ball.x - Math.max(brick.x, Math.min(brick.x + brick.w, ball.x)), dy = ball.y - Math.max(brick.y, Math.min(brick.y + brick.h, ball.y));
    return { dx, dy, distance: Math.hypot(dx, dy) };
};
function openGates() {
    if (gateTime < GATE_TIME - 20) sound.play('switch');
    gateTime = GATE_TIME;
    for (const brick of bricks) if (brick.type === 'gate') brick.open = true;
}
function closeGates() {
    sound.play('gate');
    for (const brick of bricks) if (brick.type === 'gate') { brick.open = false; passBalls(brick); }
}
// A brick that appears on top of a ball lets it out before it turns solid.
function passBalls(brick) { for (const ball of balls) if (touching(ball, brick).distance < ball.r) ball.contacts.add(brick); }
function moveLevel(dt) {
    levelTime += dt;
    if (gateTime > 0) { gateTime = Math.max(0, gateTime - dt); if (!gateTime) closeGates(); }
    for (const brick of bricks) {
        if (brick.regrow > 0) {
            brick.regrow = Math.max(0, brick.regrow - dt);
            if (!brick.regrow) { brick.hits = brick.maxHits; passBalls(brick); }
        }
        if (!brick.slide) continue;
        brick.x = brick.baseX + slideOffset(brick.slide, levelTime, BRICK_W + BRICK_GAP);
        if (!isThere(brick)) continue;
        for (const ball of balls) {
            if (ball.sticky || ball.contacts.has(brick)) continue;
            const { dx, dy, distance } = touching(ball, brick);
            if (distance >= ball.r) continue;
            // The brick ran into the ball: count it as a hit and push the ball clear.
            if (distance && !(ball.through && !isSolid(brick))) {
                const nx = dx / distance, ny = dy / distance, out = ball.r - distance + .01, dot = ball.vx * nx + ball.vy * ny;
                ball.x = Math.max(ball.r, Math.min(W - ball.r, ball.x + nx * out)); ball.y = Math.max(ball.r, ball.y + ny * out);
                if (dot < 0) { ball.vx -= 2 * dot * nx; ball.vy -= 2 * dot * ny; }
            }
            ball.contacts.add(brick);
            damageBrick(brick, ball);
        }
    }
}
function usePortals(ball) {
    if (ball.portal && Math.hypot(ball.x - ball.portal.x, ball.y - ball.portal.y) > ball.portal.r + ball.r) ball.portal = null;
    // Side portals and walls can trap a ball in a loop, so they let it pass after a few trips.
    if (ball.portal || ball.trips >= MAX_TRIPS) return;
    const from = portals.find(portal => Math.hypot(ball.x - portal.x, ball.y - portal.y) < portal.r);
    if (!from) return;
    for (const portal of [from, from.to]) impactRings.push({ x: portal.x, y: portal.y, life: 1, color: portal.mark === 'A' ? '#5fd8ff' : '#ffb04a', ui: arena.ui });
    ball.trips = (ball.trips || 0) + 1;
    const turn = ball.trips > 1 ? (Math.random() - .5) * .35 : 0, cos = Math.cos(turn), sin = Math.sin(turn);
    [ball.vx, ball.vy] = [ball.vx * cos - ball.vy * sin, ball.vx * sin + ball.vy * cos];
    ball.x = from.to.x; ball.y = from.to.y; ball.portal = from.to; ball.trail = []; ball.contacts.clear();
    sound.play('portal');
}
// ─────────────────────────────────────────────
//  BOSS, SHOTS, ROCKETS & SHIELD
// ─────────────────────────────────────────────
function hitBoss(amount, part, x, y) {
    const hurt = hurtBoss(boss, amount, part);
    spawnParticles(x, y, hurt ? world.second : '#aebbd4', hurt ? 14 : 6, 4);
    impactRings.push({ x, y, life: 1, color: hurt ? '#ffffff' : '#8b97ab', ui: arena.ui });
    if (!hurt) { sound.play('steel'); return; }
    stallTime = 0; shake = Math.min(9, shake + 3);
    sound.play(boss.dying ? 'bossdown' : 'bosshit');
    earn(50, x, y);
    boss.taken = (boss.taken || 0) + amount;
    if (boss.taken >= 3 && !boss.dying) { boss.taken = 0; spawnPowerup(boss.x, boss.y); }
    if (boss.dying) { const prize = 1000 * (1 + WORLDS.indexOf(world)); addScore(prize); popup(boss.x, boss.y, '+' + prize, '#ffe27a', true); shots = []; rockets = []; shake = 9; }
}
function bounceOffBoss(ball, dt) {
    ball.bossRest = Math.max(0, (ball.bossRest || 0) - dt);
    for (const part of bossParts(boss)) {
        const dx = ball.x - part.x, dy = ball.y - part.y, distance = Math.hypot(dx, dy) || .01;
        if (distance >= part.r + ball.r) continue;
        const nx = dx / distance, ny = dy / distance, dot = ball.vx * nx + ball.vy * ny;
        ball.x = Math.max(ball.r, Math.min(W - ball.r, part.x + nx * (part.r + ball.r + .01)));
        ball.y = Math.max(ball.r, part.y + ny * (part.r + ball.r + .01));
        if (dot < 0) { ball.vx -= 2 * dot * nx; ball.vy -= 2 * dot * ny; }
        if (Math.abs(ball.vy) < currentBallSpeed() * .18) ball.vy = (Math.sign(ball.vy) || 1) * currentBallSpeed() * .18;
        setBallSpeed(ball, currentBallSpeed());
        ball.scored = true;
        if (!ball.bossRest) { ball.bossRest = 12; hitBoss(ball.fire ? 2 : 1, part, part.x + nx * part.r, part.y + ny * part.r); }
        return;
    }
    // The Singularity pulls on a ball for a moment after each paddle hit, never for good.
    const far = Math.hypot(boss.x - ball.x, boss.y - ball.y);
    if (boss.kind === 'void' && !boss.dying && far < 330 * boss.s && (ball.pull || 0) < 200) {
        ball.pull = (ball.pull || 0) + dt;
        const force = .05 * arena.speed * dt;
        ball.vx += (boss.x - ball.x) / far * force; ball.vy += (boss.y - ball.y) / far * force;
        setBallSpeed(ball, currentBallSpeed());
    }
}
function moveBoss(dt) {
    const fresh = updateBoss(boss, dt, { arena, live: balls.some(ball => !ball.sticky), paddleX: paddle.x });
    if (fresh.length) { shots.push(...fresh); sound.play('bossshot'); }
}
function moveShots(dt) {
    if (jam > 0) { jam = Math.max(0, jam - dt); if (!jam) paddle.w = paddleWidth(); }
    const face = paddle.y - PADDLE_H / 2;
    shots = shots.filter(shot => {
        if (shot.curve) { const c = Math.cos(shot.curve * dt), n = Math.sin(shot.curve * dt); [shot.vx, shot.vy] = [shot.vx * c - shot.vy * n, shot.vx * n + shot.vy * c]; }
        shot.x += shot.vx * dt; shot.y += shot.vy * dt;
        if (shot.x < shot.r || shot.x > W - shot.r) { shot.vx *= -1; shot.x = Math.max(shot.r, Math.min(W - shot.r, shot.x)); }
        const ball = balls.find(ball => !ball.sticky && Math.hypot(ball.x - shot.x, ball.y - shot.y) < ball.r + shot.r);
        if (ball) { ball.scored = true; addScore(15); popup(shot.x, shot.y, '+15'); spawnRingParticles(shot.x, shot.y, world.second, 12); impactRings.push({ x: shot.x, y: shot.y, life: 1, color: world.second, ui: arena.ui }); sound.play('armor'); return false; }
        if (Math.abs(shot.x - paddle.x) < paddle.w / 2 + shot.r * .6 && shot.y + shot.r * .8 > face && shot.y < paddle.y + PADDLE_H) {
            jam = JAM_TIME; paddle.w = paddleWidth(); paddle.flash = 8; shake = Math.min(9, shake + 5);
            spawnRingParticles(shot.x, shot.y, '#ff7a3c', 18); sound.play('jam');
            return false;
        }
        return shot.y < H + 30;
    });
}
function moveRockets(dt) {
    // One rocket every three quarters of a second while the boost lasts.
    if (activePowerups.ROCKET > 0) {
        paddle.rocketIn = (paddle.rocketIn || 0) - dt;
        if (paddle.rocketIn <= 0) {
            paddle.rocketIn = 45; paddle.rocketSide = -(paddle.rocketSide || 1);
            rockets.push({ x: paddle.x + paddle.rocketSide * paddle.w * .3, y: paddle.y - PADDLE_H, vx: paddle.rocketSide * 1.5, vy: -3, life: 300 });
            sound.play('rocket');
        }
    }
    rockets = rockets.filter(rocket => {
        rocket.life -= dt;
        const targets = boss ? (boss.dying ? [] : [{ x: boss.x, y: boss.y, boss: true }]) : bricks.filter(brick => isTarget(brick) && brick.hits > 0).map(brick => ({ x: brick.x + brick.w / 2, y: brick.y + brick.h / 2, brick }));
        if (!targets.length || rocket.life <= 0) return false;
        const far = target => Math.hypot(target.x - rocket.x, target.y - rocket.y);
        const target = targets.reduce((a, b) => far(b) < far(a) ? b : a);
        const pace = Math.min(9, Math.hypot(rocket.vx, rocket.vy) + .14 * dt) , turn = Math.atan2(target.y - rocket.y, target.x - rocket.x), now = Math.atan2(rocket.vy, rocket.vx);
        const delta = Math.atan2(Math.sin(turn - now), Math.cos(turn - now)), angle = now + Math.max(-.09 * dt, Math.min(.09 * dt, delta));
        rocket.vx = Math.cos(angle) * pace; rocket.vy = Math.sin(angle) * pace;
        rocket.x += rocket.vx * arena.speed * dt; rocket.y += rocket.vy * arena.speed * dt;
        if (Math.random() < .5 * dt) spawnParticles(rocket.x, rocket.y, '#ffb04a', 1, .5);
        if (far(target) > (boss ? 48 * boss.s : 22 * arena.ui)) return true;
        if (target.boss) { hitBoss(1, null, rocket.x, rocket.y); impactRings.push({ x: rocket.x, y: rocket.y, life: 1, blast: true, ui: arena.ui * .5 }); sound.play('explosion'); }
        else { pendingExplosions.push({ ...target.brick, reach: 50 }); }
        return false;
    });
}
function useShield(ball) {
    if (activePowerups.SHIELD <= 0 || ball.vy <= 0 || ball.y + ball.r < H - 9) return;
    ball.y = H - 9 - ball.r; ball.vy = -Math.abs(ball.vy); ball.trips = 0; ball.pull = 0;
    shieldHit = 12; sound.play('shield');
    impactRings.push({ x: ball.x, y: H - 9, life: 1, color: '#5fe4ff', ui: arena.ui });
}
function strikeBrick() {
    if (boss) {
        stallTime = 0;
        const points = [[boss.x + 30, 0], [boss.x - 14, boss.y * .4], [boss.x + 10, boss.y * .6], [boss.x, boss.y]];
        strikes.push({ points, life: 1 }); sound.play('explosion');
        boss.open = 1; hitBoss(1, null, boss.x, boss.y);
        return;
    }
    const targets = bricks.filter(brick => isTarget(brick) && brick.hits > 0);
    if (!targets.length) return;
    const brick = targets[Math.floor(Math.random() * targets.length)];
    const x = brick.x + brick.w/2, y = brick.y + brick.h/2;
    const points = [[x + (Math.random()-.5)*80, 0]];
    for (let i = 1; i < 6; i++) points.push([x + (Math.random()-.5)*44, y*i/6]);
    points.push([x, y]);
    strikes.push({ points, life: 1 });
    sound.play('explosion');
    spawnRingParticles(x, y, '#9fe4ff', 16);
    shake = 4;
    damageBrick(brick);
    stallTime = 0;
}
function advanceBall(ball, dt) {
    let remaining = dt;
    // Contacts persist until the ball exits a brick, preventing repeated through hits.
    for (const brick of ball.contacts) {
        if (ball.x+ball.r < brick.x || ball.x-ball.r > brick.x+brick.w ||
            ball.y+ball.r < brick.y || ball.y-ball.r > brick.y+brick.h || !isThere(brick)) ball.contacts.delete(brick);
    }
    for (let iteration=0; iteration<8 && remaining>1e-6; iteration++) {
        const dx=ball.vx*remaining, dy=ball.vy*remaining;
        let hit=null;
        const consider=(contact,kind,brick=null)=>{
            if(contact && contact.t>=0 && contact.t<=1 && (!hit||contact.t<hit.t)) hit={...contact,kind,brick};
        };
        if(dx<0)consider({t:(ball.r-ball.x)/dx,nx:1,ny:0},'wall');
        if(dx>0)consider({t:(W-ball.r-ball.x)/dx,nx:-1,ny:0},'wall');
        if(dy<0)consider({t:(ball.r-ball.y)/dy,nx:0,ny:1},'wall');
        if(dy>0) {
            const top=paddle.y-PADDLE_H/2-ball.r, t=(top-ball.y)/dy;
            const x=ball.x+dx*t;
            if(t>=0 && x>=paddle.x-paddle.w/2-ball.r && x<=paddle.x+paddle.w/2+ball.r)
                consider({t,nx:0,ny:-1},'paddle');
        }
        for(const brick of bricks) {
            if(!isThere(brick) || ball.contacts.has(brick))continue;
            consider(sweepCircleRect(ball.x,ball.y,dx,dy,ball.r,brick),'brick',brick);
        }
        if(!hit){ball.x+=dx;ball.y+=dy;break;}
        ball.x+=dx*hit.t;ball.y+=dy*hit.t;
        remaining*=1-hit.t;
        if(hit.kind==='wall') { sound.play('wall'); impactRings.push({x:ball.x-hit.nx*ball.r,y:ball.y-hit.ny*ball.r,life:1,wall:true,ui:arena.ui}); }
        if(hit.kind==='paddle') {
            sound.play('paddle');
            Object.assign(ball,paddleBounce((ball.x-paddle.x)/(paddle.w/2),currentBallSpeed()));
            ball.y=paddle.y-PADDLE_H/2-ball.r-.01;
            if(!ball.scored)endCombo();
            ball.scored=false; paddle.flash=8; ball.trips=0; ball.pull=0;
            spawnParticles(ball.x,paddle.y-PADDLE_H/2,world.accent,8,2.5);
            if(activePowerups.MAGNET>0){ball.sticky=true;ball.trail=[];break;}
        } else {
            if(hit.brick) { ball.contacts.add(hit.brick);damageBrick(hit.brick,ball); }
            if(!ball.through || !hit.brick || isSolid(hit.brick)) {
                const dot=ball.vx*hit.nx+ball.vy*hit.ny;
                ball.vx-=2*dot*hit.nx;ball.vy-=2*dot*hit.ny;
                ball.x+=hit.nx*.01;ball.y+=hit.ny*.01;
                // Keep shallow bounces from becoming long horizontal stalemates.
                if(Math.abs(ball.vy)<currentBallSpeed()*.18) {
                    ball.vy=(Math.sign(ball.vy)||1)*currentBallSpeed()*.18;
                    setBallSpeed(ball,currentBallSpeed());
                }
            }
        }
    }
}

// ─────────────────────────────────────────────
//  LASER
// ─────────────────────────────────────────────
function fireLaser() {
    if (activePowerups.LASER > 0 && paddle.laserCooldown <= 0) {
        sound.play('laser');
        lasers.push({ x: paddle.x - paddle.w / 4, y: paddle.y - PADDLE_H, vy: -14, life: 1 });
        lasers.push({ x: paddle.x + paddle.w / 4, y: paddle.y - PADDLE_H, vy: -14, life: 1 });
        paddle.laserCooldown = 20;
    }
}

// ─────────────────────────────────────────────
//  SCORE
// ─────────────────────────────────────────────
function addScore(pts) {
    state.score += pts;
    state.highScore = highs[gameId()] = Math.max(state.highScore, state.score);
    document.getElementById('score-val').textContent = state.score;
    if (state.score >= state.highScore) {
        document.getElementById('highscore-val').textContent = state.score;
    }
}

// ─────────────────────────────────────────────
//  UPDATE
// ─────────────────────────────────────────────
function update(dt) {
    if (state.phase !== 'playing') return;

    effectTime += dt;
    if (toastTime > 0) { toastTime = Math.max(0, toastTime-dt); if (!toastTime) document.getElementById('powerup-toast').classList.remove('show'); }
    paddle.flash = Math.max(0,(paddle.flash||0)-dt);
    for(const brick of bricks) brick.flash = Math.max(0,(brick.flash||0)-dt);
    impactRings.forEach(r=>r.life-=dt*.045); impactRings=impactRings.filter(r=>r.life>0);
    const previousX = paddle.x;
    const direction = Number(!!keys.right) - Number(!!keys.left);
    if (direction) { usingKeyboard = true; paddle.x += direction*paddle.speed*dt; }
    else if (!usingKeyboard) {
        // Responsive pointer tracking with a finite speed, instead of teleportation.
        paddle.x += Math.max(-40*dt,Math.min(40*dt,mouseX-paddle.x));
    }
    paddle.x = Math.max(paddle.w/2,Math.min(W-paddle.w/2,paddle.x));
    if (Math.abs(paddle.x-previousX)>.1) launchDirection=Math.sign(paddle.x-previousX);
    paddle.laserCooldown = Math.max(0,paddle.laserCooldown-dt);
    if(keys.fire || drag.held)fireLaser();
    for(const ball of balls) if(ball.sticky) {
        ball.x=paddle.x;ball.y=paddle.y-PADDLE_H/2-ball.r-.02;
    }
    for(const type of ['WIDE','SLOW','THROUGH','MAGNET','LASER','SMALL','SHIELD','FIRE','ROCKET']) {
        if(activePowerups[type]<=0)continue;
        activePowerups[type]=Math.max(0,activePowerups[type]-dt);
        if(activePowerups[type]===0) {
            if(type==='WIDE')paddle.w=paddleWidth();
            if(type==='SLOW')balls.forEach(ball=>setBallSpeed(ball,state.ballSpeed));
            if(type==='THROUGH')balls.forEach(ball=>ball.through=false);
            if(type==='FIRE')balls.forEach(ball=>ball.fire=false);
            if(type==='SMALL')balls.forEach(ball=>ball.r=BALL_RADIUS);
        }
    }
    strikes.forEach(strike=>strike.life-=dt*.05); strikes=strikes.filter(strike=>strike.life>0);
    const fewLeft = boss ? stallTime > 6*60 : startingBricks > LAST_BRICKS && countBreakable() <= LAST_BRICKS;
    if(balls.some(ball=>!ball.sticky)) stallTime+=dt;
    if(stallTime>=(fewLeft&&!boss?STRIKE_AFTER_LAST:STRIKE_AFTER)) strikeBrick();
    moveLevel(dt);
    shieldHit=Math.max(0,shieldHit-dt);
    if(boss)moveBoss(dt);
    for(const ball of balls) {
        if(ball.sticky)continue;
        if(fewLeft)steerToLastBricks(ball,dt);
        ball.trail.unshift({x:ball.x,y:ball.y});if(ball.trail.length>24)ball.trail.pop();
        advanceBall(ball,dt);
        if(portals.length && !ball.sticky)usePortals(ball);
        if(boss && !ball.sticky)bounceOffBoss(ball,dt);
        useShield(ball);
    }
    moveShots(dt); moveRockets(dt);
    resolveExplosions();

    if (levelDone()) {
        updateLiveStatus(); showLevelClear(); return;
    }
    // Nothing can be lost once the boss is beaten.
    if (boss?.dying) balls.forEach(b => { if (b.y > paddle.y && b.vy > 0) b.vy *= -1; });
    // Remove dead balls
    balls = balls.filter(b => b.sticky || b.y - b.r <= H);

    if (balls.length === 0) {
        // All balls lost
        state.lives--;
        endCombo();
        stallTime = 0;
        updateHUD();
        if (state.lives <= 0) {
            showGameOver();
            return;
        }
        saveLives(); state.lostLife = true;
        sound.play('lost');
        // Respawn
        for(const type of Object.keys(activePowerups))activePowerups[type]=0;
        jam=0; shots=[]; rockets=[];
        paddle.w=paddleWidth(); powerups=[];lasers=[];
        const speed = state.ballSpeed;
        const angle = -Math.PI / 2;
        balls = [makeBall(paddle.x, paddle.y - PADDLE_H / 2 - BALL_RADIUS - 2, angle, speed, true)];
        return;
    }

    // Lasers use the same swept collision and damage path as balls.
    for(const laser of lasers) {
        let nearest=null;
        for(const brick of bricks) {
            if(!isThere(brick))continue;
            const hit=sweepCircleRect(laser.x,laser.y,0,laser.vy*arena.speed*dt,1,brick);
            if(hit && (!nearest||hit.t<nearest.t))nearest={...hit,brick};
        }
        const part=boss&&bossParts(boss).find(part=>Math.hypot(laser.x-part.x,laser.y-part.y)<part.r);
        if(part){hitBoss(.34,part,laser.x,laser.y);laser.y=-50;}
        else if(nearest){damageBrick(nearest.brick);laser.y=-50;}
        else laser.y+=laser.vy*arena.speed*dt;
    }
    lasers=lasers.filter(laser=>laser.y>0);
    resolveExplosions();

    // Powerups fall
    powerups.forEach(p => { p.y += p.vy * dt; p.angle += 0.05 * dt; });
    powerups = powerups.filter(p => p.y < H + 20);
    // collect
    powerups = powerups.filter(p => {
        const caught = Math.abs(p.x - paddle.x) < paddle.w / 2 + p.r &&
            Math.abs(p.y - (paddle.y - PADDLE_H / 2)) < PADDLE_H / 2 + p.r;
        if (caught) { applyPowerup(p.type); spawnRingParticles(p.x, p.y, BOOSTS[p.type].color, 16); }
        return !caught;
    });

    // Particles
    particles.forEach(p => {
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vy += 0.06 * dt; // gravity
        p.life -= p.decay * dt;
    });
    particles = particles.filter(p => p.life > 0);
    for (const shard of shards) {
        shard.x += shard.vx * dt; shard.y += shard.vy * dt;
        shard.vy += .13 * arena.speed * dt; shard.turn += shard.spin * dt; shard.life -= .016 * dt;
    }
    shards = shards.filter(shard => shard.life > 0 && shard.y < H + 30);
    for (const p of popups) p.life -= (p.big ? .011 : .02) * dt;
    popups = popups.filter(p => p.life > 0);
    shake = Math.max(0, shake - .45 * dt);

    updateLiveStatus();

    if (levelDone()) showLevelClear();
}

// ─────────────────────────────────────────────
//  DRAW
// ─────────────────────────────────────────────
function draw(now) {
    scene.draw(ctx, {
        world, H, brickW: BRICK_W, brickH: BRICK_H, ui: arena.ui, time: sceneTime, still: reducedMotion.matches,
        bricks, balls, paddle, powerups, lasers, particles, shards, impactRings, strikes, shake,
        portals, portalsRest: balls.length > 0 && balls.every(ball => ball.trips >= MAX_TRIPS), gate: gateTime / GATE_TIME, regrowTime: REGROW_TIME,
        boss, shots, rockets, jam, shieldHit, popups,
        boosts: activePowerups, boostColors: BOOSTS, danger: state.lives === 1 ? 1 : 0,
        aim: -Math.PI / 2 + launchDirection * .22,
    }, now);
}

// The menu shows a moment of play in the world of the saved run.
const menuCanvas = document.getElementById('menu-scene');
const menuWorld = () => worldOf(progress.run?.level || progress.unlocked);
function drawMenu(now) {
    const box = menuCanvas.getBoundingClientRect();
    if (!(box.width > 0 && box.height > 0)) return;
    const density = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(box.width * density), height = Math.round(box.height * density);
    if (menuCanvas.width !== width || menuCanvas.height !== height) { menuCanvas.width = width; menuCanvas.height = height; }
    const shown = menuWorld();
    menuScene.draw(menuCanvas.getContext('2d', { alpha: false }), menuMoment(shown, W * box.height / box.width, sceneTime, reducedMotion.matches, BOOSTS), now);
}

// ─────────────────────────────────────────────
//  GAME LOOP
// ─────────────────────────────────────────────
// A device that cannot keep up gets a less sharp picture instead of a slow one.
let sharpness = 2, slowFrames = 0, countedFrames = 0;
function watchSpeed(seconds) {
    if (seconds > .25) return;              // Returning from another tab is not slowness.
    countedFrames++;
    if (seconds > 1 / 42) slowFrames++;
    if (countedFrames < 120) return;
    if (slowFrames > 60 && sharpness > 1) { sharpness -= .5; resizeCanvas(); }
    countedFrames = slowFrames = 0;
}
function loop(ts) {
    const seconds=Math.max(0,(ts-lastTime)/1000);lastTime=ts;
    if(state.phase==='playing'){clock.advance(seconds,update);watchSpeed(seconds);}
    if(state.phase!=='paused')sceneTime+=Math.min(.1,seconds);
    if(state.phase==='start') drawMenu(ts); else if(paddle) draw(ts);
    animId=requestAnimationFrame(loop);
}
// Fit the arena to the screen. A turned phone changes its shape, so everything in play moves along.
function resizeCanvas() {
    const box = document.getElementById('arena').getBoundingClientRect();
    if (!(box.width > 0 && box.height > 0)) return;
    const next = arenaFor(box.width, box.height);
    if (next.height !== arena.height) reshapeArena(next);
    const size = fitArena(box.width, box.height, H);
    canvas.style.width = size.width + 'px'; canvas.style.height = size.height + 'px';
    document.getElementById('game-container').style.setProperty('--arena-w', size.width + 'px');
    const density = Math.min(sharpness, window.devicePixelRatio || 1);
    canvas.width = Math.round(size.width * density); canvas.height = Math.round(size.height * density);
}
function reshapeArena(next) {
    const previous = arena, sy = next.height / previous.height;
    arena = next;
    H = next.height; PADDLE_H = next.paddleH; BALL_RADIUS = next.ballR;
    BRICK_H = next.brickH; BRICK_START_Y = next.brickY;
    if (!paddle) return;
    paddle.y = H - next.paddleGap; paddle.h = PADDLE_H;
    paddle.w = paddleWidth();
    for (const brick of bricks) { brick.y = BRICK_START_Y + brick.row * (BRICK_H + BRICK_GAP); brick.h = BRICK_H; }
    state.ballSpeed = levelData(state.level).ballSpeed * next.speed;
    for (const ball of balls) {
        ball.r = activePowerups.SMALL > 0 ? smallBallRadius() : BALL_RADIUS;
        ball.x = Math.max(ball.r, Math.min(W - ball.r, ball.x));
        ball.y = Math.min(ball.y * sy, paddle.y - PADDLE_H / 2 - ball.r - .02);
        ball.trail = [];
        setBallSpeed(ball, currentBallSpeed());
        // A brick that lands on the ball is ignored until the ball leaves it.
        for (const brick of bricks) if (ball.x + ball.r > brick.x && ball.x - ball.r < brick.x + brick.w &&
            ball.y + ball.r > brick.y && ball.y - ball.r < brick.y + brick.h) ball.contacts.add(brick);
    }
    for (const item of powerups) { item.y *= sy; item.vy = 1.6 * next.speed; item.r = 10 * next.ui; }
    placePortals(portals);
    if (boss) placeBoss(boss, arena);
    shots = []; rockets = []; popups = [];
    lasers = []; strikes = []; impactRings = []; particles = []; shards = [];
}
window.addEventListener('resize', () => {
    const wasTall = arena.tall;
    resizeCanvas();
    if (arena.tall !== wasTall && state.phase === 'playing') togglePause();
});
function updateLiveStatus() {
    const remaining=countBreakable();
    document.getElementById('world-val').textContent=state.endless?'Endless':world.name;
    document.getElementById('bricks-val').textContent=boss?'':remaining+(remaining===1?' brick':' bricks');
    document.getElementById('rally-val').textContent=state.combo>1?'Combo '+state.combo:'';
    document.getElementById('boost-status').textContent=Object.entries(activePowerups)
        .filter(([,time])=>time>0).map(([type,time])=>BOOSTS[type].label+' '+Math.ceil(time/60)+'s').join(' · ');
    document.getElementById('launch-hint').hidden=!balls.some(ball=>ball.sticky);
}

// One input path for keyboard, mouse and touch; pointer coordinates use world units.
document.addEventListener('keydown',e=>{
    if(e.target.matches('input,textarea'))return;
    const action=actionFor(e);
    if(action==='pause' && !e.repeat){togglePause();return;}
    if(state.phase!=='playing' || !action)return;
    if(e.target.tagName==='BUTTON' && action==='fire')return;
    keys[action]=true;
    e.preventDefault();
    if(action==='fire'&&!e.repeat)launchBalls();
});
document.addEventListener('keyup',e=>{const action=actionFor(e);if(action)keys[action]=false;});
const container=document.getElementById('game-container');
const clampPaddle=x=>Math.max(paddle.w/2,Math.min(W-paddle.w/2,x));
const onControl=e=>e.target.closest('button,input,.overlay');
function pointMouse(e) {
    mouseX=pointerPosition(e.clientX,canvas.getBoundingClientRect(),W);
    usingKeyboard=false;
}
window.addEventListener('pointermove',e=>{
    if(state.phase!=='playing')return;
    if(e.pointerType==='mouse'){pointMouse(e);return;}
    const delta=drag.move(e.pointerId,e.clientX,e.clientY,W/canvas.getBoundingClientRect().width);
    if(delta){usingKeyboard=false;mouseX=clampPaddle(mouseX+delta);}
});
container.addEventListener('pointerdown',e=>{
    if(state.phase!=='playing' || onControl(e))return;
    e.preventDefault();canvas.focus();
    if(e.pointerType!=='mouse'){
        if(!drag.held)mouseX=paddle.x;
        if(drag.down(e.pointerId,e.clientX,e.clientY,e.timeStamp)==='tap')launchBalls();
        return;
    }
    if(e.button!==0)return;
    pointMouse(e);
    if (balls.some(ball=>ball.sticky)) {
        paddle.x=clampPaddle(mouseX);
        for(const ball of balls) if(ball.sticky) {ball.x=paddle.x;ball.y=paddle.y-PADDLE_H/2-ball.r-.02;}
    }
    launchBalls();
});
window.addEventListener('pointerup',e=>{if(drag.up(e.pointerId,e.timeStamp)==='tap')launchBalls();});
window.addEventListener('pointercancel',e=>{drag.up(e.pointerId,Infinity);});
window.addEventListener('blur',()=>{keys={};if(state.phase==='playing')togglePause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys={};if(state.phase==='playing')togglePause();}});
document.getElementById('pause-btn').addEventListener('click',togglePause);
document.getElementById('launch-btn').addEventListener('click',launchBalls);

// ─────────────────────────────────────────────
//  INIT
// ─────────────────────────────────────────────
updateHUD();
renderProgress();

// Helper to enter submit from keyboard
document.getElementById('go-hs-initials').addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') document.getElementById('go-hs-submit').click();
});
document.getElementById('win-hs-initials').addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') document.getElementById('win-hs-submit').click();
});

const sl = document.getElementById('start-leaderboard');
if (sl) sl.innerHTML = menuRecords();

lastTime=performance.now();
animId=requestAnimationFrame(loop);

for (const prefix of ['go','win']) {
    document.getElementById(prefix+'-hs-skip').addEventListener('click',()=>{
        document.getElementById(prefix+'-hs-input').style.display='none';
        document.getElementById(prefix+'-buttons').style.display='flex';
        const scores=document.getElementById(prefix+'-leaderboard');
        scores.style.display='block';scores.innerHTML=generateLeaderboardHTML(gameId());
        document.getElementById(prefix+'-buttons').querySelector('button').focus();
    });
}

function updateSoundButtons() {
    document.querySelectorAll('[data-sound-toggle]').forEach(button => {
        if (button.classList.contains('icon-btn')) button.setAttribute('aria-label', 'Sound');
        else button.textContent = sound.enabled ? 'Sound on' : 'Sound off';
        button.setAttribute('aria-pressed', String(sound.enabled));
    });
}
document.querySelectorAll('[data-sound-toggle]').forEach(button => {
    button.addEventListener('click', () => { void sound.toggle(); updateSoundButtons(); });
});
updateSoundButtons();
function updateMusicButtons() {
    document.querySelectorAll('[data-music-toggle]').forEach(button => {
        button.textContent = sound.musicOn ? 'Music on' : 'Music off';
        button.setAttribute('aria-pressed', String(sound.musicOn));
    });
}
document.querySelectorAll('[data-music-toggle]').forEach(button => {
    button.addEventListener('click', () => { sound.toggleMusic(); updateMusicButtons(); });
});
updateMusicButtons();
