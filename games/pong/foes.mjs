// The championship: in each world four opponents, then a boss. `world` is an arena id.
// How an opponent plays:
//   speed     how fast its paddle moves        reaction  seconds before it reads a shot
//   error     how far off a simple shot it may be
//   pace      extra error against a fast ball  bounce    extra error for each bounce
//   size      paddle length, 1 is normal       power     speed it adds to the ball (28 is normal)
//   style     'plain', 'away' from you, 'walls', 'spin' or 'wild'
//   smash     whether it uses a full charge    moves     what a boss does (boss-moves.mjs)
//   home      where it waits: 'centre', 'mirror' (opposite you) or 'stay' (where it is)
const post = (x, y, r = 15, more) => ({ kind: 'post', x, y, r, ...more });
const pair = (x, y, r, more) => [post(x, y, r, more), post(800 - x, 1 - y, r, more)];
const bar = (x, y, half, more) => ({ kind: 'bar', x, y, half, r: 8, ...more });
const block = (x, y, half = .075) => ({ kind: 'block', x, y, half, r: 9 });
// A block that a boss calls up; it starts out shattered.
const guard = (x, y) => ({ ...block(x, y, .07), summoned: true });
const flow = (x, y, w, h, push) => ({ kind: 'flow', x, y, w, h, push });
const boost = (x, y) => ({ kind: 'boost', x, y, r: 21 });
const portal = (x, y, x2, y2) => ({ kind: 'portal', x, y, x2, y2, r: 20 });

