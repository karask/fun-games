import { DIRECTIONS, FOOD_TYPES } from './engine.js';

const CELL = 20;
const center = value => value * CELL + CELL / 2;
const between = (from, to, t) => ({ x: center(from.x + (to.x - from.x) * t), y: center(from.y + (to.y - from.y) * t) });
const SNAKES = [
    { rim: '#234d1c', body: '#72b44c', shine: '#a9e36f', head: '#b9f36b' },
    { rim: '#1d3c73', body: '#558fe5', shine: '#93bdff', head: '#a3ceff' },
];

// The snake as one line: from the gliding head, through its cells, to the gliding tail.
export function snakeLine({ segments, tailFrom }, progress) {
    const line = [between(segments[1], segments[0], progress)];
    for (const segment of segments.slice(1)) line.push({ x: center(segment.x), y: center(segment.y) });
    if (tailFrom && progress < 1) line.push(between(tailFrom, segments.at(-1), progress));
    return line;
}

export function createRenderer(canvas) {
    const ctx = canvas.getContext('2d');
    const backdrop = document.createElement('canvas');
    let effects = [];
    let eaten = [];
    let scale = 1;

    // Drawing uses 20 units per cell; the canvas itself matches the screen's real pixels.
    function resize(columns, rows, cell, ratio) {
        canvas.style.width = columns * cell + 'px';
        canvas.style.height = rows * cell + 'px';
        canvas.width = backdrop.width = Math.round(columns * cell * ratio);
        canvas.height = backdrop.height = Math.round(rows * cell * ratio);
        scale = cell * ratio / CELL;
        const paint = backdrop.getContext('2d');
        paint.fillStyle = '#0c110e';
        paint.fillRect(0, 0, backdrop.width, backdrop.height);
        paint.scale(scale, scale);
        paint.fillStyle = '#111913';
        for (let y = 0; y < rows; y++) for (let x = y % 2; x < columns; x += 2) paint.fillRect(x * CELL, y * CELL, CELL, CELL);
    }

    function feedback(events) {
        // Food stays visible until the head has glided onto it.
        eaten = events.filter(event => event.type === 'food');
    }

    function burst(event) {
        const color = FOOD_TYPES[event.food].color;
        const x = center(event.x), y = center(event.y);
        for (let i = 0; i < 8; i++) {
            const angle = i * Math.PI / 4;
            effects.push({ x, y, vx: Math.cos(angle) * 50, vy: Math.sin(angle) * 50, life: .45, duration: .45, color });
        }
        effects.push({ x, y: y - 10, vx: 0, vy: -28, life: .85, duration: .85, color, text: `${event.points > 0 ? '+' : ''}${event.points}` });
        effects = effects.slice(-100);
    }

    function drawFood(food, elapsed, reduced) {
        const x = center(food.x), y = center(food.y);
        ctx.fillStyle = FOOD_TYPES[food.type].color;
        if (!reduced) {
            ctx.globalAlpha = .2;
            ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
        }
        ctx.beginPath();
        if (food.type === 'golden') {
            ctx.moveTo(x, y - 7); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 7, y); ctx.closePath();
        } else if (food.type === 'shrink') ctx.rect(x - 7, y - 3, 14, 6);
        else ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();
        if (food.expiresAt) {
            const remaining = Math.max(0, (food.expiresAt - elapsed) / 8000);
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#354135';
            ctx.beginPath(); ctx.arc(x, y, 9.5, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = FOOD_TYPES[food.type].color;
            ctx.beginPath(); ctx.arc(x, y, 9.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remaining); ctx.stroke();
        }
    }

    function drawSnake(player, progress, reduced) {
        const colors = SNAKES[player.id - 1];
        const line = snakeLine(player, progress);
        const [head] = line;
        ctx.lineCap = ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(head.x, head.y);
        for (const point of line.slice(1)) ctx.lineTo(point.x, point.y);
        if (!reduced) { ctx.globalAlpha = .16; ctx.strokeStyle = colors.head; ctx.lineWidth = 23; ctx.stroke(); ctx.globalAlpha = 1; }
        for (const [color, width] of [[colors.rim, 17], [colors.body, 14], [colors.shine, 4]]) {
            ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
        }
        ctx.fillStyle = colors.rim;
        ctx.beginPath(); ctx.arc(head.x, head.y, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = colors.head;
        ctx.beginPath(); ctx.arc(head.x, head.y, 8.7, 0, Math.PI * 2); ctx.fill();
        const direction = DIRECTIONS[player.direction];
        ctx.fillStyle = '#101611';
        for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(head.x + direction.x * 3 + direction.y * side * 4, head.y + direction.y * 3 + direction.x * side * 4, 2.1, 0, Math.PI * 2);
            ctx.fill();
        }
        if (player.dead) {
            ctx.strokeStyle = '#ff6b78'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(head.x, head.y, 13, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(head.x - 5, head.y - 5); ctx.lineTo(head.x + 5, head.y + 5);
            ctx.moveTo(head.x + 5, head.y - 5); ctx.lineTo(head.x - 5, head.y + 5); ctx.stroke();
        }
    }

    function draw(game, { progress = 1, delta = 0, reduced = false } = {}) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(backdrop, 0, 0);
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        if (eaten.length && progress >= .6) {
            if (!reduced) eaten.forEach(burst);
            eaten = [];
        }
        for (const food of game.foods) drawFood(food, game.elapsed, reduced);
        for (const event of eaten) drawFood({ x: event.x, y: event.y, type: event.food }, 0, reduced);
        for (const player of game.players) drawSnake(player, progress, reduced);

        if (reduced) effects = [];
        effects = effects.filter(effect => effect.life > 0);
        for (const effect of effects) {
            effect.life -= delta / 1000;
            effect.x += effect.vx * delta / 1000;
            effect.y += effect.vy * delta / 1000;
            ctx.globalAlpha = Math.max(0, effect.life / effect.duration);
            ctx.fillStyle = effect.color;
            if (effect.text) {
                ctx.font = 'bold 16px system-ui'; ctx.textAlign = 'center';
                ctx.fillText(effect.text, Math.max(22, Math.min(game.width * CELL - 22, effect.x)), Math.max(20, effect.y));
            } else ctx.fillRect(effect.x - 2, effect.y - 2, 4, 4);
        }
        ctx.globalAlpha = 1;
    }
    return { draw, feedback, resize, clear: () => { effects = []; eaten = []; } };
}

export function createSound() {
    let context;
    function unlock() {
        try {
            context ||= new (window.AudioContext || window.webkitAudioContext)();
            if (context.state === 'suspended') context.resume().catch(() => {});
        } catch { /* Audio is optional; gameplay works without it. */ }
    }
    function play(kind) {
        if (!context || context.state !== 'running') return;
        const start = context.currentTime;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const frequency = { normal: 600, golden: 950, shrink: 350, death: 130, count: 440, go: 880 }[kind];
        oscillator.type = kind === 'death' ? 'triangle' : 'sine';
        oscillator.frequency.setValueAtTime(frequency, start);
        oscillator.frequency.exponentialRampToValueAtTime(kind === 'death' ? 40 : frequency * 1.4, start + .12);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(.07, start + .008);
        gain.gain.exponentialRampToValueAtTime(.001, start + .16);
        oscillator.connect(gain); gain.connect(context.destination);
        oscillator.start(start); oscillator.stop(start + .18);
        oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    }
    return { unlock, play };
}
