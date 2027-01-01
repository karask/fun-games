// Five worlds of four levels and a boss, on the 28 x 20 board; upright screens turn them. Rectangles are [x, y, width, height]
// (gates add a group: groups 0 and 1 take turns being open). Ids are saved on players' devices: never reuse or rename one.
const W = 28, H = 20;
const flipX = ([x, y, w, h, ...rest]) => [W - x - w, y, w, h, ...rest];
const flipY = ([x, y, w, h, ...rest]) => [x, H - y - h, w, h, ...rest];
const unique = rects => [...new Map(rects.map(rect => [rect.join(), rect])).values()];
const both = (...rects) => unique([...rects, ...rects.map(flipX)]);
const upDown = (...rects) => unique([...rects, ...rects.map(flipY)]);
const all = (...rects) => upDown(...both(...rects));

export const WORLDS = [
    { id: 'jungle', name: 'Neon Jungle', note: 'Mossy walls' },
    { id: 'reef', name: 'Sunken Reef', note: 'Whirlpools carry you across' },
    { id: 'forge', name: 'Ember Forge', note: 'Fire gates take turns' },
    { id: 'ice', name: 'Aurora Ice', note: 'Ice blocks on the move' },
    { id: 'void', name: 'Star Void', note: 'The edges join up' },
];

