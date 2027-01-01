import { createGame, queueTurn, stepGame, getStepMs } from './engine.js';
import { createRenderer, createSound } from './renderer.js';
import { scoreKey, readScores, qualifies, saveScore, renderScores } from './records.js';
import { isUpright, boardSize, fitCell, turnBoard } from './layout.js';
import { readKey, createSwipes, swipeOwner } from './controls.js';
import { createMenuArt } from './menu-art.js';
import { paintSurroundings } from './scene.js';

const $ = id => document.getElementById(id);
const canvas = $('gameCanvas');
const renderer = createRenderer(canvas);
const sound = createSound();
const menuArt = createMenuArt($('menu-art'), document.querySelectorAll('[data-food]'));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const touchDevice = matchMedia('(pointer: coarse)');
let settings = { difficulty: 'classic', sound: false, reduced: reducedMotion.matches, pad: true };
try {
    const saved = JSON.parse(localStorage.getItem('neon_snake_settings'));
    if (saved && ['relaxed', 'classic', 'fast'].includes(saved.difficulty)) settings.difficulty = saved.difficulty;
    if (typeof saved?.sound === 'boolean') settings.sound = saved.sound;
    if (typeof saved?.pad === 'boolean') settings.pad = saved.pad;
    if (typeof saved?.reduced === 'boolean') settings.reduced = saved.reduced;
} catch { /* Settings are optional when storage is unavailable. */ }

let game;
let state = 'menu';
let mode = 1;
let wins = [0, 0];
let matchOver = false;
let countdownLeft = 0;
let lastCount = 0;
let accumulator = 0;
let lastFrame = 0;
let animation;
let endingLeft = 0;
let pendingScore = false;
const swipes = createSwipes(steer);

function persistSettings() {
    try { localStorage.setItem('neon_snake_settings', JSON.stringify(settings)); } catch {}
}
function updateSettings() {
    for (const button of document.querySelectorAll('[data-setting]')) {
        const name = button.dataset.setting;
        button.setAttribute('aria-pressed', String(settings[name]));
        if (name === 'sound') button.textContent = settings.sound ? 'Sound on' : 'Sound off';
        if (name === 'pad') button.textContent = settings.pad ? 'Arrow buttons on' : 'Arrow buttons off';
    }
    document.body.classList.toggle('reduced-effects', settings.reduced);
    document.querySelector('input[name="difficulty"][value="' + settings.difficulty + '"]').checked = true;
}

// The board takes all the room left over by the score, hints and arrow buttons.
function fitBoard() {
    if (!game || state === 'menu') return;
    $('touch-controls').hidden = mode === 2 || !settings.pad || !touchDevice.matches;
    // Typing initials opens the phone keyboard, which must not count as rotating the phone.
    if (['countdown', 'playing', 'paused'].includes(state) && isUpright(innerWidth, innerHeight) !== game.height > game.width) {
        pause(true, 'You turned the screen, so the board turned with it.');
        turnBoard(game);
        renderer.clear();
    }
    const ratio = Math.min(3, devicePixelRatio || 1);
    const { clientWidth, clientHeight } = $('stage');
    const cell = fitCell(clientWidth - 2, clientHeight - 2, game.width, game.height, ratio);
    renderer.resize(game.width, game.height, cell, ratio);
    $('play-screen').style.setProperty('--board-width', Math.max(320, game.width * cell + 2) + 'px');
    renderer.draw(game, { progress: progress(), reduced: settings.reduced });
}
// How far each snake has glided from its previous cell into its current one.
function progress() {
    if (game.elapsed === 0) return 1;
    const moved = accumulator / getStepMs(game);
    return Math.min(game.over && !game.cleared ? .4 : 1, moved);
}
function playSound(kind) { if (settings.sound) sound.play(kind); }
function announce(message) { $('announcer').textContent = message; }

function refreshLeaderboard() {
    $('leaderboard-title').textContent = settings.difficulty.toUpperCase() + ' · PERSONAL BESTS';
    renderScores($('start-leaderboard'), scoreKey(settings.difficulty));
    $('legacy-scores').hidden = readScores('snake').length === 0;
    if (!$('legacy-scores').hidden) renderScores($('legacy-leaderboard'), 'snake');
}

function showOverlay(id = null) {
    for (const name of ['countdown', 'pause-screen', 'game-over']) $(name).hidden = name !== id;
    const modal = id === 'pause-screen' || id === 'game-over';
    for (const element of [canvas, document.querySelector('.hud'), document.querySelector('.game-footer'), $('touch-controls')]) {
        element.inert = modal;
    }
}

