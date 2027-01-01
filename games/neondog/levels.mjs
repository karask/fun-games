// The twelve deliveries, and a boss at the end of every district. See
// builder.mjs for what each word places.
// Each level teaches one idea safely, builds on it, and ends with a test.
// The newspaper lies off the straight road, and three bones are hidden.
import { Builder } from './builder.mjs?v=5';

// Who waits at the end of each level, in order. people.mjs draws them.
const READERS = ['eleni', 'manolis', 'dina', 'kostas', 'aris', 'sofia', 'thanasis', 'kostas', 'irini', 'yiannis', 'petros', 'kostas', 'roula', 'unit7', 'maya', 'kostas'];

let made = 0, numbered = 0, bosses = 0;
const level = (name, theme, hint, lay, options = {}) => ({
    name, theme, hint, who: READERS[made++], boss: Boolean(options.boss),
    // Saved progress goes by these, so new levels must not change old ids.
    id: options.boss ? `b${bosses++}` : String(numbered++),
    make() {
        const b = new Builder();
        lay(b);
        return b.build({ theme, ...options });
    }
});

export const DISTRICTS = ['The Streets', 'The Rooftops', 'The Sewers', 'The Drone Factory'];

export const LEVELS = [
    // ── The Streets ─────────────────────────────────────────────
    level('Wet Paws', 'street', 'Hold jump to go higher. Hydrants save your place.', b => b
        .begin().g(9).puddle().g(5).puddle().g(4)
        .up().g(4).up().bone(1, 2).g(4).dn(2).g(4)
        .wire().g(5).gap(2).g(6).gap(3).g(5)
        .drone(3, 2, { x: 3 }).g(9)
        .tip(0, 'Rats! Bark at them, or jump on their heads.').rat(7).g(12)
        .hydrant(1).g(5)
        // the climb to the newspaper, and a bone for going on
        .pipe(1, 2, 3).pipe(5, 4, 3).pipe(9, 6, 3).news(10, 6).pipe(4, 8, 3).bone(4, 8)
        .g(3).puddle().g(6).puddle().g(4)
        .gap(3).g(3).wire().g(4).puddle().g(4)
        .up(2).g(3).dn(2)
        // a house with a wall that is not there
        .solid(4, 0, 6, 2).secret(4, 0, 4, 2).bone(6, 0).g(14)
        .kostas(3).g(9)),

    level('Awning Alley', 'street', 'Shop awnings bounce you up high.', b => b
        .begin().g(8).awning(1, 1, 2).pipe(4, 4, 3).g(10)
        .puddle().g(4).awning(-2, 1, 2).up(4).g(5).bone(-2, 3).dn(4)
        .g(4).wire().g(4)
        .gap(3).g(4).drone(1, 2, { x: 4 }).g(7)
        .hydrant(1).g(4)
        // roofs of the shops, one bounce each
        .awning(0, 1, 2).pipe(3, 5, 4).awning(9, 6, 2).pipe(12, 9, 4).news(14, 9).pipe(6, 11, 2).bone(6, 11)
        .g(5).puddle().g(3).puddle().g(3).puddle().g(6)
        .tip(0, 'Too wide to jump. Press DASH (X on a keyboard) in the air.').g(5).gap(8).rat(6).g(9)
        .gap(4).g(4).up(2).g(4).drone(2, 2, { x: 3 }).g(5)
        // a low yard under the road
        .secret(1, -3, 5, 2).bone(3, -3).g(6).dn(3).g(3)
        .awning(3, 1, 2).g(5).up(4).g(5).dn(4).g(4)
        .wire().g(4).puddle().g(4).kostas(3).g(9)),

    level('Blackout Boulevard', 'street', 'Bark at drones to knock them out of the air.', b => b
        .begin().g(8).wire().g(3).wire().g(4)
        .drone(2, 1, { x: 4, time: 5 }).g(9)
        .gap(3).g(3).gap(3).g(4)
        .up(2).g(3).up(2).drone(2, 2, { x: 0, y: 2, time: 3 }).g(6).pipe(1, 2, 2).pipe(-2, 4, 2).bone(-2, 4)
        .pipe(1, -2, 3).pipe(6, -1, 3).gap(10).dn(4).g(3)
        .hydrant(1).g(4)
        // wires below, pipes above
        .pipe(2, 2, 2).pipe(6, 3, 2).pipe(10, 2, 2).pipe(14, 4, 3).news(15, 4).drone(8, 4, { x: 4 })
        .g(3).wire().g(3).wire().g(3).wire().g(3).wire().g(4)
        .secret(1, 0, 3, 2).solid(1, 2, 5, 1).solid(5, 0, 1, 2).bone(3, 0).pipe(-2, 2, 2).g(8)
        .gap(3).g(2).gap(3).g(3).puddle().g(3)
        .awning(1, 1, 2).pipe(4, 5, 2).pipe(8, 5, 2).pipe(12, 6, 2).bone(12, 6).drone(6, 5, { x: 4 })
        .g(4).gap(4).g(4).wire().g(3).puddle().g(4)
        .drone(0, 2, { x: 5, time: 5 }).g(5)
        .tip(0, 'Hold BARK until Hermes glows, then let go. It breaks crates.').solid(5, 3, 5, 4).crate(5, 0, 2, 3).g(12).rat(3).g(7).gap(8).g(4)
        .kostas(3).g(9)),

    level('The Street Sweeper', 'street', 'It has the newspaper! Jump over it, and bark when it is dizzy.', b => b
        .begin().g(6).hydrant(1).g(6)
        .arena('sweeper', 18).pipe(4, 3, 3).pipe(11, 3, 3).g(18)
        .g(3).kostas(3).g(10), { boss: true }),

    // ── The Rooftops ────────────────────────────────────────────
    level('Up and Over', 'roof', 'Mind the gaps. It is a long way down.', b => b
        .begin().g(8).gap(3).g(6).gap(3).up().g(5).gap(3).up().g(6)
        .pipe(1, 2, 2).gap(4).up(2).g(5).bone(3, 0).dn(2)
        .gap(3).dn().g(7).rat(2).drone(1, 2, { x: 4 }).g(5)
        .gap(3).g(3).hydrant(0).g(3)
        // up the scaffolding, and back left along the top for a bone
        .pipe(1, 2, 2).pipe(4, 4, 2).pipe(1, 6, 2).pipe(4, 8, 3).news(5, 8).pipe(-3, 8, 2).pipe(-7, 9, 2).bone(-7, 9)
        .g(9).gap(4).up().g(3).gap(4).up().g(4)
        .gap(3).dn(3).g(4).up(2).g(3)
        // a room inside the lift house
        .rat(1)
        .solid(3, 0, 5, 3).secret(3, 0, 4, 2).bone(5, 0).pipe(1, 1, 1).g(9)
        .gap(3).g(4).drone(0, 2, { x: 4 }).g(5).gap(4)
        .tip(1, 'Jump at a wall, then jump again to kick off it.').g(8).solid(-3, 3, 1, 5).up(6).g(6).gap(4).dn(2).g(4).kostas(3).g(9)),

    level('Window Cleaners', 'roof', 'Ride the lifts. They always come back.', b => b
        .begin().g(8).lift(1, 0, 3, [5, 0], 4).gap(9).g(6)
        .lift(1, 0, 3, [0, 5], 4).gap(5).up(5).g(6).bone(3, 0)
        .lift(0, 0, 2, [4, -2], 4).gap(7).dn(2).g(5)
        .tip(0, 'A gun! Bark to send its shots back.').turret(7).g(9).hydrant(0).g(3)
        // the tall shaft: three lifts to the newspaper
        .lift(1, 0, 3, [0, 4], 4).lift(5, 4, 3, [0, 4], 4, 0.5).pipe(9, 8, 4).news(11, 8).lift(1, 9, 2, [3, 0], 4).pipe(-4, 10, 3).bone(-3, 10)
        .gap(5).g(4).gap(4).g(5)
        .lift(0, 0, 2, [4, 0], 4).lift(7, 1, 2, [4, 0], 4, 0.5).drone(6, 3, { x: 0, y: -1, time: 3 }).gap(13).up().g(6)
        // a ledge under the edge of the roof
        .pipe(1, -3, 3).bone(1, -3).lift(4, -3, 2, [0, 3], 4).gap(7).g(6)
        .gap(3).g(4).turret(4).g(6).gap(8).g(4).kostas(3).g(9)),

    level('Loose Boards', 'roof', 'Old boards hold for half a second. Keep moving.', b => b
        .begin().g(7).plank(0, 0, 2).plank(2, 0, 2).gap(4).g(5)
        .plank(1, 0, 2).plank(4, 1, 2).plank(7, 2, 2).gap(10).up(2).g(5)
        .drone(0, 2, { x: 4 }).turret(4).g(6).plank(1, 2, 2).plank(4, 4, 2).pipe(7, 6, 2).bone(7, 6)
        .plank(1, 0, 2).plank(5, 0, 2).gap(8).g(4).hydrant(0).g(3)
        // boards up the side of the tower
        .plank(0, 2, 2).plank(3, 4, 2).plank(0, 6, 2).plank(3, 8, 2).pipe(6, 9, 3).news(7, 9).plank(10, 9, 2).plank(13, 9, 2).pipe(16, 10, 2).bone(16, 10)
        .g(9).plank(1, 0, 2).lift(4, 0, 2, [3, 0], 4).plank(10, 0, 2).gap(13).g(5)
        .dn(2).g(3).solid(2, 0, 5, 2).secret(3, 0, 4, 2).bone(4, 0).g(10)
        .drone(3, 1, { x: 4, time: 3 }).plank(0, 0, 2).plank(3, 0, 2).plank(6, 0, 2).plank(9, 0, 2).gap(12).g(7).solid(-3, 3, 1, 4).up(5).turret(5).g(7).gap(8).g(4).kostas(3).g(9)),

    level('Mother Drone', 'roof', 'Bark her shots back at her, or wait until she lands.', b => b
        .begin().g(6).hydrant(1).g(6)
        .arena('mother', 18).pipe(3, 2, 2).pipe(13, 2, 2).g(18)
        .g(2).gap(3).g(2).kostas(3).g(10), { boss: true }),

    // ── The Sewers ──────────────────────────────────────────────
    level('Down the Drain', 'sewer', 'Watch the drops. They fall to a beat.', b => b
        .lid(0, 9, 6).begin().g(9).lid(0, 5, 5).dn(2).g(5).lid(0, 20, 4)
        .drip(2, 4).g(5).pool(2).g(3).drip(1, 4, { phase: 0.5 }).drip(3, 4).g(6).pool(2).g(2)
        .lid(0, 8, 2).g(8)
        .lid(0, 14, 6).pipe(1, 2, 2).pipe(4, 3, 3).bone(5, 3).g(3).jumper(1).pool(3).g(4).hydrant(1).g(4)
        // down the well for the newspaper, and up the vent
        .lid(0, 6, 5).g(3).dn(5).g(3).lid(0, 12, 3).drip(1, 3).drip(3, 3, { phase: 0.33 }).drip(5, 3, { phase: 0.66 }).g(7).news(2, 0).g(5)
        .lid(0, 6, 12).vent(1, 6).g(3).secret(0, 0, 3, 2).solid(3, 0, 1, 3).bone(2, 0).solid(0, 2, 3, 3).g(3).up(5)
        .lid(0, 30, 4).g(5).pool(3).g(3).drip(0, 4).drip(2, 4, { phase: 0.25 }).drip(4, 4, { phase: 0.5 }).drip(6, 4, { phase: 0.75 }).g(8)
        .jumper(1, 3).pool(3).g(2).jumper(1, 3, { phase: 0.5 }).pool(3).g(3)
        // the hole in the ceiling
        .lid(0, 3, 4).g(3).lid(0, 7, 8).pipe(0, 2, 2).pipe(3, 4, 3).bone(4, 4).g(7).lid(0, 5, 4).g(5)
        .lid(0, 14, 5).rat(5).rat(11).g(14)
        .lid(0, 13, 5).kostas(4).g(13)),

    level('Raft Day', 'sewer', 'Do not touch the goo. Rafts float back and forth.', b => b
        .lid(0, 8, 6).begin().g(8).lid(0, 10, 6).raft(0, 0, 3, [7, 0], 6).jumper(8).pool(10).lid(0, 6, 6).g(6)
        .lid(0, 16, 6).raft(0, 0, 2, [5, 0], 6).raft(9, 0, 2, [5, 0], 6, 0.5).drip(8, 6).pipe(6, 3, 2).bone(6, 3).pool(16).lid(0, 5, 6).g(5)
        .lid(0, 12, 3).drip(2, 3).drip(6, 3, { phase: 0.5 }).g(4).pool(2).g(6)
        .lid(0, 7, 3).crate(3, 0, 2, 3).g(7).lid(0, 7, 7).hydrant(1).g(7)
        // a lake with the newspaper on an island high above it
        .lid(0, 22, 9).raft(0, 0, 3, [6, 0], 6).pipe(8, 2, 2).pipe(11, 4, 2).pipe(7, 6, 3).news(8, 6).raft(11, 0, 3, [7, 0], 6, 0.25).pipe(15, 5, 2).pipe(18, 6, 2).bone(18, 6).drone(13, 2, { x: 4 }).pool(22)
        .lid(0, 9, 6).g(3).solid(2, 0, 7, 2).secret(2, 0, 4, 2).bone(4, 0).pipe(-1, 2, 1).g(8)
        .lid(0, 8, 6).rat(2).g(4).dn().g(4)
        .lid(0, 14, 5).raft(0, 0, 2, [4, 0], 6).drip(4, 5).drip(9, 5, { phase: 0.5 }).raft(8, 0, 2, [4, 0], 6, 0.5).jumper(6, 4, { time: 4 }).pool(14)
        .lid(0, 14, 5).g(4).kostas(3).g(10)),

    level('Under Pressure', 'sewer', 'Steam lifts you up. Steer while you rise.', b => b
        .lid(0, 9, 6).begin().g(9).lid(0, 4, 11).vent(1, 5).g(4).up(4).lid(0, 8, 6).g(8)
        .lid(0, 8, 7).vent(2, 2, { dy: -2 }).vent(5, 2, { dy: -2 }).pool(8).lid(0, 6, 6).g(6)
        .lid(0, 5, 12).vent(1, 9).bone(4, 8).pipe(3, 8, 2).g(5).lid(0, 6, 6).drip(1, 5).drip(3, 5, { phase: 0.5 }).g(6)
        .rat(2).hydrant(0).lid(0, 4, 6).g(4)
        // geysers that come and go, up to the newspaper
        .lid(0, 20, 13).vent(1, 5, { time: 4, on: 2.4 }).pipe(3, 4, 3).vent(7, 9, { time: 4, on: 2.4, phase: 0.5 }).pipe(9, 8, 3).news(10, 8).pipe(13, 9, 2).pipe(16, 10, 3).bone(17, 10).drone(13, 5, { x: 4 })
        .g(6).pool(3).g(4).pool(3).g(4)
        .lid(0, 8, 2).g(4).secret(-1, -3, 3, 2).bone(-1, -3).vent(2, 3, { dy: -3, time: 4, on: 1.8 }).dig(2, -3, 1, 3).g(6).lid(-2, 2, 4)
        .lid(0, 14, 7).vent(2, 2, { dy: -2, time: 4, on: 2.6 }).pipe(5, 0, 1).vent(8, 2, { dy: -2, time: 4, on: 2.6, phase: 0.5 }).pool(12).g(2)
        .lid(0, 7, 11).g(7).solid(-3, 3, 1, 4).up(6).lid(0, 12, 5).rat(5).crate(8, 0, 2, 5).g(12)
        .lid(0, 13, 6).kostas(3).g(13)),

    level('The Goo Croc', 'sewer', 'Watch the bubbles, and keep moving.', b => b
        .lid(0, 12, 7).begin().g(6).hydrant(1).g(6)
        .lid(0, 20, 9).arena('croc', 20, [6.5, 13.5]).pipe(9, 3, 2).g(5).pool(3).g(4).pool(3).g(5)
        .lid(0, 13, 6).g(2).kostas(3).g(11), { boss: true }),

    // ── The Drone Factory ───────────────────────────────────────
    level('Night Shift', 'factory', 'Belts push you along. Presses shake before they drop.', b => b
        .lid(0, 9, 7).begin().g(9).lid(0, 12, 6).belt(5).g(2).belt(5, -1).lid(0, 6, 5).g(2).press(0, 5, { time: 3 }).g(4)
        .lid(0, 12, 6).gap(3).belt(4).gap(3).g(2).lid(0, 16, 5).belt(2).press(0, 5, { time: 3 }).press(5, 5, { time: 3, phase: 0.5 }).belt(9).g(3)
        .lid(0, 6, 7).pipe(0, 2, 2).pipe(3, 4, 2).bone(4, 4).g(6).hydrant(0).lid(0, 4, 6).g(4)
        // over the top of the machines
        .lid(0, 24, 11).pipe(0, 2, 2).solid(3, 0, 3, 4).solid(9, 0, 3, 4).pipe(7, 2, 2).news(16, 7).lift(13, 3, 2, [0, 4], 6).pipe(15, 7, 3).pipe(19, 8, 2).bone(19, 8).drone(6, 6, { x: 5 })
        .g(3).g(3).belt(3, -1).g(3).g(4).puddle().turret(5).g(7)
        .lid(0, 16, 5).belt(3, -1).press(0, 5, { time: 3 }).belt(2, -1).g(3).press(1, 5, { time: 3, phase: 0.33 }).g(5).belt(3)
        .lid(0, 12, 6).gap(4).g(8)
        .lid(0, 9, 6).g(2).solid(1, 0, 6, 2).secret(1, 0, 3, 2).bone(3, 0).pipe(-2, 2, 1).g(7)
        .lid(0, 15, 6).tip(0, 'Its shield stops a bark. Dash behind it, or hold BARK.').guard(8).g(15)
        .lid(0, 12, 6).kostas(3).g(12)),

    level('Red Lines', 'factory', 'Lasers flicker before they burn.', b => b
        .lid(0, 8, 6).begin().g(8).lid(0, 16, 5).laser(2, 0, 5).g(6).laser(0, 0, 5).laser(4, 0, 5, { phase: 0.5 }).g(10)
        .lid(0, 12, 6).gap(3).laser(1, 0, 6, { time: 3, on: 1.4 }).g(4).gap(3).g(2)
        .lid(0, 9, 9).lift(1, 0, 2, [0, 4], 6).laser(3, 4, 5, { time: 3, on: 1.2 }).gap(3).up(4).g(6)
        .lid(0, 8, 6).bone(-2, 3).pipe(-3, 3, 2).pipe(-6, 2, 2).belt(4).laser(2, 0, 6, { time: 3, on: 1.2 }).g(4).hydrant(0).lid(0, 4, 6).g(4)
        // the vault
        .lid(0, 22, 9).pipe(1, 2, 2).laser(4, 2, 4).pipe(5, 3, 2).laser(8, 3, 4, { phase: 0.5 }).pipe(9, 4, 2).laser(12, 4, 5).pipe(13, 5, 4).news(15, 5).pipe(10, 7, 2).bone(10, 7)
        .g(4).wire().g(4).wire().g(4).wire().g(7)
        .lid(0, 8, 6).dn(4).solid(0, 0, 1, 1).g(8).lid(-2, 2, 6)
        .lid(0, 20, 5).belt(4, -1).laser(1, 0, 5, { time: 3, on: 1.2 }).press(3, 5, { time: 3 }).guard(7).g(4).drone(4, 1, { x: 3 }).g(8).gap(3).g(1)
        .lid(0, 9, 6).solid(2, 0, 5, 2).secret(2, 0, 3, 2).bone(3, 0).pipe(0, 1, 1).g(9)
        .lid(0, 18, 5).tip(0, 'These never go out. DASH straight through.').laser(6, 0, 5, { on: 2 }).laser(13, 0, 5, { on: 2 }).g(18).lid(0, 11, 6).guard(6).g(11)
        .lid(0, 14, 6).kostas(4).g(14)),

    level('Heart of the Machine', 'factory', 'Everything at once. Maya is waiting.', b => b
        .lid(0, 8, 7).begin().g(8).lid(0, 16, 6).belt(4).gap(3).belt(3).laser(1, 0, 6, { time: 3, on: 1.2 }).g(6)
        .lid(0, 14, 7).plank(1, 0, 2).plank(4, 1, 2).plank(7, 2, 2).drone(5, 4, { x: 3 }).gap(10).up(2).g(4)
        .lid(0, 12, 5).press(1, 5, { time: 3 }).press(5, 5, { time: 3, phase: 0.33 }).press(9, 5, { time: 3, phase: 0.66 }).belt(12)
        .lid(0, 6, 10).vent(3, 7, { time: 6, on: 3.8 }).pipe(0, 6, 2).bone(0, 6).g(6).hydrant(0).lid(0, 4, 7).g(4)
        // the core: round and up
        .lid(0, 26, 15).lift(1, 0, 2, [0, 4], 6).pipe(4, 4, 3).laser(7, 4, 4).pipe(8, 5, 3).lift(12, 5, 2, [0, 4], 6).pipe(8, 10, 3).laser(7, 10, 5, { phase: 0.5 }).pipe(3, 11, 4).news(4, 11).drone(15, 7, { x: 0, y: 3, time: 3 }).pipe(16, 9, 2).pipe(20, 10, 3).bone(21, 10)
        .g(4).pool(3).g(4).pool(3).g(4).wire().g(7)
        .lid(0, 18, 6).raft(0, 0, 2, [5, 0], 6).laser(4, 0, 6, { time: 3, on: 1.2 }).pool(9).g(3).plank(0, 0, 2).plank(3, 0, 2).gap(6)
        .lid(0, 10, 6).g(3).solid(1, 0, 6, 2).secret(1, 0, 3, 2).bone(3, 0).pipe(-1, 1, 1).g(7)
        .lid(0, 18, 6).belt(6, -1).laser(1, 0, 6, { time: 3, on: 1.2, phase: 0.5 }).press(3, 6, { time: 3 }).drone(7, 2, { x: 4 }).guard(8).g(12)
        .lid(0, 20, 5).guard(5).g(9).crate(0, 0, 2, 5).g(6).laser(0, 0, 5, { on: 2 }).g(5)
        .lid(0, 7, 12).g(7).solid(-3, 3, 1, 5).up(7).lid(0, 10, 6).turret(6).g(10)
        .lid(0, 14, 7).kostas(5).g(14)),

    level('The Foreman', 'factory', 'Only a strong bark hurts it. Hold BARK before its chest opens.', b => b
        .lid(0, 12, 7).begin().g(6).hydrant(1).g(6)
        .lid(0, 18, 9).arena('foreman', 18).g(18)
        .lid(0, 14, 7).g(2).kostas(4).g(12), { boss: true })
];
