import { isHighScore, saveHighScore, generateLeaderboardHTML } from '../../assets/highscore.js';
import { TouchControls } from '../slimetales/touch.mjs';
import { FixedStepClock } from '../slimetales/physics-clock.mjs';
import { createRun, step, goalDirection, TILE, FLOOR_Y, LEVEL_TILES, GROUND, PUDDLE, WIRE } from './run.mjs';
import { fitView, cameraTarget } from './view.mjs';

const $ = id => document.getElementById(id);
const canvas = $('gameCanvas');
const ctx = canvas.getContext('2d');
const imgs = {
    bg: $('bgImg'), dog: $('dogSprite'), drone: $('droneImg'),
    news: $('newsImg'), hobo: $('hoboImg'), pipes: $('pipesImg')
};
const ready = img => img.complete && img.naturalWidth > 0;

// ── State ───────────────────────────────────────────────────────

let gameState = 'start'; // start, playing, paused, gameover, victory
let run = createRun();
let view = fitView(800, 560);
const camera = { x: 0, y: 0 };
let particles = [];
let animTime = 0;
const clock = new FixedStepClock();

const SCREENS = { start: 'start-screen', paused: 'pause-screen', gameover: 'gameover-screen', victory: 'victory-screen' };

function setState(next) {
    gameState = next;
    for (const [state, id] of Object.entries(SCREENS)) $(id).classList.toggle('hidden', state !== next);
    clearInput();
    clock.reset();
    if (next === 'start') $('start-leaderboard').innerHTML = generateLeaderboardHTML('neondog');
    if (next === 'playing') document.activeElement?.blur();
}

window.startGame = window.restartGame = () => {
    run = createRun();
    particles = [];
    Object.assign(camera, cameraTarget(run.dog, view));
    setState('playing');
    updateHud();
};
window.showMenu = () => setState('start');
window.togglePause = () => {
    if (gameState === 'playing') setState('paused');
    else if (gameState === 'paused') setState('playing');
};
window.toggleFullScreen = () => {
    const done = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    done?.catch(() => {}); // the browser or the page around the game may refuse
};

// ── Input: keyboard and touch buttons press the same codes ──────

const ACTIONS = {
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    KeyW: 'jump', ArrowUp: 'jump', Space: 'jump', KeyE: 'bark', KeyB: 'bark'
};
const held = new Set();
let pressed = new Set(); // actions pressed since the last step

const isHeld = action => [...held].some(code => ACTIONS[code] === action);

function press(code) {
    if (!held.has(code)) pressed.add(ACTIONS[code]);
    held.add(code);
}
const release = code => held.delete(code);

const touchControls = new TouchControls($('touch-pads'), { press, release });

function clearInput() {
    touchControls.clear();
    held.clear();
    pressed.clear();
}

const setTouchMode = on => document.body.classList.toggle('touch', on);

document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (ACTIONS[e.code]) setTouchMode(false);
    if (e.code === 'KeyF' && !e.repeat) return window.toggleFullScreen();
    if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) return window.togglePause();
    if (gameState !== 'playing') {
        if (e.code !== 'Enter' || e.repeat || e.target.tagName === 'BUTTON') return;
        const button = [...document.querySelectorAll('.overlay:not(.hidden) .btn-primary')].find(b => b.offsetParent);
        e.preventDefault();
        return button?.click();
    }
    if (!ACTIONS[e.code]) return;
    e.preventDefault(); // arrows and space must not scroll the page
    press(e.code);
});
document.addEventListener('keyup', e => release(e.code));
window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setTouchMode(true); }, true);

const rest = () => {
    if (gameState === 'playing') setState('paused');
};
window.addEventListener('blur', rest);
document.addEventListener('visibilitychange', () => { if (document.hidden) rest(); });

// ── Playing ─────────────────────────────────────────────────────

const DT = 1 / 60;

