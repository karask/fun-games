import { paintBossFace, paintPanel, paintSlime } from './art/pictures.mjs';
import { clock, gemsOf, goals } from './rewards.mjs';

// The world map: one painted panel per world, joined by a winding trail. On an
// upright phone the panels stack as rows, elsewhere they stand as columns. The
// trail turns back at the end of each panel, so it never breaks.
const pictures = new Map();
const element = (tag, className, text) => {
    const made = document.createElement(tag);
    if (className) made.className = className;
    if (text !== undefined) made.textContent = text;
    return made;
};

function spots(count, panel, rows) {
    return Array.from({ length: count }, (_, i) => {
        const along = count === 1 ? 50 : 11 + 78 * i / (count - 1), side = i % 2 ? 64 : 40;
        const run = panel % 2 ? 100 - along : along;
        return rows ? [run, side + 2] : [side === 40 ? 32 : 68, 8 + (100 - 8) * (1 - run / 100) * 0.93 + 3];
    });
}

export function buildMap(grid, { groups, rows, record, isOpen, latest, colors, choose, describe }) {
    grid.innerHTML = '';
    grid.classList.toggle('rows', rows);
    grid.style.setProperty('--count', groups.length);
    const jobs = [];
    groups.forEach((group, g) => {
        const section = element('section', 'world');
        section.style.setProperty('--world', group.color);
        const stars = group.levels.reduce((sum, level) => sum + record.starCount(level), 0);
        const heading = element('h3', '', group.name);
        heading.append(element('small', '', `★ ${stars}/${group.levels.length * 3}`));
        const land = element('div', 'land');
        const places = spots(group.levels.length, group.together ? 0 : g, rows);
        land.append(trail(places, rows, g, groups, group));
        group.levels.forEach((level, i) => land.append(node(level, places[i])));
        section.append(heading, land);
        grid.append(section);
        const picture = `${group.scene}${rows}`;
        const show = () => { const copy = element('canvas', 'scene'), from = pictures.get(picture); copy.width = from.width; copy.height = from.height; copy.getContext('2d').drawImage(from, 0, 0); land.prepend(copy); };
        if (pictures.has(picture)) show();
        else jobs.push(() => { pictures.set(picture, paintPanel(group.scene, rows ? 760 : 400, rows ? 220 : 760)); show(); });
    });
    // One picture per frame keeps the menu responsive. Once a level starts the rest
    // can wait, so that they never slow it down.
    const work = () => { const job = jobs.shift(); if (!job || !grid.offsetParent) return; job(); requestAnimationFrame(work); };
    requestAnimationFrame(work);

    function node(level, [x, y]) {
        const open = isOpen(level), button = element('button', `level-btn ${open ? 'unlocked' : 'locked'}${level.boss ? ' boss' : ''}`);
        button.style.left = `${x}%`; button.style.top = `${y}%`;
        button.disabled = !open;
        const label = level.boss ? 'Boss' : level.coop ? 'Together' : `Level ${level.id}`;
        button.setAttribute('aria-label', `${label}: ${open ? `${level.name}, ${record.starCount(level)} of 3 stars` : 'locked'}`);
        if (!open) button.append(element('span', 'face', '🔒'));
        else if (level.boss) {
            const key = `boss ${level.boss}`;
            if (!pictures.has(key)) pictures.set(key, paintBossFace(level.boss, 144));
            const face = element('canvas', 'face'); face.width = face.height = 144;
            face.getContext('2d').drawImage(pictures.get(key), 0, 0); button.append(face);
        } else button.append(element('span', 'face', level.id ?? level.name[0]));
        if (open) {
            const row = element('span', 'stars');
            record.best(level).stars.forEach(star => row.append(element('i', star ? 'on' : '', '★')));
            button.append(row);
            button.onclick = () => choose(level);
            const tell = () => describe(level);
            button.addEventListener('focus', tell); button.addEventListener('pointerenter', tell);
        }
        if (level === latest) {
            button.classList.add('latest');
            const slime = paintSlime(colors, 96); slime.className = 'here'; button.append(slime);
        }
        return button;
    }
}

function trail(places, rows, g, groups, group) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('class', 'trail');
    const points = [...places];
    if (!group.together) {
        // Run off the edge towards the neighbouring worlds.
        const [first, last] = [points[0], points.at(-1)];
        if (g > 0) points.unshift(rows ? [first[0], -5] : [-5, first[1]]);
        if (g < 4) points.push(rows ? [last[0], 105] : [105, last[1]]);
    }
    for (const kind of ['bed', 'dots']) {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        line.setAttribute('points', points.map(point => point.join(',')).join(' ')); line.setAttribute('class', kind);
        svg.append(line);
    }
    return svg;
}

export function describeLevel(level, record) {
    const best = record.best(level), gems = gemsOf(level).length;
    const parts = [level.name];
    if (gems) parts.push(`◆ ${record.gemCount(level)}/${gems}`);
    parts.push(best.time === null ? 'Not finished yet' : `Best ${clock(best.time)}`);
    const next = goals(level).find((_, i) => !best.stars[i]);
    parts.push(next ? `Next star: ${next.toLowerCase()}` : 'All stars!');
    return parts.join('  ·  ');
}
