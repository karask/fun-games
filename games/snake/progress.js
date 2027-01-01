// Which levels are finished, saved by level id so levels can be added later without upsetting anyone's progress.
const KEY = 'neon_snake_levels';

export function createProgress(storage, levels) {
    const done = {};
    try {
        const saved = JSON.parse(storage.getItem(KEY)) || {};
        for (const { id } of levels) {
            const { hearts, ms } = saved[id] || {};
            if (Number.isInteger(hearts) && hearts >= 1 && hearts <= 3 && Number.isFinite(ms) && ms > 0) done[id] = { hearts, ms };
        }
    } catch { /* No storage or damaged data: start fresh. */ }
    return {
        result: id => done[id] || null,
        // A level opens when the one before it is finished.
        isOpen: index => index === 0 || Boolean(done[levels[index]?.id] || done[levels[index - 1]?.id]),
        get finished() { return levels.filter(({ id }) => done[id]).length; },
        // The first unfinished level, or the last one when all are done.
        get next() { const index = levels.findIndex(({ id }) => !done[id]); return index < 0 ? levels.length - 1 : index; },
        finish(id, hearts, ms) {
            const old = done[id];
            done[id] = { hearts: Math.max(hearts, old?.hearts || 0), ms: Math.min(Math.round(ms), old?.ms || Infinity) };
            try { storage.setItem(KEY, JSON.stringify(done)); } catch { /* Play on without saving. */ }
        },
    };
}
