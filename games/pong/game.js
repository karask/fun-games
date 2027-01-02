import { getHighScores, saveHighScore } from '../../assets/highscore.js';
import { PongMatch, FrameClock, COURT, STEP, heatOf } from './engine.mjs?v=stage-5';
import { POWERS, ENERGY_FULL } from './powers.mjs?v=stage-5';
import { FOES, foesOf } from './foes.mjs?v=stage-5';
import { portrait } from './portraits.mjs?v=stage-5';
import { Tour } from './progress.mjs?v=stage-5';
import { courtFor, acrossAt, sideAt } from './layout.mjs?v=stage-5';
import { ARENAS, arenaById, paintArena } from './arenas.mjs?v=stage-5';
import { pictureBat } from './sprites.mjs?v=stage-5';
import { SKINS, skinById, opensAt } from './skins.mjs?v=stage-5';
import { Combos, GOALS, starsFor, countStars, times } from './combos.mjs?v=stage-5';
import { createMusic } from './music.mjs?v=stage-5';
import { CourtRenderer } from './renderer.mjs?v=stage-5';

const $ = id => document.getElementById(id);
const canvas = $('gameCanvas');
const match = new PongMatch(), combos = new Combos();
const clock = new FrameClock();
const renderer = new CourtRenderer(canvas);
const keys = new Set(), pointers = new Map();
const targets = [null, null];
const smashAsked = [false, false], lastTap = [null, null];
let toastLeft = 0;
let shownPhase = null, audio = null, master = null, music = null, sound = true, musicOn = true, upright = false;
const touchScreen = matchMedia('(pointer: coarse)');
try { sound = localStorage.getItem('fun_games_pong_sound') !== 'off'; musicOn = localStorage.getItem('fun_games_pong_music') !== 'off'; } catch { /* Audio remains optional. */ }

function write(id, value) {
    const element = $(id), text = String(value);
    if (element.textContent !== text) element.textContent = text;
}
let storage = null;
try { storage = localStorage; } catch { /* Progress lasts for this visit. */ }
const tour = new Tour(storage);
let foe = tour.next();
const chosenMode = () => document.querySelector('input[name="mode"]:checked').value;
// A tour match is a solo match against a named opponent.
function options() {
    const mode = chosenMode(), difficulty = document.querySelector('input[name="difficulty"]:checked').value;
    // The very first opponent plays plain pong.
    if (mode === 'tour') return { mode: 'solo', difficulty, foe, relief: tour.relief(foe), powers: foe !== FOES[0] };
    return { mode, difficulty, powers: document.querySelector('input[name="powers"]:checked').value === 'on' };
}
function playerName(side) { return match.mode === 'solo' ? (side === 0 ? 'You' : match.foe?.name || 'CPU') : `Player ${side + 1}`; }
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
    pointers.clear(); smashAsked.fill(false);
    clock.reset();
}
function prepareAudio() {
    if (!sound) return;
    try {
        if (!audio) { audio = new AudioContext(); master = audio.createGain(); master.gain.value = .55; master.connect(audio.destination); }
        if (audio.state === 'suspended') audio.resume().then(syncMusic, () => {}); else syncMusic();
    } catch { /* The game also works without an audio device. */ }
}
// Each world has its song; a boss plays it harder and a long rally fills it out.
function syncMusic() {
    if (sound && musicOn && audio?.state === 'running' && !document.hidden && !['paused', 'over'].includes(match.phase)) {
        music ||= createMusic(audio, master);
        music.play(renderer.arena.id, match.phase !== 'menu' && Boolean(match.foe?.boss));
    } else music?.stop();
}
function tone({ type, smash }) {
    if (!sound || !audio || audio.state !== 'running') return;
    const frequency = { hit: smash ? 190 : 520 + match.rally * 15, wall: 240, point: 140, serve: 720, power: 880, charged: 1040, armed: 620,
        struck: 110, shield: 340, split: 660, windup: 175, cast: 130 }[type];
    if (!frequency) return;
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    const now = audio.currentTime, duration = smash || ['point', 'struck', 'windup', 'cast'].includes(type) ? .22 : ['power', 'charged', 'shield'].includes(type) ? .14 : .06;
    oscillator.type = smash || type === 'struck' ? 'triangle' : 'sine'; oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * .7, now + duration);
    gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(.13, now + .005);
    gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    oscillator.connect(gain); gain.connect(master);
    oscillator.start(now); oscillator.stop(now + duration);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
}
function updateSoundButton() {
    $('music-btn').setAttribute('aria-pressed', String(sound && musicOn));
    $('music-btn').title = sound && musicOn ? 'Music on' : 'Music off';
    $('sound-btn').setAttribute('aria-pressed', String(sound));
    $('sound-btn').title = sound ? 'Sound on' : 'Sound off';
}
$('sound-btn').addEventListener('click', () => {
    sound = !sound; prepareAudio(); syncMusic(); updateSoundButton();
    try { localStorage.setItem('fun_games_pong_sound', sound ? 'on' : 'off'); } catch { /* Session setting still works. */ }
    if (sound) tone({ type: 'serve' });
    if (['playing', 'serving'].includes(match.phase)) canvas.focus({ preventScroll: true });
});

