// All music and effects are synthesised here while the game runs: no audio files and no services.
const hz = note => 440 * 2 ** ((note - 69) / 12);

// One song per region of space, one for the title and one for bosses. Chords are semitones above the root,
// one per bar. Melodies are 16 steps a bar: a letter is a scale degree (a = root), '-' holds, '.' rests.
const MINOR = [0, 2, 3, 5, 7, 8, 10], PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];
export const SONGS = {
    title: { bpm: 84, root: 45, scale: MINOR, chords: [[0, 3, 7], [-5, 2, 7], [-4, 0, 3], [-2, 2, 5]], calm: true, arp: [0, 1, 2, 3, 2, 1, 2, 3],
        melody: ['e-------c-------', 'd-------b-------', 'c-----d-e-------', 'd---------------'] },
    azure: { bpm: 104, root: 45, scale: MINOR, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], arp: [0, 2, 1, 2, 3, 2, 1, 2],
        melody: ['e---..g-e---d-c-', 'c---..d-c-------', 'e---..g-h---g-e-', 'd-----e-d---....'] },
    violet: { bpm: 108, root: 40, scale: MINOR, chords: [[0, 3, 7], [-4, 0, 3], [5, 8, 12], [-5, -1, 2]], arp: [3, 2, 1, 0, 3, 2, 1, 2],
        melody: ['h-----g-e-----..', 'c-----d-e-----..', 'f-----h-g---f---', 'e-------d---....'] },
    ember: { bpm: 112, root: 38, scale: MINOR, chords: [[0, 3, 7], [-4, 0, 3], [5, 8, 12], [-2, 2, 5]], arp: [0, 0, 2, 0, 3, 0, 2, 1],
        melody: ['a-a-..c-d-c-a---', 'c-c-..d-e-------', 'f-f-..e-d-e-f---', 'e---d---b---....'] },
    emerald: { bpm: 110, root: 42, scale: MINOR, chords: [[0, 3, 7], [3, 7, 10], [-4, 0, 3], [-2, 2, 5]], arp: [0, 1, 3, 1, 2, 1, 3, 2],
        melody: ['e-----..c-d-e---', 'g-----..e-------', 'h---g---e---c---', 'd-------....b-d-'] },
    crimson: { bpm: 118, root: 36, scale: MINOR, chords: [[0, 3, 7], [-4, 0, 3], [5, 8, 12], [-5, -1, 2]], arp: [0, 3, 2, 3, 1, 3, 2, 3],
        melody: ['e-e-g---e-d-c---', 'e-e-h---g-------', 'f-f-h---f-e-d---', 'e-------b-d-b---'] },
    boss: { bpm: 138, root: 40, scale: PHRYGIAN, chords: [[0, 3, 7], [0, 3, 7], [1, 5, 8], [-2, 1, 5]], arp: [0, 1, 0, 2, 0, 3, 0, 2], hard: true,
        melody: ['a---a---b---a---', 'e-----d-b-------', 'b---b---d---b---', 'f-e-d-b-a-------'] }
};
export const SECTOR_SONGS = ['azure', 'violet', 'ember', 'emerald', 'crimson'];

