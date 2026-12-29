import { TILE } from '../tiles.js';

// "The Squeeze Works": introduces each soft-body move over a safe floor before
// the goo crossing. See SQUEEZE_WORKS.md for the original design.

function createMap(w, h) {
    return Array.from({ length: h }, () => new Array(w).fill(TILE.AIR));
}

function fill(map, x1, y1, x2, y2, tile) {
    for (let y = y1; y <= y2; y++)
        for (let x = x1; x <= x2; x++)
            if (y >= 0 && y < map.length && x >= 0 && x < map[0].length)
                map[y][x] = tile;
}

function buildLevel2() {
    const m = createMap(84, 20);
    fill(m, 0, 16, 83, 19, TILE.SOLID);

    // Warm-up: a shallow gap with a safe, jumpable recovery floor.
    fill(m, 7, 16, 8, 17, TILE.AIR);

    // Compression gate: row 15 is a one-tile-high passage.
    fill(m, 12, 7, 18, 14, TILE.SOLID);

    // Wall-jump chamber. Walk under the left wall, grip the right wall,
    // then jump away and alternate sides to reach the raised landing.
    // The floor below is safe, so missed attempts can be retried in place.
    fill(m, 30, 10, 31, 13, TILE.SOLID);
    fill(m, 36, 11, 44, 15, TILE.SOLID);

    // Keep cols 45–53 clear: land, release the controls, and line up the pool.

    // Goo crossing: two broad, ascending stepping stones. Each jump has
    // room for a running start and does not require a frame-perfect takeoff.
    fill(m, 54, 16, 61, 17, TILE.AIR);
    fill(m, 54, 18, 61, 18, TILE.TOXIC);
    fill(m, 55, 14, 57, 14, TILE.PLATFORM);
    fill(m, 59, 13, 61, 13, TILE.PLATFORM);

    // Final squeeze and a shallow hop before the finish.
    fill(m, 67, 13, 72, 14, TILE.SOLID);
    fill(m, 76, 16, 77, 17, TILE.AIR);
    return m;
}

export const squeezeWorks = {
    name: "The Squeeze Works",
    width: 84,
    height: 20,
    spawnP1: { col: 3, row: 16 },
    spawnP2: { col: 5, row: 16 },
    endFlag: { col: 80, row: 16 },
    revivalFlags: [
        { col: 24, row: 16 },
        { col: 40, row: 11 },
        { col: 64, row: 16 }
    ],
    hints: [
        { col: 5, row: 13, text: "A little hop to warm up" },
        { col: 11, row: 12, text: "Hold down to squeeze through" },
        { col: 23, row: 13, text: "Release down to stand tall" },
        { col: 32, row: 8, text: "Press into a wall to grip" },
        { col: 35, row: 6, text: "Jump away, then switch sides" },
        { col: 41, row: 8, text: "A safe place to catch your breath" },
        { col: 49, row: 13, text: "Take your time. Line up the jump" },
        { col: 54, row: 11, text: "Land on the stepping stones" },
        { col: 66, row: 12, text: "One more squeeze" },
        { col: 79, row: 13, text: "You made it!" }
    ],
    map: buildLevel2()
};