$('music-btn').addEventListener('click', () => {
    // Asking for music also turns the sound on.
    musicOn = !(sound && musicOn); if (musicOn) sound = true;
    prepareAudio(); syncMusic(); updateSoundButton();
    try { localStorage.setItem('fun_games_pong_music', musicOn ? 'on' : 'off'); localStorage.setItem('fun_games_pong_sound', sound ? 'on' : 'off'); } catch { /* Lasts for this visit. */ }
});

// Paddles, won with tour stars. In a two-player match each side picks one.
const SKIN_KEY = 'fun_games_pong_paddles';
let skins = [SKINS[0], SKINS[0]];
try { const saved = JSON.parse(localStorage.getItem(SKIN_KEY)); if (Array.isArray(saved)) skins = [0, 1].map(side => skinById(saved[side])); } catch { /* Plain paddles. */ }
skins = skins.map(skin => opensAt(skin, tour.total) ? skin : SKINS[0]);
const whose = () => chosenMode() === 'versus' ? Number(document.querySelector('input[name="whose"]:checked').value) : 0;
function refreshPaddles() {
    const total = tour.total, next = SKINS.find(skin => !opensAt(skin, total)), side = whose();
    $('paddle-sides').hidden = chosenMode() !== 'versus';
    write('paddle-note', `★ ${total} of ${FOES.length * 3}. ${next ? `${next.name} opens at ${next.stars}.` : 'All paddles are yours.'} Looks only: they all play the same.`);
    $('paddle-options').replaceChildren(...SKINS.map(skin => {
        const label = document.createElement('label'), radio = document.createElement('input'), card = document.createElement('span'), open = opensAt(skin, total);
        Object.assign(radio, { type: 'radio', name: 'paddle', value: skin.id, checked: skin === skins[side], disabled: !open });
        radio.setAttribute('aria-label', open ? skin.name : `${skin.name}, opens at ${skin.stars} stars`);
        label.className = open ? '' : 'shut'; label.style.setProperty('--tone', skin.color);
        const name = document.createElement('small'); name.textContent = open ? skin.name : `★ ${skin.stars}`;
        card.append(pictureBat(skin), name); label.append(radio, card);
        radio.addEventListener('change', () => {
            skins[whose()] = skin; refreshPicker();
            try { localStorage.setItem(SKIN_KEY, JSON.stringify(skins.map(one => one.id))); } catch { /* Lasts for this visit. */ }
        });
        return label;
    }));
}
function showPaddles(open) {
    $('paddle-screen').hidden = !open; $('start-screen').hidden = open || match.phase !== 'menu';
    if (open) { refreshPaddles(); document.querySelector('input[name="paddle"]:checked').focus({ preventScroll: true }); }
    else if (match.phase === 'menu') $('paddles-btn').focus({ preventScroll: true });
}
$('paddles-btn').addEventListener('click', () => showPaddles($('paddle-screen').hidden));
$('paddle-done').addEventListener('click', () => showPaddles(false));
for (const radio of document.querySelectorAll('input[name="whose"]')) radio.addEventListener('change', refreshPaddles);