/** `context` is an AudioContext, or an OfflineAudioContext in checks. */
export function makeMixer(context) {
    const now = () => context.currentTime;
    const gain = (value, to) => { const g = context.createGain(); g.gain.value = value; if (to) g.connect(to); return g; };
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -10; limiter.ratio.value = 8; limiter.attack.value = .003; limiter.release.value = .18;
    const master = gain(.8, context.destination); limiter.connect(master);
    const music = gain(.6, limiter), effects = gain(1.7, limiter);
    const tone = context.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 16000; tone.connect(music);
    // Bass and pads dip on every kick, which gives the beat its pump.
    const drums = gain(1, tone), pump = gain(1.5, tone), lead = gain(1.9, tone);
    const delay = context.createDelay(1), feedback = gain(.34), wet = gain(.3, tone);
    lead.connect(delay); delay.connect(feedback); feedback.connect(delay); delay.connect(wet);

    const noise = context.createBuffer(1, context.sampleRate, context.sampleRate), data = noise.getChannelData(0);
    let seed = 7; for (let i = 0; i < data.length; i++) { seed = seed * 16807 % 2147483647; data[i] = seed / 1073741823.5 - 1; }
    const hall = context.createBuffer(2, context.sampleRate * 1.5, context.sampleRate);
    for (let c = 0; c < 2; c++) { const d = hall.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = data[(i * (c + 1) + c * 977) % data.length] * (1 - i / d.length) ** 3; }
    const room = context.createConvolver(); room.buffer = hall;
    const roomIn = gain(.35, room); room.connect(gain(.5, tone));

    const envelope = (at, level, attack, length, to) => {
        const g = context.createGain();
        g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(level, at + attack);
        g.gain.exponentialRampToValueAtTime(.0001, at + Math.max(attack + .01, length)); g.connect(to);
        return g;
    };
    function voice(type, note, at, length, level, to, { attack = .005, cutoff, close, detune = 0, slide, q = 1 } = {}) {
        const o = context.createOscillator(); o.type = type; o.detune.value = detune;
        o.frequency.setValueAtTime(note, at); if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + length);
        let out = envelope(at, level, attack, length, to);
        if (cutoff) {
            const f = context.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = q;
            f.frequency.setValueAtTime(cutoff, at); f.frequency.exponentialRampToValueAtTime(close || cutoff, at + length);
            f.connect(out); out = f;
        }
        o.connect(out); o.start(at); o.stop(at + length + .03);
    }
    function hiss(at, length, level, to, type, from, until = from, q = .8, attack = .002) {
        const s = context.createBufferSource(), f = context.createBiquadFilter();
        s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q;
        f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(until, at + length);
        s.connect(f); f.connect(envelope(at, level, attack, length, to)); s.start(at, (at * 7.3) % .9); s.stop(at + length + .03);
    }

    // ---- Music: notes are scheduled a little ahead, one sixteenth at a time. ----
    let song = null, step = 0, nextAt = 0;
    function playStep(s, n, at) {
        const sixteenth = 15 / s.bpm, bar = Math.floor(n / 16), beat = n % 16, chord = s.chords[bar % 4];
        const part = Math.floor(bar / 4) % 8; // a loop of eight four-bar parts
        const full = s.hard || part > 0, tune = s.hard ? part % 2 === 1 : part === 2 || part === 3 || part === 5 || part === 6, rest = !s.hard && part === 4;
        const degree = d => s.root + 24 + s.scale[d % 7] + Math.floor(d / 7) * 12;
        if (!s.calm) {
            if (beat % 4 === 0 && !(rest && beat)) {
                voice('sine', 150, at, .26, .62, drums, { slide: 42, attack: .002 }); hiss(at, .02, .2, drums, 'highpass', 3000);
                pump.gain.setValueAtTime(.55, at); pump.gain.linearRampToValueAtTime(1.5, at + sixteenth * 3);
            }
            if (full && !rest && beat % 8 === 4) { hiss(at, .19, .42, drums, 'bandpass', 1900, 1300, .6); voice('triangle', 210, at, .1, .3, drums, { slide: 130 }); hiss(at, .12, .12, roomIn, 'bandpass', 2000); }
            if (full) hiss(at, beat % 4 === 2 ? .09 : .03, (beat % 4 === 2 ? .17 : .075), drums, 'highpass', 8200);
            if (part % 4 === 3 && bar % 4 === 3 && beat >= 12) hiss(at, .09, .16 + (beat - 12) * .05, drums, 'bandpass', 1500 + beat * 90); // fill
            const low = s.root - 12 + chord[0], octave = beat % 4 === 2 || (s.hard && beat % 2) ? 12 : 0;
            if (beat % 4 || !full) voice('sawtooth', hz(low + octave), at, sixteenth * .9, .34, pump, { cutoff: s.hard ? 1500 : 850 + part * 60, close: 180, q: 5 });
            voice('sine', hz(low), at, sixteenth * .95, .24, pump);
        }
        if (beat === 0) for (const [i, c] of chord.entries()) for (const d of [-7, 7])
            voice('sawtooth', hz(s.root + 12 + c), at, sixteenth * 16.5, s.calm ? .1 : .055, i ? pump : roomIn, { attack: s.calm ? .5 : .12, cutoff: s.calm ? 900 : 1300, close: s.calm ? 600 : 700, detune: d });
        if (s.calm ? beat % 2 === 0 : !rest || beat % 2 === 0) {
            const pick = s.arp[(s.calm ? beat / 2 : beat) % 8], note = s.root + 24 + (pick === 3 ? chord[0] + 12 : chord[pick]);
            voice(s.hard ? 'square' : 'triangle', hz(note), at, sixteenth * (s.calm ? 2.6 : 1.5), s.hard ? .05 : s.calm ? .2 : .13, lead, { cutoff: 3600, close: 900 });
        }
        if (s.calm ? part % 2 : tune) {
            const line = s.melody[bar % 4], letter = line[beat];
            if (letter !== '-' && letter !== '.') {
                let held = 1; while (beat + held < 16 && line[beat + held] === '-') held++;
                const note = hz(degree(letter.charCodeAt(0) - 97)), length = sixteenth * held * .98 + .05;
                voice('sawtooth', note, at, length, .085, lead, { attack: .015, cutoff: 3200, close: 1100, detune: -6 });
                voice('square', note, at, length, .05, lead, { attack: .02, cutoff: 2600, close: 900, detune: 6 });
                voice('triangle', note * 2, at, length * .6, .03, roomIn);
            }
        }
    }
    function scheduleUntil(until) {
        while (song && nextAt < until) { playStep(song, step++, nextAt); nextAt += 15 / song.bpm; }
    }

    // ---- Effects. `size` runs from 0 to 1 and deepens the sound. ----
    const chime = (notes, gap, length, level, type = 'triangle') => { const t = now(); notes.forEach((n, i) => { voice(type, hz(n), t + i * gap, length, level, effects, { cutoff: 5000, close: 1800 }); voice('sine', hz(n + 12), t + i * gap, length * .7, level * .35, effects); }); };
    const EFFECTS = {
        shoot: () => { const t = now(); voice('square', 880, t, .09, .11, effects, { slide: 260, cutoff: 3000, close: 700 }); hiss(t, .03, .06, effects, 'highpass', 4000); },
        hit: () => { const t = now(); voice('triangle', 420, t, .07, .16, effects, { slide: 190 }); },
        block: () => { const t = now(); voice('sine', 1500, t, .12, .1, effects, { slide: 1100 }); voice('sine', 2230, t, .08, .05, effects); },
        explode: (size = .3) => { const t = now(), l = .22 + size * .75; hiss(t, l, .35 + size * .35, effects, 'lowpass', 2600 - size * 1200, 90, .7); voice('sine', 190 - size * 90, t, l * .8, .4 + size * .3, effects, { slide: 32 }); hiss(t, .05, .2, effects, 'highpass', 2500); },
        hurt: () => { const t = now(); voice('sawtooth', 220, t, .32, .3, effects, { slide: 55, cutoff: 1800, close: 200 }); hiss(t, .2, .35, effects, 'bandpass', 900, 200); },
        dash: () => { const t = now(); hiss(t, .26, .34, effects, 'bandpass', 500, 3800, 1.4, .03); voice('sine', 200, t, .2, .14, effects, { slide: 620 }); },
        nova: () => { const t = now(); voice('sawtooth', 90, t, .5, .25, effects, { slide: 500, cutoff: 2400, close: 300 }); hiss(t, .4, .3, effects, 'lowpass', 3000, 200); },
        pickup: () => chime([76, 81, 88], .055, .16, .16),
        missile: () => { const t = now(); hiss(t, .35, .16, effects, 'bandpass', 700, 2200, 1, .05); },
        laser: () => { const t = now(); voice('sawtooth', 1400, t, .32, .15, effects, { slide: 180, cutoff: 5000, close: 600 }); voice('square', 705, t, .28, .09, effects, { slide: 90, cutoff: 3000 }); },
        zap: () => { const t = now(); for (let i = 0; i < 4; i++) voice('square', 900 + (i * 733) % 1300, t + i * .018, .03, .06, effects, { cutoff: 5000 }); },
        foeShot: () => { const t = now(); voice('sine', 520, t, .16, .18, effects, { slide: 210 }); },
        beam: () => { const t = now(); voice('sawtooth', 75, t, .6, .3, effects, { slide: 60, cutoff: 2600, close: 500, q: 4 }); hiss(t, .55, .2, effects, 'bandpass', 2400, 900); },
        shieldBreak: () => { const t = now(); hiss(t, .25, .25, effects, 'highpass', 3000, 6000); chime([84, 79, 72], .04, .2, .12, 'sine'); },
        shieldUp: () => chime([67, 74], .07, .25, .09, 'sine'),
        warning: () => { const t = now(); for (let i = 0; i < 3; i++) { voice('sawtooth', 311, t + i * .5, .36, .18, effects, { cutoff: 1600 }); voice('sawtooth', 233, t + i * .5 + .18, .3, .18, effects, { cutoff: 1400 }); } },
        clear: () => chime([69, 73, 76, 81], .09, .35, .15),
        choose: () => chime([64, 71, 76, 83], .045, .3, .15),
        mission: () => chime([72, 76, 79, 84, 88], .08, .45, .15),
        click: () => { const t = now(); voice('sine', 700, t, .05, .12, effects, { slide: 900 }); },
        over: () => { const t = now(); [57, 53, 50, 45].forEach((n, i) => voice('sawtooth', hz(n), t + i * .24, .6, .16, effects, { cutoff: 1500, close: 250 })); }
    };
    return {
        effect(name, size) { EFFECTS[name](size); },
        names: Object.keys(EFFECTS),
        play(name, at = now() + .06) { song = name ? SONGS[name] : null; step = 0; nextAt = at; if (song) delay.delayTime.value = 45 / song.bpm; },
        schedule: scheduleUntil,
        /** Skip notes that fell due while the page was asleep. */
        catchUp() { if (song && nextAt < now()) nextAt = now() + .04; },
        levels(musicOn, effectsOn, hushed) {
            const t = now();
            music.gain.setTargetAtTime(musicOn ? hushed ? .36 : .6 : 0, t, .08);
            effects.gain.setTargetAtTime(effectsOn ? 1.7 : 0, t, .02);
            tone.frequency.setTargetAtTime(hushed ? 750 : 16000, t, .12);
        }
    };
}

