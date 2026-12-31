// Phone checks with real touch input, and computer checks with a keyboard. Needs Playwright with Chromium:
//   node games/slimetales/tests/touch.browser.mjs [screenshot folder]
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../../../', import.meta.url));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png' };
const server = createServer(async (req, res) => {
    let file = path.join(root, path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (file.endsWith(path.sep)) file += 'index.html';
    try {
        let body = await readFile(file);
        // Let the checks read the game's private state.
        if (file.endsWith(path.join('slimetales', 'game.js'))) body = String(body).replace('            this.slamming = true;', '            this.slamming = true; slams++;') + '\nvar slams = 0;\nwindow.__test = { player: i => players[i], state: () => state, view: () => [CANVAS_W, CANVAS_H], camera: () => camera, width: () => levelData.width * TILE_SIZE, win: () => levelComplete(), slams: () => slams, beat: () => { boss.s.hp = 0; }, gem: i => [gems[i].x, gems[i].y], pop: i => players[i].pop(), home(i) { players[i].x = levelData.endFlag.col * TILE_SIZE - 2; players[i].y = levelData.endFlag.row * TILE_SIZE - 38; },  put(x, y) { players[0].x = x; players[0].y = y; } };';
        res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}`;
const shots = process.argv[2];
const browser = await chromium.launch();

async function open(width, height, url, touch = true) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 });
    await context.route(/googleapis|gstatic/, route => route.abort());
    await context.addInitScript(() => {
        localStorage.setItem('slimetales_progress', '25');
        localStorage.setItem('slimetales_record', JSON.stringify({ seen: ['start', 'world1', 'world2', 'world3', 'world4'] }));
    });
    const page = await context.newPage();
    page.errors = [];
    page.on('pageerror', error => page.errors.push(error.message));
    await page.goto(base + url);
    await page.waitForTimeout(400);
    page.cdp = touch && await context.newCDPSession(page);
    page.shot = name => shots && page.screenshot({ path: path.join(shots, name + '.png') });
    return page;
}
const fingers = (page, ...points) => page.cdp.send('Input.dispatchTouchEvent', {
    type: points.length ? 'touchMove' : 'touchEnd', touchPoints: points });
async function down(page, ...points) {
    await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points });
}
async function center(page, code, id) {
    const box = await page.locator(`[data-code=${code}]`).boundingBox();
    assert(box, `${code} is visible`);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, id };
}
const player = (page, i = 0) => page.evaluate(i => { const p = __test.player(i); return { x: p.x, y: p.y, h: p.height, vx: p.vx, alive: p.alive, slams: __test.slams() }; }, i);

try {
    for (const [name, w, h] of [['portrait', 412, 860], ['landscape', 860, 400], ['small', 360, 640]]) {
        const page = await open(w, h, '/games/slimetales/');
        await page.shot(`${name}-menu`);
        await page.tap('#btn-1p');
        await page.waitForTimeout(100);
        await page.shot(`${name}-levels`);
        const levelButton = await page.locator('.level-btn').nth(24).boundingBox();
        assert.equal(await page.locator('.level-btn').count(), 25);
        assert(levelButton.x >= 0 && levelButton.x + levelButton.width <= w, 'level buttons fit');
        await page.locator('.level-btn').first().tap();
        await page.waitForTimeout(300);
        await page.shot(`${name}-play`);

        const canvas = await page.locator('#gameCanvas').boundingBox();
        const view = await page.evaluate(() => __test.view());
        assert(Math.abs(canvas.width / canvas.height - view[0] / view[1]) < 0.01, 'picture is not stretched');

        const left = await center(page, 'ArrowLeft', 1), right = await center(page, 'ArrowRight', 1);
        const up = await center(page, 'ArrowUp', 2), squeeze = await center(page, 'ArrowDown', 2);
        const start = await player(page);
        await down(page, right);
        await page.waitForTimeout(400);
        const moved = await player(page);
        assert(moved.x > start.x + 40, 'holding right moves');
        await down(page, right, up);
        await page.waitForTimeout(150);
        const jumped = await player(page);
        assert(jumped.y < start.y - 40 && jumped.vx > 1, 'jumps while still running');
        await fingers(page, left);
        await page.waitForTimeout(250);
        assert((await player(page)).vx < 0, 'sliding from right to left turns around');
        await fingers(page);
        await page.waitForTimeout(700);
        assert(Math.abs((await player(page)).vx) < 0.1, 'lifting stops');
        await down(page, squeeze);
        await page.waitForTimeout(250);
        assert((await player(page)).h < 25, 'squeeze works');
        await fingers(page);

        // Two taps of squeeze in the air slam.
        await page.waitForTimeout(400);
        await page.evaluate(() => { const p = __test.player(0); __test.put(p.x, p.y - 300); });
        // Sent together, so a busy machine cannot spread them out.
        await Promise.all([down(page, squeeze), fingers(page), down(page, squeeze), fingers(page)]);
        await page.waitForTimeout(80);
        const after = await player(page);
        assert(after.slams > 0, `double tap slams (y ${after.y}, alive ${after.alive})`);

        await page.tap('#pause-button');
        assert.equal(await page.evaluate(() => __test.state()), 'PAUSED');
        await page.shot(`${name}-pause`);
        await page.getByText('Resume').tap();
        assert.equal(await page.evaluate(() => __test.state()), 'PLAYING');
        assert.deepEqual(page.errors, []);
        await page.context().close();
    }

    // Two players on one phone, both moving at once.
    for (const [name, w, h] of [['two-landscape', 860, 400], ['two-portrait', 412, 860]]) {
        const page = await open(w, h, '/games/slimetales/');
        await page.tap('#btn-2p');
        await page.locator('.level-btn').first().tap();
        await page.waitForTimeout(200);
        const before = [await player(page, 0), await player(page, 1)];
        await down(page, await center(page, 'ArrowRight', 1), await center(page, 'KeyD', 2));
        await page.waitForTimeout(400);
        await page.shot(name);
        for (const i of [0, 1]) assert((await player(page, i)).x > before[i].x + 40, `player ${i + 1} moves`);
        await fingers(page);
        await page.context().close();
    }

    // The keyboard still works on a computer, and Escape pauses.
    const desk = await open(1280, 800, '/games/slimetales/', false);
    await desk.shot('desktop-menu');
    await desk.click('#btn-1p');
    await desk.locator('.level-btn').first().click();
    const from = await player(desk);
    await desk.keyboard.down('ArrowRight');
    await desk.waitForFunction(x => __test.player(0).x > x + 40, from.x, { timeout: 5000 });
    await desk.keyboard.up('ArrowRight');
    assert(!await desk.locator('#touch-pads').isVisible(), 'no touch buttons on a computer');
    await desk.shot('desktop-play');
    // Every level draws without errors, from start to finish.
    for (let level = 0; level < 28; level++) {
        await desk.evaluate(async level => {
            selectLevel(level);
            for (const along of [0.3, 0.7, 1]) {
                __test.camera().x = along * (__test.width() - 800);
                await new Promise(requestAnimationFrame);
                await new Promise(requestAnimationFrame);
            }
        }, level);
        if (level % 5 === 4) await desk.shot(`world-${(level + 1) / 5}`);
    }
    await desk.keyboard.press('Escape');
    assert.equal(await desk.evaluate(() => __test.state()), 'PAUSED');
    await desk.evaluate(() => { togglePause(); __test.win(); });
    await desk.shot('desktop-complete');
    assert.deepEqual(desk.errors, []);
    await desk.context().close();

    // A computer can be played without the mouse, menus included.
    const pc = await open(1920, 1080, '/games/slimetales/', false);
    const state = () => pc.evaluate(() => __test.state());
    const focused = () => pc.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent);
    const box = await pc.locator('#gameCanvas').boundingBox();
    assert(box.width === 1920 && box.height === 1080, 'the picture fills the window');
    await pc.keyboard.press('ArrowDown');
    assert.match(await focused(), /2 Players/);
    await pc.keyboard.press('ArrowUp');
    await pc.keyboard.press('Enter');
    assert.equal(await state(), 'LEVEL_SELECT');
    assert.match(await focused(), /^Boss/);
    await pc.shot('pc-levels');
    await pc.keyboard.press('ArrowDown');
    assert.match(await focused(), /^Level 20/);
    await pc.keyboard.press('Escape');
    assert.equal(await state(), 'MENU');
    await pc.keyboard.press('Enter');
    await pc.evaluate(() => selectLevel(0));
    await pc.waitForTimeout(300);
    const at = await player(pc);
    await pc.keyboard.down('d');
    await pc.keyboard.down('ArrowRight');
    await pc.waitForTimeout(150);
    await pc.keyboard.up('d');
    await pc.keyboard.down('Space');
    await pc.waitForTimeout(150);
    const hop = await player(pc);
    assert(hop.x > at.x + 30 && hop.vx > 1 && hop.y < at.y - 40, 'WASD and Space work for one player');
    await pc.keyboard.up('ArrowRight');
    await pc.evaluate(() => __test.win());
    await pc.keyboard.down('Space'); // the held key repeats
    await pc.keyboard.up('Space');
    await pc.waitForTimeout(50);
    assert.equal(await state(), 'LEVEL_COMPLETE', 'a held jump does not skip the finish screen');
    await pc.shot('pc-complete');
    await pc.keyboard.press('Space');
    assert.equal(await state(), 'PLAYING', 'Space goes to the next level');
    await pc.evaluate(() => window.dispatchEvent(new Event('blur')));
    assert.equal(await state(), 'PAUSED', 'switching window pauses');
    await pc.shot('pc-pause');
    await pc.keyboard.press('r');
    assert.equal(await state(), 'PLAYING');
    await pc.keyboard.press('f');
    await pc.waitForTimeout(200);
    assert(await pc.evaluate(() => !!document.fullscreenElement), 'F fills the screen');
    // With two players, W A S D belongs to the second.
    await pc.evaluate(() => { selectPlayers(2); selectLevel(0); });
    await pc.waitForTimeout(200);
    const pair = [await player(pc, 0), await player(pc, 1)];
    await pc.keyboard.down('d');
    await pc.waitForTimeout(300);
    await pc.keyboard.up('d');
    assert(Math.abs((await player(pc, 0)).x - pair[0].x) < 2 && (await player(pc, 1)).x > pair[1].x + 30, 'only player 2 moves');
    assert.deepEqual(pc.errors, []);
    await pc.context().close();

    // Gems, stars, colours, sound and the story.
    const extras = await open(1280, 800, '/games/slimetales/', false);
    await extras.evaluate(() => { localStorage.clear(); });
    const now = () => extras.evaluate(() => __test.state());
    await extras.context().addInitScript(() => localStorage.clear());
    await extras.reload();
    await extras.waitForTimeout(300);
    await extras.keyboard.press('Enter');
    assert.equal(await now(), 'STORY', 'the story opens the first game');
    await extras.shot('story');
    for (let i = 0; i < 3; i++) await extras.keyboard.press('Enter');
    assert.equal(await now(), 'LEVEL_SELECT');
    assert.equal(await extras.locator('.level-btn.unlocked').count(), 1);
    await extras.keyboard.press('Enter');
    await extras.evaluate(() => { const [x, y] = __test.gem(0); __test.put(x - 19, y - 19); });
    // A gem is kept at once.
    await extras.waitForFunction(() => Object.values(JSON.parse(localStorage.getItem('slimetales_record')).best)[0]?.gems === 1, null, { timeout: 3000 });
    await extras.keyboard.press('m');
    assert.equal(await extras.evaluate(() => localStorage.getItem('slimetales_music') + localStorage.getItem('slimetales_effects')), 'offoff');
    await extras.evaluate(() => __test.win());
    assert.equal(await extras.locator('#complete-stars .on').count(), 2);
    await extras.locator('#level-complete-overlay .btn-secondary').click();
    await extras.locator('.map-buttons button').first().click();
    assert.equal(await extras.locator('.swatch:enabled').count(), 2);
    await extras.keyboard.press('ArrowRight');
    await extras.keyboard.press('Enter');
    assert.equal(await extras.evaluate(() => JSON.parse(localStorage.getItem('slimetales_record')).colors.join()), '1,0');
    await extras.keyboard.press('Escape');
    assert.equal(await now(), 'LEVEL_SELECT');

    // A two-player level ends only when both are home, and a popped slime returns.
    await extras.evaluate(() => { selectPlayers(2); });
    assert.equal(await extras.locator('.level-btn.unlocked').count(), 5, 'two-player levels are open');
    await extras.evaluate(() => { selectLevel(25); __test.pop(1); });
    await extras.waitForTimeout(400);
    assert.equal((await player(extras, 1)).alive, false);
    await extras.waitForFunction(() => __test.player(1).alive, null, { timeout: 5000 });
    await extras.evaluate(() => __test.home(0));
    await extras.waitForTimeout(300);
    assert.equal(await now(), 'PLAYING', 'one at home is not enough');
    await extras.evaluate(() => __test.home(1));
    await extras.waitForFunction(() => __test.state() === 'LEVEL_COMPLETE', null, { timeout: 5000 });
    assert.deepEqual(extras.errors, []);
    await extras.context().close();

    // Beating a boss ends its level.
    const fight = await open(1280, 800, '/games/slimetales/', false);
    await fight.evaluate(() => { selectPlayers(1); selectLevel(4); });
    await fight.waitForTimeout(1500);
    await fight.shot('boss');
    await fight.evaluate(() => __test.beat());
    await fight.waitForFunction(() => __test.state() === 'LEVEL_COMPLETE', null, { timeout: 8000 });
    assert.deepEqual(fight.errors, []);
    await fight.context().close();

    // From the hub, a computer's keyboard goes straight to the game.
    const desktopHub = await open(1366, 650, '/', false);
    await desktopHub.locator('.game-card[data-id=slimetales]').click();
    await desktopHub.waitForTimeout(900);
    await desktopHub.keyboard.press('Enter');
    const inner = desktopHub.frames().find(frame => frame.url().includes('slimetales'));
    assert.equal(await inner.evaluate(() => __test.state()), 'LEVEL_SELECT');
    await desktopHub.keyboard.press('Enter');
    await desktopHub.keyboard.press('f');
    await desktopHub.waitForTimeout(200);
    assert(await inner.evaluate(() => !!document.fullscreenElement), 'full screen works inside the hub');
    await desktopHub.context().close();

    // The hub gives a chosen game the whole phone screen.
    const hub = await open(412, 860, '/');
    await hub.shot('hub-list');
    await hub.locator('.game-card[data-id=slimetales]').tap();
    await hub.waitForTimeout(900);
    await hub.shot('hub-game');
    const frame = await hub.locator('#game-frame').boundingBox();
    assert(frame.width === 412 && frame.height > 780, 'game fills the phone');
    await hub.tap('#back-btn');
    assert(await hub.locator('.game-card').first().isVisible(), 'back returns to the list');
    await hub.context().close();
    console.log('browser checks passed');
} finally {
    await browser.close();
    server.close();
}
