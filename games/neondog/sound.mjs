// All music and effects are made here while the game runs: no audio files and
// no services. Browsers stay silent until the first tap or key press.
const hz = note => 440 * 2 ** ((note - 69) / 12);
const MINOR = [0, 2, 3, 5, 7, 8, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10], PHRYGIAN = [0, 1, 3, 5, 7, 8, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11];

// A song is four bars of chords (semitones above the root) under a tune of
// eight bars. Patterns have sixteen steps: in the tune a letter is a step of
// the scale (a = root), '-' holds and '.' rests; in the bass a digit is an
// octave; in the drums k, s, h and o are kick, snare, hat and open hat.
export const SONGS = {
    title: { bpm: 76, root: 45, scale: MINOR, chords: [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 9]], calm: true, bass: '0---------------', drums: ['................', '................'], arp: '0.2.3.2.1.2.3.2.',
        tune: ['e-------g-e-----', 'd-----c-e-------', 'g-------h-g-----', 'd---------------', 'e-------g-h-----', 'j-----h-g-------', 'e---g---e---c---', 'b---------------'] },
    street: { bpm: 102, root: 45, scale: MINOR, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], bass: '0.0.1.0.0.0.1.00', drums: ['k..hk.h.k..hk.h.', '....s.......s..h'], arp: '0.1.2.1.3.1.2.1.',
        tune: ['e---..g-h---g-e-', 'c---..e-g-------', 'g---..h-j---h-g-', 'f---e---d-------', 'e---..g-h---j-l-', 'j---h---g-------', 'h---g-e-g---e-d-', 'e---------......'] },
    roof: { bpm: 114, root: 42, scale: DORIAN, chords: [[0, 3, 7], [5, 9, 12], [3, 7, 10], [-2, 2, 5]], bass: '0..0..1.0..0..1.', drums: ['k.h.h.k.k.h.h.h.', '....s..h....s.o.'], arp: '0.2.1.3.2.3.1.2.',
        tune: ['a-c-e---h---g---', 'f-----e-f-------', 'e-g-h---j---h---', 'i-----h-g-------', 'a-c-e---h---j---', 'k-----j-h-------', 'j-h-g-e-g-e-c-d-', 'e-----------....'] },
    sewer: { bpm: 90, root: 40, scale: PHRYGIAN, chords: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-2, 1, 5]], bass: '0.....0.0..1....', drums: ['k.....h.....k.h.', '........s....h.h'], arp: '0...2...1...3...', echo: 0.5,
        tune: ['e-----d-e-------', 'f-------e-d-----', 'h-----g-e-------', 'd---b---a-------', 'e-----g-h-------', 'i-------h-f-----', 'e---d---b---d---', 'a-----------....'] },
    factory: { bpm: 122, root: 38, scale: MINOR, chords: [[0, 3, 7], [0, 3, 8], [-4, 0, 3], [-2, 2, 5]], bass: '0.00.0010.00.010', drums: ['k.h.k.h.k.h.k.hh', '..m.s..m..m.s.m.'], arp: '0.0.3.0.2.0.3.2.',
        tune: ['a-a-..c-a---e-d-', 'a-a-..c-f---e---', 'c-c-..e-c---h-g-', 'd---f---e---d---', 'h-h-..g-h---j-h-', 'h-h-..g-f---e---', 'e-f-g-e-c---e---', 'd---b---a-------'] },
    boss: { bpm: 142, root: 40, scale: PHRYGIAN, chords: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-2, 1, 5]], bass: '0010001000100110', drums: ['k.h.k.h.k.hkk.h.', '....s..m....s.ss'], arp: '0.3.1.3.2.3.1.3.', hard: true,
        tune: ['a---b-a-....h---', 'f---e-d-b-------', 'a---b-a-....h---', 'i---h-f-e-------', 'h-h-i-h-....e---', 'f-f-h-f-....d---', 'e-d-b-a-b-d-e-f-', 'h-------a---....'] },
    dawn: { bpm: 84, root: 48, scale: MAJOR, chords: [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [-5, -1, 2, 5]], calm: true, bass: '0-------0-------', drums: ['................', '................'], arp: '0.1.2.3.2.3.2.1.',
        tune: ['e-------g---h---', 'j-------h-g-----', 'h-------e---f---', 'g---------------', 'e-------g---h---', 'l-------j-h-----', 'h---j---g---i---', 'h---------------'] }
};
export const DISTRICT_SONGS = ['street', 'roof', 'sewer', 'factory'];

