// Which levels are open, and the run to continue. Runs are saved at the start of a level.
const KEY = 'neon_breakout_progress';
const whole = (value, min, max, fallback) =>
    Number.isInteger(value) && value >= min && value <= max ? value : fallback;

export function createProgress(storage, levels, maxLives) {
    let data = { unlocked: 1, run: null };
    try {
        const saved = JSON.parse(storage.getItem(KEY)) || {};
        data.unlocked = whole(saved.unlocked, 1, levels, 1);
        const level = whole(saved.run?.level, 1, levels, 0);
        if (level) data.run = {
            level,
            score: whole(saved.run.score, 0, Number.MAX_SAFE_INTEGER, 0),
            lives: whole(saved.run.lives, 1, maxLives, maxLives),
        };
    } catch { /* No storage or damaged data: start fresh. */ }
    const save = () => { try { storage.setItem(KEY, JSON.stringify(data)); } catch { /* Play on without saving. */ } };
    return {
        get unlocked() { return data.unlocked; },
        get run() { return data.run; },
        startLevel(level, score, lives) {
            data.unlocked = Math.max(data.unlocked, level);
            data.run = { level, score, lives };
            save();
        },
        setLives(lives) { if (data.run) { data.run.lives = lives; save(); } },
        endRun() { data.run = null; save(); },
    };
}
