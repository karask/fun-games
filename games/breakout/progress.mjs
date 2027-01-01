// Which levels are open, and the run to continue. Runs are saved at the start of a level.
const KEY = 'neon_breakout_progress_2';
// Saves from before the bosses counted four levels to a world; now there are five.
const OLD_KEY = 'neon_breakout_progress', OLD_LEVELS = 20;
const moved = level => Number.isInteger(level) && level >= 1 && level <= OLD_LEVELS ? level + Math.floor((level - 1) / 4) : 0;
const whole = (value, min, max, fallback) =>
    Number.isInteger(value) && value >= min && value <= max ? value : fallback;

export function createProgress(storage, levels, maxLives) {
    let data = { unlocked: 1, run: null };
    try {
        let saved = JSON.parse(storage.getItem(KEY));
        if (!saved) {
            const old = JSON.parse(storage.getItem(OLD_KEY)) || {};
            saved = { unlocked: moved(old.unlocked), run: old.run && { ...old.run, level: moved(old.run.level) } };
        }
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