/** `context` is an AudioContext, or an OfflineAudioContext in checks. */
export function makeMixer(context) {
    const now = () => context.currentTime;
    const gain = (value, to) => { const g = context.createGain(); g.gain.value = value; if (to) g.connect(to); return g; };
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -12; limiter.ratio.value = 8; limiter.attack.value = 0.003; limiter.release.value = 0.2;
    limiter.connect(gain(0.68, context.destination));
    const music = gain(0.55, limiter), effects = gain(2.1, limiter);
    const tone = context.createBiquadFilter();
    tone.type = 'lowpass'; tone.frequency.value = 16000; tone.connect(music);
    const drums = gain(1, tone), pump = gain(1.3, tone), lead = gain(1.5, tone);
    const delay = context.createDelay(1), feedback = gain(0.36), wet = gain(0.32, tone);
    lead.connect(delay); delay.connect(feedback); feedback.connect(delay); delay.connect(wet);

    const noise = context.createBuffer(1, context.sampleRate, context.sampleRate), data = noise.getChannelData(0);
    for (let i = 0, seed = 7; i < data.length; i++) { seed = seed * 16807 % 2147483647; data[i] = seed / 1073741823.5 - 1; }
    const hall = context.createBuffer(2, context.sampleRate * 1.6, context.sampleRate);
    for (let c = 0; c < 2; c++) { const d = hall.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = data[(i * (c + 1) + c * 977) % data.length] * (1 - i / d.length) ** 3; }
    const room = context.createConvolver();
    room.buffer = hall;
    const roomIn = gain(0.35, room), echoes = gain(0.3, room); // the second carries effects
    room.connect(gain(0.5, limiter));

    const envelope = (at, level, attack, length, to) => {
        const g = context.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(level, at + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(attack + 0.01, length));
        g.connect(to);
        return g;
    };
    function voice(type, note, at, length, level, to, { attack = 0.005, cutoff, close, detune = 0, slide, q = 1, bend } = {}) {
        const o = context.createOscillator();
        o.type = type; o.detune.value = detune;
        o.frequency.setValueAtTime(note, at);
        if (bend) o.frequency.exponentialRampToValueAtTime(bend, at + length * 0.25);
        if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + length);
        let out = envelope(at, level, attack, length, to);
        if (cutoff) {
            const f = context.createBiquadFilter();
            f.type = 'lowpass'; f.Q.value = q;
            f.frequency.setValueAtTime(cutoff, at); f.frequency.exponentialRampToValueAtTime(close || cutoff, at + length);
            f.connect(out); out = f;
        }
        o.connect(out); o.start(at); o.stop(at + length + 0.03);
    }
    function hiss(at, length, level, to, type, from, until = from, q = 0.8, attack = 0.002) {
        const s = context.createBufferSource(), f = context.createBiquadFilter();
        s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q;
        f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(until, at + length);
        s.connect(f); f.connect(envelope(at, level, attack, length, to)); s.start(at, (at * 7.3) % 0.9); s.stop(at + length + 0.03);
    }

    // ── Music: notes are written a little ahead, a sixteenth at a time ──
    let song = null, step = 0, nextAt = 0;
    const DRUM = {
        k(at) { voice('sine', 150, at, 0.26, 0.6, drums, { slide: 42, attack: 0.002 }); pump.gain.setValueAtTime(0.5, at); pump.gain.linearRampToValueAtTime(1.3, at + 0.2); },
        s(at) { hiss(at, 0.18, 0.36, drums, 'bandpass', 1900, 1300, 0.6); voice('triangle', 210, at, 0.1, 0.28, drums, { slide: 130 }); hiss(at, 0.12, 0.1, roomIn, 'bandpass', 2000); },
        h(at) { hiss(at, 0.035, 0.1, drums, 'highpass', 8200); },
        o(at) { hiss(at, 0.16, 0.12, drums, 'highpass', 7400); },
        m(at) { voice('square', 540, at, 0.09, 0.05, drums, { slide: 500 }); voice('square', 815, at, 0.07, 0.04, drums); hiss(at, 0.04, 0.1, drums, 'bandpass', 3200); } // struck metal
    };
    function playStep(s, n, at) {
        const sixteenth = 15 / s.bpm, bar = Math.floor(n / 16), beat = n % 16, chord = s.chords[bar % 4];
        // Sixteen-bar loops: build up, tune, breath, tune with everything.
        const part = Math.floor(bar / 4) % 8, tune = s.calm ? part % 4 !== 0 : part === 2 || part === 3 || part === 6 || part === 7, rest = !s.hard && !s.calm && part === 4;
        if (!rest) DRUM[s.drums[0][beat]]?.(at);
        if (!rest && (s.hard || part > 0)) DRUM[s.drums[1][beat]]?.(at);
        if (rest && beat % 8 === 4) DRUM.h(at);
        const low = s.bass[beat];
        if (low >= '0') {
            const note = s.root - 12 + chord[0] + 12 * low, length = s.calm ? sixteenth * 15 : sixteenth * 1.5;
            if (!s.calm) voice('sawtooth', hz(note), at, length, 0.3, pump, { cutoff: s.hard ? 1500 : 800 + part * 50, close: 180, q: 5 });
            voice('sine', hz(note), at, length, s.calm ? 0.3 : 0.24, pump, { attack: s.calm ? 0.05 : 0.005 });
        }
        if (beat === 0) for (const [i, c] of chord.entries()) for (const d of [-7, 7])
            voice('sawtooth', hz(s.root + 12 + c), at, sixteenth * 16.5, s.calm ? 0.07 : 0.045, i ? pump : roomIn, { attack: s.calm ? 0.6 : 0.15, cutoff: s.calm ? 900 : 1200, close: 600, detune: d });
        const pick = s.arp[beat];
        if (pick >= '0' && (part !== 1 || beat % 4 === 0)) {
            const note = s.root + 24 + (Number(pick) < chord.length ? chord[pick] : chord[0] + 12);
            voice(s.hard ? 'square' : 'triangle', hz(note), at, sixteenth * (s.calm ? 3 : 1.8), s.hard ? 0.04 : s.calm ? 0.16 : 0.11, lead, { cutoff: 3600, close: 900 });
        }
        const letter = tune ? s.tune[bar % 8][beat] : '.';
        if (letter !== '-' && letter !== '.') {
            let held = 1;
            while (beat + held < 16 && s.tune[bar % 8][beat + held] === '-') held++;
            const d = letter.charCodeAt(0) - 97, note = hz(s.root + 24 + s.scale[d % 7] + Math.floor(d / 7) * 12), length = sixteenth * held * 0.98 + 0.06;
            voice('sawtooth', note, at, length, 0.07, lead, { attack: 0.018, cutoff: 3000, close: 1100, detune: -6 });
            voice('square', note, at, length, 0.045, lead, { attack: 0.02, cutoff: 2400, close: 900, detune: 6 });
            voice('sine', note, at, length, 0.06, roomIn, { attack: 0.03 });
        }
    }

    // ── Effects ─────────────────────────────────────────────────────
    const chime = (notes, gap, length, level, type = 'triangle') => { const t = now(); notes.forEach((n, i) => { voice(type, hz(n), t + i * gap, length, level, effects, { cutoff: 5000, close: 1800 }); voice('sine', hz(n + 12), t + i * gap, length * 0.7, level * 0.35, effects); }); };
    // A bark: a throat (a low buzz that jumps up and falls) through a mouth
    // (two bands that open and close), with a puff of breath in front.
    function woof(t, pitch, length, level, to = effects) {
        for (const [band, q, part] of [[620, 3, 1], [1250, 4, 0.7], [2600, 5, 0.25]]) {
            const f = context.createBiquadFilter(), o = context.createOscillator(), e = envelope(t, level * part, 0.012, length, to);
            f.type = 'bandpass'; f.Q.value = q;
            f.frequency.setValueAtTime(band * 0.7, t); f.frequency.linearRampToValueAtTime(band * 1.15, t + length * 0.3); f.frequency.linearRampToValueAtTime(band * 0.6, t + length);
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(pitch * 0.75, t); o.frequency.exponentialRampToValueAtTime(pitch * 1.35, t + length * 0.25); o.frequency.exponentialRampToValueAtTime(pitch * 0.5, t + length);
            o.connect(f); f.connect(e); o.start(t); o.stop(t + length + 0.03);
        }
        voice('sine', pitch * 0.8, t, length, level * 0.5, to, { bend: pitch * 1.3, slide: pitch * 0.5 });
        hiss(t, length * 0.6, level * 0.35, to, 'bandpass', 1500, 700, 1.2);
    }
    const metal = (t, level, notes, length = 0.3) => notes.forEach((f, i) => voice(i ? 'sine' : 'triangle', f, t, length / (1 + i * 0.5), level / (1 + i * 0.6), effects));
    const EFFECTS = {
        bark() { woof(now(), 330, 0.17, 1.2); },
        strong() { const t = now(); woof(t, 210, 0.34, 1.3); woof(t, 210, 0.34, 0.8, echoes); voice('sine', 120, t, 0.45, 0.5, effects, { slide: 38 }); hiss(t, 0.35, 0.22, effects, 'lowpass', 1800, 200); },
        charged() { chime([76, 83], 0.05, 0.16, 0.1, 'sine'); },
        jump() { voice('triangle', 260, now(), 0.13, 0.16, effects, { slide: 520 }); },
        land() { const t = now(); voice('sine', 130, t, 0.08, 0.2, effects, { slide: 60 }); hiss(t, 0.05, 0.08, effects, 'lowpass', 900); },
        kick() { const t = now(); hiss(t, 0.07, 0.25, effects, 'bandpass', 1200, 500); voice('triangle', 300, t, 0.14, 0.18, effects, { slide: 620 }); },
        dash() { const t = now(); hiss(t, 0.24, 0.35, effects, 'bandpass', 500, 3600, 1.4, 0.02); voice('sine', 190, t, 0.18, 0.15, effects, { slide: 560 }); },
        bounce() { const t = now(); voice('sine', 180, t, 0.3, 0.3, effects, { bend: 640, slide: 300 }); voice('triangle', 360, t, 0.16, 0.1, effects, { slide: 720 }); },
        hurt() { const t = now(); woof(t, 620, 0.16, 0.55); woof(t + 0.15, 520, 0.22, 0.45); voice('sawtooth', 200, t, 0.25, 0.18, effects, { slide: 60, cutoff: 1500, close: 200 }); }, // a yelp
        news() { chime([69, 73, 76, 81], 0.07, 0.35, 0.18); hiss(now(), 0.12, 0.14, effects, 'highpass', 3000, 5000); },
        bone() { chime([81, 88, 93], 0.06, 0.22, 0.17); },
        hydrant() { const t = now(); hiss(t, 0.7, 0.2, effects, 'bandpass', 1800, 4200, 0.7, 0.05); chime([64, 71, 76], 0.1, 0.4, 0.14); },
        stun() { const t = now(); for (let i = 0; i < 4; i++) voice('square', 900 + (i * 733) % 1100, t + i * 0.025, 0.04, 0.08, effects, { cutoff: 4000 }); voice('triangle', 500, t, 0.25, 0.14, effects, { slide: 120 }); },
        smash() { const t = now(); hiss(t, 0.35, 0.45, effects, 'lowpass', 2600, 150); voice('sine', 150, t, 0.25, 0.4, effects, { slide: 40 }); metal(t, 0.1, [700, 1130, 1810]); },
        break() { const t = now(); for (let i = 0; i < 4; i++) { hiss(t + i * 0.035, 0.07, 0.35, effects, 'bandpass', 900 - i * 120, 400, 1.5); voice('triangle', 240 - i * 30, t + i * 0.035, 0.07, 0.16, effects, { slide: 90 }); } },
        crack() { const t = now(); hiss(t, 0.1, 0.3, effects, 'bandpass', 1600, 600, 1.5); voice('triangle', 200, t, 0.1, 0.15, effects, { slide: 80 }); },
        clang() { metal(now(), 0.24, [620, 1010, 1640, 2310], 0.45); },
        reflect() { const t = now(); voice('sine', 700, t, 0.22, 0.2, effects, { slide: 1700 }); metal(t, 0.08, [1400, 2100], 0.2); },
        bolt() { const t = now(); voice('square', 980, t, 0.16, 0.12, effects, { slide: 220, cutoff: 3600, close: 600 }); hiss(t, 0.05, 0.1, effects, 'highpass', 3500); },
        throw() { const t = now(); hiss(t, 0.2, 0.22, effects, 'bandpass', 500, 1400, 1, 0.04); voice('sine', 160, t, 0.2, 0.2, effects, { slide: 300 }); },
        wave() { const t = now(); hiss(t, 0.5, 0.2, effects, 'lowpass', 700, 250, 1, 0.04); },
        splash() { hiss(now(), 0.14, 0.16, effects, 'bandpass', 1400, 500, 1); },
        leap() { const t = now(); hiss(t, 0.55, 0.45, effects, 'bandpass', 500, 1700, 0.7, 0.05); voice('sawtooth', 90, t, 0.5, 0.25, effects, { bend: 150, slide: 60, cutoff: 900 }); },
        slam() { const t = now(); voice('sine', 110, t, 0.5, 0.6, effects, { slide: 28 }); hiss(t, 0.35, 0.4, effects, 'lowpass', 1400, 90); metal(t, 0.07, [310, 505], 0.5); },
        wake() { const t = now(); for (let i = 0; i < 2; i++) { voice('sawtooth', 196, t + i * 0.5, 0.42, 0.16, effects, { cutoff: 1500 }); voice('sawtooth', 185, t + i * 0.5, 0.42, 0.16, effects, { cutoff: 1500 }); } voice('sawtooth', 62, t, 1.2, 0.3, effects, { cutoff: 700, close: 200, q: 4, attack: 0.1 }); },
        bosshit() { const t = now(); hiss(t, 0.25, 0.4, effects, 'lowpass', 3000, 200); voice('square', 300, t, 0.25, 0.16, effects, { slide: 70, cutoff: 2400 }); metal(t, 0.14, [480, 790, 1290], 0.35); },
        boom() { const t = now(); hiss(t, 0.45, 0.45, effects, 'lowpass', 2000, 90); voice('sine', 130, t, 0.35, 0.4, effects, { slide: 34 }); },
        bigboom() { const t = now(); hiss(t, 1.3, 0.6, effects, 'lowpass', 2600, 60); voice('sine', 120, t, 1, 0.6, effects, { slide: 24 }); hiss(t, 0.8, 0.2, echoes, 'bandpass', 900, 200); },
        laser() { voice('sawtooth', 110, now(), 0.35, 0.07, effects, { cutoff: 1800, close: 700 }); },
        press() { const t = now(); voice('sine', 100, t, 0.28, 0.35, effects, { slide: 36 }); metal(t, 0.06, [260, 415], 0.3); },
        talk() { const t = now(); for (let i = 0; i < 3; i++) voice('triangle', 190 + (i * 53) % 90, t + i * 0.075, 0.06, 0.13, effects, { cutoff: 1400 }); },
        click() { voice('sine', 620, now(), 0.06, 0.12, effects, { slide: 860 }); },
        win() { chime([69, 73, 76, 81, 85, 88], 0.1, 0.5, 0.15); },
        medal() { chime([88, 93, 97], 0.08, 0.6, 0.12, 'sine'); },
        over() { const t = now(); [57, 53, 50, 45].forEach((n, i) => voice('sawtooth', hz(n), t + i * 0.22, 0.55, 0.14, effects, { cutoff: 1400, close: 250 })); }
    };
    return {
        effect(name) { EFFECTS[name]?.(); },
        names: Object.keys(EFFECTS),
        play(name, at = now() + 0.08) {
            song = name ? SONGS[name] : null; step = 0; nextAt = at;
            if (song) { delay.delayTime.value = 45 / song.bpm; feedback.gain.value = song.echo ?? 0.34; }
        },
        schedule(until) { while (song && nextAt < until) { playStep(song, step++, nextAt); nextAt += 15 / song.bpm; } },
        // Skips notes that fell due while the page was asleep.
        catchUp() { if (song && nextAt < now()) nextAt = now() + 0.04; },
        levels(musicOn, effectsOn, hushed) {
            const t = now();
            music.gain.setTargetAtTime(musicOn ? hushed ? 0.34 : 0.55 : 0, t, 0.08);
            effects.gain.setTargetAtTime(effectsOn ? 2.1 : 0, t, 0.02);
            tone.frequency.setTargetAtTime(hushed ? 750 : 16000, t, 0.12);
        }
    };
}

