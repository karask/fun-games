import { DIRECTIONS, POWERS, getStepMs, hasPower, comboLeft, comboTimes } from './engine.js';
import { createBossArt } from './boss-art.js';
import { obstacle, land, jump, snakes } from './terrain.js';
import { createTerrainArt } from './terrain-art.js';
import { LOOKS } from './looks.js';
import { CELL, snakeLines, smoothPath, headAngle } from './snake-path.js';
import { SKINS, drawBody, drawHead } from './snake-art.js';
import { createFoodArt, foodColor } from './food-art.js';
import { paintBoard } from './scene.js';
import { light, fade, disc } from './paint.js';

const center = value => value * CELL + CELL / 2;
const skinOf = ({ skin, id }) => SKINS[skin] || (id === 2 ? SKINS.cobra : SKINS.viper);
// Apples turn into sting berries in a boss fight.
const lookOf = (game, type) => type === 'normal' && game.level?.boss ? 'berry' : type;
const POWER_TEXT = { slow: 'Slow time!', ghost: 'Ghost!', magnet: 'Magnet!' };

// Short idle movements shared by the board and the menu: a flicking tongue and a blink.
export function idleFace(time, offset = 0) {
    const t = time + offset * 1.3, flick = t % 2.7, wink = (t + 1) % 3.9;
    return { tongue: flick < .5 ? Math.sin(flick / .5 * Math.PI) * (.8 + .2 * Math.sin(t * 40)) : 0, blink: wink < .14 ? 1 : 0 };
}

// What is straight ahead decides the expression: food opens the mouth, danger widens the eyes.
export function readMood(game, player) {
    if (player.dead) return { mood: 'dead', near: Infinity };
    const direction = DIRECTIONS[player.direction], [head] = player.segments;
    const solid = new Set(snakes(game).flatMap(other => other.segments.slice(0, -1)).map(({ x, y }) => x + ',' + y));
    let near = Infinity, mood = 'calm', at = head;
    for (let i = 1; i <= 3; i++) {
        const { x, y } = at = land(game, { x: at.x + direction.x, y: at.y + direction.y });
        if (game.foods.some(food => food.x === x && food.y === y)) { near = i; break; }
        if (i < 3 && (obstacle(game, { x, y }) || solid.has(x + ',' + y))) { mood = 'scared'; break; }
    }
    return { mood, near };
}

