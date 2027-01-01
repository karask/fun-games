// Ships, missions and what the player has achieved so far. Rules only: no drawing, no page access.
// Each finished mission earns a star, and stars unlock ships.
export const SHIPS = [
    { id: 'vanguard', name: 'Vanguard', stars: 0, text: 'Balanced in every way.', start: {} },
    { id: 'kestrel', name: 'Kestrel', stars: 2, text: 'Fast, with a quick dash, but a thin hull.', start: {}, hull: .75, speed: 1.16, dash: .65 },
    { id: 'bulwark', name: 'Bulwark', stars: 4, text: 'Slow and tough. Starts with an Energy Shield.', start: { shield: 1 }, hull: 1.4, speed: .9, dash: 1.15 },
    { id: 'tempest', name: 'Tempest', stars: 7, text: 'Rapid, weaker bolts. Starts with Chain Lightning.', start: { chain: 1 }, damage: .7, fireRate: .72 },
    { id: 'hive', name: 'Carrier', stars: 10, text: 'Starts with a Wing Drone and Homing Missiles. Weaker bolts.', start: { drone: 1, missiles: 1 }, damage: .7, hull: .95 },
    { id: 'eclipse', name: 'Eclipse', stars: 13, text: 'Starts with Plasma Blades and Dash Nova. Made for diving in.', start: { blades: 1, nova: 1 }, hull: .9, speed: 1.08, dash: .8 }
];
export const shipById = id => SHIPS.find(s => s.id === id) || SHIPS[0];

// `total` counts over all runs; `best` is the most reached in one run.
export const MISSIONS = [
    { id: 'kills100', name: 'First blood', text: 'Destroy 100 enemies', total: 'kills', goal: 100 },
    { id: 'wave5', name: 'Royal audience', text: 'Defeat the Hive Queen', total: 'queen', goal: 1 },
    { id: 'pickups', name: 'Scavenger', text: 'Collect 20 pickups', total: 'pickups', goal: 20 },
    { id: 'clean', name: 'Untouched', text: 'Clear a wave from wave 3 on without losing hull', total: 'cleanWaves', goal: 1 },
    { id: 'multi', name: 'Chain reaction', text: 'Destroy 6 enemies within one second', best: 'burst', goal: 6 },
    { id: 'shields', name: 'Shield breaker', text: 'Break 15 Warden shields', total: 'shields', goal: 15 },
    { id: 'wave10', name: 'Staring contest', text: 'Defeat the All-Seeing', total: 'oracle', goal: 1 },
    { id: 'build', name: 'Collector', text: 'Own 7 different upgrades in one run', best: 'build', goal: 7 },
    { id: 'max', name: 'Perfectionist', text: 'Bring an upgrade to its highest level', total: 'maxed', goal: 1 },
    { id: 'kills1500', name: 'Exterminator', text: 'Destroy 1,500 enemies', total: 'kills', goal: 1500 },
    { id: 'brink', name: 'On the brink', text: 'Clear a wave from wave 5 on with 20 hull or less', total: 'brink', goal: 1 },
    { id: 'wave15', name: 'Cooled down', text: 'Defeat the Magma Colossus', total: 'colossus', goal: 1 },
    { id: 'score', name: 'High roller', text: 'Score 8,000 in one run', best: 'score', goal: 8000 },
    { id: 'flawless', name: 'Giant slayer', text: 'Defeat a boss without losing hull', total: 'cleanBosses', goal: 1 },
    { id: 'wave20', name: 'Cut them all', text: 'Defeat the Venom Hydra', total: 'hydra', goal: 1 },
    { id: 'wave25', name: 'Close the rift', text: 'Defeat the Rift Emperor', total: 'emperor', goal: 1 }
];

const KEY = 'fun_games_survival_progress';
const whole = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
/** Reads saved progress and repairs anything unusable. `storage` may be missing or refuse. */
export function loadProgress(storage) {
    let saved = {};
    try { saved = JSON.parse(storage.getItem(KEY)) || {}; } catch { /* start fresh */ }
    const numbers = source => Object.fromEntries(Object.entries(source && typeof source === 'object' ? source : {}).map(([k, v]) => [k, whole(v)]));
    const progress = { total: numbers(saved.total), best: numbers(saved.best), ship: 'vanguard', music: saved.music !== false, effects: saved.effects !== false };
    if (SHIPS.some(s => s.id === saved.ship) && unlocked(progress, shipById(saved.ship))) progress.ship = saved.ship;
    return progress;
}
export function saveProgress(progress, storage) {
    try { storage.setItem(KEY, JSON.stringify(progress)); } catch { /* private mode: progress lasts until the page closes */ }
}
export const missionValue = (p, m) => Math.min(m.goal, (m.total ? p.total[m.total] : p.best[m.best]) || 0);
export const isDone = (p, m) => missionValue(p, m) >= m.goal;
export const stars = p => MISSIONS.filter(m => isDone(p, m)).length;
export const unlocked = (p, ship) => stars(p) >= ship.stars;

/** Records an event and returns the missions it finished and the ships those opened. */
export function record(progress, stat, amount = 1, isBest = false) {
    const before = MISSIONS.filter(m => isDone(progress, m)), starsBefore = before.length;
    if (isBest) progress.best[stat] = Math.max(progress.best[stat] || 0, amount);
    else progress.total[stat] = (progress.total[stat] || 0) + amount;
    const missions = MISSIONS.filter(m => isDone(progress, m) && !before.includes(m)), now = starsBefore + missions.length;
    return { missions, ships: SHIPS.filter(s => s.stars > starsBefore && s.stars <= now) };
}
