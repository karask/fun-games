import { isHighScore, saveHighScore, generateLeaderboardHTML } from '../../assets/highscore.js';
import { TouchControls } from '../slimetales/touch.mjs';
import { FixedStepClock } from '../slimetales/physics-clock.mjs';
import { TILE, AIR, PUDDLE, WIRE, GOO, SECRET, cellAt, isSolid } from './builder.mjs?v=5';
import { CHARGE, laserPower, pressState, createRun, endlessStreet, nextStreet, retry, step, goalDirection } from './run.mjs?v=5';
import { LEVELS, DISTRICTS } from './levels.mjs?v=5';
import { Progress, clockText } from './progress.mjs?v=5';
import { MEDALS, medalFor, medalTimes } from './medals.mjs?v=5';
import { CHAPTERS, ENDING, THANKS, STREET_READERS } from './story.mjs?v=5';
import { PEOPLE, person, WIDE, TALL } from './people.mjs?v=5';
import { DISTRICT_SONGS, makeSound } from './sound.mjs?v=5';
import { fitView, cameraTarget } from './view.mjs?v=5';
import { Scenery } from './scenery.mjs?v=5';
import { drawBoss, drawGuard, drawJumper, drawRat, drawShot, drawTurret } from './creatures.mjs?v=5';
import { light, neonSign, sprites, AMBER, CYAN, PAPER, RED } from './art.mjs?v=5';

const $ = id => document.getElementById(id);
const canvas = $('gameCanvas');
const ctx = canvas.getContext('2d');
const imgs = { dog: $('dogSprite'), news: $('newsImg'), kostas: $('kostasImg') };
const ready = img => img.complete && img.naturalWidth > 0;
const scenery = new Scenery($('cityImg'), $('streetImg'));

// ── State ───────────────────────────────────────────────────────

let gameState = 'start'; // start, map, story, ending, playing, paused, gameover, victory
let levelIndex = null;    // null in the endless run
let run = createRun(LEVELS[0].make());
let view = fitView(800, 560);
let far = 0; // 1 while the view has stepped back for a boss
const camera = { x: 0, y: 0 };
let particles = [];
let shake = 0;       // how hard the picture shakes, in units
const trail = [];    // where a dash passed
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
let animTime = 0;  // Hermes' own clock; stands still while paused
let sceneTime = 0; // rain, signs and fire never stop

const clock = new FixedStepClock();

const storage = (() => { try { return window.localStorage; } catch { return null; } })();
const sound = makeSound(storage);
const TIMES = LEVELS.map(l => medalTimes(l.make()));
const progress = new Progress(storage, LEVELS.map(l => l.id));
const fighting = () => run.boss && !['asleep', 'gone'].includes(run.boss.state) ? run.boss : null;
const aim = () => cameraTarget(run.dog, view, run.level, fighting());

const SCREENS = { start: 'start-screen', story: 'story-screen', map: 'map-screen', paused: 'pause-screen', gameover: 'gameover-screen', victory: 'victory-screen' };

function setState(next) {
    gameState = next;
    for (const [state, id] of Object.entries(SCREENS)) $(id).classList.toggle('hidden', state !== next);
    clearInput();
    clock.reset();
    sound.hush(next === 'paused' || next === 'gameover');
    if (next === 'start' || next === 'map') sound.song('title');
    if (next === 'paused') $('pause-goal').innerHTML = run.endless ? '' : goals(levelIndex);
    if (next === 'start') showStart();
    if (next === 'map') buildMap();
    if (next === 'playing') document.activeElement?.blur();
}

function begin(next) {
    run = next;
    if (far) { far = 0; frame(); }
    particles = [];
    trail.length = shake = 0;
    Object.assign(camera, aim());
    setState('playing');
    updateHud();
}

const label = index => LEVELS[index].boss ? `Boss: ${LEVELS[index].name}` : `${Number(LEVELS[index].id) + 1}. ${LEVELS[index].name}`;

// The first time in a district, Kostas explains where Hermes is going.
const told = new Set();
window.playLevel = index => {
    const chapter = index / 4, start = () => {
        levelIndex = index;
        const made = LEVELS[index].make();
        begin(createRun(made));
        run.kostas.who = LEVELS[index].who;
        sound.song(DISTRICT_SONGS[Math.floor(index / 4)]);
        announce(label(index), LEVELS[index].hint);
    };
    if (CHAPTERS[chapter] && !progress.of(index).done && !told.has(chapter)) {
        told.add(chapter);
        levelIndex = index;
        run = createRun(LEVELS[index].make()); // its streets show behind the words
        Object.assign(camera, aim());
        sound.song('title');
        return tell(CHAPTERS[chapter], start);
    }
    start();
};

// ── The story ───────────────────────────────────────────────────

let tale = null; // { lines, at, then, ending, since }