// The shortest time between two of a kind.
const GAPS = { splash: 0.08, break: 0.15, clang: 0.1, laser: 0.2, press: 0.2, land: 0.1, boom: 0.08 };
const KEY = 'neondog_sound';

export function makeSound(storage) {
    const settings = { music: true, effects: true };
    try { const saved = JSON.parse(storage?.getItem(KEY) ?? '{}'); for (const k of ['music', 'effects']) if (saved?.[k] === false) settings[k] = false; } catch { /* both on */ }
    let context = null, mixer = null, wanted = null, hushed = false;
    const last = {};
    const apply = () => mixer?.levels(settings.music, settings.effects, hushed);
    return {
        settings,
        unlock() {
            const Context = window.AudioContext || window.webkitAudioContext;
            if (!Context) return;
            if (!context) {
                try { context = new Context({ latencyHint: 'interactive' }); mixer = makeMixer(context); } catch { context = null; return; }
                apply();
                if (wanted) mixer.play(wanted);
                setInterval(() => { if (context.state === 'running' && settings.music) { mixer.catchUp(); mixer.schedule(context.currentTime + 0.25); } }, 60);
            }
            if (context.state !== 'running' && !document.hidden) context.resume().catch(() => {});
        },
        song(name) { if (name === wanted) return; wanted = name; mixer?.play(name); },
        hush(value) { if (value !== hushed) { hushed = value; apply(); } },
        set(key, on) {
            settings[key] = on;
            apply();
            try { storage?.setItem(KEY, JSON.stringify(settings)); } catch { /* not kept */ }
        },
        sleep(value) { if (context) (value ? context.suspend() : context.resume()).catch(() => {}); },
        effect(name) {
            if (!mixer || !settings.effects || context.state !== 'running') return;
            const t = context.currentTime;
            if (t - (last[name] ?? -9) < (GAPS[name] ?? 0.04)) return;
            last[name] = t;
            mixer.effect(name);
        }
    };
}