// Court picker. The small pictures are painted after the menu is on screen.
const ARENA_KEY = 'fun_games_pong_court';
let savedArena = null;
try { savedArena = localStorage.getItem(ARENA_KEY); } catch { /* The first court is fine. */ }
for (const arena of ARENAS) {
    const label = document.createElement('label'), radio = document.createElement('input'), card = document.createElement('span');
    Object.assign(radio, { type: 'radio', name: 'arena', value: arena.id, checked: arena === arenaById(savedArena) });
    const picture = document.createElement('canvas'); picture.width = 200; picture.height = 145;
    card.append(picture, arena.name); label.append(radio, card); $('arena-options').append(label);
    radio.addEventListener('change', () => {
        if (chosenMode() === 'tour') {
            const here = foesOf(arena.id);
            chooseFoe(here.find(one => tour.isOpen(one) && !tour.beaten.has(one.id)) || here.filter(one => tour.isOpen(one)).at(-1));
            return;
        }
        savedArena = arena.id; renderer.setArena(arena); tintPage(arena);
        try { localStorage.setItem(ARENA_KEY, arena.id); } catch { /* Lasts for this visit. */ }
    });
}
function tintPage(arena) {
    $('game-container').style.setProperty('--line', arena.line);
    document.body.style.backgroundColor = arena.glass;
}
function paintThumbnails(index = 0) {
    if (index === ARENAS.length) return;
    $('arena-options').children[index].querySelector('canvas').getContext('2d').drawImage(paintArena(ARENAS[index], .25), 0, 0);
    setTimeout(paintThumbnails, 30, index + 1);
}
setTimeout(paintThumbnails, 120);