function tell(lines, then, ending = false) {
    tale = { lines, at: -1, then, ending, since: sceneTime };
    setState('story');
    face($('story-face'), 'kostas');
    $('story-name').textContent = PEOPLE.kostas;
    window.nextLine();
}
window.nextLine = () => {
    tale.at++;
    const { lines, at } = tale;
    if (at >= lines.length) return window.skipStory();
    $('story-text').textContent = lines[at];
    $('story-next').textContent = at < lines.length - 1 ? 'NEXT' : tale.ending ? 'THE END' : 'GO!';
    $('story-skip').classList.toggle('hidden', at === lines.length - 1);
    if (tale.ending && at === 1) tale.sunrise = sceneTime;
    sound.effect('talk');
};
window.skipStory = () => {
    const { then } = tale;
    tale = null;
    then();
};
window.showEnding = () => {
    sound.song('dawn');
    tell(ENDING, () => setState('map'), true);
};

// A close look at somebody, for the speech boxes.
function face(canvas, who) {
    const c = canvas.getContext('2d'), size = canvas.width;
    c.clearRect(0, 0, size, size);
    c.imageSmoothingEnabled = who === 'kostas';
    if (who === 'kostas') c.drawImage(imgs.kostas, 130, 0, 180, 180, 0, size * 0.04, size, size);
    else c.drawImage(person(who), 15, 0, 44, 44, 0, 0, size, size);
}

const medal = (kind, label = kind) => `<i class="medal ${kind}" role="img" aria-label="${label} medal"></i>`;
const goals = index => MEDALS.map(m => `<span>${medal(m)} ${clockText(TIMES[index][m])}</span>`).join('');
window.playNext = () => window.playLevel(progress.next());
window.playAfter = () => window.playLevel(Math.min(levelIndex + 1, LEVELS.length - 1));
window.playEndless = () => {
    levelIndex = null;
    begin(createRun(endlessStreet(), { endless: true }));
    run.kostas.who = STREET_READERS[0];
    sound.song('street');
    announce('Endless run', 'Deliver on street after street. Three lives.');
};
window.playAgain = () => levelIndex === null ? window.playEndless() : window.playLevel(levelIndex);
window.backToHydrant = () => {
    retry(run);
    Object.assign(camera, aim());
    setState('playing');
    sound.song(DISTRICT_SONGS[Math.floor(levelIndex / 4)]);
    updateHud();
};
window.showMenu = () => setState('start');
window.showMap = () => setState('map');
window.togglePause = () => {
    if (gameState === 'playing') setState('paused');
    else if (gameState === 'paused') setState('playing');
};
window.toggleFullScreen = () => {
    const done = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    done?.catch(() => {}); // the browser or the page around the game may refuse
};

// ── Menus ───────────────────────────────────────────────────────

const boneIcons = (have, count = 3) => Array.from({ length: count }, (_, i) => `<i class="bone${have > i ? ' got' : ''}"></i>`).join('');

function showStart() {
    const next = progress.next(), started = progress.of(0).done;
    $('play-button').textContent = started ? 'CONTINUE' : 'PLAY';
    $('play-next').textContent = label(next);
}

function buildMap() {
    const golds = LEVELS.filter((_, i) => medalFor(TIMES[i], progress.of(i).time) === 'gold').length;
    $('map-bones').innerHTML = `${medal('gold')} ${golds} / ${LEVELS.length} &nbsp; ${boneIcons(1, 1)} ${progress.bones()} / ${LEVELS.filter(l => !l.boss).length * 3}`;
    $('map-levels').innerHTML = DISTRICTS.map((district, d) => `<section class="district d${d}"><h3>${district}</h3><div class="cards">${[0, 1, 2, 3].map(n => {
        const i = d * 4 + n, { boss, id, name } = LEVELS[i], done = progress.of(i), open = progress.isOpen(i);
        return `<button class="card${done.done ? ' done' : ''}${boss ? ' boss' : ''}" ${open ? '' : 'disabled'} onclick="window.playLevel(${i})">
            <b>${boss ? '!' : Number(id) + 1}</b><span>${open ? name : boss ? 'Boss' : 'Locked'}</span>
            <small>${open ? `${boss ? (done.done ? 'Beaten' : 'Boss fight') : `<span class="bones" role="img" aria-label="${done.bones.length} of 3 bones">${boneIcons(done.bones.length)}</span>`}${done.done ? `${medalFor(TIMES[i], done.time) ? medal(medalFor(TIMES[i], done.time)) : ''}${clockText(done.time)}` : ''}` : 'Deliver the one before'}</small>
        </button>`;
    }).join('')}</div></section>`).join('');
}

let bannerTimer = 0;
function announce(title, text) {
    $('banner-title').textContent = title;
    $('banner-text').textContent = text;
    $('banner').classList.add('shown');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => $('banner').classList.remove('shown'), 3800);
}

// ── Sound ───────────────────────────────────────────────────────

