import { getHighScores, saveHighScore } from '../../assets/highscore.js';
import { PongMatch, FrameClock, COURT } from './engine.mjs?v=stage-2';
import { courtFor, acrossAt, sideAt } from './layout.mjs?v=stage-2';
import { ARENAS, arenaById, paintArena } from './arenas.mjs?v=stage-2';
import { CourtRenderer } from './renderer.mjs?v=stage-2';

const $ = id => document.getElementById(id);
const canvas = $('gameCanvas');
const match = new PongMatch();
const clock = new FrameClock();
const renderer = new CourtRenderer(canvas);
const keys = new Set(), pointers = new Map();
const targets = [null, null];
let shownPhase = null, audio = null, sound = false, upright = false;
const touchScreen = matchMedia('(pointer: coarse)');
try { sound = localStorage.getItem('fun_games_pong_sound') === 'on'; } catch { /* Audio remains optional. */ }

function write(id, value) {
    const element = $(id), text = String(value);
    if (element.textContent !== text) element.textContent = text;
}
function options() {
    return { mode: document.querySelector('input[name="mode"]:checked').value,
        difficulty: document.querySelector('input[name="difficulty"]:checked').value };
}
function playerName(side) { return match.mode === 'solo' ? (side === 0 ? 'You' : 'CPU') : `Player ${side + 1}`; }
function records() {
    try {
        return getHighScores('pong').filter(entry => entry && typeof entry.name === 'string' &&
            Number.isFinite(entry.score) && entry.score > 0).sort((a, b) => b.score - a.score).slice(0, 5);
    } catch { return []; }
}
function renderRecords() {
    const list = $('start-leaderboard');
    list.replaceChildren();
    const scores = records();
    if (!scores.length) {
        const empty = document.createElement('li');
        empty.className = 'empty'; empty.textContent = 'No records yet. How long can you keep the ball alive?';
        list.append(empty);
    }
    scores.forEach((entry, index) => {
        const row = document.createElement('li'), rank = document.createElement('span');
        const name = document.createElement('strong'), score = document.createElement('b');
        rank.textContent = String(index + 1).padStart(2, '0');
        name.textContent = entry.name.slice(0, 3); score.textContent = entry.score;
        row.append(rank, name, score); list.append(row);
    });
}

function clearInput() {
    keys.clear(); targets.fill(null);
    pointers.clear();
    clock.reset();
}
function prepareAudio() {
    if (!sound) return;
    try {
        if (!audio) audio = new AudioContext();
        if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch { /* The game also works without an audio device. */ }
}
function tone(type) {
    if (!sound || !audio || audio.state !== 'running') return;
    const frequency = { hit: 520 + match.rally * 15, wall: 240, point: 140, serve: 720 }[type];
    if (!frequency) return;
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    const now = audio.currentTime, duration = type === 'point' ? .22 : .06;
    oscillator.type = 'sine'; oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * .7, now + duration);
    gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(.07, now + .005);
    gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    oscillator.connect(gain); gain.connect(audio.destination);
    oscillator.start(now); oscillator.stop(now + duration);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
}
function updateSoundButton() {
    $('sound-btn').setAttribute('aria-pressed', String(sound));
    $('sound-btn').title = sound ? 'Sound on' : 'Sound off';
}
$('sound-btn').addEventListener('click', () => {
    sound = !sound; prepareAudio(); updateSoundButton();
    try { localStorage.setItem('fun_games_pong_sound', sound ? 'on' : 'off'); } catch { /* Session setting still works. */ }
    if (sound) tone('serve');
    if (['playing', 'serving'].includes(match.phase)) canvas.focus({ preventScroll: true });
});

