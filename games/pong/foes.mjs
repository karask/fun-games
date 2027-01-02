// The championship: 20 opponents, four in each world. `world` is an arena id.
// How an opponent plays:
//   speed     how fast its paddle moves        reaction  seconds before it reads a shot
//   error     how far off a simple shot it may be
//   pace      extra error against a fast ball  bounce    extra error for each bounce
//   size      paddle length, 1 is normal       power     speed it adds to the ball (28 is normal)
//   style     'plain', 'away' from you, 'walls', 'spin' or 'wild'
//   home      where it waits: 'centre', 'mirror' (opposite you) or 'stay' (where it is)
const post = (x, y, r = 15, more) => ({ kind: 'post', x, y, r, ...more });
const pair = (x, y, r, more) => [post(x, y, r, more), post(800 - x, 1 - y, r, more)];
const bar = (x, y, half, more) => ({ kind: 'bar', x, y, half, r: 8, ...more });
const block = (x, y, half = .075) => ({ kind: 'block', x, y, half, r: 9 });
const flow = (x, y, w, h, push) => ({ kind: 'flow', x, y, w, h, push });
const boost = (x, y) => ({ kind: 'boost', x, y, r: 21 });
const portal = (x, y, x2, y2) => ({ kind: 'portal', x, y, x2, y2, r: 20 });

