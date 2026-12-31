// ══════════════════════════════════════════════════════════════
// SLIME TALES — Tile Definitions
// ══════════════════════════════════════════════════════════════

export const TILE = {
    AIR: 0,
    SOLID: 1,
    SPIKE_UP: 2,
    SPIKE_DOWN: 3,
    TOXIC: 4,
    PLATFORM: 5,
    BOUNCE: 6,  // solid; throws the slime upward unless it is squeezing
    CRUMBLE: 7, // one-way platform that falls away shortly after a landing
    CRACKED: 8, // solid until a slime slams into it
    STICKY: 9,  // solid; a slime can cling to its underside
    GATE: 10    // solid until a plate holds it open
};