export function createRenderer(canvas) {
    const ctx = canvas.getContext('2d');
    let board, food, scenery;
    let effects = [], eaten = [];
    let bodies = {};
    const bossArt = createBossArt();
    let scale = 0, size = '', clock = 0, shake = 0;

    // Drawing uses 20 units per cell; the canvas itself matches the screen's real pixels.
    function resize({ width: columns, height: rows, level, terrain, world = level?.world || 'jungle' }, cell, ratio) {
        const key = [columns, rows, cell, ratio, level?.id, world].join(), look = LOOKS[world];
        if (key === size) return;
        size = key;
        canvas.style.width = columns * cell + 'px';
        canvas.style.height = rows * cell + 'px';
        canvas.width = Math.round(columns * cell * ratio);
        canvas.height = Math.round(rows * cell * ratio);
        scale = cell * ratio / CELL;
        board = paintBoard(columns, rows, scale, look, terrain);
        scenery = terrain && createTerrainArt(look, scale);
        food = createFoodArt(scale);
    }

    const bodyState = id => bodies[id] ||= { bulges: [], happy: 0, mouth: 0, grey: 0, hidden: 0 };

    function feedback(events, reduced) {
        flush(reduced);
        for (const event of events) {
            if (event.type === 'bolt') bossArt.shoot(event);
            if (event.type === 'boss-down') {
                const at = bossArt.defeat(event);
                if (at && !reduced) { shake = .7; for (let i = 0; i < 60; i++) add(at.x, at.y, Math.random() * 7, 40 + Math.random() * 220, { life: .6 + Math.random() * .7, color: ['#ffe98a', '#ff6fae', '#7df0ff', '#b6ff4a'][i % 4], size: 1.5 + Math.random() * 3.5, pull: 120 }); }
            }
            if (event.type === 'rival-down') {
                delete bodies[event.player];
                const color = SKINS[event.boss ? 'serpent' : 'rival'].base;
                if (!reduced) event.cells.forEach(cell => { for (let i = 0; i < 5; i++) add(center(cell.x), center(cell.y), Math.random() * 7, 30 + Math.random() * 80, { life: .4 + Math.random() * .4, color: i % 2 ? color : light(color, .5), size: 1.5 + Math.random() * 2.5 }); });
                label(event, event.boss ? 'It slips away!' : 'Got it!', '#ffe98a');
            }
        }
        // Food stays visible until the head has glided onto it.
        eaten = events.filter(event => event.type === 'food');
        if (events.some(event => event.type === 'death') && !reduced) shake = .45;
        for (const event of events) if (event.type === 'exit-open' && !reduced) effects.push({ x: center(event.x), y: center(event.y), vx: 0, vy: 0, pull: 0, life: .7, duration: .7, color: '#ffe98a', ring: 60 });
        for (const event of events) if (event.type === 'death' && !reduced) crash(event);
    }
    const add = (x, y, angle, speed, more) => effects.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, pull: 0, size: 2, ...more, duration: more.life });

    function crash(event) {
        const x = Math.max(2, Math.min(canvas.width / scale - 2, center(event.x))), y = Math.max(2, Math.min(canvas.height / scale - 2, center(event.y)));
        for (let i = 0; i < 22; i++) add(x, y, i / 22 * Math.PI * 2 + Math.random() * .3, 60 + Math.random() * 130, { life: .35 + Math.random() * .4, color: i % 3 ? '#ffd76a' : '#ff5470', size: 1.2 + Math.random() * 1.6, spark: true });
        effects.push({ x, y, vx: 0, vy: 0, pull: 0, life: .5, duration: .5, color: '#ff8f9f', ring: 46 });
    }
    const label = ({ x, y }, text, color) => effects.push({ x: center(x), y: center(y) - 12, vx: 0, vy: -22, pull: 0, life: 1.2, duration: 1.2, color, text });
    function flush(reduced) {
        for (const event of eaten) {
            const state = bodyState(event.player);
            state.happy = .42;
            if (!reduced) { if (event.food !== 'shrink') state.bulges.push(4); burst(event); if (event.combo >= 3) praise(event); }
        }
        eaten = [];
    }
    // Combos are called out louder the longer they get.
    const PRAISE = { 3: 'Nice!', 5: 'Sweet!', 7: 'Great!', 10: 'Amazing!', 15: 'Unstoppable!', 20: 'Legendary!' };
    const heat = count => count >= 10 ? '#ff6fae' : count >= 6 ? '#ffa43a' : '#ffe36b';
    function praise(event) {
        const { combo } = event, color = heat(combo);
        if (PRAISE[combo]) effects.push({ x: center(event.x), y: center(event.y) + 30, vx: 0, vy: 16, pull: 0, life: 1.1, duration: 1.1, color, text: PRAISE[combo], big: true });
        for (let i = 0; i < Math.min(18, combo * 2); i++) add(center(event.x), center(event.y), Math.random() * 7, 70 + Math.random() * 110, { life: .4 + Math.random() * .3, color, size: 1.2 + Math.random(), spark: true });
    }
    // The running combo and the time left to extend it, in the board's lower corner.
    function drawCombo(game, progress, reduced) {
        const [player] = game.players, left = comboLeft(game, player) - progress / 28;
        if (game.mode === 2 || player.combo < 2 || player.dead || left <= 0) return;
        const x = game.width * CELL - 24, y = game.height * CELL - 24, color = heat(player.combo), pulse = reduced ? 1 : 1 + .05 * Math.sin(clock * 9);
        const near = Math.hypot(center(player.segments[0].x) - x, center(player.segments[0].y) - y) < 60 || game.foods.some(food => Math.hypot(center(food.x) - x, center(food.y) - y) < 30);
        ctx.save(); ctx.globalAlpha = near ? .35 : 1;
        disc(ctx, x, y, 19, '#05081ad9'); ctx.lineCap = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = color;
        ctx.beginPath(); ctx.arc(x, y, 17.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillStyle = color; ctx.font = `800 ${15 * pulse}px system-ui, sans-serif`; ctx.fillText(player.combo, x, y + 3);
        ctx.font = '700 6.5px system-ui, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText(game.level ? 'COMBO' : comboTimes(player.combo) > 1 ? `PTS ×${comboTimes(player.combo)}` : 'COMBO', x, y + 11);
        ctx.restore();
    }
    // A hot streak leaves sparks behind the snake.
    function streak(game, seconds, reduced) {
        const [player] = game.players;
        if (reduced || game.mode === 2 || player.combo < 5 || player.dead || Math.random() > seconds * (10 + player.combo * 2)) return;
        const cell = player.segments[Math.floor(Math.random() * Math.min(player.segments.length, 8))];
        add(center(cell.x) + Math.random() * 12 - 6, center(cell.y) + Math.random() * 12 - 6, Math.random() * 7, 18, { life: .5 + Math.random() * .3, color: heat(player.combo), size: 1.3 + Math.random(), pull: -50 });
    }
    function burst(event) {
        const color = foodColor(event.berry ? 'berry' : event.food), x = center(event.x), y = center(event.y), many = event.food === 'normal' ? 14 : 24;
        for (let i = 0; i < many; i++) add(x, y, i / many * Math.PI * 2 + Math.random() * .4, 40 + Math.random() * 80, { life: .4 + Math.random() * .35, color: i % 4 ? color : light(color, .6), size: 1.1 + Math.random() * 1.9, pull: 170 });
        effects.push({ x, y, vx: 0, vy: 0, pull: 0, life: .38, duration: .38, color, ring: event.food === 'normal' ? 24 : 38 });
        effects.push({ x, y: y - 12, vx: 0, vy: -26, pull: 0, life: .95, duration: .95, color: light(color, .45), text: event.player > 10 ? 'Stolen!' : POWER_TEXT[event.food] || (event.berry ? 'Hit!' : event.points ? `${event.points > 0 ? '+' : '−'}${Math.abs(event.points)}` : 'Shorter!'), big: event.food === 'golden' });
        effects = effects.slice(-160);
    }

    function drawFood(item, elapsed, reduced, progress = 1) {
        const from = item.drift || item, x = center(from.x + (item.x - from.x) * progress), y = center(from.y + (item.y - from.y) * progress), phase = clock * 3 + item.x + item.y;
        food(ctx, item.type, x, reduced ? y : y + Math.sin(phase) * 1.1, { size: reduced ? 1 : 1 + Math.sin(phase * .7) * .035, glowing: reduced ? 0 : .75 + .25 * Math.sin(phase * .9) });
        if (item.type === 'golden' && !reduced) for (let i = 0; i < 3; i++) {
            const t = (clock * .8 + i / 3) % 1, a = i * 2.1 + Math.floor(clock * .8 + i / 3) * 1.7, r = 8 + t * 6, arm = Math.sin(t * Math.PI) * 2.6;
            const sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r;
            ctx.strokeStyle = '#fff6c9'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(sx - arm, sy); ctx.lineTo(sx + arm, sy); ctx.moveTo(sx, sy - arm); ctx.lineTo(sx, sy + arm); ctx.stroke();
        }
        if (item.expiresAt) {
            const remaining = Math.max(0, (item.expiresAt - elapsed) / 8000), start = -Math.PI / 2;
            ctx.lineCap = 'round'; ctx.lineWidth = 2.6; ctx.strokeStyle = '#02061499';
            ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.stroke();
            ctx.lineWidth = 1.8; ctx.strokeStyle = remaining < .3 ? '#ff6b88' : light(foodColor(item.type), .25);
            ctx.beginPath(); ctx.arc(x, y, 15, start, start + Math.PI * 2 * remaining); ctx.stroke();
        }
    }

    function drawSnake(game, player, progress, delta, reduced) {
        const state = bodyState(player.id), skin = skinOf(player), seconds = delta / 1000;
        const { lines, total } = snakeLines(player, progress, (from, to) => jump(game, from, to));
        const slices = lines.map(({ line, offset }) => ({ path: smoothPath(line), offset }));
        const { mood, near } = readMood(game, player), eating = eaten.some(event => event.player === player.id);
        const wanted = player.dead ? 0 : eating ? 1 : near === 1 ? .9 : near === 2 ? .55 : near === 3 ? .15 : 0;
        state.mouth += (wanted - state.mouth) * Math.min(1, seconds * 16);
        state.happy = Math.max(0, state.happy - seconds);
        state.bulges = state.bulges.map(s => s + seconds * 210).filter(s => s < total);
        if (player.dead) state.grey = reduced ? Infinity : state.grey + seconds * Math.max(260, total * 1.4);
        // After winning, the snake slips into the burrow: its line stays and the body moves along it.
        if (game.won && progress >= 1) state.hidden += seconds * total / .75;
        for (const { path, offset } of [...slices].reverse()) drawBody(ctx, skin, path, { scale, offset: offset + state.hidden, total, thick: player.boss ? 1.14 : 1, bulges: state.bulges, greyTo: state.grey, glowing: !reduced && !game.won });
        if (state.hidden > 0) return;

        for (const { line: [head], offset } of lines) if (offset === 0) drawFace(game, player, head, state, skin, mood, progress, reduced);
    }

    function drawFace(game, player, head, state, skin, mood, progress, reduced) {
        const angle = headAngle(player, progress), target = player.boss ? game.players[0].segments[0] : game.terrain?.exit.open ? game.terrain.exit : game.foods[0], idle = idleFace(clock, player.id);
        const aim = target ? Math.atan2(center(target.y) - head.y, center(target.x) - head.x) - angle : 0;
        drawHead(ctx, skin, { ...head, angle, size: player.boss ? 1.42 : 1.04, mouth: state.mouth, ...(reduced ? {} : idle), mood: mood === 'calm' && state.happy && state.mouth < .4 ? 'happy' : mood, look: { x: Math.cos(aim), y: Math.sin(aim) } });
        if (player.dead && !reduced) for (let i = 0; i < 3; i++) {
            const a = clock * 5 + i * 2.1, x = head.x + Math.cos(a) * 15, y = head.y - 9 + Math.sin(a) * 5;
            ctx.fillStyle = '#ffe36b'; ctx.beginPath();
            for (let k = 0; k < 10; k++) { const r = k % 2 ? 1.5 : 3.4, b = k * Math.PI / 5 - Math.PI / 2; ctx.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); }
            ctx.fill();
        }
    }

    // Active powers: rings around the magnet's reach, a cold tint for slow time, and a timer for each.
    function drawPowers(game, time, reduced) {
        const [player] = game.players, active = Object.keys(POWERS).filter(power => hasPower(game, player, power));
        active.forEach((power, i) => {
            const x = 18 + i * 30, y = game.height * CELL - 18, left = Math.max(0, Math.min(1, (player.powers[power] - time) / POWERS[power]));
            disc(ctx, x, y, 14, '#05081acc'); food(ctx, power, x, y, { size: .8, glowing: 0, shadow: false });
            ctx.strokeStyle = left < .25 ? '#ff6b88' : light(foodColor(power), .3); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); ctx.stroke();
        });
        if (reduced || player.dead) return;
        if (active.includes('slow')) { ctx.fillStyle = '#4fb8ff14'; ctx.fillRect(0, 0, game.width * CELL, game.height * CELL); }
        if (active.includes('magnet')) { const { x, y } = player.segments[0]; for (let i = 0; i < 2; i++) { const t = 1 - (clock * .8 + i / 2) % 1; ctx.strokeStyle = fade('#ff8fa8', .5 * (1 - t)); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(center(x), center(y), 14 + t * 80, 0, Math.PI * 2); ctx.stroke(); } }
    }

    function drawEffects(width, seconds) {
        for (const effect of effects) {
            effect.life -= seconds; effect.vy += effect.pull * seconds;
            effect.x += effect.vx * seconds; effect.y += effect.vy * seconds;
            const left = Math.max(0, effect.life / effect.duration);
            ctx.globalAlpha = Math.min(1, left * 1.6);
            if (effect.text) {
                ctx.font = `800 ${effect.big ? 22 : 16}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
                const x = Math.max(24, Math.min(width - 24, effect.x)), y = Math.max(20, effect.y);
                ctx.lineWidth = 4; ctx.strokeStyle = '#050818cc'; ctx.strokeText(effect.text, x, y);
                ctx.fillStyle = effect.color; ctx.fillText(effect.text, x, y);
            } else if (effect.ring) {
                ctx.strokeStyle = effect.color; ctx.lineWidth = 3 * left; ctx.beginPath(); ctx.arc(effect.x, effect.y, 6 + effect.ring * (1 - left * left), 0, Math.PI * 2); ctx.stroke();
            } else if (effect.spark) {
                ctx.strokeStyle = effect.color; ctx.lineWidth = effect.size; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(effect.x, effect.y); ctx.lineTo(effect.x - effect.vx * .05, effect.y - effect.vy * .05); ctx.stroke();
            } else {
                disc(ctx, effect.x, effect.y, effect.size * (.4 + left * .6), effect.color);
                disc(ctx, effect.x, effect.y, effect.size * 2.2, fade(effect.color, .16));
            }
        }
        ctx.globalAlpha = 1;
        effects = effects.filter(effect => effect.life > 0);
    }

    function draw(game, { progress = 1, delta = 0, reduced = false } = {}) {
        const seconds = delta / 1000;
        clock += seconds;
        shake = Math.max(0, shake - seconds);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(board, 0, 0);
        const jolt = shake * 11;
        ctx.setTransform(scale, 0, 0, scale, Math.sin(clock * 90) * jolt * scale, Math.cos(clock * 77) * jolt * scale);
        if (eaten.length && progress >= .6) flush(reduced);
        const stepMs = getStepMs(game), view = { time: game.elapsed - (1 - progress) * stepMs, progress, stepMs, clock, reduced };
        scenery?.under(ctx, game, view);
        if (game.level) bossArt.warn(ctx, game, clock, reduced, view.time);
        for (const item of game.foods) drawFood({ ...item, type: lookOf(game, item.type) }, game.elapsed, reduced, progress);
        for (const event of eaten) drawFood({ x: event.x, y: event.y, type: lookOf(game, event.food) }, 0, reduced);
        for (const snake of snakes(game)) {
            // A ghost is see-through, and flickers when it is about to turn solid.
            const left = (snake.powers?.ghost || 0) - view.time;
            ctx.globalAlpha = left > 0 ? (left < 1800 && !reduced && Math.sin(clock * 26) > 0 ? .9 : .42) : 1;
            drawSnake(game, snake, progress, delta, reduced);
            ctx.globalAlpha = 1;
        }
        if (game.level) bossArt.creature(ctx, game, { clock, seconds, reduced, time: view.time });
        scenery?.over(ctx, game, view);
        if (game.level) { bossArt.bolts(ctx, game, clock, seconds); bossArt.health(ctx, game); }
        if (!game.won) { drawPowers(game, view.time, reduced); drawCombo(game, progress, reduced); streak(game, seconds, reduced); }
        if (reduced) effects = [];
        drawEffects(game.width * CELL, seconds);
    }
    // clear() forgets passing effects, for a rotated board; reset() also forgets the snakes, for a new round.
    const clear = () => { effects = []; eaten = []; shake = 0; bossArt.reset(); bossArt.forget(); };
    return { draw, feedback, resize, clear, reset: () => { clear(); bodies = {}; } };
}