function updateHUD() {
    $('score-p1-val').textContent = game.players[0].score;
    $('p1-label').textContent = mode === 1 ? 'SCORE' : (touchDevice.matches ? 'PLAYER 1' : 'P1 · WASD');
    $('p2-label').textContent = touchDevice.matches ? 'PLAYER 2' : 'P2 · ARROWS';
    $('ui-p2').hidden = mode !== 2;
    $('mode-label').textContent = settings.difficulty.toUpperCase();
    $('round-label').textContent = mode === 2 ? 'ROUND ' + (wins[0] + wins[1] + 1) + ' · FIRST TO 3' :
        (settings.difficulty === 'classic' ? 'LEVEL ' + (Math.min(9, Math.floor(game.apples / 5)) + 1) : 'STEADY PACE');
    $('speed-label').textContent = (1000 / getStepMs(game)).toFixed(1) + ' moves / sec';
    $('wins-p1').textContent = mode === 2 ? wins[0] + ' / 3 wins' : '';
    if (mode === 2) {
        $('score-p2-val').textContent = game.players[1].score;
        $('wins-p2').textContent = wins[1] + ' / 3 wins';
    }
}

function beginCountdown(milliseconds, caption) {
    countdownLeft = milliseconds;
    lastCount = Math.ceil(milliseconds / 1000);
    $('countdown-caption').textContent = caption;
    $('countdown-number').textContent = lastCount;
    $('countdown-controls').textContent = mode === 2 ? (touchDevice.matches ? (game.height > game.width ? 'P1: swipe on the top half · P2: bottom half' : 'P1: swipe on the left half · P2: right half') : 'P1: WASD · P2: Arrows') :
        (touchDevice.matches ? 'Swipe anywhere to steer' : 'Arrows or WASD to steer');
    showOverlay('countdown');
    state = 'countdown';
    $('pause-btn').disabled = false;
    canvas.focus({ preventScroll: true });
    lastFrame = performance.now();
    playSound('count');
}

function startRound() {
    cancelAnimationFrame(animation);
    game = createGame({ mode, difficulty: settings.difficulty, ...boardSize(false) });
    if (isUpright(innerWidth, innerHeight)) turnBoard(game);
    pendingScore = false;
    swipes.clear();
    accumulator = 0;
    renderer.reset();
    $('start-screen').hidden = true;
    $('play-screen').hidden = false;
    document.body.classList.add('playing');
    $('controls-help').textContent = mode === 2 ? 'P1: WASD · P2: Arrows · Space pauses · Ties replay the round' :
        'Arrows / WASD to steer · Space to pause';
    $('hs-input-section').hidden = true;
    $('score-message').textContent = '';
    $('game-over-leaderboard').hidden = true;
    updateHUD();
    if (settings.sound) sound.unlock();
    beginCountdown(3000, mode === 2 ? 'ROUND ' + (wins[0] + wins[1] + 1) : 'READY?');
    fitBoard();
    announce(mode === 2 ? 'Two players. First to three wins. ' + $('countdown-controls').textContent : 'Get ready. ' + settings.difficulty + ' game.');
    animation = requestAnimationFrame(frame);
    if (document.hidden) pause(true);
}

function startMode(selectedMode) {
    mode = selectedMode;
    wins = [0, 0];
    matchOver = false;
    startRound();
}

function showMenu() {
    cancelAnimationFrame(animation);
    state = 'menu';
    swipes.clear();
    showOverlay();
    $('play-screen').hidden = true;
    document.body.classList.remove('playing');
    $('start-screen').hidden = false;
    refreshLeaderboard();
    startMenuArt();
    (mode === 2 ? $('duel-btn') : $('solo-btn')).focus({ preventScroll: true });
}

function pause(automatic = false, reason = 'Paused while you were away.') {
    if (!['playing', 'countdown'].includes(state)) return;
    state = 'paused';
    swipes.clear();
    $('pause-reason').textContent = automatic ? reason + ' Your snake and bonus timers are on hold.' : 'Your snake and bonus timers are on hold.';
    showOverlay('pause-screen');
    $('resume-btn').focus({ preventScroll: true });
    announce('Paused.');
}

function resume() {
    if (state !== 'paused') return;
    if (settings.sound) sound.unlock();
    beginCountdown(1000, 'BACK IN');
}

