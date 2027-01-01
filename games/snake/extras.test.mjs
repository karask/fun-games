import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, stepGame, retry, comboLeft, COMBO_STEPS } from './engine.js';
import { LEVELS } from './levels.js';
import { createProgress, starsOf } from './progress.js';
import { autoplay } from './autoplay.mjs';
import { turnBoard } from './layout.js';
import { PLAYER_SKINS, SKINS } from './snake-art.js';
import { OPPONENTS, RACE, createRecord } from './versus.js';
import { WORLDS_WITH_SONGS, notesAt, BARS } from './music.js';

const apple = (game, type = 'normal') => { const { x, y } = game.players[0].segments[0]; game.foods = [{ x: x + 1, y, type, expiresAt: null }]; };
const memory = (text = null) => ({ text, getItem() { return this.text; }, setItem(_, value) { this.text = value; } });

test('quick bites build a combo that multiplies endless points, and a slow one starts over', () => {
    const game = createGame({ random: () => 0 }), points = [];
    for (let i = 0; i < 6; i++) { apple(game); points.push(stepGame(game)[0].points); }
    assert.deepEqual(points, [10, 10, 20, 20, 20, 30]);
    const [player] = game.players; assert.equal(player.combo, 6);
    player.comboAt = game.steps - COMBO_STEPS - 1; assert.equal(comboLeft(game, player), 0);
    apple(game); assert.equal(stepGame(game)[0].points, 10); assert.deepEqual([player.combo, player.bestCombo], [1, 6]);
});

test('a mushroom neither extends nor breaks a combo; a lost heart ends it but keeps the best', () => {
    const game = createGame({ level: { id: 'x', apples: 9, step: 100, start: [5, 5], exit: [20, 15] } }), [player] = game.players;
    apple(game); stepGame(game); apple(game); stepGame(game); apple(game, 'shrink'); stepGame(game);
    assert.equal(player.combo, 2);
    game.over = true; retry(game); assert.deepEqual([player.combo, player.bestCombo], [0, 2]);
});

test('the three stars can come from different tries, and older saves keep theirs', () => {
    const progress = createProgress(memory('{"first-bite":{"hearts":3,"ms":5000}}'), LEVELS), [level] = LEVELS, stars = () => starsOf(progress.result('first-bite'), level);
    assert.deepEqual(stars(), [true, true, false]); assert.equal(progress.stars, 2);
    progress.finish('first-bite', 1, 9000, level.combo); assert.deepEqual(stars(), [true, true, true]);
    assert.deepEqual([progress.stars, progress.reached(3), progress.reached(4)], [3, true, false]);
});

test('the automatic player reaches every level\'s combo', () => {
    for (const level of LEVELS) {
        let best = 0;
        for (let seed = 1; seed < 40 && best < level.combo; seed++) autoplay(level, seed * 997, { limit: 250000, inspect: game => { best = Math.max(best, game.players[0].bestCombo); } });
        assert.ok(best >= level.combo, `${level.name}: ${best} of ${level.combo}`);
    }
});

test('skins open in order, the first from the start and the last within reach', () => {
    const needs = PLAYER_SKINS.map(id => SKINS[id].stars);
    assert.equal(needs[0], 0); assert.deepEqual(needs, [...needs].sort((a, b) => a - b)); assert.ok(needs.at(-1) < LEVELS.length * 3);
});

test('a race ends at twelve apples, a star fruit counts twice, and the mushroom costs nothing', () => {
    const game = createGame({ mode: 2, rival: { careless: 1, fierce: 0 }, race: RACE }), [you] = game.players;
    you.bites = RACE - 2; apple(game, 'golden');
    assert.ok(stepGame(game).some(event => event.type === 'finish' && event.player === 1));
    assert.deepEqual([game.over, game.winner, you.dead], [true, 1, false]);
});

test('every opponent finishes rounds on a sideways and an upright board', () => {
    for (const opponent of OPPONENTS) for (const upright of [false, true]) {
        const game = createGame({ mode: 2, rival: opponent, race: RACE }); if (upright) turnBoard(game);
        // The person circles in place.
        for (let i = 0; i < 4000 && !game.over; i++) { const [you] = game.players; you.turns = i % 2 ? [] : [{ right: 'down', down: 'left', left: 'up', up: 'right' }[you.direction]]; stepGame(game); }
        assert.ok(game.over, opponent.name);
    }
});

test('match wins are saved, and damaged data is ignored', () => {
    const store = memory(); createRecord(store).add('pip'); assert.equal(createRecord(store).wins('pip'), 1);
    for (const bad of ['{', '[]', 'null', '{"pip":-3}']) assert.equal(createRecord(memory(bad)).wins('pip'), 0);
});

test('every world has a song with a melody, drums and bass that stays in a comfortable range', () => {
    assert.deepEqual(WORLDS_WITH_SONGS, [...new Set(LEVELS.map(level => level.world))]);
    for (const world of WORLDS_WITH_SONGS) for (const boss of [false, true]) {
        const notes = Array.from({ length: BARS * 16 }, (_, step) => notesAt(world, boss, step)).flat();
        for (const kind of ['pad', 'bass', 'arp', 'lead', 'kick', 'snare', 'hat']) assert.ok(notes.some(note => note.kind === kind), `${world} ${kind}`);
        for (const { note } of notes) if (note !== undefined) assert.ok(note >= 28 && note <= 100, `${world} ${note}`);
    }
});
