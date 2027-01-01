// Music for each world, played note by note with the browser's own sound generator. No audio files.
// A song is sixteen bars: four quiet, four with full drums, eight with the melody on top.
const NOTES = { C: 0, 'C#': 1, D: 2, Eb: 3, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, 'G#': 8, A: 9, Bb: 10, B: 11 };
export const midi = name => { const [, note, octave] = /^([A-G][#b]?)(\d)$/.exec(name); return NOTES[note] + (Number(octave) + 1) * 12; };
const hertz = note => 440 * 2 ** ((note - 69) / 12);
// 'A4/4' is an A for four sixteenths, '-/2' a rest for two.
export const melody = text => {
    let at = 0;
    return text.split(/[\s|]+/).filter(Boolean).flatMap(word => {
        const [name, length] = word.split('/'), start = at;
        at += Number(length);
        return name === '-' ? [] : [{ at: start, length: Number(length), note: midi(name) }];
    });
};
const MINOR = [0, 3, 7], MAJOR = [0, 4, 7];
// Written for a snake: winding basslines and plucked, hand-drum grooves.
const SONGS = {
    jungle: { bpm: 104, chords: [['A2', MINOR], ['C3', MAJOR], ['G2', MAJOR], ['D3', MINOR]], arp: [0, null, 2, 3, null, 2, 4, null, 3, null, 2, 0, null, 3, null, 2], arpWave: 'triangle', arpCut: 3200, arpUp: 24, bell: true,
        bass: 'x..x..x...x.x.o.', kick: 'x.....x...x.....', snare: '....x..x....x.x.', hat: 'x.xxx.xxx.xxx.xx', lead: melody('A4/3 C5/3 D5/2 E5/4 D5/2 C5/2 | G4/3 C5/3 E5/2 G5/6 -/2 | D5/3 B4/3 G4/2 B4/4 D5/4 | F5/2 E5/2 D5/2 C5/2 A4/6 -/2'), leadWave: 'triangle' },
    reef: { bpm: 80, chords: [['F2', MAJOR], ['D3', MINOR], ['Bb2', MAJOR], ['C3', MAJOR]], arp: [0, null, 3, null, 2, null, 4, null, 3, null, 2, null, 1, null, 2, null], arpWave: 'sine', arpCut: 4000, arpUp: 24, bell: true,
        bass: 'x.....x.....x...', kick: 'x.......x.......', snare: '........x.....x.', hat: '..x...x...x...x.', lead: melody('A4/6 C5/6 F5/4 | E5/4 D5/4 A4/8 | D5/6 F5/6 Bb5/4 | A5/4 G5/4 E5/8'), leadWave: 'sine' },
    forge: { bpm: 122, chords: [['D2', MINOR], ['D2', MINOR], ['Bb1', MAJOR], ['C2', MAJOR]], arp: [0, 0, null, 3, 0, null, 2, null, 0, 0, null, 3, 4, null, 3, 2], arpWave: 'sawtooth', arpCut: 1400, arpUp: 24,
        bass: 'x.xxx.xxx.xxx.xo', kick: 'x...x...x...x.x.', snare: '....x.......x.x.', hat: '..x...x...x...x.', lead: melody('D5/3 D5/3 F5/2 E5/2 D5/2 A4/4 | D5/3 D5/3 G5/2 F5/4 E5/4 | F5/3 F5/3 D5/2 Bb4/4 D5/4 | E5/4 G5/4 C#5/8'), leadWave: 'square' },
    ice: { bpm: 96, chords: [['B2', MINOR], ['G2', MAJOR], ['D3', MAJOR], ['A2', MAJOR]], arp: [4, null, 3, null, null, 2, null, 3, null, null, 1, null, 2, null, null, 3], arpWave: 'triangle', arpCut: 7000, arpUp: 24, bell: true,
        bass: 'x....x....x.....', kick: 'x.....x...x.....', snare: '....x.......x...', hat: 'x.x.x.xxx.x.x.xx', lead: melody('F#5/4 B5/4 A5/4 F#5/4 | G5/6 F#5/2 D5/8 | A5/4 F#5/4 D5/4 E5/4 | C#5/6 E5/6 A4/4'), leadWave: 'triangle' },
    void: { bpm: 110, chords: [['E2', MINOR], ['F2', MAJOR], ['E2', MINOR], ['G2', MAJOR]], arp: [0, null, 3, 2, null, 4, null, 3, 0, null, 3, 2, 4, null, 2, null], arpWave: 'sawtooth', arpCut: 1700, arpUp: 36,
        bass: 'x.x..x.xx.x..x.o', kick: 'x..x..x...x..x..', snare: '....x.......x...', hat: 'x.x.x.x.x.x.xxxx', lead: melody('B4/4 E5/6 D5/2 B4/4 | C5/6 A4/6 F5/4 | E5/4 G5/4 F#5/4 E5/4 | D5/6 B4/6 G4/4'), leadWave: 'sawtooth' },
};
export const WORLDS_WITH_SONGS = Object.keys(SONGS);
export const BARS = 16;
// Every sound of one sixteenth note, so a song can be checked without playing it.
export function notesAt(world, boss, step) {
    const song = SONGS[world], bar = Math.floor(step / 16) % BARS, s = step % 16, part = boss ? 2 : Math.floor(bar / 4), out = [];
    const [rootName, shape] = song.chords[bar % 4], root = midi(rootName), tones = [...shape, 12, 12 + shape[1]];
    if (s === 0) for (const tone of shape) out.push({ kind: 'pad', note: root + 24 + tone - (root + tone > 53 ? 12 : 0), length: 16 });
    const bass = (boss ? 'xxoxxxoxxxoxxxox' : song.bass)[s];
    if (bass !== '.') out.push({ kind: 'bass', note: root + (bass === 'o' ? 12 : 0) + (root < 36 ? 12 : 0), length: 1 });
    const arp = song.arp[s];
    if (arp !== null) out.push({ kind: 'arp', note: root + song.arpUp + tones[arp], length: 1 });
    if (part > 0 || bar === 3 && s > 11) {
        if ((boss ? 'x...x...x...x.x.' : song.kick)[s] === 'x') out.push({ kind: 'kick' });
        if (song.snare[s] === 'x' || bar % 4 === 3 && s === 14) out.push({ kind: 'snare' });
        if ((boss ? 'x.xxx.xxx.xxx.xx' : song.hat)[s] === 'x') out.push({ kind: 'hat' });
    } else if (song.kick[s] === 'x' && s === 0) out.push({ kind: 'kick' });
    if (part >= 2) for (const n of song.lead) if (n.at === bar % 4 * 16 + s) out.push({ kind: 'lead', note: n.note + (bar >= 12 && !boss ? 12 : 0) * (n.note < 74), length: n.length });
    return out;
}
export const tempo = (world, boss) => SONGS[world].bpm * (boss ? 1.14 : 1);

export function createMusic(context, output) {
    let bus = null, timer = null, now = '', world = 'jungle', boss = false, step = 0, at = 0, noise, echo;
    function prepare() {
        bus = context.createGain(); bus.gain.value = .5; bus.connect(output);
        noise = context.createBuffer(1, context.sampleRate * .4, context.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        echo = context.createDelay(1); echo.delayTime.value = .32;
        const back = context.createGain(), wet = context.createGain(); back.gain.value = .34; wet.gain.value = .4;
        echo.connect(back); back.connect(echo); echo.connect(wet); wet.connect(bus);
    }
    function voice(source, when, length, volume, { attack = .005, cut = 0, type = 'lowpass', sweep = 0, wet = false } = {}) {
        const gain = context.createGain();
        gain.gain.setValueAtTime(.0001, when);
        gain.gain.exponentialRampToValueAtTime(volume, when + attack);
        gain.gain.setValueAtTime(volume, when + Math.max(attack, length * .5));
        gain.gain.exponentialRampToValueAtTime(.0001, when + length);
        let end = source, filter;
        if (cut) { filter = context.createBiquadFilter(); filter.type = type; filter.frequency.setValueAtTime(cut, when); if (sweep) filter.frequency.exponentialRampToValueAtTime(sweep, when + length); source.connect(filter); end = filter; }
        end.connect(gain); gain.connect(bus); if (wet) gain.connect(echo);
        source.onended = () => { source.disconnect(); filter?.disconnect(); gain.disconnect(); };
        source.start(when); source.stop(when + length + .02);
    }
    const tone = (note, wave, detune = 0) => { const o = context.createOscillator(); o.type = wave; o.frequency.value = hertz(note); o.detune.value = detune; return o; };
    const hiss = () => { const s = context.createBufferSource(); s.buffer = noise; return s; };
    function sound(n, when, sixteenth) {
        const song = SONGS[world], length = (n.length || 1) * sixteenth;
        if (n.kind === 'pad') for (const detune of [-7, 7]) voice(tone(n.note, 'sawtooth', detune), when, length * 1.05, .032, { attack: .25, cut: 500, sweep: boss ? 1500 : 900 });
        if (n.kind === 'bass') voice(tone(n.note, 'sawtooth'), when, length * 1.5, .2, { cut: boss ? 1100 : 700, sweep: 160 });
        if (n.kind === 'arp') {
            voice(tone(n.note, song.arpWave), when, length * (song.bell ? 5 : 1.6), song.arpWave === 'triangle' ? .075 : song.bell ? .06 : .04, { cut: song.arpCut * (boss ? 1.4 : 1), wet: true });
            if (song.bell) voice(tone(n.note + 19, 'sine'), when, length * 2, .018, { wet: true });
        }
        if (n.kind === 'lead') for (const detune of [-5, 5]) voice(tone(n.note, song.leadWave, detune), when, length * .96, song.leadWave === 'sine' || song.leadWave === 'triangle' ? .085 : .04, { attack: .02, cut: 2600, sweep: 1400, wet: true });
        if (n.kind === 'kick') { const o = context.createOscillator(); o.frequency.setValueAtTime(150, when); o.frequency.exponentialRampToValueAtTime(42, when + .11); voice(o, when, .2, .42, { attack: .002 }); }
        if (n.kind === 'snare') { voice(hiss(), when, .16, .13, { attack: .002, cut: 1500, type: 'highpass' }); voice(tone(55, 'triangle'), when, .09, .12, { attack: .002 }); }
        if (n.kind === 'hat') voice(hiss(), when, .045, .045, { attack: .002, cut: 7500, type: 'highpass' });
    }
    // Notes are handed over a little ahead of time, so a busy frame never makes the beat stumble.
    function pump(until = context.currentTime + .28) {
        const sixteenth = 15 / tempo(world, boss);
        if (at < context.currentTime) at = context.currentTime + .03;
        while (at < until) { for (const n of notesAt(world, boss, step)) sound(n, at, sixteenth); step = (step + 1) % (BARS * 16); at += sixteenth; }
    }
    return {
        get playing() { return timer !== null; },
        play(nextWorld, nextBoss = false) {
            if (!bus) prepare();
            const key = nextWorld + nextBoss;
            if (key !== now) { now = key; world = nextWorld; boss = nextBoss; step = 0; echo.delayTime.value = 45 / tempo(world, boss); }
            if (timer !== null) return;
            timer = setInterval(pump, 70); pump();
        },
        stop() { clearInterval(timer); timer = null; },
        // For listening tests: writes the song straight into an offline recording.
        render(nextWorld, nextBoss, seconds) { prepare(); world = nextWorld; boss = nextBoss; echo.delayTime.value = 45 / tempo(world, boss); pump(seconds); },
    };
}
