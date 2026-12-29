import test from 'node:test';
import assert from 'node:assert/strict';
import { clampAxis, fitView } from '../viewport.mjs';
import { nearestButton } from '../touch.mjs';

test('the view always has the shape of the screen', () => {
    for (const [w, h] of [[800, 560], [412, 650], [860, 400], [1120, 784], [360, 430]]) {
        const view = fitView(w, h);
        assert(Math.abs(view.width / view.height - w / h) < 1e-9);
        assert(Math.abs(view.width * view.scale - w) < 1e-9);
    }
});

test('the original window keeps its original view', () => {
    assert.deepEqual(fitView(800, 560), { width: 800, height: 560, scale: 1, ui: 1 });
});

test('the camera stays in the level, and short levels sit at the bottom', () => {
    assert.equal(clampAxis(-50, 1000, 400), 0);
    assert.equal(clampAxis(900, 1000, 400), 600);
    assert.equal(clampAxis(100, 576, 800, true), -224);
});

test('a finger near a button presses the closest one', () => {
    const button = left => ({ getBoundingClientRect: () => ({ left, right: left + 70, top: 0, bottom: 70 }) });
    const a = button(0), b = button(82);
    assert.equal(nearestButton([a, b], 74, 30), a);
    assert.equal(nearestButton([a, b], 80, 30), b);
    assert.equal(nearestButton([a, b], 300, 30), null);
});