for (const place of document.querySelectorAll('[data-sound]')) for (const [key, text] of [['music', 'MUSIC'], ['effects', 'SOUNDS']]) {
    const button = Object.assign(document.createElement('button'), { className: 'btn btn-secondary', textContent: text });
    button.dataset.key = key;
    button.addEventListener('click', () => setSound(key, !sound.settings[key]));
    place.append(button);
}
function setSound(key, on) {
    if (key) sound.set(key, on);
    for (const button of document.querySelectorAll('[data-key]')) button.setAttribute('aria-pressed', sound.settings[button.dataset.key]);
}
setSound();
for (const type of ['pointerup', 'keydown']) window.addEventListener(type, () => sound.unlock(), true);
document.addEventListener('click', e => { if (e.target.closest?.('button')) sound.effect('click'); });
document.addEventListener('visibilitychange', () => sound.sleep(document.hidden));

// ── Input: keyboard and touch buttons press the same codes ──────

const ACTIONS = {
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    KeyW: 'jump', ArrowUp: 'jump', Space: 'jump', KeyE: 'bark', KeyB: 'bark', KeyX: 'dash', KeyQ: 'dash'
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
    if (e.code === 'KeyM' && !e.repeat) {
        const on = !(sound.settings.music || sound.settings.effects);
        for (const key of ['music', 'effects']) setSound(key, on);
        return;
    }
    if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) return window.togglePause();
    if (gameState !== 'playing') {
        if ((e.code !== 'Enter' && !(e.code === 'Space' && gameState === 'story')) || e.repeat || e.target.tagName === 'BUTTON') return;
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
    const room = run.level.width - view.width;
    return room / 2 - Math.cos(sceneTime * 30 / room) * room / 2;
}

function tick() {
    sceneTime += DT;
    if (gameState === 'start' || gameState === 'map') camera.x = menuPan(); // the city drifts past behind the title
    if (gameState !== 'playing') return;
    step(run, {
        left: isHeld('left'), right: isHeld('right'), jump: isHeld('jump') || pressed.has('jump'),
        jumpPressed: pressed.has('jump'), bark: isHeld('bark'), barkPressed: pressed.has('bark'), dashPressed: pressed.has('dash')
    }, DT);
    pressed.clear();
    animTime += DT;
    const wasGrounded = pose.grounded;
    updatePose();
    hear(wasGrounded);
    for (const event of run.events.splice(0)) effect(event);
    if (pose.grounded && !wasGrounded) dust(8);
    else if (run.dog.state === 'run' && Math.random() < 0.16) dust(1);
    updateParticles();
    shake = shake < 0.3 ? 0 : shake * 0.88;
    for (const t of trail) t.life -= DT * 4;
    while (trail[0]?.life <= 0) trail.shift();
    if (run.dog.dash > 0) trail.push({ x: run.dog.x, y: run.dog.y, right: run.dog.facingRight, life: 1 });
    if (run.dog.sliding && Math.random() < 0.4) particles.push({ x: run.dog.x + (run.dog.wall > 0 ? 58 : 2), y: run.dog.y + 40, vx: spread(40), vy: -30, life: 0.3, color: 'rgba(190, 210, 235, 0.6)', size: 4 });

    const back = fighting() ? 1 : 0;
    if (back !== far) {
        far += Math.max(-DT, Math.min(DT, back - far)) * 1.5;
        if (Math.abs(back - far) < 0.03) far = back;
        frame();
    }
    const target = aim();
    camera.x += (target.x - camera.x) * 5 * DT;
    camera.y += (target.y - camera.y) * 7 * DT;

    updateHud();
    if (run.outcome) finish(run.outcome);
}

// Sounds of what the rules do not report: paws, and the machines nearby.
let machines = new Map();
function hear(wasGrounded) {
    const { dog } = run;
    if (wasGrounded && !dog.grounded && dog.vy < -300 && dog.knockback <= 0) sound.effect('jump');
    if (!wasGrounded && dog.grounded) sound.effect('land');
    for (const g of run.level.gadgets) {
        if ((g.kind !== 'laser' && g.kind !== 'press') || Math.abs(g.x - dog.x) > 420) continue;
        const on = g.kind === 'laser' ? laserPower(g, run.time) === 1 : pressState(g, run.time).down === 1;
        if (on && machines.get(g) === false) sound.effect(g.kind);
        machines.set(g, on);
    }
}

const ARROWS = [['↖', '←', '↙'], ['↑', '', '↓'], ['↗', '→', '↘']];

let hudText = '';
function updateHud() {
    const [dx, dy] = goalDirection(run), arrow = ARROWS[dx + 1][dy + 1];
    const text = run.hasNewspaper ? `DELIVER TO ${PEOPLE[run.kostas.who ?? 'kostas'].toUpperCase()}` : run.news ? 'FIND NEWS' : 'BEAT THE BOSS';
    const label = dx < 0 ? `${arrow} ${text}` : `${text} ${arrow}`;
    const key = `${run.score}|${run.lives}|${label}|${run.bones.size}|${run.endless}|${run.boss?.hp}|${Boolean(fighting())}|${Math.floor(run.time)}`;
    if (key === hudText) return;
    hudText = key;
    $('score').classList.toggle('hidden', !run.endless);
    $('bones').classList.toggle('hidden', run.endless || Boolean(run.level.arena));
    const boss = fighting();
    $('boss').classList.toggle('hidden', !boss);
    if (boss) {
        $('boss-name').textContent = boss.name;
        $('boss-hp').innerHTML = Array.from({ length: boss.full }, (_, i) => `<i${i < boss.hp ? '' : ' class="lost"'}></i>`).join('');
    }
    $('clock').classList.toggle('hidden', run.endless);
    $('clock').textContent = clockText(run.time);
    $('bones').innerHTML = boneIcons(run.bones.size);
    $('score-val').textContent = run.score;
    $('news-status').textContent = label;
    $('news-status').classList.toggle('found', run.hasNewspaper);
    for (let i = 0; i < 3; i++) $(`life-${i}`).classList.toggle('lost', i >= run.lives);
}