function finishRound() {
    let title;
    let detail;
    if (mode === 2) {
        const survivors = game.players.filter(player => !player.dead);
        const winner = survivors.length === 1 ? survivors[0].id - 1 : null;
        if (winner !== null) wins[winner]++;
        matchOver = wins.some(count => count >= 3);
        title = winner === null ? 'Round tied' : 'Player ' + (winner + 1) + (matchOver ? ' wins the match!' : ' wins the round');
        detail = 'P1 ' + wins[0] + ' — ' + wins[1] + ' P2 · ' + (winner === null ? 'No point awarded. Replay this round.' : game.players.find(player => player.dead).cause + '.');
        $('result-label').textContent = matchOver ? 'MATCH COMPLETE' : 'BEST OF FIVE';
        $('replay-btn').textContent = matchOver ? 'Rematch' : (winner === null ? 'Replay round' : 'Next round');
        $('wins-p1').textContent = wins[0] + ' / 3 wins';
        $('wins-p2').textContent = wins[1] + ' / 3 wins';
        $('round-label').textContent = matchOver ? 'MATCH COMPLETE' : 'ROUND COMPLETE';
    } else {
        title = game.cleared ? 'Board cleared!' : 'Score: ' + game.players[0].score;
        detail = (game.cleared ? 'Every cell, yours.' : game.players[0].cause + '.') + ' ' +
            game.apples + (game.apples === 1 ? ' apple · ' : ' apples · ') + Math.floor(game.elapsed / 1000) + ' sec · ' + settings.difficulty;
        $('result-label').textContent = 'RUN COMPLETE';
        $('replay-btn').textContent = 'Play again';
        pendingScore = qualifies(scoreKey(settings.difficulty), game.players[0].score);
        $('hs-input-section').hidden = !pendingScore;
        $('hs-initials').value = '';
        if (!pendingScore) {
            renderScores($('game-over-leaderboard'), scoreKey(settings.difficulty));
            $('game-over-leaderboard').hidden = false;
        }
    }
    $('winner-text').textContent = title;
    $('result-detail').textContent = detail;
    state = 'result';
    showOverlay('game-over');
    announce(title + '. ' + detail);
    (pendingScore ? $('hs-initials') : $('replay-btn')).focus({ preventScroll: true });
}

function replay() {
    if (state !== 'result') return;
    if (mode === 2 && matchOver) {
        wins = [0, 0];
        matchOver = false;
    }
    startRound();
}

// The jungle behind everything is one still picture, repainted only when the window changes size.
function fitScene() {
    const ratio = Math.min(2, devicePixelRatio || 1);
    paintSurroundings($('scene'), innerWidth, innerHeight, ratio);
    menuArt.resize(Math.min(3, devicePixelRatio || 1));
    if (state === 'menu') menuArt.draw(performance.now() / 1000);
}
function startMenuArt() {
    cancelAnimationFrame(animation);
    menuArt.resize(Math.min(3, devicePixelRatio || 1));
    const paint = now => {
        if (state !== 'menu') return;
        menuArt.draw(settings.reduced ? 0 : now / 1000);
        animation = requestAnimationFrame(paint);
    };
    animation = requestAnimationFrame(paint);
}

function frame(now) {
    const delta = Math.min(250, Math.max(0, now - lastFrame));
    lastFrame = now;
    if (state === 'countdown') {
        countdownLeft -= delta;
        const count = Math.max(1, Math.ceil(countdownLeft / 1000));
        if (count !== lastCount) {
            lastCount = count;
            $('countdown-number').textContent = count;
            playSound('count');
        }
        if (countdownLeft <= 0) {
            state = 'playing';
            showOverlay();
            playSound('go');
            announce('Go!');
        }
    } else if (state === 'playing') {
        accumulator += delta;
        while (accumulator >= getStepMs(game) && state === 'playing') {
            accumulator -= getStepMs(game);
            const events = stepGame(game);
            renderer.feedback(events, settings.reduced);
            for (const event of events) playSound(event.type === 'death' ? 'death' : event.food);
            updateHUD();
            if (game.over) {
                state = 'ending';
                endingLeft = settings.reduced ? 250 : 950;
                $('pause-btn').disabled = true;
            }
        }
    } else if (state === 'ending') {
        endingLeft -= delta;
        accumulator += delta;
        if (endingLeft <= 0) finishRound();
    }
    if (state !== 'menu') {
        if (state !== 'result') renderer.draw(game, { progress: progress(), delta: state === 'paused' ? 0 : delta, reduced: settings.reduced });
        animation = requestAnimationFrame(frame);
    }
}

function steer(direction, playerIndex = 0) {
    if (['playing', 'countdown'].includes(state)) queueTurn(game.players[playerIndex], direction);
}

