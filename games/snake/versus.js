// Computer opponents, easiest first. careless: how often it looks away for a step. fierce: how often it cuts in front of you.
export const RACE = 12, ROUNDS = 2;
export const OPPONENTS = [
    { id: 'pip', name: 'Pip', note: 'Cheerful, and easily distracted', skin: 'pip', world: 'jungle', careless: .3, fierce: 0 },
    { id: 'fang', name: 'Fang', note: 'Quick to every apple', skin: 'rival', world: 'forge', careless: .1, fierce: .15 },
    { id: 'nyx', name: 'Nyx', note: 'Never blinks. Cuts you off.', skin: 'serpent', world: 'void', careless: 0, fierce: .4 },
];
const KEY = 'neon_snake_versus';
// Matches won against each opponent.
export function createRecord(storage) {
    const won = {};
    try { const saved = JSON.parse(storage.getItem(KEY)) || {}; for (const { id } of OPPONENTS) if (Number.isInteger(saved[id]) && saved[id] > 0) won[id] = saved[id]; } catch { /* Start fresh. */ }
    return {
        wins: id => won[id] || 0,
        add(id) { won[id] = (won[id] || 0) + 1; try { storage.setItem(KEY, JSON.stringify(won)); } catch { /* Play on without saving. */ } },
    };
}
