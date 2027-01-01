// Gold, silver and bronze for quick deliveries. A level's times follow from
// its length; a boss's from how long its fight takes.
const BOSS_GOLD = { sweeper: 45, mother: 55, croc: 60, foreman: 70 };
export const MEDALS = ['gold', 'silver', 'bronze'];

export function medalTimes(level) {
    const gold = level.arena ? BOSS_GOLD[level.arena.kind] : Math.round(level.width / 300 * 1.4 + 8);
    return { gold, silver: Math.round(gold * 1.5), bronze: Math.round(gold * 2.4) };
}

// The clock on screen drops the part of a second, so 40.9 still wins a 0:40.
export const medalFor = (times, time) => time === null ? null : MEDALS.find(m => Math.floor(time) <= times[m]) ?? null;
