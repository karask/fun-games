// Every sound is made on the spot; there are no audio files. The tunes are
// written as scale steps, one figure per half beat, with 0 as the home note.
const NOTE = n => 440 * 2 ** ((n - 69) / 12);
const MINOR = [0, 2, 3, 5, 7, 8, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11], DORIAN = [0, 2, 3, 5, 7, 9, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const _ = null;

export const TUNES = {
    // Mossy Hollow: a bouncing walk.
    0: { beat: 104, root: 57, scale: DORIAN, lead: 'pluck', chords: [0, 3, 6, 4, 0, 3, 4, 0], bass: [0, _, _, 0, _, 4, _, _], drum: 'soft',
        melody: [4, _, 2, 4, _, 7, _, 4, 5, _, 3, 5, _, 4, _, _, 6, _, 4, 6, _, 8, 7, _, 4, _, _, 2, 1, _, _, _,
            4, _, 2, 4, _, 7, _, 9, 10, _, 7, _, 5, _, 3, _, 4, _, 6, _, 8, 7, 6, _, 7, _, _, _, _, _, _, _] },
    // Mushroom Caves: a sleepy, swinging lullaby.
    1: { beat: 88, root: 60, scale: MAJOR, lead: 'flute', chords: [0, 5, 3, 4, 0, 5, 1, 4], bass: [0, _, 4, _, _, 0, 4, _], drum: 'soft',
        melody: [2, _, _, 4, 7, _, 4, _, 5, _, _, 4, 2, _, _, _, 3, _, _, 5, 7, _, 9, _, 8, _, 7, _, 6, _, 4, _,
            2, _, _, 4, 7, _, 9, _, 11, _, 9, _, 7, _, _, _, 8, _, 5, _, 3, _, 1, _, 4, _, _, _, _, _, _, _] },
    // Toxic Works: a clanking machine.
    2: { beat: 118, root: 52, scale: MINOR, lead: 'reed', chords: [0, 0, 5, 6, 0, 0, 3, 4], bass: [0, 0, _, 0, _, 0, 7, _], drum: 'metal',
        melody: [7, _, 7, 6, 4, _, _, _, 7, _, 8, 7, 4, _, 2, _, 5, _, 5, 7, 9, _, 7, _, 8, _, 6, _, 4, _, _, _,
            7, _, 7, 6, 4, _, 2, 4, 7, _, 9, _, 11, _, 9, _, 10, _, 8, 7, 5, _, 3, _, 4, _, 6, _, 8, _, _, _] },
    // Crystal Cavern: bells with long tails.
    3: { beat: 80, root: 62, scale: LYDIAN, lead: 'bell', chords: [0, 1, 0, 4, 5, 1, 4, 0], bass: [0, _, _, _, 4, _, _, _], drum: 'none',
        melody: [7, _, 9, _, 11, _, _, 9, 8, _, 10, _, 12, _, _, _, 11, _, 9, 7, _, _, 4, _, 6, _, 8, _, 11, _, _, _,
            12, _, 9, _, 7, _, 5, _, 8, _, 10, _, 8, _, 5, _, 6, _, 8, _, 11, _, 13, _, 14, _, _, _, _, _, _, _] },
    // Shadow Keep: a creeping waltz step.
    4: { beat: 96, root: 55, scale: MINOR, lead: 'reed', chords: [0, 5, 3, 4, 0, 5, 1, 4], bass: [0, _, _, 4, _, _, 2, _], drum: 'soft',
        melody: [0, _, 2, 4, _, _, 7, _, 5, _, 4, 5, _, _, 9, _, 7, _, 5, 3, _, _, 5, _, 4, _, _, 3, 4, _, _, _,
            7, _, 9, 11, _, _, 9, _, 12, _, 11, 9, _, _, 7, _, 8, _, 7, 5, _, 3, 1, _, 4, _, _, _, _, _, _, _] },
    boss: { beat: 146, root: 50, scale: MINOR, lead: 'reed', chords: [0, 0, 5, 6, 0, 0, 3, 4], bass: [0, _, 0, 0, _, 0, 7, 0], drum: 'hard',
        melody: [7, _, _, 7, 8, _, 7, _, 4, _, _, 4, 5, _, 4, _, 9, _, 7, _, 5, _, 7, _, 8, _, 6, _, 4, _, 6, _,
            7, _, _, 7, 8, _, 7, _, 11, _, _, 9, 7, _, 4, _, 10, _, 9, _, 7, _, 5, _, 8, 8, _, 6, 4, _, _, _] },
    menu: { beat: 92, root: 57, scale: MAJOR, lead: 'bell', chords: [0, 4, 5, 3, 0, 4, 3, 0], bass: [0, _, _, 4, _, _, 2, _], drum: 'none',
        melody: [4, _, _, 2, 4, _, 7, _, 6, _, _, 4, 1, _, _, _, 5, _, _, 4, 5, _, 9, _, 7, _, 5, _, 3, _, _, _,
            4, _, _, 2, 4, _, 7, _, 8, _, 6, _, 4, _, _, _, 5, _, 3, _, 5, _, 7, _, 7, _, _, _, _, _, _, _] },
};

// Each layer: [wave, from Hz, to Hz, seconds, loudness, delay]. 'noise' uses
// the two frequencies for its filter.
export const EFFECTS = {
    jump: [['sine', 250, 560, 0.13, 0.22], ['triangle', 180, 300, 0.08, 0.1]],
    walljump: [['sine', 330, 720, 0.14, 0.2], ['noise', 900, 1800, 0.06, 0.06]],
    land: [['sine', 170, 80, 0.09, 0.2], ['noise', 700, 200, 0.07, 0.07]],
    bounce: [['sine', 190, 780, 0.24, 0.3], ['triangle', 380, 1100, 0.2, 0.08, 0.02]],
    squash: [['sine', 520, 130, 0.13, 0.28], ['noise', 1800, 400, 0.1, 0.13], ['sine', 260, 640, 0.13, 0.16, 0.05]],
    clank: [['triangle', 1400, 900, 0.1, 0.13], ['sine', 240, 420, 0.12, 0.18]],
    pop: [['sine', 640, 90, 0.26, 0.3], ['noise', 2400, 300, 0.2, 0.2], ['sine', 900, 1500, 0.05, 0.14]],
    gem: [['sine', 1047, 1047, 0.13, 0.15], ['sine', 1568, 1568, 0.26, 0.15, 0.06]],
    biggem: [['sine', 784, 784, 0.16, 0.16], ['sine', 1175, 1175, 0.18, 0.16, 0.09], ['sine', 1568, 1568, 0.2, 0.16, 0.18], ['sine', 2349, 2349, 0.6, 0.14, 0.27]],
    flag: [['triangle', 523, 523, 0.16, 0.18], ['triangle', 659, 659, 0.16, 0.18, 0.1], ['triangle', 784, 784, 0.35, 0.2, 0.2]],
    slam: [['sine', 150, 38, 0.28, 0.45], ['noise', 900, 90, 0.24, 0.24]],
    crack: [['noise', 3000, 500, 0.16, 0.24], ['triangle', 420, 120, 0.12, 0.14], ['noise', 1600, 300, 0.2, 0.14, 0.07]],
    crystal: [['sine', 2100, 1500, 0.12, 0.07], ['noise', 5000, 3000, 0.08, 0.05]],
    plate: [['triangle', 300, 220, 0.08, 0.2], ['triangle', 440, 440, 0.12, 0.13, 0.07]],
    gate: [['noise', 500, 1400, 0.3, 0.12], ['triangle', 120, 190, 0.3, 0.13]],
    split: [['sine', 420, 180, 0.12, 0.24], ['sine', 300, 560, 0.14, 0.18, 0.08]],
    rejoin: [['sine', 260, 680, 0.18, 0.2]],
    bosshit: [['sawtooth', 320, 70, 0.3, 0.15], ['noise', 1800, 200, 0.24, 0.22], ['sine', 700, 180, 0.24, 0.26]],
    rumble: [['sine', 90, 36, 0.36, 0.42], ['noise', 400, 80, 0.32, 0.26]],
    throw: [['noise', 800, 2600, 0.14, 0.1], ['sine', 300, 700, 0.14, 0.12]],
    bossdown: [['sawtooth', 260, 40, 0.9, 0.15], ['noise', 2400, 100, 0.8, 0.24], ['sine', 523, 1047, 0.5, 0.17, 0.5]],
    win: [0, 4, 7, 12, 16].map((n, i) => ['triangle', NOTE(72 + n), NOTE(72 + n), i === 4 ? 0.7 : 0.2, 0.18, i * 0.1]),
    star: [['sine', 1319, 1319, 0.1, 0.17], ['sine', 1976, 1976, 0.35, 0.16, 0.06]],
    tick: [['triangle', 620, 760, 0.05, 0.11]],
    page: [['sine', 440, 520, 0.1, 0.1], ['noise', 2200, 1200, 0.08, 0.04]],
};

export function createSound(host = globalThis) {
    let context = null, effects, music, echo, noise, timer = 0, tune = null, step = 0, nextAt = 0, wanted = null, awake = true;
    const on = { effects: true, music: true }, last = new Map();
    try { for (const name of Object.keys(on)) on[name] = host.localStorage.getItem(`slimetales_${name}`) !== 'off'; } catch { /* not saved */ }

    function start() {
        const Audio = host.AudioContext || host.webkitAudioContext;
        if (!Audio) return;
        try {
            if (!context) build(new Audio());
            if (awake && context.state === 'suspended') context.resume()?.catch?.(() => {});
            if (wanted !== null) playTune(wanted);
        } catch { context = null; /* the game plays on in silence */ }
    }

    function build(made) {
        context = made;
        const out = context.createDynamicsCompressor();
        out.connect(context.destination);
        effects = context.createGain(); music = context.createGain();
        effects.connect(out); music.connect(out);
        // A soft cave echo for the music.
        echo = context.createDelay(1); echo.delayTime.value = 0.31;
        const back = context.createGain(), wet = context.createGain();
        back.gain.value = 0.34; wet.gain.value = 0.3;
        echo.connect(back); back.connect(echo); echo.connect(wet); wet.connect(music);
        noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        level();
    }

    function level() {
        if (!context) return;
        effects.gain.value = on.effects ? 0.75 : 0;
        music.gain.value = on.music ? 0.42 : 0;
    }

    function tone(wave, from, to, seconds, loud, at, out, { attack = 0.006, cutoff = 0 } = {}) {
        const gain = context.createGain();
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(loud, at + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(attack + 0.02, seconds));
        let source, end = gain;
        if (wave === 'noise' || cutoff) {
            end = context.createBiquadFilter();
            end.type = wave === 'noise' ? 'bandpass' : 'lowpass';
            end.frequency.setValueAtTime(cutoff || from, at);
            if (!cutoff) end.frequency.exponentialRampToValueAtTime(to, at + seconds);
            end.connect(gain);
        }
        if (wave === 'noise') {
            source = context.createBufferSource();
            source.buffer = noise;
            source.loop = true;
        } else {
            source = context.createOscillator();
            source.type = wave;
            source.frequency.setValueAtTime(from, at);
            if (to !== from) source.frequency.exponentialRampToValueAtTime(to, at + seconds);
        }
        source.connect(end);
        gain.connect(out);
        source.start(at);
        source.stop(at + seconds + 0.05);
        source.onended = () => gain.disconnect();
        return gain;
    }

    // `lift` raises the pitch by that many half steps.
    function play(name, lift = 0) {
        if (!context || context.state !== 'running' || !on.effects) return;
        const now = context.currentTime;
        if (now - (last.get(name) ?? -1) < 0.05) return;
        last.set(name, now);
        const up = 2 ** (lift / 12);
        for (const [wave, from, to, seconds, loud, delay = 0] of EFFECTS[name]) tone(wave, from * up, to * up, seconds, loud, now + delay, effects);
    }

    const pitch = (t, degree, octave = 0) => NOTE(t.root + octave * 12 + Math.floor(degree / 7) * 12 + t.scale[((degree % 7) + 7) % 7]);

    const LEADS = {
        pluck: (f, at, s) => { tone('triangle', f, f, s * 1.5, 0.2, at, music).connect(echo); tone('sine', f * 2, f * 2, 0.12, 0.06, at, music); },
        flute: (f, at, s) => { tone('sine', f, f, s * 2.4, 0.2, at, music, { attack: 0.05 }).connect(echo); tone('triangle', f, f, s * 2, 0.05, at, music, { attack: 0.05 }); },
        reed: (f, at, s) => tone('square', f, f, s * 1.4, 0.085, at, music, { attack: 0.02, cutoff: 1500 }).connect(echo),
        bell: (f, at, s) => { tone('sine', f, f, s * 4, 0.24, at, music).connect(echo); tone('sine', f * 2.76, f * 2.76, s * 1.2, 0.035, at, music); },
    };

    function playStep(t, n, at, half) {
        const bar = Math.floor(n / 8) % t.chords.length, chord = t.chords[bar], place = n % 8;
        const note = t.melody[n % t.melody.length];
        // The melody rests on every third time round, so it does not nag.
        if (note !== null && Math.floor(n / t.melody.length) % 3 !== 2) LEADS[t.lead](pitch(t, note), at, half);
        const low = t.bass[place];
        if (low !== null) tone('triangle', pitch(t, chord + low, -2), pitch(t, chord + low, -2), half * 1.6, 0.3, at, music, { cutoff: 520 });
        if (place === 0) for (const third of [0, 2, 4]) tone('sawtooth', pitch(t, chord + third, -1), pitch(t, chord + third, -1), half * 8, 0.035, at, music, { attack: half * 2, cutoff: 700 });
        else if (place % 2) tone('sine', pitch(t, chord + [2, 4, 7, 4][place >> 1]), pitch(t, chord + [2, 4, 7, 4][place >> 1]), half * 1.2, 0.05, at, music).connect(echo);
        if (t.drum === 'none') return;
        const hard = t.drum === 'hard';
        if (place === 0 || (hard && place === 4)) tone('sine', 120, 42, 0.16, hard ? 0.4 : 0.26, at, music);
        if (place === 4) t.drum === 'metal' ? tone('triangle', 820, 560, 0.1, 0.09, at, music) : tone('noise', 1900, 900, 0.09, hard ? 0.16 : 0.07, at, music);
        if (hard || place % 2) tone('noise', 7000, 6000, 0.035, hard ? 0.05 : 0.03, at, music);
    }

    // Notes are booked a little ahead, so a busy frame never breaks the beat.
    function schedule() {
        if (!context || !tune || context.state !== 'running') return;
        const half = 30 / tune.beat, now = context.currentTime;
        if (nextAt < now - 0.3) nextAt = now + 0.05;
        while (nextAt < now + 0.25) {
            if (on.music) playStep(tune, step, nextAt, half);
            step++;
            nextAt += half;
        }
    }

    function playTune(name) {
        wanted = name;
        if (!context || tune === TUNES[name]) return;
        tune = TUNES[name] || null;
        step = 0;
        nextAt = context.currentTime + 0.12;
        if (!timer) timer = host.setInterval(schedule, 60);
        schedule();
    }

    return {
        start, play, tune: playTune,
        isOn: name => on[name],
        toggle(name) {
            on[name] = !on[name];
            try { host.localStorage.setItem(`slimetales_${name}`, on[name] ? 'on' : 'off'); } catch { /* not saved */ }
            level();
            start();
            return on[name];
        },
        // Silence while the page is hidden.
        rest(hidden) {
            awake = !hidden;
            if (context) (hidden ? context.suspend() : context.resume())?.catch?.(() => {});
        },
    };
}