// The longest run of quick bites each level asks for, for its third star.
const COMBOS = [4, 4, 5, 6, 4, 6, 6, 6, 7, 4, 4, 4, 4, 4, 5, 6, 6, 5, 5, 6, 7, 8, 7, 8, 7];
export const LEVELS = [
    { id: 'first-bite', name: 'First Bite', apples: 8, step: 155, start: [6, 10], exit: [22, 5], hint: 'Eat all the apples, then slip into the burrow.' },
    { id: 'fallen-logs', name: 'Fallen Logs', apples: 10, step: 150, start: [5, 10], exit: [24, 10], hint: 'Walls hurt. Plan your way around them.', walls: upDown([6, 5, 16, 1]) },
    { id: 'crossroads', name: 'Crossroads', apples: 11, step: 148, start: [4, 5], exit: [13, 9], walls: [...upDown([13, 2, 2, 5]), ...both([4, 9, 6, 2])] },
    { id: 'clearing', name: 'The Clearing', hint: 'A rival wants your apples. Trap it and it bursts into star fruit.', apples: 12, step: 145, start: [4, 2], exit: [13, 7], walls: [...all([6, 4, 5, 1], [6, 5, 1, 3]), [11, 9, 6, 2]], rivals: [{ at: [24, 17], facing: 'left' }] },
    { id: 'boss-toad', name: 'King Mosshop', apples: 10, step: 145, start: [4, 2], exit: [13, 9], hint: 'Each sting berry hurts the boss. Keep off the spot it aims for.', walls: all([6, 5, 2, 2]), boss: { kind: 'toad', at: [12, 8], size: [3, 3] } },

    { id: 'whirlpools', name: 'Whirlpools', apples: 11, step: 148, start: [3, 10], exit: [24, 10], hint: 'Swim into a whirlpool to come out of its twin.', walls: [[13, 0, 2, 20]], portals: [[[10, 4], [17, 4]], [[10, 15], [17, 15]]] },
    { id: 'tide-pools', name: 'Tide Pools', apples: 12, step: 146, start: [3, 2], exit: [3, 16], walls: [[13, 0, 2, 20], [0, 9, 28, 2]], portals: [[[10, 4], [17, 4]], [[22, 6], [22, 13]], [[17, 15], [10, 15]]], rivals: [{ at: [25, 17], facing: 'left' }] },
    { id: 'kelp-maze', name: 'Kelp Maze', apples: 13, step: 146, start: [2, 6], facing: 'down', exit: [25, 17], walls: [[5, 0, 1, 14], [11, 6, 1, 14], [16, 0, 1, 14], [22, 6, 1, 14]], portals: [[[2, 2], [25, 2]], [[8, 16], [19, 3]]] },
    { id: 'sealed-ring', name: 'The Sealed Ring', apples: 14, step: 142, start: [5, 2], exit: [13, 9], walls: [...upDown([8, 4, 12, 1]), ...both([8, 5, 1, 10])], portals: [[[4, 10], [11, 10]], [[23, 9], [16, 9]]] },
    { id: 'boss-octopus', name: 'Madame Inkwell', apples: 12, step: 143, start: [4, 3], exit: [13, 17], hint: 'Ink spreads where the marks appear. Never swim into it.', portals: [[[4, 15], [23, 4]]], boss: { kind: 'octopus', at: [11, 8], size: [5, 5] }, keepClear: [[10, 7, 7, 7]] },

    { id: 'fire-doors', name: 'Fire Doors', apples: 11, step: 146, start: [3, 10], exit: [24, 5], hint: 'Fire gates flicker before they close. They never catch your tail.', walls: [[14, 0, 1, 20]], gates: [[14, 3, 1, 4, 0], [14, 13, 1, 4, 1]] },
    { id: 'bellows', name: 'Bellows', apples: 12, step: 144, start: [2, 10], exit: [25, 10], walls: [[9, 0, 1, 20], [18, 0, 1, 20]], gates: [[9, 2, 1, 4, 0], [9, 14, 1, 4, 1], [18, 2, 1, 4, 1], [18, 14, 1, 4, 0]] },
    { id: 'furnace', name: 'The Furnace', apples: 14, step: 142, start: [5, 1], exit: [13, 9], walls: [...upDown([9, 5, 10, 1]), ...both([9, 6, 1, 8]), ...all([4, 4, 2, 2])], gates: [[9, 8, 1, 4, 0], [18, 8, 1, 4, 1]], rivals: [{ at: [23, 18], facing: 'left' }] },
    { id: 'clockwork', name: 'Clockwork', apples: 14, step: 142, start: [3, 4], exit: [24, 16], walls: [[14, 0, 1, 20], [0, 10, 28, 1]], gates: [[14, 3, 1, 4, 0], [14, 13, 1, 4, 0], [5, 10, 4, 1, 1], [19, 10, 4, 1, 1]] },
    { id: 'boss-drake', name: 'Cinderjaw', apples: 12, step: 142, start: [4, 9], exit: [3, 16], hint: 'Leave the glowing rows before the fire comes.', walls: [...upDown([8, 4, 2, 2]), [15, 9, 2, 2]], boss: { kind: 'drake', at: [25, 8], size: [3, 3], axis: 'y', range: { x: [25, 25], y: [1, 16] } }, keepClear: [[24, 0, 4, 20]] },

    { id: 'drift', name: 'Drift', apples: 12, step: 144, start: [3, 10], exit: [25, 10], hint: 'Ice blocks wait for your body, but never run your head into one.', walls: [[13, 8, 2, 4]], movers: [{ at: [9, 2], size: [1, 3], axis: 'y', reach: 13 }, { at: [18, 2], size: [1, 3], axis: 'y', reach: 13, start: 13 }], rivals: [{ at: [24, 17], facing: 'left' }] },
    { id: 'ice-floes', name: 'Ice Floes', apples: 14, step: 142, start: [3, 2], exit: [14, 17], walls: both([6, 9, 3, 2]), movers: [{ at: [3, 5], size: [4, 1], axis: 'x', reach: 18 }, { at: [3, 14], size: [4, 1], axis: 'x', reach: 18, start: 18 }, { at: [13, 7], size: [2, 2], axis: 'y', reach: 4, ms: 420 }] },
    { id: 'avalanche', name: 'Avalanche', apples: 14, step: 140, start: [5, 1], exit: [14, 18], walls: upDown([5, 3, 18, 1]), movers: [{ at: [3, 6], size: [3, 1], axis: 'x', reach: 19, ms: 220 }, { at: [3, 9], size: [3, 2], axis: 'x', reach: 19, start: 19, ms: 300 }, { at: [3, 13], size: [3, 1], axis: 'x', reach: 19, start: 6, ms: 220 }] },
    { id: 'glacier-pass', name: 'Glacier Pass', apples: 15, step: 138, start: [2, 10], exit: [25, 4], walls: [[9, 0, 1, 6], [9, 14, 1, 6], [18, 0, 1, 6], [18, 14, 1, 6]], movers: [{ at: [9, 6], size: [1, 3], axis: 'y', reach: 5, ms: 340 }, { at: [18, 6], size: [1, 3], axis: 'y', reach: 5, start: 5, ms: 340 }, { at: [12, 3], size: [3, 1], axis: 'x', reach: 1, ms: 700 }] },
    { id: 'boss-mammoth', name: 'Old Tuskfrost', apples: 14, step: 140, start: [10, 1], exit: [13, 18], hint: 'It stamps, then charges straight across. Get out of its lane.', boss: { kind: 'mammoth', at: [0, 8], size: [4, 3], axis: 'x', range: { x: [0, 24], y: [3, 14] } }, keepClear: [[0, 0, 5, 20], [23, 0, 5, 20]] },

    { id: 'edge-of-space', name: 'Edge of Space', apples: 14, step: 138, start: [3, 9], exit: [13, 7], hint: 'No outer walls here: leave on one side, return on the other.', wrap: true, walls: [...all([5, 4, 5, 1]), [11, 9, 6, 2]], rivals: [{ at: [24, 14], facing: 'left' }] },
    { id: 'orbit', name: 'Orbit', apples: 15, step: 136, start: [3, 16], exit: [13, 3], wrap: true, walls: both([8, 8, 2, 4]), portals: [[[4, 4], [23, 15]]], movers: [{ at: [11, 6], size: [2, 1], axis: 'x', reach: 4, ms: 320 }, { at: [11, 13], size: [2, 1], axis: 'x', reach: 4, start: 4, ms: 320 }] },
    { id: 'event-horizon', name: 'Event Horizon', apples: 16, step: 134, start: [2, 9], exit: [14, 9], wrap: true, walls: both([8, 2, 1, 16]), gates: [[8, 7, 1, 6, 0], [19, 7, 1, 6, 1]], portals: [[[14, 4], [14, 15]]], rivals: [{ at: [25, 15], facing: 'left' }] },
    { id: 'serpent-star', name: 'The Serpent Star', apples: 20, step: 130, start: [2, 7], exit: [13, 9], wrap: true, walls: all([9, 5, 4, 1], [9, 5, 1, 4]), gates: [[13, 5, 2, 1, 0], [13, 14, 2, 1, 1]], portals: [[[4, 3], [23, 16]]], movers: [{ at: [6, 2], size: [3, 1], axis: 'x', reach: 13, ms: 240 }, { at: [6, 17], size: [3, 1], axis: 'x', reach: 13, start: 13, ms: 240 }] },
    { id: 'boss-serpent', name: 'The Void Serpent', apples: 16, step: 136, start: [4, 16], exit: [13, 9], hint: 'It hunts you. Keep turning, and never let it cut you off.', wrap: true, walls: all([8, 6, 2, 2]), boss: { kind: 'serpent', at: [22, 2], facing: 'left', length: 14 } },
].map((level, index) => ({ ...level, index, combo: COMBOS[index], world: WORLDS[Math.floor(index / 5)].id, number: index % 5 + 1 }));
