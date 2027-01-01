// The five bosses and the later enemies, in the same units as art.mjs.
export const BOSS_COLORS = { queen: '#ffb44a', oracle: '#c77bff', colossus: '#ff7a3c', hydra: '#a8f03c', emperor: '#ff4f7b' };
const TAU = Math.PI * 2;
export function bossSprites({ plate, neon, orb, both, limb }) {
    const eye = (c, x, y, r, iris, slit = .3) => {
        const g = c.createRadialGradient(x - r * .2, y - r * .2, 0, x, y, r);
        g.addColorStop(0, '#fff'); g.addColorStop(.7, '#ffe9f4'); g.addColorStop(1, '#8a4a86');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        c.strokeStyle = '#0b0714'; c.lineWidth = 2; c.stroke();
        orb(c, x + r * .25, y, r * .58, iris, '#fff0b0');
        c.fillStyle = '#12031a'; c.beginPath(); c.ellipse(x + r * .35, y, r * slit * .6, r * .42, 0, 0, TAU); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(x + r * .02, y - r * .3, r * .16, 0, TAU); c.fill();
    };
    return {
        // A living egg sac with three hatchlings inside.
        brood(c, t) {
            const N = '#b4f03c', b = Math.sin(t * TAU);
            both(c, s => {
                for (const [x, a] of [[24, .7], [-4, 1.4], [-30, 2.2]]) {
                    const k = Math.sin(t * TAU + x + s) * .12;
                    limb(c, [[x, 30], [x + Math.cos(a + k) * 34, 30 + Math.sin(a + k) * 24], [x + Math.cos(a + k) * 44, 62 + k * 20]], [9, 6], '#36521a', '#dcff8e');
                }
            });
            const r = 47 + b * 2;
            plate(c, `M${r + 4} 0C${r} 30 22 ${r} -8 ${r}C-40 ${r - 4} -56 22 -54 0C-56 -22 -40 -${r - 4} -8 -${r}C22 -${r} ${r} -30 ${r + 4} 0Z`, '#7fae34', '#20380f', { axis: [0, -50, 0, 50] });
            for (const [x, y, a] of [[10, -20, .4], [14, 20, -.4], [-24, 0, 3]]) {
                c.save(); c.translate(x, y); c.rotate(a + b * .08);
                const g = c.createRadialGradient(0, 0, 2, 0, 0, 20);
                g.addColorStop(0, '#f6ffb0'); g.addColorStop(.6, '#a5d83a'); g.addColorStop(1, '#3d6a14');
                c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 20, 15, 0, 0, TAU); c.fill(); c.strokeStyle = '#17290a'; c.lineWidth = 2; c.stroke();
                c.fillStyle = '#1b3309'; c.beginPath(); c.ellipse(1, 0, 11, 7, 0, 0, TAU); c.fill();
                orb(c, 7, -3, 2.4, '#ff5a6e'); orb(c, 7, 3, 2.4, '#ff5a6e');
                c.restore();
            }
            neon(c, 'M-46 20Q-20 42 14 40M-46 -20Q-20 -42 14 -40', N, 2.4);
            both(c, () => plate(c, 'M40 8C56 6 66 12 72 22C58 24 46 22 38 16Z', '#f0ffc0', '#5f7f24', { axis: [0, 6, 0, 24] }));
            both(c, () => orb(c, 42, 7, 4.5, '#ff5a6e'));
        },
        mite(c, t) {
            const k = Math.sin(t * TAU) * 10;
            both(c, s => { for (const x of [22, 0, -22]) limb(c, [[x, 22], [x + 8 + k * s, 50], [x - 4 + k * s, 72]], [11, 8], '#36521a', '#dcff8e'); });
            plate(c, 'M50 0C46 30 10 38 -20 34C-52 28 -60 12 -58 0C-60 -12 -52 -28 -20 -34C10 -38 46 -30 50 0Z', '#a5d83a', '#2f5212', { axis: [0, -36, 0, 36] });
            neon(c, 'M-44 0L16 0', '#e4ff8a', 5);
            both(c, () => { plate(c, 'M44 6L74 18L46 24Z', '#f0ffc0', '#5f7f24', { axis: [0, 6, 0, 24] }); orb(c, 34, 14, 7, '#ff5a6e'); });
        },
        // A walking shield generator. The shield itself is drawn live.
        warden(c, t) {
            const N = '#5aa2ff';
            both(c, s => {
                for (const [x, d] of [[20, 20], [-26, -20]]) {
                    const k = Math.sin(t * TAU + (s > 0 ? 0 : Math.PI) + x) * 7;
                    limb(c, [[x, 26], [x + d * .6 + k, 50], [x + d + k, 68]], [16, 13], '#26406c', '#a9d0ff');
                    plate(c, `M${x + d + k - 12} 62L${x + d + k + 14} 62L${x + d + k + 9} 78L${x + d + k - 8} 78Z`, '#6f8fbf', '#1a2b4d', { axis: [0, 62, 0, 78] });
                }
            });
            plate(c, 'M34 -38L52 -18L52 18L34 38L-34 42L-54 22L-54 -22L-34 -42Z', '#5d83bd', '#162544', { axis: [0, -42, 0, 42] });
            both(c, () => {
                plate(c, 'M28 14L44 24L30 40L-28 42L-40 28L-20 14Z', '#8fb4e6', '#274170', { axis: [0, 14, 0, 42] });
                plate(c, 'M40 16L70 20L70 32L44 34Z', '#d2e5ff', '#46659a', { axis: [0, 16, 0, 34] });
                orb(c, 70, 26, 5, N); neon(c, 'M-28 28L24 28', N, 2.6);
                c.fillStyle = '#ffb13d'; for (const x of [-16, -4, 8]) c.fillRect(x, 33, 6, 4);
            });
            plate(c, 'M-36 -12L-60 -16L-66 0L-60 16L-36 12Z', '#3d5a8c', '#0f1a33', { axis: [0, -16, 0, 16] });
            neon(c, 'M-56 -8L-56 8', '#ff7a4d', 4);
            plate(c, 'M24 -13L44 -8L44 8L24 13L-22 13L-30 0L-22 -13Z', '#c9defa', '#3a5688', { axis: [0, -13, 0, 13] });
            orb(c, 0, 0, 10, N); neon(c, 'M38 -5L38 5', '#ff5a6e', 4);
        },
        queen(c, t) {
            const N = BOSS_COLORS.queen, flap = Math.sin(t * TAU);
            both(c, () => {
                for (const [x, turn, size] of [[14, .3, 1.02], [0, .75, .95], [-14, 1.2, .72]]) {
                    c.save(); c.translate(x, 14); c.rotate(turn + flap * .14); c.scale(size, size);
                    const wing = new Path2D('M0 0C4 34 -4 70 -30 92C-52 76 -40 30 -14 -4Z'), g = c.createLinearGradient(0, 0, -28, 90);
                    g.addColorStop(0, '#fff6cfd8'); g.addColorStop(.45, '#ffab4599'); g.addColorStop(1, '#ff3f6a70');
                    c.fillStyle = g; c.fill(wing); neon(c, wing, N, 1.6, 7);
                    c.strokeStyle = '#fff2c0a0'; c.lineWidth = 1; c.stroke(new Path2D('M-5 4Q-8 46 -28 84M-7 34L-36 40M-10 54L-39 62M-17 70L-34 76M-6 16L-26 18'));
                    c.restore();
                }
                for (const [x, a] of [[16, .5], [2, 1.5], [-12, 2.3]]) limb(c, [[x, 14], [x + Math.cos(a) * 26, 34 + flap * 2], [x + Math.cos(a) * 46, 48 - flap * 3]], [6, 4], '#5c2a14', '#ffd98a');
            });
            // Swollen, striped abdomen with glowing brood cells.
            for (const [x, r] of [[-88, 9], [-76, 17], [-60, 24], [-42, 27], [-24, 23]]) {
                plate(c, `M${x + 14} 0C${x + 14} ${r} ${x - 7} ${r} ${x - 15} 0C${x - 7} -${r} ${x + 14} -${r} ${x + 14} 0Z`, '#ffb640', '#5e210f', { axis: [0, -r, 0, r] });
                both(c, () => orb(c, x + 1, r * .5, r * .11, '#ff5f4a'));
            }
            neon(c, 'M-98 0L-108 0', '#ff4f5a', 4);
            plate(c, 'M28 0C26 22 6 27 -14 20Q-20 0 -14 -20C6 -27 26 -22 28 0Z', '#8a4420', '#2a100e', { axis: [0, -26, 0, 26] });
            neon(c, 'M-8 12Q8 18 20 10M-8 -12Q8 -18 20 -10', N, 2);
            plate(c, 'M24 -18C42 -24 60 -14 64 0C60 14 42 24 24 18Q16 0 24 -18Z', '#ffdf9a', '#9a4416', { axis: [0, -22, 0, 22] });
            // Crown.
            for (const y of [-14, -7, 0, 7, 14]) plate(c, `M28 ${y - 4}L${4 + Math.abs(y)} ${y * 1.5}L28 ${y + 4}Z`, '#fff3c4', '#c07a1c', { axis: [0, y - 4, 0, y + 4] });
            both(c, () => {
                plate(c, 'M56 7C72 6 84 12 92 2C92 22 72 26 54 18Z', '#fff0c8', '#8a3a1c', { axis: [0, 2, 0, 24] });
                limb(c, [[50, 14], [66, 34], [86, 40]], [4, 3], '#6b3517', '#ffd98a'); orb(c, 86, 40, 3, N);
                c.save(); c.translate(46, 12); c.rotate(-.3); c.scale(1.7, 1); orb(c, 0, 0, 5.5, '#ff2f4f'); c.restore();
            });
            orb(c, 30, 0, 4.5, '#ff4fa0');
        },
        oracle(c, t) {
            const N = BOSS_COLORS.oracle;
            // Eye stalks all round, each looking ahead on its own.
            for (let i = 0; i < 10; i++) {
                const a = (i + .5) / 10 * TAU, w = Math.sin(t * TAU + i * 1.9) * .12, far = 84 + Math.sin(t * TAU + i) * 3;
                const x = Math.cos(a + w) * far, y = Math.sin(a + w) * far;
                limb(c, [[Math.cos(a) * 44, Math.sin(a) * 44], [Math.cos(a - w) * 64, Math.sin(a - w) * 64], [x, y]], [11, 8], '#4a2a86', '#e3b8ff');
                eye(c, x, y, 9.5, i % 2 ? '#ff3fa4' : '#4fc3ff');
            }
            for (let i = 0; i < 10; i++) {
                c.save(); c.rotate(i / 10 * TAU); plate(c, 'M44 -8L68 0L44 8Z', '#e9d5ff', '#56379a', { axis: [0, -8, 0, 8] }); c.restore();
            }
            plate(c, 'M54 0C54 32 30 54 0 54C-32 54 -54 30 -54 0C-54 -30 -32 -54 0 -54C30 -54 54 -32 54 0Z', '#8450dc', '#1c0e49', { axis: [0, -54, 0, 54] });
            both(c, () => { neon(c, 'M-46 10Q-34 36 -4 46', N, 2.6); neon(c, 'M-36 8Q-28 26 -8 34', '#ff8af2', 1.6); });
            for (const [x, y, r] of [[-38, 0, 4], [-28, 14, 3], [-28, -14, 3], [-20, 42, 3], [-20, -42, 3]]) orb(c, x, y, r, '#ff8af2');
            plate(c, 'M56 0C48 28 28 38 10 36C-12 32 -22 16 -22 0C-22 -16 -12 -32 10 -36C28 -38 48 -28 56 0Z', '#32196c', '#120731', { axis: [0, -38, 0, 38] });
            eye(c, 14, 0, 29, '#ff2f8f', .34);
            c.strokeStyle = '#ff5fa855'; c.lineWidth = 1.3;
            c.stroke(new Path2D('M-12 -10Q-4 -8 2 -11M-13 6Q-4 8 1 7M4 -26Q8 -20 8 -16M6 26Q8 20 10 17'));
        },
        colossus(c, t) {
            const N = BOSS_COLORS.colossus, hot = .5 + Math.sin(t * TAU) * .5;
            both(c, s => {
                for (const [x, a] of [[6, 1.25], [-22, 1.75], [-42, 2.25]]) {
                    const k = Math.sin(t * TAU + x + (s > 0 ? 0 : Math.PI)) * 5, kx = x + Math.cos(a) * 22 + k, ky = 36 + Math.sin(a) * 22;
                    limb(c, [[x, 32], [kx, ky], [kx + k - 6, ky + 24]], [19, 14], '#3a2026', '#ff9a4d'); orb(c, kx, ky, 4, N);
                }
                // Crushing claws.
                limb(c, [[30, 34], [52, 58], [70, 46 + hot * 3]], [20, 17], '#3a2026', '#ff9a4d');
                c.save(); c.translate(70, 46 + hot * 3); c.rotate(-.35);
                plate(c, 'M-14 -14C4 -26 30 -22 40 -4L16 -3L12 3L38 8C26 24 0 24 -14 12Z', '#8a4638', '#2a1016', { axis: [0, -24, 0, 24] });
                neon(c, 'M-4 -10Q10 -16 24 -10', N, 2.4); c.restore();
            });
            plate(c, 'M50 0L46 26L24 46L-8 54L-40 46L-60 24L-64 0L-60 -24L-40 -46L-8 -54L24 -46L46 -26Z', '#6b3a3c', '#221018', { axis: [0, -54, 0, 54] });
            // Rock slabs with lava between them.
            const slabs = ['M-4 -8L20 -14L38 -4L38 4L20 14L-4 8Z', 'M-10 -12L14 -18L24 -40L-6 -48L-20 -30Z', 'M-26 -26L-12 -46L-38 -40L-54 -22L-42 -14Z', 'M-12 -6L-38 -10L-58 -14L-60 14L-38 10L-12 6Z', 'M22 -18L30 -38L44 -24L44 -8Z'];
            c.save(); c.shadowColor = N; c.shadowBlur = 14 * (c.px || 1); c.fillStyle = hot > .5 ? '#ffb347' : '#ff8a2e';
            c.fill(new Path2D('M42 0L40 24L20 41L-8 48L-38 41L-55 22L-59 0L-55 -22L-38 -41L-8 -48L20 -41L40 -24Z')); c.restore();
            for (const [i, d] of slabs.entries()) {
                const draw = () => plate(c, d, '#85504a', '#331a20', { axis: [-50, -50, 40, 10] });
                if (i === 0 || i === 3) draw(); else both(c, s => { c.scale(1, -1); draw(); });
            }
            orb(c, 12, 0, 9, '#ffd23d');
            both(c, () => { plate(c, 'M-30 38L-34 66L-50 36Z', '#d99a70', '#54272a', { axis: [0, 36, 0, 66] }); plate(c, 'M0 46L4 70L-16 48Z', '#d99a70', '#54272a', { axis: [0, 46, 0, 70] }); });
            plate(c, 'M40 -22L62 -14L70 0L62 14L40 22Z', '#7a4440', '#2a1218', { axis: [0, -22, 0, 22] });
            both(c, () => { orb(c, 54, 9, 4.5, '#ffe04d'); plate(c, 'M60 12L84 20L64 2Z', '#ffe0b0', '#a05030', { axis: [0, 2, 0, 20] }); });
        },
        hydra(c, t) {
            const N = BOSS_COLORS.hydra;
            c.translate(-13, 0);
            // Tail.
            const tail = []; const widths = [];
            for (let i = 0; i <= 10; i++) { tail.push([-34 - i * 5.4, Math.sin(t * TAU - i * .55) * i * 2.6]); widths.push(30 - i * 2.6); }
            limb(c, tail, widths, '#3c6b22', '#c8ff72');
            both(c, () => {
                plate(c, 'M10 30C-4 62 -40 78 -62 72C-52 62 -56 54 -66 48C-52 46 -50 38 -56 28C-40 30 -24 26 -10 18Z', '#5d8f2c', '#1a3512', { axis: [0, 18, -30, 76] });
                neon(c, 'M4 34Q-22 56 -56 68M-6 28Q-30 44 -60 47', N, 1.8);
            });
            plate(c, 'M40 0C40 28 14 42 -10 40C-38 36 -48 18 -48 0C-48 -18 -38 -36 -10 -40C14 -42 40 -28 40 0Z', '#7fb53a', '#1d3d14', { axis: [0, -42, 0, 42] });
            for (let i = 0; i < 5; i++) { const x = 18 - i * 14; plate(c, `M${x + 8} -6L${x - 12} 0L${x + 8} 6Z`, '#eaffb0', '#5f8f24', { axis: [0, -6, 0, 6] }); }
            both(c, () => { c.strokeStyle = '#17330f'; c.lineWidth = 2; c.stroke(new Path2D('M24 14Q16 22 20 32M6 14Q-2 24 2 37M-14 14Q-22 24 -18 36')); orb(c, -30, 20, 4, N); orb(c, 12, 28, 3.4, N); });
            const head = (bx, by, a, phase, size) => {
                const w = Math.sin(t * TAU + phase) * .16, points = [], thick = [];
                for (let i = 0; i <= 6; i++) { const q = a + w * i * .5 - a * i * .09; points.push([bx + Math.cos(q) * i * 8 * size, by + Math.sin(q) * i * 8 * size]); thick.push(22 * size - i); }
                limb(c, points, thick, '#4d8428', '#d4ff86');
                const [hx, hy] = points[6];
                c.save(); c.translate(hx, hy); c.rotate(a * .45 + w); c.scale(size, size);
                plate(c, 'M-12 -12C0 -20 18 -15 38 -8L40 -2L14 0L40 2L38 8C18 15 0 20 -12 12Z', '#96cf45', '#25481a', { axis: [0, -18, 0, 18] });
                both(c, () => { plate(c, 'M-6 11L-26 22L-12 6Z', '#f2ffc8', '#6a9a2c', { axis: [0, 6, 0, 22] }); orb(c, 9, 8, 3.6, '#ff3f5a'); plate(c, 'M30 3L33 12L36 3Z', '#fff', '#c8d8a0', { axis: [0, 3, 0, 12] }); });
                neon(c, 'M16 0L36 0', '#ff5a7a', 2.2); c.restore();
            };
            head(20, 24, .75, 1, .92); head(20, -24, -.75, 2.6, .92); head(22, 0, 0, 0, 1.08);
        },
        emperor(c, t) {
            const N = BOSS_COLORS.emperor, b = Math.sin(t * TAU);
            both(c, () => {
                // Tattered energy cloak, then two scythe arms.
                plate(c, `M-4 20C-18 48 -44 ${74 + b * 3} -84 ${70 + b * 4}L-70 54L-92 46L-72 34L-90 20L-60 12L-36 2Z`, '#6a1f4d', '#1c0720', { axis: [0, 4, -30, 74] });
                neon(c, `M-12 26Q-34 56 -80 ${68 + b * 4}M-20 18L-68 34`, N, 2);
                limb(c, [[8, 28], [30, 56 + b * 3], [54, 52 + b * 4]], [15, 11], '#3a1638', '#ff9fbd');
                c.save(); c.translate(54, 52 + b * 4); c.rotate(-.25 + b * .1);
                plate(c, 'M-10 -6C10 18 42 20 56 -22C60 20 30 46 -8 30Q-16 12 -10 -6Z', '#ffe3ea', '#7d2f52', { axis: [0, -20, 10, 40] });
                neon(c, 'M-4 22C22 34 46 20 55 -12', N, 2.4); c.restore();
                plate(c, 'M12 14C20 28 8 46 -14 46C-26 40 -26 26 -14 16Z', '#a8406c', '#35102f', { axis: [0, 14, -8, 46] });
                plate(c, 'M0 42L6 66L-18 44Z', '#ffd6df', '#8a3a5c', { axis: [0, 42, 0, 66] });
            });
            plate(c, 'M36 0C34 20 10 26 -16 22L-44 10L-52 0L-44 -10L-16 -22C10 -26 34 -20 36 0Z', '#7c2c58', '#220a24', { axis: [0, -25, 0, 25] });
            c.strokeStyle = '#1c0720'; c.lineWidth = 2.5; c.stroke(new Path2D('M-14 -20Q-8 0 -14 20M-30 -14Q-25 0 -30 14'));
            orb(c, -2, 0, 11, '#ff2f6e', '#ffe9a8');
            // Skull mask and crown of horns.
            plate(c, 'M24 -18C40 -24 58 -16 64 -6L74 -5L74 5L64 6C58 16 40 24 24 18Q16 0 24 -18Z', '#fff0ee', '#a8687c', { axis: [0, -22, 0, 22] });
            both(c, () => {
                plate(c, 'M30 15C26 34 40 44 62 40C50 36 46 28 46 18Z', '#ffe3ea', '#7d2f52', { axis: [0, 15, 0, 42] });
                plate(c, 'M24 9L-2 20L22 17Z', '#ffdf8a', '#a8641c', { axis: [0, 9, 0, 20] });
                c.fillStyle = '#22061a'; c.fill(new Path2D('M40 4C50 3 58 7 57 11C50 15 41 14 40 4Z')); orb(c, 49, 8.5, 3.6, '#ff2f4f');
                c.fillStyle = '#22061a'; c.fillRect(66, 1, 2, 4);
            });
            plate(c, 'M26 -4L-4 0L26 4Z', '#ffdf8a', '#a8641c', { axis: [0, -4, 0, 4] });
            c.strokeStyle = '#22061a'; c.lineWidth = 1.4; c.stroke(new Path2D('M60 -5L60 5M70 -4L70 4'));
        }
    };
}
