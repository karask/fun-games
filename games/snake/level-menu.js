import { LEVELS, WORLDS } from './levels.js';
import { LOOKS } from './looks.js';
import { paintSurroundings } from './scene.js';
import { paintPortrait } from './boss-art.js';
import { starsOf } from './progress.js';
import { createTerrain } from './terrain.js';

const time = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
export const starText = stars => stars.filter(Boolean).map(() => '★').join('').padEnd(3, '☆');
export const hearts = count => '♥'.repeat(count) + '♡'.repeat(3 - count);

// A tiny plan of the level, so levels can be told apart at a glance; a boss shows its face.
function paintPlan(canvas, level) {
    const g = canvas.getContext('2d'), look = LOOKS[level.world], terrain = createTerrain(level), k = canvas.width / 28;
    g.fillStyle = look.soil[1]; g.fillRect(0, 0, canvas.width, canvas.height);
    if (level.boss) { paintPortrait(g, level.boss.kind, canvas.width, canvas.height); return; }
    const put = ({ x, y, w = 1, h = 1 }, color) => { g.fillStyle = color; g.fillRect(x * k, y * k, w * k, h * k); };
    terrain.walls.forEach(cell => put(cell, look.block.rim));
    terrain.gates.forEach(cell => put(cell, look.gate[0]));
    terrain.movers.forEach(mover => put(mover, '#ffffff'));
    terrain.portals.forEach((pair, i) => pair.forEach(({ x, y }) => { g.fillStyle = ['#5ff5ff', '#ff7be5', '#ffd34d'][i]; g.beginPath(); g.arc((x + .5) * k, (y + .5) * k, k * 1.3, 0, 7); g.fill(); }));
    g.fillStyle = '#b6ff4a'; g.beginPath(); g.arc((level.start[0] + .5) * k, (level.start[1] + .5) * k, k * 1.1, 0, 7); g.fill();
}

// Five worlds, each with four levels and a boss. Cards are built once; refresh() updates locks and results.
export function createLevelMenu(container, progress, onPick) {
    const buttons = [], banners = [];
    for (const world of WORLDS) {
        const card = document.createElement('section'), banner = document.createElement('canvas'), title = document.createElement('div'), row = document.createElement('div');
        card.className = 'world'; row.className = 'level-row'; title.className = 'world-title';
        banner.setAttribute('aria-hidden', 'true');
        const name = document.createElement('h3'), note = document.createElement('p');
        name.textContent = world.name; note.textContent = world.note;
        title.append(name, note);
        for (const level of LEVELS.filter(({ world: id }) => id === world.id)) {
            const button = document.createElement('button'), plan = document.createElement('canvas'), label = document.createElement('strong'), result = document.createElement('small');
            plan.width = 112; plan.height = 80; plan.setAttribute('aria-hidden', 'true');
            paintPlan(plan, level);
            label.textContent = level.boss ? 'Boss' : level.index + 1 - Math.floor(level.index / 5);
            button.classList.toggle('boss', Boolean(level.boss));
            button.append(plan, label, result);
            button.addEventListener('click', () => onPick(level.index));
            row.append(button);
            buttons.push({ button, result, level });
        }
        card.append(banner, title, row);
        container.append(card);
        banners.push([banner, LOOKS[world.id]]);
    }
    return {
        refresh() {
            for (const { button, result, level } of buttons) {
                const open = progress.isOpen(level.index), best = progress.result(level.id);
                button.disabled = !open;
                button.classList.toggle('next', open && !best);
                result.textContent = best ? starText(starsOf(best, level)) : open ? 'Play' : 'Locked';
                button.setAttribute('aria-label', (level.boss ? `Boss, ${level.name}. ` : `Level ${level.index + 1 - Math.floor(level.index / 5)}, ${level.name}. `) + (best ? `${starsOf(best, level).filter(Boolean).length} of 3 stars, best time ${time(best.ms)}` : open ? 'Not finished yet' : 'Locked'));
                button.title = level.name + (best ? ' · ' + time(best.ms) + ' · best combo ' + best.combo : '');
            }
            // Banners are painted one at a time after the screen is up.
            const paint = () => {
                const entry = banners.shift();
                if (!entry) return;
                const [canvas, look] = entry;
                paintSurroundings(canvas, 480, 150, 1.5, look);
                setTimeout(paint, 30);
            };
            setTimeout(paint, 30);
        },
        focus() { buttons[progress.next].button.focus({ preventScroll: true }); buttons[progress.next].button.scrollIntoView({ block: 'center' }); },
    };
}
export { time as formatTime };
