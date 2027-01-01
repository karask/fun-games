import { createMusic } from './music.js';

// Every sound is made here, note by note: [from Hz, to Hz, seconds, wave, loudness, delay].
const CUES = {
    normal: [[520, 780, .09, 'triangle', .2], [780, 1040, .1, 'sine', .14, .05]],
    golden: [[660, 660, .09, 'triangle', .18], [880, 880, .09, 'triangle', .18, .07], [1320, 1320, .2, 'triangle', .18, .14]],
    shrink: [[620, 180, .24, 'triangle', .2]],
    slow: [[700, 260, .4, 'sine', .2], [350, 130, .4, 'triangle', .1]],
    ghost: [[300, 900, .4, 'sine', .18], [306, 920, .4, 'sine', .14, .05]],
    magnet: [[180, 540, .16, 'square', .07], [180, 720, .2, 'square', .07, .12]],
    bolt: [[1500, 240, .2, 'sawtooth', .08], [180, 60, .2, 'triangle', .2, .3]],
    'rival-down': [[500, 120, .2, 'square', .08], [880, 1320, .18, 'triangle', .16, .12]],
    'boss-down': [[400, 40, .8, 'sawtooth', .14], [523, 523, .14, 'triangle', .18, .5], [659, 659, .14, 'triangle', .18, .64], [784, 784, .14, 'triangle', .18, .78], [1047, 1047, .5, 'triangle', .2, .92]],
    'exit-open': [[587, 587, .12, 'triangle', .16], [880, 880, .24, 'triangle', .16, .1]],
    clear: [[523, 523, .12, 'triangle', .18], [659, 659, .12, 'triangle', .18, .1], [784, 784, .12, 'triangle', .18, .2], [1047, 1047, .4, 'triangle', .2, .3]],
    finish: [[784, 784, .12, 'triangle', .18], [1047, 1047, .3, 'triangle', .18, .12]],
    star: [[988, 1319, .3, 'triangle', .16], [1976, 1976, .25, 'sine', .06, .05]],
    unlock: [[440, 880, .2, 'triangle', .16], [660, 1320, .2, 'triangle', .16, .15], [1320, 1760, .5, 'sine', .14, .3]],
    death: [[260, 50, .4, 'triangle', .26], [120, 40, .3, 'sawtooth', .1]],
    count: [[440, 440, .09, 'triangle', .14]],
    go: [[880, 880, .22, 'triangle', .16]],
};
// A combo climbs this scale, one note for each bite.
const CLIMB = [0, 0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export function createSound(host = globalThis) {
    let context, master, music, on = true, musicOn = true, song = null;
    function sync() {
        if (!context) return;
        master.gain.value = on ? .5 : 0;
        if (on && musicOn && song && context.state === 'running') { music ||= createMusic(context, master); music.play(...song); } else music?.stop();
    }
    return {
        // Browsers allow sound only after a tap or key press.
        unlock() {
            if (!on) return;
            try {
                if (!context) {
                    context = new (host.AudioContext || host.webkitAudioContext)();
                    master = context.createGain();
                    // Keeps music and a burst of effects from distorting together.
                    const limit = context.createDynamicsCompressor(); master.connect(limit); limit.connect(context.destination);
                }
                if (context.state === 'suspended') context.resume().then(sync).catch(() => {});
                sync();
            } catch { /* Audio is optional; the game works without it. */ }
        },
        set(nextOn, nextMusic) { on = nextOn; musicOn = nextMusic; sync(); },
        // A world's song, or nothing for silence.
        music(world, boss = false) { song = world ? [world, boss] : null; sync(); },
        play(kind, { combo = 0, wait = 0 } = {}) {
            if (!on || context?.state !== 'running') return;
            const up = 2 ** (CLIMB[Math.min(combo, CLIMB.length - 1)] / 12);
            for (const [from, to, length, wave, volume, delay = 0] of CUES[kind] || []) {
                const at = context.currentTime + delay + wait, oscillator = context.createOscillator(), gain = context.createGain();
                oscillator.type = wave;
                oscillator.frequency.setValueAtTime(from * up, at); oscillator.frequency.exponentialRampToValueAtTime(to * up, at + length);
                gain.gain.setValueAtTime(.0001, at); gain.gain.exponentialRampToValueAtTime(volume, at + .008); gain.gain.exponentialRampToValueAtTime(.0001, at + length);
                oscillator.connect(gain); gain.connect(master);
                oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
                oscillator.start(at); oscillator.stop(at + length + .02);
            }
        },
    };
}
