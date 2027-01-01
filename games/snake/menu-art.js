import { smoothPath } from './snake-path.js';
import { SKINS, drawBody, drawHead } from './snake-art.js';
import { createFoodArt } from './food-art.js';
import { idleFace } from './renderer.js';

// The menu's picture: a large snake winding towards an apple, drawn with the game's own art.
export function createMenuArt(canvas, icons) {
    let skin = 'viper';
    const g = canvas.getContext('2d');
    let food, scale = 0, width = 0, height = 0;
    function resize(ratio) {
        const cssWidth = canvas.clientWidth, cssHeight = canvas.clientHeight;
        if (!cssWidth || !cssHeight) return;
        canvas.width = Math.round(cssWidth * ratio); canvas.height = Math.round(cssHeight * ratio);
        // The winding snake needs 208 x 104 units.
        scale = Math.min(canvas.width / 208, canvas.height / 104);
        width = canvas.width / scale; height = canvas.height / scale;
        food = createFoodArt(scale);
        for (const icon of icons) {
            icon.width = icon.height = Math.round(44 * ratio);
            const k = icon.width / 30, paint = icon.getContext('2d');
            paint.scale(k, k);
            createFoodArt(k)(paint, icon.dataset.food, 15, 15.5, { glowing: 0, shadow: false });
        }
    }
    function draw(seconds) {
        if (!scale) return;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
        g.setTransform(scale, 0, 0, scale, (width - 208) / 2 * scale, (height - 104) / 2 * scale);
        // Three lanes joined by half circles, like the S on the game's cover.
        const line = [], put = (x, y) => { const sway = Math.sin(seconds * 2.2 - line.length * .16) * 1.5; line.push({ x, y: y + sway }); };
        for (let x = 136; x > 52; x -= 4) put(x, 22);
        for (let a = 0; a <= Math.PI; a += .22) put(52 - Math.sin(a) * 15, 37 - Math.cos(a) * 15);
        for (let x = 52; x < 128; x += 4) put(x, 52);
        for (let a = 0; a <= Math.PI; a += .22) put(128 + Math.sin(a) * 15, 67 - Math.cos(a) * 15);
        for (let x = 128; x > 26; x -= 4) put(x, 82 + (128 - x) * .05);
        const path = smoothPath(line, 2, 2), [head, neck] = path.points, idle = idleFace(seconds);
        drawBody(g, SKINS[skin], path, { scale });
        food(g, 'normal', 176, 24 + Math.sin(seconds * 3) * 1.4, { size: 1.05, glowing: .9 });
        drawHead(g, SKINS[skin], { ...head, angle: neck.angle + Math.PI + Math.sin(seconds * 1.3) * .06, size: 1.15, ...idle, look: { x: 1, y: 0 } });
    }
    return { resize, draw, wear: id => { skin = id; } };
}