function finish(type) {
    if (run.endless) {
        if (type === 'victory') { // on to the next street
            const streets = run.streets + 1;
            sound.effect('win');
            begin(nextStreet(run, endlessStreet(Math.random, streets)));
            run.kostas.who = STREET_READERS[streets % STREET_READERS.length];
            if (streets % 3 === 0) sound.song(DISTRICT_SONGS[streets / 3 % 4]);
            announce(`Street ${streets + 1}`, 'Delivered! +500');
            return;
        }
        setState('gameover');
        sound.effect('over');
        $('go-title').textContent = 'WASTED';
        $('go-text').innerHTML = `Score: <span>${run.score}</span>`;
        $('go-retry').classList.add('hidden');
        enterScore(run.score);
        return;
    }
    setState(type);
    if (type === 'gameover') {
        sound.effect('over');
        $('go-title').textContent = 'OUCH!';
        $('go-text').textContent = run.hydrant ? 'Hermes needs a moment by the hydrant.' : 'Hermes needs a moment.';
        $('go-hs-input').classList.add('hidden');
        $('go-leaderboard').classList.add('hidden');
        $('go-retry').textContent = run.hydrant ? 'BACK TO THE HYDRANT' : 'TRY AGAIN';
        for (const id of ['go-retry', 'go-buttons']) $(id).classList.remove('hidden');
        $('go-again').classList.add('hidden');
        return;
    }
    const last = levelIndex === LEVELS.length - 1;
    const { best } = progress.record(levelIndex, { bones: [...run.bones], time: run.time });
    const { boss } = LEVELS[levelIndex];
    $('win-bones').classList.toggle('hidden', boss);
    const { id, who } = LEVELS[levelIndex], won = medalFor(TIMES[levelIndex], run.time), better = MEDALS[(won ? MEDALS.indexOf(won) : 3) - 1];
    sound.effect('win');
    if (won) setTimeout(() => sound.effect('medal'), 700);
    face($('win-face'), who);
    $('win-name').textContent = PEOPLE[who];
    $('win-text').textContent = THANKS[id];
    $('win-bones').innerHTML = boneIcons(run.bones.size);
    $('win-medal').innerHTML = won ? medal(won) : '';
    $('win-time').textContent = `${clockText(run.time)}${best ? '  New best!' : ''}`;
    $('win-goal').innerHTML = better ? `<span>${medal(better)} for ${clockText(TIMES[levelIndex][better])} or faster</span>` : '';
    $('win-end').classList.toggle('hidden', !last);
    $('win-next').classList.toggle('hidden', last);
}

