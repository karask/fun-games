// The five unlockable ships, in the same units as art.mjs, nose pointing right.
export const SHIP_LOOKS = { // engine positions in ship units, flame and glow colours
    vanguard: { jets: [[-66, 25], [-66, -25]], flame: '#2b7dff', glow: '#1fb9c9' },
    kestrel: { jets: [[-58, 0]], flame: '#ff8a1f', glow: '#d98a2b' },
    bulwark: { jets: [[-60, 34], [-60, 12], [-60, -12], [-60, -34]], flame: '#3f7dff', glow: '#3f7dd9' },
    tempest: { jets: [[-54, 18], [-54, -18]], flame: '#9a5cff', glow: '#8f6bff' },
    hive: { jets: [[-64, 16], [-64, -16]], flame: '#25c27a', glow: '#2fbf7c' },
    eclipse: { jets: [[-52, 9], [-52, -9]], flame: '#ff2f8f', glow: '#c42f8a' }
};
export function shipSprites({ plate, neon, orb, both }) {
    const glass = (c, d, tint, axis = [0, -10, 0, 10]) => {
        const path = new Path2D(d), g = c.createLinearGradient(...axis);
        g.addColorStop(0, '#08121f'); g.addColorStop(.5, tint); g.addColorStop(1, '#08121f');
        c.fillStyle = g; c.fill(path); c.strokeStyle = '#050b14'; c.lineWidth = 2.5; c.stroke(path);
    };
    const shine = (c, d) => { c.fillStyle = '#ffffffb8'; c.fill(new Path2D(d)); };
    return {
        // A slim interceptor with forward-swept wings.
        'ship-kestrel'(c) {
            const N = '#ffb64a';
            both(c, () => {
                plate(c, 'M-34 8L-20 14L26 66L40 70L22 34L8 10Z', '#c05a2a', '#3f1512', { axis: [-10, 8, 10, 70] });
                plate(c, 'M14 56L40 84L44 66L30 52Z', '#ffe9c4', '#a8632c', { axis: [0, 52, 0, 84] });
                neon(c, 'M-24 14L22 60', N, 3); neon(c, 'M-8 14L18 42', '#ff6a3c', 2);
                plate(c, 'M-30 9L-62 34L-58 18L-46 7Z', '#8c3a22', '#2d0f0f', { axis: [0, 7, 0, 34] });
                neon(c, 'M-36 13L-58 30', N, 2);
            });
            plate(c, 'M-44 -10L-60 -8L-60 8L-44 10Z', '#5b6a78', '#131b26', { axis: [0, -10, 0, 10] });
            plate(c, 'M96 0C66 -7 38 -13 4 -14L-44 -11L-52 0L-44 11L4 14C38 13 66 7 96 0Z', '#fff1d8', '#9a5a30', { axis: [0, -14, 0, 14] });
            plate(c, 'M96 0C82 -4 70 -6 60 -8L54 0L60 8C70 6 82 4 96 0Z', '#d2542c', '#4d1713', { axis: [0, -8, 0, 8] });
            glass(c, 'M54 0C46 -7 34 -9 20 -7Q14 0 20 7C34 9 46 7 54 0Z', '#ffc33d'); shine(c, 'M46 -2C40 -6 32 -7 24 -5Q32 -5 46 -2Z');
            neon(c, 'M-44 0L-24 0', N, 3);
        },
        // A gun fortress with heavy side armour.
        'ship-bulwark'(c) {
            const N = '#6fb4ff';
            both(c, () => {
                plate(c, 'M34 26L42 42L34 64L-36 70L-58 58L-58 22Z', '#4c6fa8', '#14203d', { axis: [0, 22, 0, 70] });
                plate(c, 'M50 40L62 48L58 66L30 78L-20 80L-10 64L32 56Z', '#dbe9ff', '#51709f', { axis: [0, 40, 10, 80] });
                neon(c, 'M28 32L30 52L-44 58', N, 3);
                for (const y of [34, 12]) plate(c, `M-54 ${y - 9}L-66 ${y - 7}L-66 ${y + 7}L-54 ${y + 9}Z`, '#5b6a80', '#101827', { axis: [0, y - 9, 0, y + 9] });
                plate(c, 'M20 12L58 12L58 20L20 24Z', '#9fb4cf', '#2c3d59', { axis: [0, 12, 0, 24] });
                c.fillStyle = '#ffc23d'; for (const x of [-34, -20, -6]) c.fillRect(x, 42, 8, 4);
            });
            plate(c, 'M66 0L54 -18L20 -28L-46 -28L-56 -14L-56 14L-46 28L20 28L54 18Z', '#7f9fd0', '#1f3157', { axis: [0, -28, 0, 28] });
            plate(c, 'M66 0L54 -18L40 -22L44 0L40 22L54 18Z', '#e6f0ff', '#5b79a8', { axis: [0, -22, 0, 22] });
            glass(c, 'M42 0L34 -11L14 -12L10 0L14 12L34 11Z', '#58c8ff'); shine(c, 'M34 -8L17 -9L16 -5L32 -5Z');
            neon(c, 'M-46 -16L-22 -16M-46 16L-22 16M-46 0L-30 0', N, 2.6);
        },
        // Twin lightning prongs around an exposed coil.
        'ship-tempest'(c) {
            const N = '#b79bff';
            both(c, () => {
                plate(c, 'M-44 10C-30 44 10 52 78 30C44 34 14 28 -2 12Z', '#6a4fc0', '#1f1450', { axis: [0, 10, 0, 48] });
                neon(c, 'M-28 24C-8 40 24 42 66 32', N, 3);
                plate(c, 'M-30 30L-58 70L-34 62L-10 42Z', '#e4dcff', '#5d4a9c', { axis: [0, 30, -10, 70] });
                neon(c, 'M-24 38L-46 64', '#6fd6ff', 2);
                plate(c, 'M-40 10L-56 11L-56 25L-36 26Z', '#58607e', '#14182a', { axis: [0, 10, 0, 26] });
                orb(c, 78, 30, 5, '#9fe4ff');
            });
            neon(c, 'M76 26L68 14L80 8L70 0L80 -8L68 -14L76 -26', '#8fdcff', 2, 14);
            plate(c, 'M52 0C40 -12 20 -18 -4 -17L-42 -12L-52 0L-42 12L-4 17C20 18 40 12 52 0Z', '#efeaff', '#54438f', { axis: [0, -18, 0, 18] });
            glass(c, 'M42 0C34 -8 22 -10 10 -8Q5 0 10 8C22 10 34 8 42 0Z', '#a45cff'); shine(c, 'M35 -3C29 -6 22 -7 14 -6Q22 -5 35 -3Z');
            for (const x of [-38, -30, -22]) neon(c, `M${x} -9L${x} 9`, N, 2.4);
        },
        // A broad mother ship with launch bays.
        'ship-hive'(c) {
            const N = '#63f5a0';
            both(c, () => {
                plate(c, 'M40 16C34 50 4 76 -38 78L-30 62L-58 58L-40 42L-62 30L-40 14Z', '#2f8a62', '#0b2c26', { axis: [0, 14, -10, 78] });
                neon(c, 'M32 24C24 48 2 64 -24 68', N, 3);
                for (const [x, y] of [[8, 40], [-16, 50], [-14, 28]]) {
                    plate(c, `M${x + 11} ${y}L${x + 5} ${y + 9}L${x - 6} ${y + 9}L${x - 11} ${y}L${x - 6} ${y - 9}L${x + 5} ${y - 9}Z`, '#0e3a30', '#04110f', { axis: [0, y - 9, 0, y + 9] });
                    orb(c, x, y, 4, N);
                }
                plate(c, 'M-46 8L-66 9L-66 23L-46 24Z', '#56706a', '#101c1b', { axis: [0, 8, 0, 24] });
                plate(c, 'M44 10L74 20L66 28L38 24Z', '#dbffea', '#4c8f70', { axis: [0, 10, 0, 28] });
            });
            plate(c, 'M68 0C58 -14 36 -22 4 -22L-46 -16L-58 0L-46 16L4 22C36 22 58 14 68 0Z', '#dcfbea', '#2f6b54', { axis: [0, -22, 0, 22] });
            plate(c, 'M0 -14L-34 -11L-42 0L-34 11L0 14L8 0Z', '#3f9a72', '#103a2e', { axis: [0, -14, 0, 14] });
            glass(c, 'M58 0C50 -9 36 -12 22 -10Q16 0 22 10C36 12 50 9 58 0Z', '#2fe08c'); shine(c, 'M50 -3C44 -7 35 -9 27 -7Q36 -6 50 -3Z');
            neon(c, 'M-36 0L-8 0', N, 3);
        },
        // A dark crescent blade.
        'ship-eclipse'(c) {
            const N = '#ff5fb0';
            both(c, () => {
                plate(c, 'M-10 8C-34 34 -24 66 44 88C14 60 14 34 34 10Z', '#4a2350', '#12081c', { axis: [-20, 8, 20, 80] });
                neon(c, 'M34 12C16 34 16 58 40 84', N, 3.4);
                neon(c, 'M-10 14C-24 34 -18 54 12 70', '#8a4dff', 2);
                plate(c, 'M-20 12L-60 40L-50 20L-64 12L-36 6Z', '#3a1a44', '#0d0616', { axis: [0, 6, 0, 40] });
                neon(c, 'M-26 14L-54 34', N, 2);
                plate(c, 'M-34 3L-54 4L-54 15L-34 14Z', '#5a5068', '#120e1c', { axis: [0, 3, 0, 15] });
            });
            plate(c, 'M74 0C52 -7 34 -15 8 -16L-30 -12L-44 0L-30 12L8 16C34 15 52 7 74 0Z', '#7a4a86', '#1a0d26', { axis: [0, -16, 0, 16] });
            plate(c, 'M74 0C60 -4 50 -7 42 -10L36 0L42 10C50 7 60 4 74 0Z', '#ffd3ea', '#9a4a7c', { axis: [0, -10, 0, 10] });
            glass(c, 'M36 0C30 -8 18 -10 6 -8Q1 0 6 8C18 10 30 8 36 0Z', '#ff3f9c'); shine(c, 'M29 -3C24 -6 17 -7 10 -6Q18 -5 29 -3Z');
            orb(c, -18, 0, 7, N); neon(c, 'M-30 -7L-10 -10M-30 7L-10 10', N, 2);
        }
    };
}
