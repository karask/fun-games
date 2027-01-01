import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, DISTRICTS } from '../levels.mjs';
import { CHAPTERS, THANKS, STREET_READERS } from '../story.mjs';
import { PEOPLE } from '../people.mjs';
import { medalFor, medalTimes } from '../medals.mjs';
import { SONGS, DISTRICT_SONGS, makeSound } from '../sound.mjs';

test('every level has a reader with something to say, and every district a beginning', () => {
    for (const { id, who } of LEVELS) assert.ok(PEOPLE[who] && THANKS[id], id);
    assert.equal(new Set(LEVELS.filter(l => !l.boss).map(l => l.who)).size, 12, 'nobody twice');
    assert.equal(CHAPTERS.length, DISTRICTS.length);
    for (const who of STREET_READERS) assert.ok(PEOPLE[who]);
});

test('medals: the clock on screen decides, and slower times earn less', () => {
    for (const { make } of LEVELS) {
        const level = make(), t = medalTimes(level);
        assert.ok(t.gold > level.width / 300 && t.gold < t.silver && t.silver < t.bronze);
        assert.deepEqual([t.gold + 0.9, t.gold + 1, t.silver + 1, t.bronze + 1, null].map(s => medalFor(t, s)), ['gold', 'silver', 'bronze', null, null]);
    }
});

test('songs are whole, every district has one, and sound settings are kept', () => {
    for (const name of [...DISTRICT_SONGS, 'title', 'boss', 'dawn']) {
        const s = SONGS[name];
        for (const line of [...s.tune, ...s.drums, s.bass, s.arp]) assert.equal(line.length, 16, `${name}: ${line}`);
        assert.deepEqual([s.chords.length, s.tune.length], [4, 8]);
    }
    const store = new Map(), storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
    makeSound(storage).set('music', false);
    assert.deepEqual(makeSound(storage).settings, { music: false, effects: true });
    store.set('neondog_sound', 'broken');
    assert.deepEqual(makeSound(storage).settings, { music: true, effects: true });
});
