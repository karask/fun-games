import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS, SHIPS, isDone, loadProgress, record, saveProgress, stars, unlocked } from '../progress.mjs';
import { UPGRADES, shipStats } from '../upgrades.mjs';
import { SECTOR_SONGS, SONGS } from '../sound.mjs';

const store = (value = null) => ({ value, getItem() { return this.value; }, setItem(k, v) { this.value = v; } });
test('progress survives a reload, and a broken save starts fresh', () => {
    const s = store(), p = loadProgress(s); record(p, 'kills', 120); p.music = false; saveProgress(p, s);
    const again = loadProgress(s); assert.equal(again.total.kills, 120); assert.equal(again.music, false); assert.equal(stars(again), 1);
    for (const bad of ['{oops', 'null', '[]', '{"total":5,"best":{"score":"x"},"ship":"eclipse"}']) {
        const fresh = loadProgress(store(bad)); assert.equal(stars(fresh), 0); assert.equal(fresh.ship, 'vanguard');
    }
    const blocked = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
    saveProgress(loadProgress(blocked), blocked); saveProgress(loadProgress(null), null);
});
test('a mission is announced once, and stars open ships', () => {
    const p = loadProgress(store());
    assert.equal(record(p, 'kills', 99).missions.length, 0);
    assert.deepEqual(record(p, 'kills').missions.map(m => m.id), ['kills100']); assert.equal(record(p, 'kills').missions.length, 0);
    assert.equal(unlocked(p, SHIPS[1]), false);
    assert.deepEqual(record(p, 'queen').ships.map(s => s.id), ['kestrel']); assert.equal(unlocked(p, SHIPS[1]), true);
});
test('best-in-one-run missions do not add up across runs', () => {
    const p = loadProgress(store()); record(p, 'score', 5000, true); record(p, 'score', 5000, true);
    assert.equal(isDone(p, MISSIONS.find(m => m.id === 'score')), false);
});
test('every ship can be unlocked and starts with real upgrades', () => {
    for (const ship of SHIPS) {
        assert.ok(ship.stars <= MISSIONS.length);
        for (const id of Object.keys(ship.start)) assert.ok(UPGRADES[id]);
        const s = shipStats(ship.start, ship); assert.ok(s.maxHealth >= 60 && s.speed > 200 && s.fireRate > 0);
    }
});
test('every song is complete: four bars of sixteen steps with known notes', () => {
    for (const name of [...SECTOR_SONGS, 'title', 'boss']) {
        const song = SONGS[name]; assert.equal(song.chords.length, 4); assert.equal(song.melody.length, 4); assert.equal(song.arp.length, 8);
        for (const bar of song.melody) assert.match(bar, /^[a-n.-]{16}$/);
    }
});