// The tour: worlds on the left, the opponents of the chosen world, boss last, beside them.
function paintFace(canvas, one, mood = 'calm') {
    canvas.getContext('2d').drawImage(portrait(one, canvas.width, mood), 0, 0);
}
function chooseFoe(one) { foe = one; refreshPicker(); }
function refreshPicker() {
    const mode = chosenMode(), touring = mode === 'tour', arena = touring ? arenaById(foe.world) : arenaById(savedArena);
    $('foe-field').hidden = !touring; $('difficulty-field').hidden = mode !== 'solo'; $('powers-field').hidden = touring;
    write('arena-legend', touring ? `World · ${tour.beaten.size} of ${FOES.length} beaten` : 'Court');
    for (const radio of document.querySelectorAll('input[name="arena"]')) {
        radio.checked = radio.value === arena.id;
        radio.disabled = touring && !tour.isOpen(foesOf(radio.value)[0]);
        radio.parentElement.classList.toggle('locked', radio.disabled);
    }
    renderer.setArena(arena); tintPage(arena); renderer.setSides(touring ? foe : null, skins[0], mode === 'versus' ? skins[1] : undefined);
    $('game-container').style.setProperty('--pink', renderer.colors[0]); $('game-container').style.setProperty('--cyan-side', renderer.colors[1]);
    write('star-total', tour.total); syncMusic();
    if (!touring) { updateHints(); return; }
    write('foe-legend', `${arena.name} opponents`);
    $('foe-options').replaceChildren(...foesOf(foe.world).map(one => {
        const label = document.createElement('label'), radio = document.createElement('input'), card = document.createElement('span'), face = document.createElement('canvas');
        const open = tour.isOpen(one), won = tour.beaten.has(one.id);
        Object.assign(radio, { type: 'radio', name: 'foe', value: one.id, checked: one === foe, disabled: !open });
        radio.setAttribute('aria-label', `${one.name}${one.boss ? ', boss' : ''}${won ? ', beaten' : open ? '' : ', locked'}`);
        face.width = face.height = 160; paintFace(face, one, won ? 'sad' : 'calm');
        label.className = `${won ? 'won' : open ? '' : 'locked'}${one.boss ? ' boss' : ''}`;
        const stars = document.createElement('i'); stars.className = 'stars';
        const mask = tour.starsOf(one);
        stars.append(...GOALS.map((_, i) => { const star = document.createElement('b'); star.textContent = '★'; star.className = mask >> i & 1 ? 'on' : ''; return star; }));
        radio.ariaLabel += `, ${countStars(mask)} of 3 stars`;
        card.append(face, one.name, stars); label.append(radio, card);
        radio.addEventListener('change', () => { chooseFoe(one); document.querySelector('input[name="foe"]:checked').focus({ preventScroll: true }); });
        return label;
    }));
    write('foe-about', `${foe.about}${tour.relief(foe) ? ` ${foe.name} is getting tired.` : ''} ★ ${GOALS.map(goal => goal.text).join(' ★ ')}`);
    updateHints();
}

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
    clearInput(); prepareAudio(); refreshPicker(); renderer.reset(); $('toast').hidden = true; $('paddle-screen').hidden = true;
    combos.reset(); match.start(options()); syncMusic();
    if (match.foe) {
        // Time to meet the opponent before the first serve.
        match.serveTime = 2.6;
        paintFace($('foe-card-face'), foe); paintFace($('foe-face'), foe);
        write('foe-card-name', foe.name); write('foe-card-says', foe.says);
    }
    updateHints(); syncUI(); canvas.focus({ preventScroll: true });
    write('announcer', `Match started. ${match.mode === 'solo' ? `You versus ${playerName(1)}` : 'Two players'}. First to five.`);
}
function showMenu() {
    clearInput(); match.start(options()); match.phase = 'menu'; startDemo();
    refreshPicker(); renderRecords(); syncUI(); $('start-btn').focus({ preventScroll: true });
}
function pause(reason = 'Your rally will be right here.') {
    if (!['playing', 'serving'].includes(match.phase)) return;
    match.pause(); clearInput(); write('pause-reason', reason); syncUI(); syncMusic();
    $('resume-btn').focus({ preventScroll: true });
    write('announcer', 'Match paused.');
}
function resume() {
    if (match.phase !== 'paused') return;
    clearInput(); match.resume(); prepareAudio(); syncUI(); canvas.focus({ preventScroll: true });
    write('announcer', 'Match resumed.');
}
function finishTour() {
    const one = match.foe, won = match.winner === 0;
    $('result-face').hidden = $('result-note').hidden = $('result-stars').hidden = !one; $('next-btn').hidden = !(one && won);
    $('rematch-btn').className = one && won ? 'quiet' : 'primary';
    write('rematch-btn', one && !won ? 'TRY AGAIN' : one ? 'Replay' : 'PLAY AGAIN');
    if (!one) return;
    const first = won && !tour.beaten.has(one.id), before = tour.finished, had = tour.starsOf(one), total = tour.total;
    tour.record(one, won, starsFor(match, combos));
    const have = tour.starsOf(one), opened = SKINS.filter(skin => opensAt(skin, tour.total) && !opensAt(skin, total));
    $('result-stars').replaceChildren(...GOALS.map((goal, i) => {
        const item = document.createElement('li'); item.textContent = goal.text;
        item.className = have >> i & 1 ? had >> i & 1 ? 'on' : 'on new' : ''; return item;
    }));
    paintFace($('result-face'), one, won ? 'sad' : 'happy');
    const next = FOES[FOES.indexOf(one) + 1];
    foe = won && next ? next : one;
    $('next-btn').hidden = !won || !next;
    if ($('next-btn').hidden) $('rematch-btn').className = 'primary';
    write('result-note', tour.finished && !before ? 'You beat all 25 opponents. You are the Cyber Pong champion!'
        : won ? (first && next ? (next.world === one.world ? `${next.name} is next.` : `${arenaById(next.world).name} is open. ${next.name} is waiting.`) : `${one.name} loses again.`)
            : tour.relief(one) ? `${one.name} is getting tired. Try once more.` : one.about);
    if (opened.length) write('result-note', `New paddle: ${opened.map(skin => skin.name).join(' and ')}! ${$('result-note').textContent}`);
}
function finishMatch() {
    clearInput(); syncMusic();
    const title = match.mode === 'solo' ? (match.winner === 0 ? 'YOU WIN' : `${playerName(1).toUpperCase()} WINS`) : `PLAYER ${match.winner + 1} WINS`;
    finishTour();
    write('winner-text', title);
    $('winner-text').className = match.winner === 0 ? 'pink' : 'cyan';
    write('final-score', `${match.scores[0]} — ${match.scores[1]}`);
    const two = match.mode === 'versus';
    $('points-stat').hidden = two;
    write('points-text', combos.points[0]); write('rally-text', match.bestRally);
    write('combo-text', two ? match.bestRally : combos.best[0]); write('combo-label', two ? 'Longest rally' : 'Best combo');
    const scores = records();
    $('record-form').hidden = !(match.bestRally > 0 && (scores.length < 5 || match.bestRally > scores.at(-1).score));
    $('record-form').reset(); write('record-status', '');
    $($('next-btn').hidden ? 'rematch-btn' : 'next-btn').focus({ preventScroll: true });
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
$('next-btn').addEventListener('click', startMatch);
$('rematch-btn').addEventListener('click', () => { if (match.foe) foe = match.foe; startMatch(); });
$('main-menu-btn').addEventListener('click', showMenu);
$('pause-menu-btn').addEventListener('click', showMenu);
$('pause-btn').addEventListener('click', () => pause());
$('resume-btn').addEventListener('click', resume);
for (const radio of document.querySelectorAll('input[name="mode"], input[name="difficulty"], input[name="powers"]')) radio.addEventListener('change', () => {
    const choice = options();
    match.mode = choice.mode; match.difficulty = choice.difficulty; refreshPicker(); syncUI();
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
        $('pause-btn').disabled = !['playing', 'serving'].includes(phase);
        canvas.tabIndex = ['playing', 'serving'].includes(phase) ? 0 : -1;
        shownPhase = phase;
        if (phase === 'over') finishMatch();
    }
    for (let side = 0; side < 2; side++) {
        write(`score-p${side + 1}`, match.scores[side]);
        write(`label-p${side + 1}`, match.foe ? playerName(side) : playerName(side).toUpperCase());
        Array.from($(`pips-p${side + 1}`).children).forEach((pip, i) => pip.classList.toggle('on', i < match.scores[side]));
    }
    write('match-mode', match.foe ? match.foe.boss ? `${arenaById(match.foe.world).name} boss` : `${arenaById(match.foe.world).name} ${foesOf(match.foe.world).indexOf(match.foe) + 1} of ${foesOf(match.foe.world).length}` : match.mode === 'solo' ? `SOLO / ${match.difficulty.toUpperCase()}` : 'LOCAL VERSUS');
    write('rally-count', String(match.rally).padStart(2, '0'));
    write('best-rally', String(match.bestRally).padStart(2, '0'));
    write('speed-label', (match.ball.speed / COURT.ballSpeed).toFixed(1) + '×');
    $('speed-fill').style.width = `${Math.min(1, heatOf(match.ball)) * 100}%`;
    syncSmash();
    const meeting = phase === 'serving' && Boolean(match.foe) && match.lastScorer === null && match.serveTime > .7;
    if ($('foe-card').hidden === meeting) $('foe-card').hidden = !meeting;
    $('serve-notice').hidden = phase !== 'serving' || meeting;
    $('foe-face').hidden = !match.foe || phase === 'menu';
    if (phase === 'serving') {
        write('serve-label', match.lastScorer === null ? 'GET READY' : `${playerName(match.lastScorer).toUpperCase()} ${match.mode === 'solo' && match.lastScorer === 0 ? 'SCORE' : 'SCORES'}`);
        write('serve-count', Math.ceil(match.serveTime));
        write('serve-direction', upright
            ? (match.ball.vx > 0 ? 'Serving up ↑' : 'Serving down ↓')
            : (match.ball.vx > 0 ? 'Serving right →' : '← Serving left'));
    }
}

// A smash button fills up as its player returns the ball. Two players have one each.
function syncSmash() {
    const two = match.mode === 'versus', on = match.powersOn && live();
    if ($('duel').hidden === (on && two)) $('duel').hidden = !(on && two);
    if (on && two) { fillSmash($('smash-p1'), 0); fillSmash($('smash-p2'), 1); }
    const show = on && !two, button = $('smash-btn');
    if (button.hidden === show) button.hidden = !show;
    if ($('controls-hint').hidden !== show) $('controls-hint').hidden = show;
    if (show) fillSmash(button, 0);
    const combo = combos.now[0], box = $('combo'), seen = live() && !two && combo >= 4;
    if (box.hidden === seen) box.hidden = !seen;
    if (seen && box.dataset.combo !== String(combo)) {
        box.dataset.combo = combo; box.firstElementChild.textContent = `×${times(combo)}`; box.lastElementChild.textContent = `${combo} combo`;
        box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
    }
}
function fillSmash(button, side) {
    const powers = match.powers, armed = powers.armed[side], state = armed ? 'armed' : powers.energy[side] === ENERGY_FULL ? 'full' : 'charging', charge = armed ? 1 : powers.energy[side] / ENERGY_FULL;
    if (button.dataset.state !== state) { button.dataset.state = state; button.lastElementChild.textContent = state === 'armed' ? 'NEXT HIT' : 'SMASH'; }
    button.style.setProperty('--charge', charge);
}
function askSmash(side) { if (live()) { smashAsked[side] = true; prepareAudio(); } }
for (const [id, side] of [['smash-btn', 0], ['smash-p1', 0], ['smash-p2', 1]]) $(id).addEventListener('pointerdown', event => { event.preventDefault(); askSmash(side); });
function toast(text, color = '#ffffff', seconds = 1.5) {
    const box = $('toast');
    box.hidden = true; box.textContent = text; box.style.setProperty('--tone', color);
    void box.offsetWidth; box.hidden = false; toastLeft = seconds;
}
const WARNINGS = { shots: { shrink: 'Fireballs! Step aside', freeze: 'Ice shards! Step aside' }, ink: 'Ink on the glass!', summon: 'Blocks are coming!', split: 'Here come three balls!' };
let smashTips = 0;
function tell(event) {
    if (event.type === 'power') {
        const mine = match.mode === 'solo' && event.side === 0, { name, color } = POWERS[event.kind];
        toast(mine ? name : `${playerName(event.side)}: ${name}`, color);
    }
    if (event.type === 'windup') {
        const warning = WARNINGS[event.move];
        toast(typeof warning === 'string' ? warning : warning[match.foe.moves.find(move => move.kind === 'shots').effect], '#ffcf5a');
    }
    if (event.type === 'charged' && (event.side === 0 || match.mode === 'versus') && smashTips < 3) { smashTips++; toast(match.mode === 'versus' ? `${playerName(event.side)}: smash ready` : touchScreen.matches ? 'Smash ready: tap SMASH' : 'Smash ready: press Space or click', '#ff9a4f', 2); }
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
    const smash = touchScreen.matches ? ' Tap SMASH, or tap twice, when it is full.' : solo ? ' Space or click to smash when it is full.' : ' Smash when it is full: P1 Space, P2 Enter.';
    write('setup-hint', `${touchScreen.matches ? touch : keyboard}${options().powers ? smash : ''}`);
    write('controls-hint', touchScreen.matches ? touch : `${keyboard} P to pause.`);
}

function input() {
    const axis = (up, down) => Number(keys.has(down)) - Number(keys.has(up));
    const letters = axis('KeyW', 'KeyS') || axis('KeyA', 'KeyD');
    const arrows = axis('ArrowUp', 'ArrowDown') || axis('ArrowLeft', 'ArrowRight');
    const left = match.mode === 'solo' ? letters || arrows : letters;
    const [one, two] = smashAsked; smashAsked.fill(false);
    return [{ axis: left, target: targets[0], smash: one }, { axis: arrows, target: targets[1], smash: two }];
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
        if (!$('paddle-screen').hidden) { showPaddles(false); return; }
        if (!event.repeat) { event.preventDefault(); match.phase === 'paused' ? resume() : pause(); }
        return;
    }
    if (event.target.closest('button, input, select')) return;
    if (['Enter', 'NumpadEnter', 'ShiftRight'].includes(event.code) && match.mode === 'versus' && match.powersOn && live()) { event.preventDefault(); askSmash(1); return; }
    if (event.code === 'Space') {
        event.preventDefault();
        if (!event.repeat) {
            if (match.phase === 'menu' || match.phase === 'over') startMatch();
            else if (match.phase === 'paused') resume(); else if (match.powersOn) askSmash(0); else pause();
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
    // A click, or two quick taps in one place, asks for a smash.
    const last = lastTap[side], again = last && event.timeStamp - last.time < 320 && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 50;
    lastTap[side] = { time: event.timeStamp, x: event.clientX, y: event.clientY };
    if (event.pointerType === 'mouse' && match.mode === 'solo' || again) askSmash(side);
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
        if (toastLeft > 0 && (toastLeft -= STEP) <= 0) $('toast').hidden = true;
        if (match.events.length) {
            for (const trick of combos.read(match.events)) if (match.mode === 'versus' || trick.side === 0 && trick.gained) renderer.say(trick);
            if (music) music.level = match.rally > 9 ? 2 : match.rally > 3 ? 1 : 0;
        }
        for (const event of match.events) {
            tone(event); tell(event);
            if (event.type === 'point') write('announcer', `${playerName(event.side)} scored. ${match.scores[0]} to ${match.scores[1]}.`);
        }
    });
    syncUI(); renderer.draw(match.phase === 'menu' ? demo : match);
    requestAnimationFrame(gameLoop);
}
renderRecords(); updateSoundButton(); fitCourt(); startDemo(); refreshPicker(); syncUI();
requestAnimationFrame(gameLoop);
