import { isHighScore, saveHighScore, generateLeaderboardHTML } from '../../assets/highscore.js';
import { TouchControls } from '../slimetales/touch.mjs';
import { FixedStepClock } from '../slimetales/physics-clock.mjs';
import { createRun, step, goalDirection, TILE, FLOOR_Y, LEVEL_TILES, LEVEL_WIDTH, PIT, PUDDLE, WIRE, tileAt } from './run.mjs';
import { fitView, cameraTarget } from './view.mjs';
import { Scenery } from './scenery.mjs';
import { light, sprites, AMBER, CYAN, PAPER, RED } from './art.mjs';

const $ = id => document.getElementById(id);
const canvas = $('gameCanvas');
const ctx = canvas.getContext('2d');
const imgs = { dog: $('dogSprite'), news: $('newsImg'), kostas: $('kostasImg') };
const ready = img => img.complete && img.naturalWidth > 0;
const scenery = new Scenery($('cityImg'), $('streetImg'));

// ── State ───────────────────────────────────────────────────────

let gameState = 'start'; // start, playing, paused, gameover, victory
let run = createRun();
let view = fitView(800, 560);
const camera = { x: 0, y: 0 };
let particles = [];
let animTime = 0;  // Hermes' own clock; stands still while paused
let sceneTime = 0; // rain, signs and fire never stop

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

// Back and forth between the ends of the street, slowly.
function menuPan() {
    const room = LEVEL_WIDTH - view.width;
    return room / 2 - Math.cos(sceneTime * 30 / room) * room / 2;
}