export const FOES = [
    { id: 'pip', name: 'Pip', world: 'skyline', color: '#4fe3ff', about: 'A delivery drone on its first day. Slow to react.', says: 'Parcel for you! It is a ball.',
        speed: 250, reaction: .32, error: 30, pace: 24, bounce: 8, things: [] },
    { id: 'dash', name: 'Dash', world: 'skyline', color: '#ffd23f', about: 'Very fast and very careless.', says: 'Blink and you lose.',
        speed: 620, reaction: .1, error: 37, pace: 29, bounce: 7, things: [post(400, .2), post(400, .8)] },
    { id: 'volt', name: 'Madame Volt', world: 'skyline', color: '#c77dff', about: 'Sends the ball where you are not.', says: 'Do try to keep up, darling.',
        speed: 340, reaction: .2, error: 29, pace: 25, bounce: 10, style: 'away', things: pair(300, .3, 16) },
    { id: 'rex', name: 'Big Rex', world: 'skyline', color: '#7dff8a', about: 'A huge paddle on slow legs. Make him run.', says: 'This is my roof.',
        speed: 190, reaction: .22, error: 36, pace: 29, bounce: 12, size: 1.4, things: [bar(400, .27, .07, { slide: .12, period: 5 }), bar(400, .73, .07, { slide: .12, period: 5, phase: Math.PI })] },

    { id: 'jelly', name: 'Jelly', world: 'lagoon', color: '#ff9df0', about: 'Drifts along in front of you.', says: 'Bloop. Bloop?',
        speed: 300, reaction: .24, error: 28, pace: 27, bounce: 9, home: 'mirror', things: [flow(400, .5, 170, 1, 620)] },
    { id: 'snapper', name: 'Snapper', world: 'lagoon', color: '#ff7a4f', about: 'Plays everything off the walls.', says: 'I only go sideways.',
        speed: 380, reaction: .18, error: 21, pace: 17, bounce: 4, style: 'walls', things: [...pair(290, .5, 15), flow(400, .22, 150, .44, -520), flow(400, .78, 150, .44, 520)] },
    { id: 'bubbles', name: 'Old Bubbles', world: 'lagoon', color: '#8dffb0', about: 'Never misses a slow ball. Hates a fast one.', says: 'I have been here since the last tide.',
        speed: 300, reaction: .2, error: 16, pace: 93, bounce: 11, size: 1.15, things: [post(400, .18, 20), post(400, .82, 20), boost(290, .5), boost(510, .5)] },
    { id: 'finn', name: 'Finn', world: 'lagoon', color: '#8fd0ff', about: 'Smells a gap and goes for it.', says: 'Dinner time.',
        speed: 470, reaction: .15, error: 20, pace: 18, bounce: 7, style: 'away', things: [flow(290, .5, 120, 1, 640), flow(510, .5, 120, 1, -640), post(400, .25, 16, { slide: .1, period: 4 }), post(400, .75, 16, { slide: .1, period: 4 })] },

    { id: 'cinder', name: 'Cinder', world: 'magma', color: '#ffb03a', about: 'Swipes at every ball to spin it.', says: 'Hot, hot, hot!',
        speed: 450, reaction: .18, error: 23, pace: 22, bounce: 9, style: 'spin', things: [boost(400, .22), boost(400, .78), ...pair(300, .5, 14)] },
    { id: 'slag', name: 'Slag', world: 'magma', color: '#ff8f6b', about: 'A wall of rock. Aim for the corners.', says: 'SLAG. NOT. MOVE. MUCH.',
        speed: 170, reaction: .2, error: 32, pace: 29, bounce: 10, size: 1.7, things: [bar(330, .3, .08), bar(470, .7, .08), boost(400, .5)] },
    { id: 'salma', name: 'Salma', world: 'magma', color: '#ffe14f', about: 'Lightning quick with a tiny paddle.', says: 'Too slow, softskin.',
        speed: 700, reaction: .08, error: 18, pace: 15, bounce: 6, size: .74, things: [bar(300, .5, .09, { slide: .26, period: 4.6 }), bar(500, .5, .09, { slide: .26, period: 4.6, phase: Math.PI })] },
    { id: 'anvil', name: 'Anvil', world: 'magma', color: '#d7dcf0', about: 'Hits harder than anyone so far.', says: 'Every ball is a nail.',
        speed: 380, reaction: .17, error: 22, pace: 19, bounce: 10, power: 75, things: [post(400, .2, 18), post(400, .8, 18), bar(400, .5, .06, { slide: .08, period: 3.2 })] },

    { id: 'flurry', name: 'Flurry', world: 'aurora', color: '#e6f7ff', about: 'Waits where the last ball left her.', says: 'Catch me on the ice!',
        speed: 560, reaction: .13, error: 23, pace: 22, bounce: 10, home: 'stay', things: [block(400, .14), block(400, .32), block(400, .68), block(400, .86)] },
    { id: 'tusk', name: 'Tusk', world: 'aurora', color: '#ffc9a3', about: 'Steady as a glacier, and as slow to turn.', says: 'Mind the moustache.',
        speed: 230, reaction: .16, error: 26, pace: 31, bounce: 10, size: 1.35, things: [block(330, .2), block(330, .5), block(330, .8), block(470, .2), block(470, .5), block(470, .8)] },
    { id: 'hoot', name: 'Hoot', world: 'aurora', color: '#b9a8ff', about: 'Reads straight shots perfectly. Use the walls.', says: 'I saw that coming. Who? You.',
        speed: 440, reaction: .09, error: 5, pace: 13, bounce: 24, style: 'away', things: [bar(400, .5, .07, { slide: .3, period: 6 }), block(280, .15), block(280, .85), block(520, .15), block(520, .85)] },
    { id: 'yeti', name: 'Grumble', world: 'aurora', color: '#7fe0ff', about: 'Strong arms, short temper.', says: 'WHO. WOKE. GRUMBLE.',
        speed: 400, reaction: .15, error: 24, pace: 24, bounce: 11, size: 1.2, power: 62, things: [...pair(300, .28, 17), block(400, .16), block(400, .84), ...pair(300, .72, 17)] },

    { id: 'zib', name: 'Zib', world: 'orbit', color: '#a6ff4f', about: 'Nobody knows where the ball will go. Not even Zib.', says: 'Zib zib! Zib?',
        speed: 560, reaction: .12, error: 17, pace: 17, bounce: 8, style: 'wild', things: [portal(310, .22, 490, .78), portal(310, .78, 490, .22)] },
    { id: 'comet', name: 'Comet', world: 'orbit', color: '#ffb46b', about: 'Fires shots that leave a dent.', says: 'Ten, nine, oh never mind.',
        speed: 520, reaction: .13, error: 19, pace: 16, bounce: 9, power: 70, things: [0, 2.094, 4.189].map(phase => post(400, .5, 14, { circle: 130, period: 9, phase })) },
    { id: 'nebula', name: 'Nebula', world: 'orbit', color: '#ff8fe8', about: 'Spins the ball with all eight arms.', says: 'Look into my eyes. All of them.',
        speed: 600, reaction: .1, error: 15, pace: 14, bounce: 7, style: 'spin', size: 1.1, things: [portal(400, .14, 400, .86), post(400, .5, 14, { circle: 96, period: 7 }), post(400, .5, 14, { circle: 96, period: 7, phase: Math.PI })] },
    { id: 'nova', name: 'Captain Nova', world: 'orbit', color: '#fff27a', about: 'Champion of five worlds. No weak side.', says: 'Show me what the others saw.',
        speed: 620, reaction: .09, error: 15, pace: 15, bounce: 7, style: 'away', power: 46, things: [portal(290, .2, 510, .8), boost(400, .22), boost(400, .78), post(400, .5, 15, { circle: 74, period: 6 }), post(400, .5, 15, { circle: 74, period: 6, phase: Math.PI })] },
];
export const foesOf = world => FOES.filter(foe => foe.world === world);