// Court picker. The small pictures are painted after the menu is on screen.
const ARENA_KEY = 'fun_games_pong_court';
let savedArena = null;
try { savedArena = localStorage.getItem(ARENA_KEY); } catch { /* The first court is fine. */ }
for (const arena of ARENAS) {
    const label = document.createElement('label'), radio = document.createElement('input'), card = document.createElement('span');
    Object.assign(radio, { type: 'radio', name: 'arena', value: arena.id, checked: arena === arenaById(savedArena) });
    card.textContent = arena.name; label.append(radio, card); $('arena-options').append(label);
    radio.addEventListener('change', () => {
        renderer.setArena(arena); tintPage(arena);
        try { localStorage.setItem(ARENA_KEY, arena.id); } catch { /* Lasts for this visit. */ }
    });
}
function tintPage(arena) {
    $('game-container').style.setProperty('--line', arena.line);
    document.body.style.backgroundColor = arena.glass;
}
function paintThumbnails(index = 0) {
    if (index === ARENAS.length) return;
    const picture = paintArena(ARENAS[index], .25);
    $('arena-options').children[index].lastChild.prepend(picture);
    setTimeout(paintThumbnails, 30, index + 1);
}
renderer.setArena(arenaById(savedArena)); tintPage(arenaById(savedArena));
setTimeout(paintThumbnails, 120);

// Behind the menu, two computer players keep a rally going.
const demo = new PongMatch(), demoAim = [0, 0];
function startDemo() {
    demo.start({ mode: 'versus' }); demo.resize(match.height); demo.serveTime = .3; renderer.reset();
}
function stepDemo() {
    demo.step([0, 1].map(side => {
        const coming = demo.phase === 'playing' && (side ? demo.ball.vx > 0 : demo.ball.vx < 0);
        const goal = coming ? demo.arrival(side).y + demoAim[side] : demo.height / 2, centre = demo.paddles[side].y + COURT.paddleHeight / 2;
        return { target: centre + Math.max(-3.2, Math.min(3.2, goal - centre)) };
    }));
    for (const event of demo.events) if (event.type === 'hit') demoAim[event.side] = (Math.random() - .5) * 74;
    if (demo.rally > 22 || demo.phase === 'over') startDemo();
    renderer.step(demo);
}

function startMatch() {
    clearInput(); prepareAudio(); renderer.reset();
    match.start(options());
    updateHints(); syncUI(); canvas.focus({ preventScroll: true });
    write('announcer', `Match started. ${match.mode === 'solo' ? 'You versus CPU' : 'Two players'}. First to five.`);
}
function showMenu() {
    clearInput(); match.start(options()); match.phase = 'menu'; startDemo();
    renderRecords(); syncUI(); $('start-btn').focus({ preventScroll: true });
}
function pause(reason = 'Your rally will be right here.') {
    if (!['playing', 'serving'].includes(match.phase)) return;
    match.pause(); clearInput(); write('pause-reason', reason); syncUI();
    $('resume-btn').focus({ preventScroll: true });
    write('announcer', 'Match paused.');
}
function resume() {
    if (match.phase !== 'paused') return;
    clearInput(); prepareAudio(); match.resume(); syncUI(); canvas.focus({ preventScroll: true });
    write('announcer', 'Match resumed.');
}
function finishMatch() {
    clearInput();
    const title = match.mode === 'solo' ? (match.winner === 0 ? 'YOU WIN.' : 'CPU WINS.') : `PLAYER ${match.winner + 1} WINS.`;
    write('winner-text', title);
    $('winner-text').className = match.winner === 0 ? 'pink' : 'cyan';
    write('final-score', `${match.scores[0]} — ${match.scores[1]}`);
    write('rally-text', match.bestRally);
    const scores = records();
    $('record-form').hidden = !(match.bestRally > 0 && (scores.length < 5 || match.bestRally > scores.at(-1).score));
    $('record-form').reset(); write('record-status', '');
    $('rematch-btn').focus({ preventScroll: true });
    write('announcer', `${title} ${match.scores[0]} to ${match.scores[1]}. Longest rally: ${match.bestRally}.`);
}
$('record-form').addEventListener('submit', event => {
    event.preventDefault();
    const initials = $('hs-initials').value.trim().toUpperCase();
    if (!/^[A-Z0-9]{1,3}$/.test(initials)) return;
    try {
        saveHighScore('pong', initials, match.bestRally);
        $('record-form').hidden = true; write('record-status', 'Record saved. Your next rally is waiting.');
        $('rematch-btn').focus({ preventScroll: true });
    } catch { write('record-status', 'Could not save on this device. You can still play again.'); }
});
$('start-btn').addEventListener('click', startMatch);
$('rematch-btn').addEventListener('click', startMatch);
$('main-menu-btn').addEventListener('click', showMenu);
$('pause-menu-btn').addEventListener('click', showMenu);
$('pause-btn').addEventListener('click', () => pause());
$('resume-btn').addEventListener('click', resume);
for (const radio of document.querySelectorAll('.match-setup input[type="radio"]')) radio.addEventListener('change', () => {
    const choice = options();
    $('difficulty-field').disabled = choice.mode === 'versus';
    match.mode = choice.mode; match.difficulty = choice.difficulty; updateHints(); syncUI();
});

