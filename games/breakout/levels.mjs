import { BOSSES } from './bosses.mjs';

// Twenty levels and five bosses, one at the end of each world. Levels are ten columns wide and at most ten rows deep.
//   .    empty                1-7  glass in the world's colors
//   s    armored, two hits    u    steel, never breaks
//   x    blast brick          r    living brick: grows back, not needed to clear the level
//   g    gate, like steel until a switch opens it     w    switch
//   A B  portals in pairs: in at one, out at the other
// slides: rows that move sideways, as { row: [columns each way, seconds per round trip, start 0..1] }.
export const COLS = 10, MAX_ROWS = 10;
const open = Array(7).fill('..........');
const LAYOUTS = [
    // ── Neon City: the basics ──
    { name: 'First Light', tip: 'The edges of the paddle send the ball out sharply.', rows: [
        '....44....',
        '3333333333',
        '2222222222',
        '.11111111.'] },
    { name: 'Skyline', rows: [
        '..4....3..',
        '..4.22.33.',
        '1.4422.33.',
        '1144226633',
        '1144226633',
        '5544227733'] },
    { name: 'Harvest Moon', tip: 'Armored bricks take two hits.', rows: [
        '...4444...',
        '..444444..',
        '.44s44s44.',
        '.44444444.',
        '.44s44s44.',
        '..44ss44..',
        '...4444...'] },
    { name: 'Power Grid', tip: 'Blast bricks take their neighbors with them.', slides: { 6: [2, 8, 0] }, rows: [
        '1111441111',
        '1.2....2.1',
        '1.2.xx.2.1',
        '1.2....2.1',
        '1.222222.1',
        '3333ss3333',
        '..555555..'] },
    { boss: 'drone', rows: [...open, '..........', '.11.33.11.', '22..22..22'] },

    // ── Sunken Reef: bricks that drift and bricks that grow ──
    { name: 'Big Fish', tip: 'Some bricks move. Aim where they will be.', slides: { 1: [1, 9, 0], 2: [1, 9, 0], 3: [1, 9, 0], 4: [1, 9, 0], 5: [1, 9, 0] }, rows: [
        '2.2.2.2.2.',
        '...3333.3.',
        '..3333333.',
        '.3s444433.',
        '..3333333.',
        '...3333.3.',
        '6.6....6.6',
        '66.6..6.66'] },
    { name: 'Crosscurrents', slides: { 0: [1, 7, 0], 1: [2, 10, .5], 2: [1, 6, .25], 3: [2, 9, 0], 4: [1, 8, .5] }, rows: [
        '.11111111.',
        '..222222..',
        '.44.ss.44.',
        '..555555..',
        '.77777777.',
        '1111111111'] },
    { name: 'Coral Garden', tip: 'Living coral grows back. You do not need to clear it.', rows: [
        '5.r.55.r.5',
        '55.r55r.55',
        '3.r.77.r.3',
        '333.77.333',
        '4444444444',
        'r..r..r..r',
        '...ssss...'] },
    { name: 'Jellyfish', slides: { 5: [1, 7, 0], 6: [1, 7, .12], 7: [1, 7, .24], 8: [1, 7, .36] }, rows: [
        '...7777...',
        '..777777..',
        '.77s77s77.',
        '.77777777.',
        '.55555555.',
        '.r.5..5.r.',
        '.5..rr..5.',
        '.r.5..5.r.',
        '.5......5.'] },
    { boss: 'kraken', rows: [...open, '..........', 'r.55..55.r', '.66.rr.66.'] },

    // ── Ember Forge: gates, switches and blasts ──
    { name: 'Furnace Door', tip: 'Hit a switch to open the gates for a while.', rows: [
        'u33333333u',
        'u3s3xx3s3u',
        'u33333333u',
        'uggggggggu',
        '..........',
        '.w......w.',
        '1111221111',
        '2222112222'] },
    { name: 'Eruption', slides: { 0: [2, 6, 0], 1: [1, 7, .5] }, rows: [
        '..3.33.3..',
        '.3..33..3.',
        '....xx....',
        '...1331...',
        '..113311..',
        '.1s1331s1.',
        '.22133122.',
        '2222332222'] },
    { name: 'Hammer and Anvil', slides: { 0: [1, 8, 0], 1: [1, 8, 0], 2: [1, 8, 0], 3: [1, 8, 0] }, rows: [
        '.77777777.',
        '.77s77s77.',
        '....66....',
        '....66....',
        '.3.x..x.3.',
        '2222222222',
        '.2ss22ss2.',
        '...1111...',
        '..111111..'] },
    { name: 'Reactor Core', slides: { 8: [2, 7, 0] }, rows: [
        '3333333333',
        '3.gggggg.3',
        '3.g5115g.3',
        '3.g1xx1g.3',
        '3.g5115g.3',
        '3.gggggg.3',
        '3322222233',
        '..........',
        '..w.44.w..'] },
    { boss: 'titan', rows: [...open, '..........', '.s3x..x3s.', '2.22..22.2'] },

    // ── Aurora Ice: portals ──
    { name: 'Mirror Lake', tip: 'Portals carry the ball from one ring to the other.', rows: [
        '....A.....',
        '4444444444',
        '5544444455',
        'uuuuuuuuuu',
        '1111111111',
        '7711111177',
        '.....A....'] },
    { name: 'Snowflake', rows: [
        'A...77...B',
        '.7..77..7.',
        '..7.11.7..',
        '...7ss7...',
        '2211ss1122',
        '2211ss1122',
        '...7ss7...',
        '..7.11.7..',
        '.7..77..7.',
        'B...77...A'] },
    { name: 'Frozen Cave', slides: { 6: [1, 8, 0] }, rows: [
        'u44444444u',
        'u4s4A44s4u',
        'u44444444u',
        'uuuu..uuuu',
        'rr.6666.rr',
        '2222222222',
        '.66.66.66.',
        'A.........'] },
    { name: 'Northern Lights', slides: { 1: [1, 8, 0], 2: [1, 8, .1], 3: [1, 8, .2], 4: [1, 8, .3], 5: [1, 8, .4], 6: [1, 8, .5] }, rows: [
        'B........A',
        '.33333333.',
        '.3s3333s3.',
        '.66666666.',
        '.11s11s11.',
        '.44444444.',
        '.55555555.',
        '..........',
        'A........B'] },
    { boss: 'cryo', rows: ['A........B', ...open, '.77.44.77.', 'B.11..11.A'] },

    // ── Deep Void: everything together ──
    { name: 'Asteroid Belt', slides: { 0: [2, 8, 0], 1: [1, 6, .5], 2: [2, 10, .25], 3: [2, 7, .75], 4: [1, 9, 0], 5: [2, 8, .5] }, rows: [
        '..66.s66..',
        '.s1.11.1s.',
        '..u.44.u..',
        '..3s..s3..',
        '.11s22s11.',
        '..x2332x..',
        '2222222222'] },
    { name: 'Rocket', tip: 'The engine fire keeps coming back.', rows: [
        'A...55....',
        '...5555...',
        '...3663...',
        '...3663...',
        '...3333...',
        '..s3333s..',
        '.ss3333ss.',
        '.s.4xx4.s.',
        '...r44r...',
        '....rr...A'] },
    { name: 'Ringed Planet', slides: { 9: [1, 6, 0] }, rows: [
        '...1111...',
        '..112211..',
        '.11222211.',
        '.1gggggg1.',
        'ssg4xx4gss',
        '.1gggggg1.',
        '.11222211.',
        '..112211..',
        '..........',
        '.w..33..w.'] },
    { name: 'Event Horizon', tip: 'The last one. Open the heart of the black hole.', slides: { 8: [1, 7, 0] }, rows: [
        'A.555555.B',
        '.55s55s55.',
        '.5gggggg5.',
        '44gs44sg44',
        '44g4xx4g44',
        '.5gggggg5.',
        '.55s55s55.',
        '..555555..',
        '.r.w..w.r.',
        'B...22...A'] },
    { boss: 'void', rows: ['A........B', ...open, 'r.ss..ss.r', 'B..6446..A'] },
];
// Speed, paddle and help change in even steps, so no level is a sudden jump.
let number = 0;
export const LEVEL_DATA = LAYOUTS.map(level => {
    if (!level.boss) number++;
    const i = number - 1, boss = BOSSES[level.boss];
    return {
        slides: {}, tip: boss?.tip || '', name: boss?.name, ...level, number: level.boss ? 0 : number,
        ballSpeed: 6 + i * .12, paddleW: 110 - i * 1.25, powerupFreq: (level.boss ? .35 : .2) + i * .006,
    };
});
export const levelLabel = stage => LEVEL_DATA[stage - 1].boss ? 'Boss' : String(LEVEL_DATA[stage - 1].number);

const TYPES = { s: 'strong', x: 'explosive', u: 'unbreakable', g: 'gate', w: 'switch', r: 'living' };
export const typeOf = mark => TYPES[mark] || (/[1-7]/.test(mark) ? 'basic' : null);
// Only these have to go for a level to be cleared.
export const isTarget = brick => brick.type === 'basic' || brick.type === 'strong' || brick.type === 'explosive';
// The ball bounces off these and never damages them.
export const isSolid = brick => brick.type === 'unbreakable' || brick.type === 'gate' || brick.type === 'switch';
export const isThere = brick => brick.hits > 0 && !brick.open;
// How far a sliding row is from its place, in arena units.
export const slideOffset = ([span, seconds, start], time, step) => Math.sin((time / 60 / seconds + start) * Math.PI * 2) * span * step;
