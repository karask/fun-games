import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMusic, notesAt, melody, BARS } from './music.mjs';
import { FOES } from './foes.mjs';

test('every world has a full song, and long rallies fill out its quiet start', () => {
    for (const world of new Set(FOES.map(foe => foe.world))) for (const boss of [false, true]) {
        const kinds = new Set(); let lead = 0;
        for (let step = 0; step < BARS * 16; step++) for (const note of notesAt(world, boss, step)) {
            kinds.add(note.kind);
            if (note.note !== undefined) assert.ok(note.note >= 28 && note.note <= 103, `${world} ${note.kind} ${note.note}`);
            if (note.kind === 'lead') lead++;
        }
        assert.equal(kinds.size, 7, world); assert.ok(lead >= 16);
        const count = level => Array.from({ length: 64 }, (_, step) => notesAt(world, false, step, level).length).reduce((a, b) => a + b);
        assert.ok(count(0) < count(1) && count(1) < count(2));
    }
    for (const bar of ['A4/4 -/2 | C5/2']) assert.deepEqual(melody(bar), [{ at: 0, length: 4, note: 69 }, { at: 6, length: 2, note: 72 }]);
});

test('music hands its notes over in time, frees them and stops', () => {
    let started = 0, freed = 0; const sources = [];
    const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
    const node = () => ({ gain: param(), frequency: param(), detune: param(), delayTime: param(), connect() {}, disconnect() { freed++; }, start(at) { assert.ok(at >= context.currentTime); started++; }, stop() {} });
    const source = () => { const made = node(); sources.push(made); return made; };
    const context = { currentTime: 5, sampleRate: 100, createGain: node, createBiquadFilter: node, createDelay: node, createOscillator: source, createBufferSource: source, createBuffer: () => ({ getChannelData: () => new Float32Array(40) }) };
    const music = createMusic(context, {});
    music.play('skyline'); assert.ok(music.playing && started > 0 && started < 40);
    const before = started; music.play('skyline'); assert.equal(started, before);
    sources.forEach(one => one.onended()); assert.ok(freed >= started * 2);
    music.stop(); assert.equal(music.playing, false);
});