// The shared scoreboard keeps the best endless runs.
function enterScore(score) {
    const show = entering => {
        $('go-hs-input').classList.toggle('hidden', !entering);
        $('go-buttons').classList.toggle('hidden', entering);
        $('go-again').classList.toggle('hidden', entering);
        $('go-leaderboard').classList.toggle('hidden', entering);
        $('go-leaderboard').innerHTML = generateLeaderboardHTML('neondog');
    };
    show(isHighScore('neondog', score));
    const input = $('go-hs-initials');
    input.value = '';
    input.onkeydown = e => { if (e.key === 'Enter') $('go-hs-submit').click(); };
    $('go-hs-submit').onclick = () => {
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

function effect({ type, x, y, bonus, width = 0, text, weak, kind }) {
    const fall = (count, colors, size, speed = 320) => { for (let i = 0; i < count; i++) particles.push({ x: x + spread(30), y: y + spread(30), vx: spread(speed), vy: -Math.random() * speed * 0.8, gravity: 900, life: 0.5 + Math.random() * 0.5, color: colors[i % colors.length], size: size * (0.6 + Math.random() * 0.8) }); };
    const noise = type === 'shot' ? { bolt: 'bolt', wave: 'wave' }[kind] ?? 'throw' : type === 'splash' && kind === 'wave' ? null : type;
    if (noise) sound.effect(noise);
    if (type === 'bigboom') sound.song(DISTRICT_SONGS[Math.floor(levelIndex / 4)]);
    if (type === 'wake') sound.song('boss');
    if (type === 'tip') announce('Tip', text);
    if (type === 'break') fall(12, ['#8a6242', '#b48a5e', '#4e3524'], 9);
    if (type === 'smash') { fall(16, ['#8b98b0', '#56637e', '#ffd45e', '#ff7a4a'], 7, 420); shake = Math.max(shake, 5); }
    if (type === 'clang') { burst(8, x, y, 260, '#d6ffff', 4, 0.3); if (weak) announce('Too tough!', 'Hold BARK for a strong bark.'); }
    if (type === 'reflect') burst(10, x, y, 260, '#7fe9ff', 4, 0.4);
    if (type === 'kick') burst(7, x, y, 130, 'rgba(190, 210, 235, 0.7)', 4, 0.35);
    if (type === 'charged') burst(14, x, y + 24, 260, '#ffd45e', 4, 0.4);
    if (type === 'strong') shake = Math.max(shake, 7);
    if (type === 'slam') { shake = 10; fall(14, ['#8b98b0', '#c9b48c', '#56637e'], 6); }
    if (type === 'splash') burst(7, x, y, 200, kind === 'goo' ? '#7dff5a' : kind === 'junk' ? '#6b7892' : '#ffb08a', 4, 0.35);
    if (type === 'leap') { for (let i = 0; i < 30; i++) particles.push({ x: x + spread(90), y, vx: spread(260), vy: -150 - Math.random() * 300, gravity: 900, life: 0.6 + Math.random() * 0.4, color: i % 2 ? '#7dff5a' : '#2f8a4c', size: 6 }); }
    if (type === 'wake') { shake = 8; announce(run.boss.name, LEVELS[levelIndex].hint); }
    if (type === 'bosshit') { fall(18, ['#ffd45e', '#ff7a4a', '#fff3d0'], 6, 460); shake = Math.max(shake, 9); }
    if (type === 'boom' || type === 'bigboom') { const big = type === 'bigboom'; fall(big ? 60 : 14, ['#ffd45e', '#ff7a4a', '#8b98b0', '#39435a'], big ? 11 : 7, big ? 800 : 380); shake = big ? 18 : 7; if (big) announce('Beaten!', 'Take the newspaper to Kostas.'); }
    if (type === 'hurt') burst(10, x, y, 300, '#ff4757', 4, 1);
    if (type === 'news') burst(15, x, y, 200, '#ffd32a', 3, 0.8);
    if (type === 'bone') burst(18, x, y, 260, '#fff3d6', 4, 0.8, 60);
    if (type === 'bounce') burst(8, x, y, 200, '#ff9db4', 4, 0.4, 60);
    if (type === 'crack') for (let i = 0; i < width / 10; i++) particles.push({ x: x + spread(width), y, vx: spread(80), vy: -40 - Math.random() * 60, gravity: 900, life: 0.8, color: i % 2 ? '#8a6242' : '#b48a5e', size: 7 });
    if (type === 'hydrant') {
        for (let i = 0; i < 40; i++) particles.push({ x, y: y - 10, vx: spread(220), vy: -150 - Math.random() * 260, gravity: 800, life: 0.5 + Math.random() * 0.6, color: i % 3 ? '#7fe9ff' : '#e6fdff', size: 4 });
        announce('Checkpoint', 'Your place is saved and your lives are full.');
    }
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
    const { level } = run, last = Math.min(level.cols, Math.ceil((camera.x + view.width) / TILE) + 1);
    for (let c = Math.max(0, Math.floor(camera.x / TILE)); c < last; c++) for (let r = 1; r < level.rows; r++) {
        const type = level.grid[r * level.cols + c], x = c * TILE, y = r * TILE;
        if ((type === PUDDLE || type === GOO) && cellAt(level, c, r - 1) === AIR && Math.random() < (type === GOO ? 0.03 : 0.08)) {
            particles.push({ x: x + 6 + Math.random() * 36, y: y + 8, vx: spread(14), vy: -24 - Math.random() * 34, life: 0.6 + Math.random() * 0.4, color: '#7dff5a', size: Math.random() * 4 + 2, ring: true });
        }
        if (type === WIRE && Math.random() < 0.05) {
            for (let i = 0; i < 5; i++) particles.push({ x: x + 25 + spread(20), y: y - 40, vx: spread(200), vy: -60 - Math.random() * 140, gravity: 700, life: 0.25 + Math.random() * 0.35, color: i % 2 ? '#ffd45e' : '#d8f4ff', size: 2.5 });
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
    const lean = dog.state === 'wall' ? -0.75 : dog.state === 'dash' ? 0.08 : dog.grounded ? ahead * 0.03 : Math.max(-0.16, Math.min(0.2, dog.vy / 2400));
    pose.lean += (lean - pose.lean) * 0.2;
    const squash = dog.state === 'dash' ? 0.1 : dog.landing > 0 ? 0.12 : dog.grounded ? 0 : Math.max(-0.07, -Math.abs(dog.vy) / 7000);
    pose.squash += (squash - pose.squash) * 0.3;
    pose.grounded = dog.grounded;
    pose.stride += Math.abs(dog.vx) * DT / 25; // steps follow the ground covered
}

// The dash and the wall slide borrow drawn poses.
const SHEETS = { dash: 'run', wall: 'jump' };

function dogFrame(dog) {
    if (dog.state === 'dash') return 1;
    if (dog.state === 'wall') return 2;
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
    for (const t of trail) { // the dash leaves a streak of light
        const [left, top, right, bottom] = POSES.run.frames[1], w = (right - left) * DOG_SCALE, h = (bottom - top) * DOG_SCALE;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = t.life * 0.22;
        ctx.translate(t.x + 30, t.y + 50);
        if (!t.right) ctx.scale(-1, 1);
        if (ready(imgs.dog)) ctx.drawImage(imgs.dog, left, top, right - left, bottom - top, -w / 2, -h, w, h);
        ctx.restore();
        light(ctx, t.x + 30, t.y + 26, 40, 20, CYAN, t.life * 0.2);
    }
    if (dog.charge > 0.15) { // a strong bark gathers
        const part = Math.min(1, dog.charge / CHARGE), x = dog.x + 30, y = dog.y + 24, full = part === 1;
        light(ctx, x, y, 40 + part * 40, 34 + part * 34, full ? AMBER : CYAN, part * (full ? 0.75 + Math.sin(run.time * 25) * 0.2 : 0.5));
        ctx.strokeStyle = full ? '#ffd45e' : 'rgba(150, 245, 255, 0.8)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, y, 46, -Math.PI / 2, -Math.PI / 2 + part * Math.PI * 2);
        ctx.stroke();
    }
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
    const sheet = SHEETS[dog.state] ?? dog.state, { feet, frames } = POSES[sheet], frame = dogFrame(dog);
    const [left, top, right, bottom] = frames[frame];
    const w = (right - left) * DOG_SCALE, h = (bottom - top) * DOG_SCALE;
    const y = 2 - h - ((feet ?? bottom) - bottom) * DOG_SCALE;
    ctx.drawImage(imgs.dog, left, top, right - left, bottom - top, -w / 2, y, w, h);
    if (run.hasNewspaper && ready(imgs.news)) {
        const [mx, my] = MOUTHS[sheet][frame];
        ctx.translate(-w / 2 + (mx - left) * DOG_SCALE, y + (my - top) * DOG_SCALE);
        ctx.rotate(0.35);
        ctx.drawImage(imgs.news, -12, -11, 27, 27);
    }
    ctx.restore();
    if (dog.barkTime > 0 && dog.strong) { // a ring all round
        const age = 1 - dog.barkTime / 0.4;
        for (let i = 0; i < 3; i++) {
            ctx.strokeStyle = `rgba(255, ${212 - i * 40}, 94, ${(1 - age) * (1 - i * 0.25)})`;
            ctx.lineWidth = 10 - i * 3;
            ctx.beginPath();
            ctx.arc(0, -24, Math.max(1, 30 + age * 190 - i * 20), 0, Math.PI * 2);
            ctx.stroke();
        }
        light(ctx, 0, -24, 200, 170, AMBER, (1 - age) * 0.6);
    } else if (dog.barkTime > 0) { // three rings of sound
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

// The ground or platform his shadow falls on, or null over a pit.
function supportBelow(dog) {
    const x = dog.x + dog.width / 2, feet = dog.y + dog.height, c = Math.floor(x / TILE);
    let best = Infinity;
    for (const p of run.platforms) if (!p.gone && x > p.x && x < p.x + p.width && p.y >= feet - 4) best = Math.min(best, p.y);
    for (let r = Math.floor((feet + 2) / TILE); r < run.level.rows && r * TILE < best; r++) if (isSolid(cellAt(run.level, c, r))) best = r * TILE;
    return best < feet + 200 ? best : null;
}

function drawBone(e) {
    // One in a hidden room must not shine through the wall.
    const hidden = cellAt(run.level, Math.floor((e.x + 18) / TILE), Math.floor((e.y + 15) / TILE)) === SECRET;
    if (hidden && scenery.inside < 0.1) return;
    const { bone } = sprites(), y = e.y + Math.sin(sceneTime * 3 + e.index) * 4;
    light(ctx, e.x + 18, y + 15, 46, 46, PAPER, 0.45 + Math.sin(sceneTime * 4) * 0.1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bone, e.x - 5, y - 3, 46, 36);
    ctx.imageSmoothingEnabled = true;
}

function drawHydrant(e) {
    const lit = run.hydrant === e, sprite = lit ? sprites().hydrantLit : sprites().hydrant;
    if (lit) light(ctx, e.x + 17, e.y + 20, 70, 60, CYAN, 0.55);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, e.x - 6, e.y - 8, 46, 56);
    ctx.imageSmoothingEnabled = true;
}

function drawDrone(e) {
    const { drone, droneOff } = sprites();
    const scale = e.width / 46, off = e.stunned > 0;
    const faceRight = !off && !e.left;
    const sprite = off ? droneOff : drone[Math.floor(sceneTime * 24) % 2];
    ctx.save();
    ctx.translate(e.x + e.width / 2, e.y + e.height / 2);
    if (faceRight) ctx.scale(-1, 1);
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

// Stands at 0, 0; `hop` lifts somebody who sees the paper coming.
function drawPerson(who, breath = 1, hop = 0) {
    if (who === 'kostas') {
        ctx.scale(-1, breath);
        ctx.drawImage(imgs.kostas, -62, -124, 124, 124);
        return;
    }
    const scale = 1.28;
    ctx.scale(1, breath);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(person(who), -(WIDE + 2) / 2 * scale, -(TALL + 6) * scale - hop, (WIDE + 2) * scale, (TALL + 6) * scale);
    ctx.imageSmoothingEnabled = true;
}

const nameSigns = new Map();
function nameSign(who) {
    if (!nameSigns.has(who)) nameSigns.set(who, neonSign(PEOPLE[who].toUpperCase(), CYAN));
    return nameSigns.get(who);
}

// Whoever waits for the paper, by a fire, under a sign with the name.
function drawReader(e) {
    const who = e.who ?? 'kostas', { barrel, flames } = sprites(), sign = nameSign(who);
    const floor = e.y + e.height;
    const x = e.x, glow = 0.75 + Math.sin(sceneTime * 11) * 0.05 + Math.sin(sceneTime * 17) * 0.05;
    light(ctx, x + 108, floor - 50, 170, 130, AMBER, glow * 0.55);
    ctx.fillStyle = '#39435a';
    ctx.fillRect(x + 20, floor - 160, 4, 160);
    ctx.fillRect(x + 82, floor - 160, 4, 160);
    ctx.drawImage(sign.canvas, x + 53 - sign.w / 2, floor - 176 - sign.pad, sign.w, sign.h);
    // Everybody breathes, and the coffee of Kostas steams.
    const breath = 1 + Math.sin(sceneTime * 1.8) * 0.01;
    ctx.save();
    ctx.translate(x + 50, floor + 5);
    drawPerson(who, breath, run.hasNewspaper && Math.abs(run.dog.x - x) < 500 ? Math.abs(Math.sin(sceneTime * 7)) * 5 : 0);
    ctx.restore();
    for (let i = 0; who === 'kostas' && i < 3; i++) {
        const age = (sceneTime * 0.5 + i / 3) % 1;
        light(ctx, x + 36 + Math.sin(age * 6 + i) * 4, floor - 58 - age * 30, 6 + age * 6, 8 + age * 6, '200, 215, 235', 0.35 * (1 - age));
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(flames[Math.floor(sceneTime * 9) % 4], x + 112, floor - 92, 41, 51);
    ctx.drawImage(barrel, x + 112, floor - 50, 41, 54);
    ctx.imageSmoothingEnabled = true;
    light(ctx, x + 132, floor - 64, 46, 46, AMBER, glow);
    light(ctx, x + 110, floor + 9, 120, 14, AMBER, 0.6);
    if (run.asking > 0) {
        ctx.font = 'bold 15px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        const words = 'WHERE IS MY PAPER?', w = ctx.measureText(words).width + 26;
        ctx.fillStyle = '#f4efe2';
        ctx.beginPath();
        ctx.roundRect(x + 30 - w / 2, floor - 232, w, 36, 8);
        ctx.moveTo(x + 24, floor - 197); ctx.lineTo(x + 46, floor - 197); ctx.lineTo(x + 40, floor - 183);
        ctx.fill();
        ctx.fillStyle = '#14141f';
        ctx.fillText(words, x + 30, floor - 208);
    }
}

const PAINTERS = { drone: drawDrone, news: drawNews, bone: drawBone, hydrant: drawHydrant, hobo: drawReader };
const CREATURES = { rat: drawRat, guard: drawGuard, turret: drawTurret, jumper: drawJumper };

// The last picture: the smoke is gone and the sun comes up over the city.
function drawEnding() {
    const { width: w, height: h } = view, t = tale.sunrise === undefined ? 0 : Math.min(1, (sceneTime - tale.sunrise) / 5), ease = t * t * (3 - 2 * t);
    const roof = h * (w < h ? 0.5 : w / h > 2.3 ? 0.48 : 0.42), sky = ctx.createLinearGradient(0, 0, 0, roof);
    const blend = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * ease)).join()})`;
    sky.addColorStop(0, blend([14, 14, 34], [64, 110, 176]));
    sky.addColorStop(0.55, blend([30, 24, 54], [240, 160, 138]));
    sky.addColorStop(1, blend([50, 34, 66], [255, 214, 130]));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const sunX = w * 0.62, sunY = roof - 30 - ease * h * 0.2;
    light(ctx, sunX, sunY, h * 0.75, h * 0.6, '255, 180, 90', ease * 0.5);
    ctx.fillStyle = `rgba(255, 252, 236, ${ease})`;
    ctx.beginPath(); ctx.arc(sunX, sunY, 40, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 7; i++) { // what is left of the smoke drifts off
        const x = (i * 0.19 + 0.05) * w + ease * (i % 2 ? 260 : -260);
        ctx.globalAlpha = (1 - ease) * 0.5;
        ctx.fillStyle = '#0b0a18';
        ctx.beginPath(); ctx.ellipse(x, h * (0.12 + (i % 3) * 0.09), 150, 34, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const [layer, base, step] of [[0, 0.17, 74], [1, 0.1, 98]]) { // the skyline
        ctx.fillStyle = layer ? blend([16, 14, 34], [96, 62, 92]) : blend([26, 22, 48], [176, 112, 122]);
        for (let i = 0; i * step < w + step; i++) {
            const tall = h * base * (0.55 + ((i * 37 + layer * 11) % 10) / 10), x = i * step;
            ctx.fillRect(x, roof - tall, step * 0.84, tall + 40);
            ctx.fillRect(x + step * 0.3, roof - tall - 14, 4, 16);
            if (layer) for (let n = 0; n < 6; n++) if ((i * 7 + n * 5) % 4 === 0) { ctx.save(); ctx.fillStyle = `rgba(255, 214, 120, ${0.9 - ease * 0.3})`; ctx.fillRect(x + 12 + (n % 3) * 20, roof - tall + 16 + Math.floor(n / 3) * 24, 8, 11); ctx.restore(); }
        }
    }
    ctx.fillStyle = blend([30, 26, 48], [92, 66, 84]);
    ctx.fillRect(0, roof, w, h - roof);
    ctx.fillStyle = blend([72, 64, 100], [255, 206, 150]);
    ctx.fillRect(0, roof, w, 3);
    // Everybody is there, in two rows.
    const all = STREET_READERS.slice(1), rows = w < 900 ? 2 : 1, each = all.length / rows;
    all.forEach((who, i) => {
        const row = Math.floor(i / each), x = w * (0.5 + ((i % each) + 0.5 - each / 2) / each * (rows === 1 ? 0.92 : 0.94)), scale = rows === 1 ? 0.8 : 0.66;
        ctx.save();
        ctx.translate(x, roof + 6 + row * 74);
        ctx.scale(scale * (i % each < each / 2 ? -1 : 1), scale);
        drawPerson(who, 1, ease > 0.5 ? Math.abs(Math.sin(sceneTime * 5 + i)) * 8 : 0);
        ctx.restore();
    });
    const front = roof + (rows === 1 ? 78 : 168);
    ctx.save(); ctx.translate(w / 2 + 62, front); drawPerson('kostas'); ctx.restore();
    const [left, top, right, bottom] = POSES.idle.frames[Math.floor(sceneTime * 4) % 5], dw = (right - left) * DOG_SCALE, dh = (bottom - top) * DOG_SCALE;
    ctx.drawImage(imgs.dog, left, top, right - left, bottom - top, w / 2 - 70, front - dh, dw, dh);
    ctx.globalCompositeOperation = 'soft-light'; // warm light on everybody
    ctx.fillStyle = `rgba(255, 190, 110, ${ease * 0.45})`;
    ctx.fillRect(0, roof - 90, w, h);
    ctx.globalCompositeOperation = 'source-over';
}

function draw() {
    if (tale?.ending) return drawEnding();
    scenery.drawBehind(ctx, camera, view, sceneTime, run.level);
    ctx.save();
    const quake = calm.matches ? 0 : shake;
    ctx.translate(-camera.x + Math.sin(sceneTime * 70) * quake, -camera.y + Math.cos(sceneTime * 83) * quake * 0.6);
    // Machines keep the time of the rules, so what you see is what hurts.
    scenery.drawLevel(ctx, run, camera, view, gameState === 'start' || gameState === 'map' ? sceneTime : run.time);
    for (const e of run.entities) if (e.type === 'hobo' ? e.x - 200 < camera.x + view.width : onScreen(e)) CREATURES[e.type] ? CREATURES[e.type](ctx, e, run.time) : PAINTERS[e.type]?.(e);
    drawBoss(ctx, run, run.time);
    if (gameState !== 'start' && gameState !== 'map') drawDog(run.dog);
    for (const s of run.shots) drawShot(ctx, s, run.time);
    scenery.drawSecrets(ctx, run, camera, view);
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
    scenery.drawGloom(ctx, camera, view, run);
    scenery.drawRain(ctx, camera, view, sceneTime, run.level);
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

// Fit the world to the drawing surface.
function frame() {
    view = fitView(canvas.clientWidth || 800, canvas.clientHeight || 560, far);
    ctx.setTransform(canvas.width / view.width, 0, 0, canvas.height / view.height, 0, 0);
    ctx.imageSmoothingQuality = 'high';
}

// Match the drawing surface to its size on screen, at the device's sharpness
// but never more than about four million pixels.
function resize() {
    const width = canvas.clientWidth || 800, height = canvas.clientHeight || 560;
    const ratio = Math.min(sharpness, window.devicePixelRatio || 1, Math.sqrt(4e6 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    frame();
    Object.assign(camera, aim());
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