function tick() {
    if (gameState !== 'playing') return;
    step(run, {
        left: isHeld('left'), right: isHeld('right'), jump: isHeld('jump') || pressed.has('jump'),
        jumpPressed: pressed.has('jump'), barkPressed: pressed.has('bark')
    }, DT);
    pressed.clear();
    animTime += DT;
    for (const event of run.events.splice(0)) effect(event);
    updateParticles();

    const target = cameraTarget(run.dog, view);
    camera.x += (target.x - camera.x) * 5 * DT;
    camera.y += (target.y - camera.y) * 5 * DT;

    updateHud();
    if (run.outcome) finish(run.outcome);
}

let hudText = '';
function updateHud() {
    const goal = goalDirection(run);
    const text = run.hasNewspaper ? 'DELIVER TO KOSTAS' : 'FIND NEWS';
    const label = goal < 0 ? `← ${text}` : goal > 0 ? `${text} →` : text;
    const key = `${run.score}|${run.lives}|${label}`;
    if (key === hudText) return;
    hudText = key;
    $('score-val').textContent = run.score;
    $('news-status').textContent = label;
    $('news-status').classList.toggle('found', run.hasNewspaper);
    for (let i = 0; i < 3; i++) $(`life-${i}`).classList.toggle('lost', i >= run.lives);
}

function finish(type) {
    setState(type);
    const prefix = type === 'victory' ? 'win' : 'go';
    const score = run.score;
    const part = name => $(`${prefix}-${name}`);
    const show = entering => {
        part('hs-input').classList.toggle('hidden', !entering);
        part('buttons').classList.toggle('hidden', entering);
        part('leaderboard').classList.toggle('hidden', entering);
        part('leaderboard').innerHTML = generateLeaderboardHTML('neondog');
    };
    part('score-val').textContent = score;
    show(isHighScore('neondog', score));
    const input = part('hs-initials');
    input.value = '';
    input.onkeydown = e => { if (e.key === 'Enter') part('hs-submit').click(); };
    part('hs-submit').onclick = () => {
        // The shared scoreboard prints names as HTML, so keep letters and digits only.
        const initials = input.value.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '').slice(0, 3);
        if (!initials) return input.focus();
        saveHighScore('neondog', initials, score);
        show(false);
    };
}

// ── Effects ─────────────────────────────────────────────────────

const spread = range => (Math.random() - 0.5) * range;

function burst(count, x, y, speed, color, size, life, lift = 0) {
    for (let i = 0; i < count; i++) {
        particles.push({ x, y, vx: spread(speed), vy: spread(speed) - lift, life: life * (0.5 + Math.random()), color, size });
    }
}

function effect({ type, x, y, bonus }) {
    if (type === 'hurt') burst(10, x, y, 300, '#ff4757', 4, 1);
    if (type === 'news') burst(15, x, y, 200, '#ffd32a', 3, 0.8);
    if (type === 'stun') {
        burst(5, x, y, 100, '#00d2d3', 3, 0.5);
        if (bonus) burst(10, x, y, 300, '#ffd32a', 4, 0.8, 200);
    }
}

function updateParticles() {
    for (const e of run.entities) {
        if (e.stunned > 0 && onScreen(e) && Math.random() < 0.2) burst(1, e.x + e.width / 2, e.y + e.height / 2, 50, '#feca57', 2, 0.2);
    }
    for (let c = firstTile(); c < lastTile(); c++) {
        const x = c * TILE;
        if (run.tiles[c] === PUDDLE && Math.random() < 0.1) {
            particles.push({ x: x + Math.random() * TILE, y: FLOOR_Y + 18, vx: spread(20), vy: -30 - Math.random() * 40, life: 0.6 + Math.random() * 0.4, color: '#a3cb38', size: Math.random() * 5 + 2 });
        }
        if (run.tiles[c] === WIRE && Math.random() < 0.15) burst(3, x + 25, FLOOR_Y - 30, 250, '#ffd32a', 2, 0.2);
    }
    for (const p of particles) {
        p.life -= DT;
        p.x += p.vx * DT;
        p.y += p.vy * DT;
    }
    particles = particles.filter(p => p.life > 0);
}

// ── Drawing ─────────────────────────────────────────────────────

const firstTile = () => Math.max(0, Math.floor(camera.x / TILE));
const lastTile = () => Math.min(LEVEL_TILES, Math.ceil((camera.x + view.width) / TILE) + 1);
const onScreen = o => o.x < camera.x + view.width + 50 && o.x + o.width > camera.x - 50;