document.addEventListener('keydown', event => {
    const dialog = state === 'paused' ? $('pause-screen') : state === 'result' ? $('game-over') : null;
    if (event.key === 'Tab' && dialog) {
        const focusable = [...dialog.querySelectorAll('button, input')].filter(element => !element.disabled && element.getClientRects().length);
        const first = focusable[0], last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        return;
    }
    if (event.target.matches('input, textarea, select, [contenteditable="true"]')) return;
    if (event.key === 'Escape') {
        event.preventDefault();
        if (!event.repeat) state === 'paused' ? resume() : pause();
        return;
    }
    if (event.code === 'Space') {
        // Focused buttons retain native Space activation; the board gets the game shortcut.
        if (event.target.closest('button') || state === 'menu') return;
        event.preventDefault();
        if (event.repeat) return;
        if (state === 'result') replay();
        else if (state === 'paused') resume();
        else pause();
        return;
    }
    const key = readKey(event, mode);
    if (key && ['playing', 'countdown'].includes(state)) {
        event.preventDefault();
        if (!event.repeat) steer(key.direction, key.player);
    }
});

// Swipes count anywhere on the play screen, so a thumb never has to cover the board.
const field = $('play-screen');
field.addEventListener('pointerdown', event => {
    if (!['playing', 'countdown'].includes(state) || event.target.closest('button')) return;
    if (mode === 2 && event.pointerType === 'mouse') return;
    canvas.focus({ preventScroll: true });
    swipes.start(event.pointerId, event.clientX, event.clientY,
        mode === 2 ? swipeOwner(event.clientX, event.clientY, innerWidth, innerHeight) : 0);
    field.setPointerCapture(event.pointerId);
});
field.addEventListener('pointermove', event => swipes.move(event.pointerId, event.clientX, event.clientY));
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) field.addEventListener(event, e => swipes.end(e.pointerId));
for (const button of document.querySelectorAll('[data-direction]')) {
    button.addEventListener('pointerdown', event => {
        event.preventDefault();
        steer(button.dataset.direction);
        canvas.focus({ preventScroll: true });
    });
    button.addEventListener('click', event => {
        if (event.detail === 0) steer(button.dataset.direction);
    });
}

$('solo-btn').addEventListener('click', () => startMode(1));
$('duel-btn').addEventListener('click', () => startMode(2));
$('pause-btn').addEventListener('click', () => pause());
$('resume-btn').addEventListener('click', resume);
$('replay-btn').addEventListener('click', replay);
$('main-menu-btn').addEventListener('click', showMenu);
$('pause-menu-btn').addEventListener('click', showMenu);
$('hs-skip-btn').addEventListener('click', () => {
    pendingScore = false;
    $('hs-input-section').hidden = true;
    $('replay-btn').focus();
});
$('hs-initials').addEventListener('input', event => {
    event.target.value = event.target.value.replace(/[^a-z0-9]/gi, '').toUpperCase();
});
$('hs-input-section').addEventListener('submit', event => {
    event.preventDefault();
    if (!pendingScore) return;
    const initials = $('hs-initials').value.trim().toUpperCase();
    if (!saveScore(scoreKey(settings.difficulty), initials, game.players[0].score)) {
        $('score-message').textContent = 'Could not save on this device. You can try again or skip.';
        return;
    }
    pendingScore = false;
    $('hs-input-section').hidden = true;
    $('score-message').textContent = 'Score saved on this device.';
    renderScores($('game-over-leaderboard'), scoreKey(settings.difficulty));
    $('game-over-leaderboard').hidden = false;
    $('replay-btn').focus();
});
$('difficulty-options').addEventListener('change', event => {
    settings.difficulty = event.target.value;
    persistSettings();
    refreshLeaderboard();
});
for (const button of document.querySelectorAll('[data-setting]')) button.addEventListener('click', () => {
    const name = button.dataset.setting;
    settings[name] = !settings[name];
    if (name === 'sound' && settings.sound) { sound.unlock(); playSound('normal'); }
    if (name === 'reduced') renderer.clear();
    updateSettings(); persistSettings(); fitBoard();
});
reducedMotion.addEventListener('change', event => {
    settings.reduced = event.matches;
    updateSettings(); persistSettings();
});
new ResizeObserver(fitBoard).observe($('stage'));
let sceneTimer;
window.addEventListener('resize', () => {
    fitBoard();
    clearTimeout(sceneTimer);
    sceneTimer = setTimeout(fitScene, 120);
});
window.addEventListener('blur', () => pause(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
window.addEventListener('pagehide', () => pause(true));

updateSettings();
refreshLeaderboard();
fitScene();
startMenuArt();