function tick() {
    sceneTime += DT;
    if (gameState === 'start') camera.x = menuPan(); // the city drifts past behind the title
    if (gameState !== 'playing') return;
    step(run, {
        left: isHeld('left'), right: isHeld('right'), jump: isHeld('jump') || pressed.has('jump'),
        jumpPressed: pressed.has('jump'), barkPressed: pressed.has('bark')
    }, DT);
    pressed.clear();
    animTime += DT;
    const wasGrounded = pose.grounded;
    updatePose();
    for (const event of run.events.splice(0)) effect(event);
    if (pose.grounded && !wasGrounded) dust(8);
    else if (run.dog.state === 'run' && Math.random() < 0.16) dust(1);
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

function dust(count) {
    const dog = run.dog;
    for (let i = 0; i < count; i++) {
        particles.push({ x: dog.x + 30 + spread(40), y: dog.y + dog.height - 2, vx: -dog.vx * 0.15 + spread(50), vy: -12 - Math.random() * 30, life: 0.25 + Math.random() * 0.25, color: 'rgba(170, 195, 225, 0.5)', size: 3 + Math.random() * 3 });
    }
}

function updateParticles() {
    for (const e of run.entities) {
        if (e.stunned > 0 && onScreen(e) && Math.random() < 0.2) burst(1, e.x + e.width / 2, e.y + e.height / 2, 50, '#feca57', 2, 0.2);
    }
    for (let c = firstTile(); c < lastTile(); c++) {
        const x = c * TILE;
        if (run.tiles[c] === PUDDLE && Math.random() < 0.08) {
            particles.push({ x: x + 6 + Math.random() * 36, y: FLOOR_Y + 8, vx: spread(14), vy: -24 - Math.random() * 34, life: 0.6 + Math.random() * 0.4, color: '#7dff5a', size: Math.random() * 4 + 2, ring: true });
        }
        if (run.tiles[c] === WIRE && Math.random() < 0.05) {
            for (let i = 0; i < 5; i++) particles.push({ x: x + 25 + spread(20), y: FLOOR_Y - 40, vx: spread(200), vy: -60 - Math.random() * 140, gravity: 700, life: 0.25 + Math.random() * 0.35, color: i % 2 ? '#ffd45e' : '#d8f4ff', size: 2.5 });
        }
    }
    for (const p of particles) {
        p.life -= DT;
        if (p.gravity) p.vy += p.gravity * DT;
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

// Small movements between the drawn poses: he leans into a run, tips with the
// arc of a jump and gives a little on landing.
const pose = { lean: 0, squash: 0, grounded: true, stride: 0 };

function updatePose() {
    const dog = run.dog;
    const ahead = dog.vx * (dog.facingRight ? 1 : -1) / 300; // 1 at full run
    const lean = dog.grounded ? ahead * 0.03 : Math.max(-0.16, Math.min(0.2, dog.vy / 2400));
    pose.lean += (lean - pose.lean) * 0.2;
    const squash = dog.landing > 0 ? 0.12 : dog.grounded ? 0 : Math.max(-0.07, -Math.abs(dog.vy) / 7000);
    pose.squash += (squash - pose.squash) * 0.3;
    pose.grounded = dog.grounded;
    pose.stride += Math.abs(dog.vx) * DT / 25; // steps follow the ground covered
}

function dogFrame(dog) {
    if (dog.state === 'run') return Math.floor(pose.stride) % 5;
    if (dog.state === 'bark') return Math.min(3, Math.floor((0.4 - dog.barkTime) * 10));
    if (dog.state === 'idle') return Math.floor(animTime * 4) % 5;
    if (dog.landing > 0) return 4;
    return dog.vy > 250 ? 3 : dog.vy > -150 ? 2 : 1;
}

// Where his mouth is, as [x, y] in the sheet, to hold the newspaper.
const MOUTHS = {
    idle: [[172, 86], [376, 82], [581, 84], [786, 84], [990, 86]],
    run: [[184, 334], [400, 336], [600, 342], [802, 341], [1006, 340]],
    jump: [[176, 638], [379, 588], [584, 560], [803, 634], [1000, 674]],
    bark: [[176, 880], [379, 876], [566, 852], [803, 896], [992, 882]]
};

function drawDog(dog) {
    if (gameState === 'playing' && dog.invincible > 0 && Math.floor(run.time * 10) % 2 === 0) return;
    if (!ready(imgs.dog)) return;
    const floor = supportBelow(dog);
    if (floor !== null) {
        const near = Math.max(0, 1 - (floor - dog.y - dog.height) / 190);
        ctx.fillStyle = `rgba(2, 3, 8, ${0.55 * near})`;
        ctx.beginPath();
        ctx.ellipse(dog.x + dog.width / 2, floor + 3, 34 * (0.5 + near / 2), 5, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.save();
    ctx.translate(dog.x + dog.width / 2, dog.y + dog.height);
    if (!dog.facingRight) ctx.scale(-1, 1);
    ctx.save();
    ctx.translate(0, -30);
    ctx.rotate(pose.lean);
    ctx.translate(0, 30);
    const breath = dog.state === 'idle' ? Math.sin(animTime * 3) * 0.012 : 0;
    ctx.scale(1 + pose.squash * 0.7, 1 - pose.squash + breath);
    const { feet, frames } = POSES[dog.state], frame = dogFrame(dog);
    const [left, top, right, bottom] = frames[frame];
    const w = (right - left) * DOG_SCALE, h = (bottom - top) * DOG_SCALE;
    const y = 2 - h - ((feet ?? bottom) - bottom) * DOG_SCALE;
    ctx.drawImage(imgs.dog, left, top, right - left, bottom - top, -w / 2, y, w, h);
    if (run.hasNewspaper && ready(imgs.news)) {
        const [mx, my] = MOUTHS[dog.state][frame];
        ctx.translate(-w / 2 + (mx - left) * DOG_SCALE, y + (my - top) * DOG_SCALE);
        ctx.rotate(0.35);
        ctx.drawImage(imgs.news, -12, -11, 27, 27);
    }
    ctx.restore();
    if (dog.barkTime > 0) { // three rings of sound
        const age = 1 - dog.barkTime / 0.4;
        ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
            const r = 24 + age * 110 - i * 16;
            if (r < 12) continue;
            ctx.strokeStyle = `rgba(150, 245, 255, ${(1 - age) * (0.95 - i * 0.25)})`;
            ctx.lineWidth = 6 - i * 1.5;
            ctx.beginPath();
            ctx.arc(dog.width / 2 - 6, -dog.height, r, -0.75, 0.65);
            ctx.stroke();
        }
        light(ctx, dog.width / 2 + 40, -dog.height, 90, 70, CYAN, (1 - age) * 0.5);
    }
    ctx.restore();
}

// The ground or pipe his shadow falls on, or null over a pit.
function supportBelow(dog) {
    const x = dog.x + dog.width / 2, feet = dog.y + dog.height;
    const below = run.platforms.filter(p => x > p.x && x < p.x + p.width && p.y >= feet - 4).map(p => p.y);
    if (tileAt(run, x) !== PIT) below.push(FLOOR_Y);
    return below.length ? Math.min(...below) : null;
}

function drawDrone(e) {
    const { drone, droneOff } = sprites();
    const scale = e.width / 46, off = e.stunned > 0;
    const sprite = off ? droneOff : drone[Math.floor(sceneTime * 24) % 2];
    ctx.save();
    ctx.translate(e.x + e.width / 2, e.y + e.height / 2);
    if (off) ctx.rotate(0.3 + (e.stunned < 0.8 ? Math.sin(sceneTime * 50) * 0.08 : 0));
    else {
        // its searchlight
        const flicker = 0.24 + Math.sin(sceneTime * 6 + e.width) * 0.05;
        const beam = ctx.createLinearGradient(-10, 5, -90, 60);
        beam.addColorStop(0, `rgba(${RED}, ${flicker * 1.6})`);
        beam.addColorStop(1, `rgba(${RED}, 0)`);
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(-15 * scale, 0);
        ctx.lineTo(-95, 32);
        ctx.lineTo(-62, 78);
        ctx.fill();
        ctx.rotate(-0.09);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, -30 * scale, -25 * scale, 60 * scale, 46 * scale);
    ctx.imageSmoothingEnabled = true;
    if (!off) light(ctx, -15 * scale, 0, 24, 24, RED, 0.8);
    ctx.restore();
    if (off) { // dizzy sparks circle above it
        for (let i = 0; i < 3; i++) {
            const a = sceneTime * 5 + i * 2.1;
            ctx.fillStyle = '#ffd45e';
            ctx.fillRect(e.x + e.width / 2 + Math.cos(a) * 24 - 2, e.y - 8 + Math.sin(a) * 6, 5, 5);
        }
    }
}

function drawNews(e) {
    const x = e.x + e.width / 2, y = e.y + e.height / 2 + Math.sin(sceneTime * 3) * 4;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(x, y);
    for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        const ray = ctx.createLinearGradient(0, 0, 0, -70);
        ray.addColorStop(0, `rgba(${PAPER}, 0.28)`);
        ray.addColorStop(1, `rgba(${PAPER}, 0)`);
        ctx.fillStyle = ray;
        ctx.save();
        ctx.rotate(sceneTime * 0.5);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-11, -70); ctx.lineTo(11, -70); ctx.fill();
        ctx.restore();
    }
    ctx.restore();
    light(ctx, x, y, 60, 60, PAPER, 0.4);
    ctx.drawImage(imgs.news, x - 29, y - 29, 58, 58);
}

function drawKostas(e) {
    const { barrel, flames, kostasSign } = sprites();
    const x = e.x, glow = 0.75 + Math.sin(sceneTime * 11) * 0.05 + Math.sin(sceneTime * 17) * 0.05;
    light(ctx, x + 108, FLOOR_Y - 50, 170, 130, AMBER, glow * 0.55);
    ctx.fillStyle = '#39435a';
    ctx.fillRect(x + 20, FLOOR_Y - 160, 4, 160);
    ctx.fillRect(x + 82, FLOOR_Y - 160, 4, 160);
    ctx.drawImage(kostasSign.canvas, x + 53 - kostasSign.w / 2, FLOOR_Y - 176 - kostasSign.pad, kostasSign.w, kostasSign.h);
    // He breathes, and his coffee steams.
    const breath = 1 + Math.sin(sceneTime * 1.8) * 0.01;
    ctx.save();
    ctx.translate(x + 50, FLOOR_Y + 5);
    ctx.scale(-1, breath);
    ctx.drawImage(imgs.kostas, -62, -124, 124, 124);
    ctx.restore();
    for (let i = 0; i < 3; i++) {
        const age = (sceneTime * 0.5 + i / 3) % 1;
        light(ctx, x + 36 + Math.sin(age * 6 + i) * 4, FLOOR_Y - 58 - age * 30, 6 + age * 6, 8 + age * 6, '200, 215, 235', 0.35 * (1 - age));
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(flames[Math.floor(sceneTime * 9) % 4], x + 112, FLOOR_Y - 92, 41, 51);
    ctx.drawImage(barrel, x + 112, FLOOR_Y - 50, 41, 54);
    ctx.imageSmoothingEnabled = true;
    light(ctx, x + 132, FLOOR_Y - 64, 46, 46, AMBER, glow);
    light(ctx, x + 110, FLOOR_Y + 9, 120, 14, AMBER, 0.6);
    if (run.asking > 0) {
        ctx.font = 'bold 15px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        const words = 'WHERE IS MY PAPER?', w = ctx.measureText(words).width + 26;
        ctx.fillStyle = '#f4efe2';
        ctx.beginPath();
        ctx.roundRect(x + 30 - w / 2, FLOOR_Y - 232, w, 36, 8);
        ctx.moveTo(x + 24, FLOOR_Y - 197); ctx.lineTo(x + 46, FLOOR_Y - 197); ctx.lineTo(x + 40, FLOOR_Y - 183);
        ctx.fill();
        ctx.fillStyle = '#14141f';
        ctx.fillText(words, x + 30, FLOOR_Y - 208);
    }
}

function draw() {
    scenery.drawBehind(ctx, camera, view, sceneTime);
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    scenery.drawStreet(ctx, run.tiles, camera, view, sceneTime);
    if (scenery.blocks) for (const p of run.platforms) if (onScreen(p)) scenery.drawPipe(ctx, p);
    for (const e of run.entities) {
        if (e.type === 'hobo' ? e.x - 200 < camera.x + view.width : onScreen(e)) ({ drone: drawDrone, news: drawNews, hobo: drawKostas })[e.type](e);
    }
    if (gameState !== 'start') drawDog(run.dog);
    for (const p of particles) {
        ctx.globalAlpha = Math.min(1, p.life * 4);
        if (p.ring) {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.stroke();
        } else {
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    scenery.drawRain(ctx, camera, view, sceneTime);
}

// ── Screen and loop ─────────────────────────────────────────────

// Trade sharpness for smoothness: if the last two seconds ran well below full
// speed, draw fewer pixels.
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

// Match the drawing surface to its size on screen, at the device's sharpness
// but never more than about four million pixels.
function resize() {
    const width = canvas.clientWidth || 800, height = canvas.clientHeight || 560;
    const ratio = Math.min(sharpness, window.devicePixelRatio || 1, Math.sqrt(4e6 / (width * height)));
    view = fitView(width, height);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(canvas.width / view.width, 0, 0, canvas.height / view.height, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    Object.assign(camera, cameraTarget(run.dog, view));
}

function loop(timestamp) {
    watchPace(timestamp);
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