// Each pose cut from the sheet as [left, top, right, bottom], tight around the
// dog, because some poses are wider than an even grid. `feet` is the height in
// the sheet that stands on the ground.
const POSES = {
    idle: { feet: 205, frames: [[15, 46, 185, 205], [222, 43, 389, 205], [424, 43, 594, 205], [629, 36, 799, 205], [832, 46, 1003, 205]] },
    run: { feet: 448, frames: [[7, 302, 198, 448], [199, 302, 414, 448], [415, 302, 613, 448], [619, 302, 815, 448], [823, 302, 1019, 448]] },
    jump: { feet: null, frames: [[10, 594, 191, 763], [220, 545, 392, 763], [423, 517, 597, 727], [629, 563, 817, 746], [827, 632, 1012, 764]] },
    bark: { feet: 1009, frames: [[15, 840, 189, 1009], [225, 842, 392, 1009], [425, 818, 602, 1009], [619, 855, 815, 1009], [831, 842, 1005, 1009]] }
};
const DOG_SCALE = 0.42;

function dogFrame(dog) {
    if (dog.state === 'run') return Math.floor(animTime * 12) % 5;
    if (dog.state === 'bark') return Math.min(3, Math.floor((0.4 - dog.barkTime) * 10));
    if (dog.state === 'idle') return Math.floor(animTime * 4) % 5;
    if (dog.landing > 0) return 4;
    return dog.vy > 250 ? 3 : dog.vy > -150 ? 2 : 1;
}

function drawDog(dog) {
    if (gameState === 'playing' && dog.invincible > 0 && Math.floor(run.time * 10) % 2 === 0) return;
    ctx.save();
    ctx.translate(dog.x + dog.width / 2, dog.y + dog.height);
    if (!dog.facingRight) ctx.scale(-1, 1);
    if (ready(imgs.dog)) {
        const pose = POSES[dog.state];
        const [left, top, right, bottom] = pose.frames[dogFrame(dog)];
        const w = (right - left) * DOG_SCALE, h = (bottom - top) * DOG_SCALE;
        const lift = ((pose.feet ?? bottom) - bottom) * DOG_SCALE;
        ctx.drawImage(imgs.dog, left, top, right - left, bottom - top, -w / 2, 1 - h - lift, w, h);
    } else {
        ctx.fillStyle = '#e1b12c';
        ctx.fillRect(-dog.width / 2, -dog.height, dog.width, dog.height);
    }
    if (dog.barkTime > 0) {
        ctx.strokeStyle = `rgba(0, 210, 211, ${dog.barkTime * 2.5})`;
        ctx.shadowColor = '#00d2d3';
        ctx.shadowBlur = 20;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(dog.width / 2, -dog.height * 0.75, 60 + (0.4 - dog.barkTime) * 200, -Math.PI / 4, Math.PI / 4);
        ctx.stroke();
    }
    ctx.restore();
}

function drawBackground() {
    if (!ready(imgs.bg)) {
        ctx.fillStyle = '#0a0a0f';
        ctx.fillRect(0, 0, view.width, view.height);
        return;
    }
    const w = imgs.bg.naturalWidth;
    for (let x = -(camera.x * 0.2) % w; x < view.width; x += w) ctx.drawImage(imgs.bg, x, 0, w + 1, view.height);
}