// Effects that can come many times a second get a shortest gap between two of a kind.
const GAPS = { shoot: .07, hit: .05, block: .08, explode: .06, zap: .09, foeShot: .08, missile: .1, beam: .2, pickup: .05 };
/** The game's sound. It stays silent until the first tap or key press, as browsers require. */
export function makeSound(settings) {
    let context = null, mixer = null, wanted = null, hushed = false;
    const last = {};
    const apply = () => mixer?.levels(settings.music, settings.effects, hushed);
    return {
        unlock() {
            const Context = window.AudioContext || window.webkitAudioContext;
            if (!Context) return;
            if (!context) {
                try { context = new Context({ latencyHint: 'interactive' }); mixer = makeMixer(context); } catch { context = null; return; }
                apply(); if (wanted) mixer.play(wanted);
                setInterval(() => { if (context.state === 'running' && settings.music) { mixer.catchUp(); mixer.schedule(context.currentTime + .25); } }, 60);
            }
            if (context.state !== 'running' && !document.hidden) context.resume().catch(() => {});
        },
        song(name) { if (name === wanted) return; wanted = name; mixer?.play(name); },
        hush(value) { if (value !== hushed) { hushed = value; apply(); } },
        refresh: apply,
        sleep(value) { if (context) (value ? context.suspend() : context.resume()).catch(() => {}); },
        effect(name, size) {
            if (!mixer || !settings.effects || context.state !== 'running') return;
            const t = context.currentTime;
            if (t - (last[name] ?? -9) < (GAPS[name] || .03)) return;
            last[name] = t; mixer.effect(name, size);
        }
    };
}
