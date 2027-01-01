// A player that looks a second ahead fights every boss, to prove that each can
// be beaten, and that one who stands still loses.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../run.mjs';
import { LEVELS } from '../levels.mjs';
import { TILE, GATE, cellAt } from '../builder.mjs';

const DT = 1 / 60;
const copy = run => ({
    ...run, dog: { ...run.dog }, safe: { ...run.safe }, boss: { ...run.boss }, bones: new Set(run.bones), events: [],
    shots: run.shots.map(s => ({ ...s })), entities: run.entities.map(e => ({ ...e })), platforms: run.platforms.map(p => ({ ...p })),
    level: { ...run.level, grid: run.level.grid.slice() }
});
const hold = (run, { dir = 0, jump = false, dash = false, bark = false }, frames, first = true) => {
    for (let i = 0; i < frames; i++) R.step(run, { left: dir < 0, right: dir > 0, jump, bark, jumpPressed: jump && first && i === 0, barkPressed: false, dashPressed: dash && first && i === 0 }, DT);
};
const PLANS = [];
for (const dir of [0, 1, -1]) for (const jump of [false, true]) for (const dash of [false, true]) if (dir || !dash) PLANS.push({ dir, jump, dash });

export function fight(level, { think = true, seconds = 150 } = {}) {
    const run = R.createRun(level), { arena } = level;
    run.dog.x = arena.left + 60;
    R.step(run, {}, DT);
    let lowest = 3;
    while (run.time < seconds && !run.outcome && run.boss.state !== 'gone') {
        const b = run.boss;
        if (!think) { hold(run, {}, 8); continue; }
        // Keep the strong bark ready, and let go of it beside an open boss.
        const near = () => Math.abs(run.dog.x + 30 - b.x - b.width / 2) < 170 + b.width / 2 - 10;
        const bark = !(run.dog.charge > R.CHARGE && b.open && near());
        let best = null;
        for (const plan of PLANS) {
            const next = copy(run);
            hold(next, { ...plan, bark }, 8);
            for (const after of [0, 1, -1]) {
                const later = copy(next);
                hold(later, { dir: after, jump: plan.jump, bark }, 40, false);
                const gap = Math.abs(later.dog.x + 30 - later.boss.x - later.boss.width / 2);
                const score = -1000 * (later.falls - run.falls) - (run.boss.open ? gap : Math.abs(gap - 300) * 0.3);
                if (!best || score > best.score) best = { score, plan };
            }
        }
        hold(run, { ...best.plan, bark }, 8);
        lowest = Math.min(lowest, run.lives);
    }
    return { run, lowest };
}

for (const { name, make, boss } of LEVELS) {
    if (!boss) continue;
    test(`${name} can be beaten, and drops the newspaper`, () => {
        const { run } = fight(make());
        assert.equal(run.outcome, null, `lost after ${run.time.toFixed(0)} s with ${run.boss.hp} left`);
        assert.equal(run.boss.state, 'gone', `${run.boss.hp} left after ${run.time.toFixed(0)} s`);
        assert.ok(run.entities.includes(run.news));
        assert.ok(!run.level.grid.includes(GATE));
        if (process.env.SHOW) console.log(name, run.time.toFixed(0) + ' s', 'hits taken', run.falls);
    });
    test(`${name} beats a dog who stands still, and then waits at full strength`, () => {
        const { run } = fight(make(), { think: false });
        assert.equal(run.outcome, 'gameover');
        R.step(run, {}, DT);
        R.retry(run);
        const { arena } = run.level;
        assert.equal(run.boss.hp, run.boss.full);
        assert.notEqual(cellAt(run.level, arena.gates[0], 3), GATE);
        assert.equal(cellAt(run.level, arena.gates[1], 3), GATE);
        assert.ok(run.dog.x < arena.gates[0] * TILE);
    });
}