function drawTile(type, x) {
    const y = FLOOR_Y, bottom = camera.y + view.height;
    if (type !== GROUND && type !== PUDDLE && type !== WIRE) return;
    ctx.fillStyle = '#1e272e';
    ctx.fillRect(x, y, TILE + 1, bottom - y + 1);
    if (type === GROUND) {
        ctx.fillStyle = '#485460';
        ctx.fillRect(x, y, TILE + 1, 10);
        if ((x / TILE) % 5 === 0) {
            ctx.fillStyle = 'rgba(0, 210, 211, 0.25)';
            ctx.fillRect(x - 4, y + 7, TILE + 8, 10);
            ctx.fillStyle = '#00d2d3';
            ctx.fillRect(x, y + 10, TILE, 4);
        }
    } else if (type === PUDDLE) {
        const sludge = ctx.createLinearGradient(0, y, 0, y + 20);
        sludge.addColorStop(0, '#2ecc71');
        sludge.addColorStop(1, '#0b3d1b');
        ctx.fillStyle = sludge;
        ctx.fillRect(x, y, TILE + 1, 20);
        ctx.fillStyle = 'rgba(46, 204, 113, 0.25)';
        ctx.fillRect(x, y - 6, TILE + 1, 6);
    } else {
        ctx.lineWidth = 3;
        for (const [dx, dy, color] of [[12, -25, '#57606f'], [25, -38, '#747d8c'], [38, -22, '#57606f']]) {
            ctx.strokeStyle = color;
            ctx.beginPath();
            ctx.moveTo(x + 25, y);
            ctx.quadraticCurveTo(x + 25, y - 10, x + dx, y + dy);
            ctx.stroke();
            ctx.fillStyle = '#e67e22';
            ctx.beginPath();
            ctx.arc(x + dx, y + dy, 3, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

function drawEntity(e) {
    if (e.type === 'drone') {
        ctx.save();
        ctx.translate(e.x + e.width / 2, e.y + e.height / 2);
        if (e.stunned > 0) {
            ctx.globalAlpha = 0.6;
            ctx.rotate(0.35);
        }
        ctx.drawImage(imgs.drone, -e.width / 2, -e.height / 2, e.width, e.height);
        ctx.restore();
    } else if (e.type === 'news') {
        const glow = ctx.createRadialGradient(e.x + 20, e.y + 20, 5, e.x + 20, e.y + 20, 50);
        glow.addColorStop(0, 'rgba(255, 236, 170, 0.45)');
        glow.addColorStop(1, 'rgba(255, 236, 170, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(e.x - 30, e.y - 30, 100, 100);
        ctx.drawImage(imgs.news, e.x - 7, e.y - 7 + Math.sin(animTime * 3) * 4, 54, 54);
    } else {
        ctx.save();
        ctx.translate(e.x + e.width, e.y + 5);
        ctx.scale(-1, 1);
        ctx.drawImage(imgs.hobo, 0, 0, e.width, e.height);
        ctx.restore();
        ctx.textAlign = 'center';
        ctx.font = 'bold 16px Orbitron, sans-serif';
        ctx.fillStyle = run.asking > 0 ? '#ffd32a' : '#00d2d3';
        ctx.strokeStyle = '#050508';
        ctx.lineWidth = 5;
        const words = run.asking > 0 ? 'WHERE IS MY PAPER?' : 'KOSTAS';
        ctx.strokeText(words, e.x + 50, e.y - 12);
        ctx.fillText(words, e.x + 50, e.y - 12);
    }
}

function drawPipe(p) {
    for (let x = 0; x < p.width; x += 40) {
        ctx.drawImage(imgs.pipes, 380, 55, 80, 40, p.x + x, p.y, Math.min(40, p.width - x), p.height);
    }
}

function draw() {
    drawBackground();
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    for (let c = firstTile(); c < lastTile(); c++) drawTile(run.tiles[c], c * TILE);
    run.platforms.filter(onScreen).forEach(drawPipe);
    run.entities.filter(e => onScreen(e) || e.type === 'hobo').forEach(drawEntity);
    for (const p of particles) {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    drawDog(run.dog);
    ctx.restore();
}

// ── Screen and loop ─────────────────────────────────────────────

// Match the drawing surface to its size on screen, at the device's sharpness
// but never more than about four million pixels.
function resize() {
    const width = canvas.clientWidth || 800, height = canvas.clientHeight || 560;
    const ratio = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(4e6 / (width * height)));
    view = fitView(width, height);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(canvas.width / view.width, 0, 0, canvas.height / view.height, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    Object.assign(camera, cameraTarget(run.dog, view));
}

function loop(timestamp) {
    clock.advance(timestamp, tick);
    draw();
    requestAnimationFrame(loop);
}

setTouchMode(window.matchMedia('(pointer: coarse)').matches);
new ResizeObserver(resize).observe(canvas);
resize();
setState('start');
updateHud();
requestAnimationFrame(loop);
