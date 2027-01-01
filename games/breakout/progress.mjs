// Which levels are open, their stars, the run to continue and the endless run. Runs are saved at the start of a level.
const KEY = 'neon_breakout_progress_2';
// Saves from before the bosses counted four levels to a world; now there are five.
const OLD_KEY = 'neon_breakout_progress', OLD_LEVELS = 20;
const moved = level => Number.isInteger(level) && level >= 1 && level <= OLD_LEVELS ? level + Math.floor((level - 1) / 4) : 0;
const whole = (value, min, max, fallback) =>
    Number.isInteger(value) && value >= min && value <= max ? value : fallback;

export const count = bits => (bits & 1) + (bits >> 1 & 1) + (bits >> 2 & 1);

export function createProgress(storage, levels, maxLives) {
    let data = { unlocked: 1, run: null, stars: Array(levels).fill(0), endless: { best: 0, run: null } };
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
        // Three stars a level, each kept as one bit once it is earned.
        data.stars = data.stars.map((none, i) => whole(saved.stars?.[i], 0, 7, 0));
        const wave = whole(saved.endless?.run?.wave, 1, 1e6, 0), best = whole(saved.endless?.best, 0, 1e6, 0);
        data.endless.best = Math.max(wave, best);
        if (wave) data.endless.run = {
            wave,
            score: whole(saved.endless.run.score, 0, Number.MAX_SAFE_INTEGER, 0),
            lives: whole(saved.endless.run.lives, 1, maxLives, maxLives),
            seed: whole(saved.endless.run.seed, 1, 1e9, 1),
        };
    } catch { /* No storage or damaged data: start fresh. */ }
    const save = () => { try { storage.setItem(KEY, JSON.stringify(data)); } catch { /* Play on without saving. */ } };
    return {
        get unlocked() { return data.unlocked; },
        get run() { return data.run; },
        get endless() { return data.endless; },
        starsOf: level => data.stars[level - 1],
        get stars() { return data.stars.reduce((sum, bits) => sum + count(bits), 0); },
        addStars(level, bits) { data.stars[level - 1] |= bits; save(); },
        unlock(level) { data.unlocked = Math.max(data.unlocked, level); save(); },
        saveEndless(run) { data.endless.run = run; if (run) data.endless.best = Math.max(data.endless.best, run.wave); save(); },
        startLevel(level, score, lives) {
            data.unlocked = Math.max(data.unlocked, level);
            data.run = { level, score, lives };
            save();
        },
        setLives(lives) { if (data.run) { data.run.lives = lives; save(); } },
        endRun() { data.run = null; save(); },
    };
}