export const FOES = [
    { id: 'pip', name: 'Pip', world: 'skyline', color: '#4fe3ff', about: 'A delivery drone on its first day. Slow to react.', says: 'Parcel for you! It is a ball.',
        speed: 250, reaction: .32, error: 30, pace: 24, bounce: 8, things: [] },
    { id: 'dash', name: 'Dash', world: 'skyline', color: '#ffd23f', about: 'Very fast and very careless.', says: 'Blink and you lose.',
        speed: 620, reaction: .1, error: 37, pace: 29, bounce: 7, things: [post(400, .2), post(400, .8)] },
    { id: 'volt', name: 'Madame Volt', world: 'skyline', color: '#c77dff', about: 'Sends the ball where you are not.', says: 'Do try to keep up, darling.',
        speed: 340, reaction: .2, error: 28, pace: 24, bounce: 9, style: 'away', things: pair(300, .3, 16) },
    { id: 'rex', name: 'Big Rex', world: 'skyline', color: '#7dff8a', about: 'A huge paddle on slow legs. Make him run.', says: 'This is my roof.',
        speed: 190, reaction: .22, error: 44, pace: 35, bounce: 15, size: 1.4, things: [bar(400, .27, .07, { slide: .12, period: 5 }), bar(400, .73, .07, { slide: .12, period: 5, phase: Math.PI })] },
    { id: 'overseer', name: 'The Overseer', world: 'skyline', boss: true, color: '#ff6a5e', about: 'Boss. Calls a wall of drones to guard its goal.', says: 'This airspace is closed.',
        speed: 330, reaction: .18, error: 27, pace: 23, bounce: 9, size: 1.35, smash: true, moves: [{ kind: 'summon', every: 7 }],
        things: [guard(610, .14), guard(610, .38), guard(610, .62), guard(610, .86), bar(400, .5, .07, { slide: .3, period: 6.5 })] },

    { id: 'jelly', name: 'Jelly', world: 'lagoon', color: '#ff9df0', about: 'Drifts along in front of you.', says: 'Bloop. Bloop?',
        speed: 300, reaction: .24, error: 28, pace: 27, bounce: 9, home: 'mirror', things: [flow(400, .5, 170, 1, 620)] },
    { id: 'snapper', name: 'Snapper', world: 'lagoon', color: '#ff7a4f', about: 'Plays everything off the walls.', says: 'I only go sideways.',
        speed: 380, reaction: .18, error: 22, pace: 17, bounce: 4, style: 'walls', things: [...pair(290, .5, 15), flow(400, .22, 150, .44, -520), flow(400, .78, 150, .44, 520)] },
    { id: 'bubbles', name: 'Old Bubbles', world: 'lagoon', color: '#8dffb0', about: 'Never misses a slow ball. Hates a fast one.', says: 'I have been here since the last tide.',
        speed: 300, reaction: .2, error: 15, pace: 85, bounce: 10, size: 1.15, things: [post(400, .18, 20), post(400, .82, 20), boost(290, .5), boost(510, .5)] },
    { id: 'finn', name: 'Finn', world: 'lagoon', color: '#8fd0ff', about: 'Smells a gap and goes for it.', says: 'Dinner time.',
        speed: 470, reaction: .15, error: 19, pace: 17, bounce: 7, style: 'away', things: [flow(290, .5, 120, 1, 640), flow(510, .5, 120, 1, -640), post(400, .25, 16, { slide: .1, period: 4 }), post(400, .75, 16, { slide: .1, period: 4 })] },
    { id: 'krakka', name: 'Queen Krakka', world: 'lagoon', boss: true, color: '#ff8a5c', about: 'Boss. Clouds the water with ink. Remember where the ball went.', says: 'Lights out, little fish.',
        speed: 420, reaction: .15, error: 39, pace: 35, bounce: 14, size: 1.3, smash: true, moves: [{ kind: 'ink', count: 3, every: 6.5 }],
        things: [flow(300, .5, 130, 1, 560), flow(500, .5, 130, 1, -560)] },

    { id: 'cinder', name: 'Cinder', world: 'magma', color: '#ffb03a', about: 'Swipes at every ball to spin it.', says: 'Hot, hot, hot!',
        speed: 450, reaction: .18, error: 30, pace: 29, bounce: 12, style: 'spin', things: [boost(400, .22), boost(400, .78), ...pair(300, .5, 14)] },
    { id: 'slag', name: 'Slag', world: 'magma', color: '#ff8f6b', about: 'A wall of rock. Aim for the corners.', says: 'SLAG. NOT. MOVE. MUCH.',
        speed: 170, reaction: .2, error: 35, pace: 32, bounce: 11, size: 1.7, things: [bar(330, .3, .08), bar(470, .7, .08), boost(400, .5)] },
    { id: 'salma', name: 'Salma', world: 'magma', color: '#ffe14f', about: 'Lightning quick with a tiny paddle.', says: 'Too slow, softskin.',
        speed: 700, reaction: .08, error: 18, pace: 15, bounce: 6, size: .74, things: [bar(300, .5, .09, { slide: .26, period: 4.6 }), bar(500, .5, .09, { slide: .26, period: 4.6, phase: Math.PI })] },
    { id: 'anvil', name: 'Anvil', world: 'magma', color: '#d7dcf0', about: 'Hits harder than anyone so far.', says: 'Every ball is a nail.',
        speed: 380, reaction: .17, error: 23, pace: 20, bounce: 11, power: 75, smash: true, things: [post(400, .2, 18), post(400, .8, 18), bar(400, .5, .06, { slide: .08, period: 3.2 })] },
    { id: 'pyrax', name: 'Pyrax', world: 'magma', boss: true, color: '#ffa92e', about: 'Boss. Breathes fire at your paddle. Step aside or it shrinks.', says: 'Come closer. You look cold.',
        speed: 440, reaction: .14, error: 32, pace: 28, bounce: 12, size: 1.3, power: 46, smash: true, moves: [{ kind: 'shots', effect: 'shrink', count: 1, speed: 330, every: 4.6 }],
        things: [...pair(330, .26, 17), boost(400, .5)] },

    { id: 'flurry', name: 'Flurry', world: 'aurora', color: '#e6f7ff', about: 'Waits where the last ball left her.', says: 'Catch me on the ice!',
        speed: 560, reaction: .13, error: 24, pace: 23, bounce: 10, home: 'stay', things: [block(400, .14), block(400, .32), block(400, .68), block(400, .86)] },
    { id: 'tusk', name: 'Tusk', world: 'aurora', color: '#ffc9a3', about: 'Steady as a glacier, and as slow to turn.', says: 'Mind the moustache.',
        speed: 230, reaction: .16, error: 23, pace: 27, bounce: 9, size: 1.35, things: [block(330, .2), block(330, .5), block(330, .8), block(470, .2), block(470, .5), block(470, .8)] },
    { id: 'hoot', name: 'Hoot', world: 'aurora', color: '#b9a8ff', about: 'Reads straight shots perfectly. Use the walls.', says: 'I saw that coming. Who? You.',
        speed: 440, reaction: .09, error: 5, pace: 14, bounce: 26, style: 'away', things: [bar(400, .5, .07, { slide: .3, period: 6 }), block(280, .15), block(280, .85), block(520, .15), block(520, .85)] },
    { id: 'yeti', name: 'Grumble', world: 'aurora', color: '#7fe0ff', about: 'Strong arms, short temper.', says: 'WHO. WOKE. GRUMBLE.',
        speed: 400, reaction: .15, error: 27, pace: 27, bounce: 12, size: 1.2, power: 62, smash: true, things: [...pair(300, .28, 17), block(400, .16), block(400, .84), ...pair(300, .72, 17)] },
    { id: 'rime', name: 'Empress Rime', world: 'aurora', boss: true, color: '#a9f0ff', about: 'Boss. Her shards slow you down, and her ice grows back.', says: 'Kneel, or freeze standing.',
        speed: 500, reaction: .12, error: 18, pace: 17, bounce: 7, size: 1.2, style: 'away', smash: true, moves: [{ kind: 'shots', effect: 'freeze', count: 2, speed: 300, every: 5 }, { kind: 'summon', every: 4 }],
        things: [guard(600, .25), guard(600, .5), guard(600, .75), ...pair(320, .24, 16)] },

    { id: 'zib', name: 'Zib', world: 'orbit', color: '#a6ff4f', about: 'Nobody knows where the ball will go. Not even Zib.', says: 'Zib zib! Zib?',
        speed: 560, reaction: .12, error: 18, pace: 18, bounce: 9, style: 'wild', things: [portal(310, .22, 490, .78), portal(310, .78, 490, .22)] },
    { id: 'comet', name: 'Comet', world: 'orbit', color: '#ffb46b', about: 'Fires shots that leave a dent.', says: 'Ten, nine, oh never mind.',
        speed: 520, reaction: .13, error: 20, pace: 16, bounce: 9, power: 70, smash: true, things: [0, 2.094, 4.189].map(phase => post(400, .5, 14, { circle: 130, period: 9, phase })) },
    { id: 'nebula', name: 'Nebula', world: 'orbit', color: '#ff8fe8', about: 'Spins the ball with all eight arms.', says: 'Look into my eyes. All of them.',
        speed: 600, reaction: .1, error: 21, pace: 20, bounce: 10, style: 'spin', size: 1.1, things: [portal(400, .14, 400, .86), post(400, .5, 14, { circle: 96, period: 7 }), post(400, .5, 14, { circle: 96, period: 7, phase: Math.PI })] },
    { id: 'nova', name: 'Captain Nova', world: 'orbit', color: '#fff27a', about: 'Champion of five worlds. No weak side.', says: 'Show me what the others saw.',
        speed: 620, reaction: .09, error: 15, pace: 15, bounce: 7, style: 'away', power: 46, smash: true, things: [portal(290, .2, 510, .8), boost(400, .22), boost(400, .78), post(400, .5, 15, { circle: 74, period: 6 }), post(400, .5, 15, { circle: 74, period: 6, phase: Math.PI })] },
    { id: 'maw', name: 'The Hollow Star', world: 'orbit', boss: true, color: '#d9a6ff', about: 'Last boss. Its pull bends every shot, and one ball becomes three.', says: 'All orbits end in me.',
        speed: 600, reaction: .09, error: 28, pace: 26, bounce: 12, size: 1.25, style: 'away', power: 40, smash: true, moves: [{ kind: 'split', every: 7 }, { kind: 'shots', effect: 'shrink', count: 2, speed: 340, every: 5 }],
        things: [{ kind: 'well', x: 400, y: .5, r: 190, pull: 1500 }, post(400, .5, 13, { circle: 150, period: 8 }), post(400, .5, 13, { circle: 150, period: 8, phase: Math.PI })] },
];
export const foesOf = world => FOES.filter(foe => foe.world === world);
