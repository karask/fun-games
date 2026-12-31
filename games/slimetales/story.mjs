// The story, told in short pages. `scene` is the world to show and `cast` who
// stands in it: 'slime', 'gem', 'light', 'shadow', 'friend' or a boss.
export const STORY = {
    start: [
        { scene: 0, cast: ['slime', 'light'], text: 'Deep under the hills, a great light kept every slime warm.' },
        { scene: 4, cast: ['shadow', 'light'], text: 'One cold night the Shadow Slime swallowed it, and the light broke into gems.' },
        { scene: 0, cast: ['slime', 'gem'], text: 'Somebody small set out to follow them, all the way down.' },
    ],
    world1: [{ scene: 1, cast: ['duchess'], text: 'The Mushroom Caves. The Duchess has been hoarding gems, and she hates sharing.' }],
    world2: [{ scene: 2, cast: ['boiler'], text: 'The Toxic Works. Something down here is burning gems for fuel.' }],
    world3: [{ scene: 3, cast: ['shellking'], text: 'The Crystal Cavern. Its king wears a crown of stolen light.' }],
    world4: [{ scene: 4, cast: ['shadow'], text: 'The Shadow Keep. It is very dark, and somebody inside is crying.' }],
    end: [
        { scene: 4, cast: ['slime', 'friend'], text: 'Without its anger, the Shadow was only a lonely slime. Nobody had ever asked it to stay.' },
        { scene: 0, cast: ['slime', 'light', 'friend'], text: 'So you asked. The light came home, and it was warm enough for everyone.' },
    ],
};