for (const id of ['pips-p1', 'pips-p2']) {
    for (let i = 0; i < 5; i++) $(id).append(document.createElement('i'));
}
function syncUI() {
    const phase = match.phase;
    if (shownPhase !== phase) {
        $('game-container').dataset.phase = phase;
        $('start-screen').hidden = phase !== 'menu';
        $('pause-screen').hidden = phase !== 'paused';
        $('game-over').hidden = phase !== 'over';
        $('serve-notice').hidden = phase !== 'serving';
        $('pause-btn').disabled = !['playing', 'serving'].includes(phase);
        canvas.tabIndex = ['playing', 'serving'].includes(phase) ? 0 : -1;
        shownPhase = phase;
        if (phase === 'over') finishMatch();
    }
    for (let side = 0; side < 2; side++) {
        write(`score-p${side + 1}`, match.scores[side]);
        write(`label-p${side + 1}`, playerName(side).toUpperCase());
        Array.from($(`pips-p${side + 1}`).children).forEach((pip, i) => pip.classList.toggle('on', i < match.scores[side]));
    }
    write('match-mode', match.mode === 'solo' ? `SOLO / ${match.difficulty.toUpperCase()}` : 'LOCAL VERSUS');
    write('rally-count', String(match.rally).padStart(2, '0'));
    write('best-rally', String(match.bestRally).padStart(2, '0'));
    write('speed-label', (match.ball.speed / COURT.ballSpeed).toFixed(1) + '×');
    $('speed-fill').style.width = `${(match.ball.speed - COURT.ballSpeed) / (COURT.maxBallSpeed - COURT.ballSpeed) * 100}%`;
    if (phase === 'serving') {
        write('serve-label', match.lastScorer === null ? 'GET READY' : `${playerName(match.lastScorer).toUpperCase()} ${match.mode === 'solo' && match.lastScorer === 0 ? 'SCORE' : 'SCORES'}`);
        write('serve-count', Math.ceil(match.serveTime));
        write('serve-direction', upright
            ? (match.ball.vx > 0 ? 'Serving up ↑' : 'Serving down ↓')
            : (match.ball.vx > 0 ? 'Serving right →' : '← Serving left'));
    }
}

// Fit the court to the space between the header and the footer. Turning the
// screen over turns the court with it, so the match waits for the player.
function fitCourt() {
    const stage = $('stage').getBoundingClientRect();
    if (!stage.width || !stage.height) return;
    const court = courtFor(stage.width, stage.height), turned = court.upright !== upright;
    upright = court.upright;
    match.resize(court.across); demo.resize(court.across);
    $('game-container').dataset.court = upright ? 'upright' : 'wide';
    $('court').style.width = `${court.width}px`;
    $('court').style.height = `${court.height}px`;
    renderer.resize(upright, court.across);
    updateHints();
    if (turned) pause('The court turned with your screen. Resume when you’re ready.');
}
new ResizeObserver(fitCourt).observe($('stage'));
function updateHints() {
    const solo = match.mode === 'solo', across = upright ? '← / →' : '↑ / ↓', letters = upright ? 'A / D' : 'W / S';
    const halves = upright ? 'bottom half is P1, top half is P2' : 'left half is P1, right half is P2';
    const touch = solo ? 'Slide your finger anywhere on the screen.' : `One finger each: ${halves}.`;
    const keyboard = solo ? `Move the mouse, or use ${letters} or ${across}.` : `P1: ${letters} · P2: ${across}`;
    write('setup-hint', touchScreen.matches ? touch : keyboard);
    write('controls-hint', touchScreen.matches ? touch : `${keyboard} P to pause.`);
}

