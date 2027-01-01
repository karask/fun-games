// The story, told by the people Hermes delivers to. Kostas prints the last
// newspaper in a city where the sun has not come up for a year.

// Before the first level of each district.
export const CHAPTERS = [
    ['Morning, Hermes! Well, it should be morning. The sun has not come up for a year.',
        'I still print my newspaper every night, so people know that somebody is awake.',
        'But drones keep stealing it. Find each paper and take it to its reader. Good boy!'],
    ['That sweeper had a badge on its door: The Drone Factory. So they are the thieves!',
        'The people on the roofs can see far. Bring them the news, and listen to what they say.'],
    ['It is not a cloud, Hermes. It is smoke from the factory, and it hides the sun!',
        'The front gate is locked. But the old sewers run right under it.'],
    ['You are inside! A machine called the Foreman keeps the chimneys burning.',
        'Three friends are still in there. Take them the news, and then switch him off.']
];

// After the last boss.
export const ENDING = ['The machines have stopped. Listen, Hermes. How quiet it is!', 'And look up...',
    'The sun! Tomorrow\'s headline: GOOD DOG BRINGS BACK THE MORNING.'];

// What each reader says when the paper arrives, by level id.
export const THANKS = {
    0: 'Warm bread for you, Hermes! Now I can read while the oven works.',
    1: 'The news, and still dry! One souvlaki without the stick, for the dog.',
    2: 'The lights went out the day that factory opened. I always said so!',
    b0: 'You beat the Street Sweeper! Wait, what does that badge say?',
    3: 'My pigeons come home black with soot. Something is wrong up there.',
    4: 'I wash the same windows every day. It is soot, always soot.',
    5: 'I saw it through my telescope. That black cloud is smoke!',
    b1: 'Mother Drone is down! The factory has lost its eyes.',
    6: 'This goo comes from the factory too. Now the whole city will read about it.',
    7: 'Today I caught a boot, a tyre and something with teeth. Mind the big pool!',
    8: 'These pipes feed the factory. Follow the steam and you will come up inside.',
    b2: 'The way in is clear. Good boy! One more night.',
    9: 'I have guarded this door for a year, and nobody ever told me why.',
    10: 'I was built to steal newspapers. I would much rather read them.',
    11: 'I drew the plans of this place. Stop the Foreman, and the smoke stops too.',
    b3: 'You did it, Hermes!'
};

// Readers of the endless run take turns.
export const STREET_READERS = ['kostas', 'eleni', 'manolis', 'dina', 'aris', 'sofia', 'thanasis', 'irini', 'yiannis', 'petros', 'roula', 'unit7', 'maya'];
