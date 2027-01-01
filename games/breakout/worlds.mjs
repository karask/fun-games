// Five worlds of four levels and a boss. The seven colors are the brick colors 1 to 7 of the level data.
export const LEVELS_PER_WORLD = 5;
export const WORLDS = [
    { id: 'city', name: 'Neon City', accent: '#35e6ff', second: '#ff4fa8', deep: '#0a0820',
        colors: ['#19dcff', '#8a5cff', '#ff3f9e', '#ffbe3a', '#ff4a55', '#38ec96', '#ff86c0'] },
    { id: 'reef', name: 'Sunken Reef', accent: '#4dffd8', second: '#ff7a68', deep: '#03202c',
        colors: ['#2af0cc', '#3c8dff', '#ff6f5e', '#ffd070', '#ff5c9a', '#8cf56a', '#b08cff'] },
    { id: 'forge', name: 'Ember Forge', accent: '#ffb347', second: '#ff5436', deep: '#1a0706',
        colors: ['#ff8b2b', '#e8344a', '#ffd23d', '#ff5fa0', '#ff5a1f', '#b667ff', '#ffc9a0'] },
    { id: 'ice', name: 'Aurora Ice', accent: '#a9f0ff', second: '#6dffb8', deep: '#061030',
        colors: ['#8fe4ff', '#4f8dff', '#5cffb2', '#c79bff', '#ff8fd2', '#2fd9d2', '#e4f4ff'] },
    { id: 'void', name: 'Deep Void', accent: '#c9a2ff', second: '#ffcf6b', deep: '#0a0418',
        colors: ['#9f62ff', '#ff4fd2', '#4d83ff', '#ffcb54', '#ff5470', '#54f2ff', '#a9f45e'] },
];
export const worldOf = level => WORLDS[Math.min(WORLDS.length - 1, Math.floor((level - 1) / LEVELS_PER_WORLD))];