function input() {
    const axis = (up, down) => Number(keys.has(down)) - Number(keys.has(up));
    const letters = axis('KeyW', 'KeyS') || axis('KeyA', 'KeyD');
    const arrows = axis('ArrowUp', 'ArrowDown') || axis('ArrowLeft', 'ArrowRight');
    const left = match.mode === 'solo' ? letters || arrows : letters;
    return [{ axis: left, target: targets[0] }, { axis: arrows, target: targets[1] }];
}
const movementKeys = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
document.addEventListener('keydown', event => {
    const modal = match.phase === 'paused' ? $('pause-screen') : match.phase === 'over' ? $('game-over') : null;
    if (event.code === 'Tab' && modal) {
        const focusable = [...modal.querySelectorAll('button, input')].filter(element => element.getClientRects().length);
        const first = focusable[0], last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        return;
    }
    if (event.target.matches('input:not([type="radio"]), textarea')) return;
    if (event.code === 'KeyP' || event.code === 'Escape') {
        if (!event.repeat) { event.preventDefault(); match.phase === 'paused' ? resume() : pause(); }
        return;
    }
    if (event.target.closest('button, input, select')) return;
    if (event.code === 'Space') {
        event.preventDefault();
        if (!event.repeat) {
            if (match.phase === 'menu' || match.phase === 'over') startMatch();
            else if (match.phase === 'paused') resume(); else pause();
        }
        return;
    }
    if (movementKeys.includes(event.code) && ['playing', 'serving'].includes(match.phase)) {
        event.preventDefault(); keys.add(event.code);
        targets[event.code.startsWith('Key') || match.mode === 'solo' ? 0 : 1] = null;
    }
});
document.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => { pause('Focus left the court. Resume when you’re ready.'); clearInput(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause('The match paused while you were away.'); clearInput(); } });

// A finger works anywhere on the screen, not only on the court, so it never
// has to cover the paddle. Buttons keep working as buttons.
const live = () => ['playing', 'serving'].includes(match.phase);
function pointerTarget(event, side) {
    targets[side] = acrossAt(event, canvas.getBoundingClientRect(), upright, match.height);
}
document.addEventListener('pointerdown', event => {
    if (!live() || event.target.closest('button')) return;
    event.preventDefault(); canvas.focus({ preventScroll: true }); prepareAudio();
    const side = match.mode === 'solo' ? 0 : sideAt(event, canvas.getBoundingClientRect(), upright);
    // The newest finger on a side takes over, so a resting thumb cannot block it.
    for (const [id, owner] of pointers) if (owner === side) pointers.delete(id);
    pointers.set(event.pointerId, side); pointerTarget(event, side);
});
document.addEventListener('pointermove', event => {
    if (!live()) return;
    if (pointers.has(event.pointerId)) pointerTarget(event, pointers.get(event.pointerId));
    else if (event.pointerType === 'mouse' && match.mode === 'solo') pointerTarget(event, 0);
});
function releasePointer(event) {
    const side = pointers.get(event.pointerId);
    if (side !== undefined) { targets[side] = null; pointers.delete(event.pointerId); }
}
for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, releasePointer);
document.addEventListener('contextmenu', event => { if (live()) event.preventDefault(); });

function gameLoop(timestamp) {
    clock.advance(timestamp, () => {
        if (match.phase === 'menu') { if (!renderer.motion.matches) stepDemo(); return; }
        match.step(input());
        if (match.phase !== 'paused') renderer.step(match);
        for (const event of match.events) {
            tone(event.type);
            if (event.type === 'point') write('announcer', `${playerName(event.side)} scored. ${match.scores[0]} to ${match.scores[1]}.`);
        }
    });
    syncUI(); renderer.draw(match.phase === 'menu' ? demo : match);
    requestAnimationFrame(gameLoop);
}
renderRecords(); updateSoundButton(); fitCourt(); startDemo(); syncUI();
requestAnimationFrame(gameLoop);
