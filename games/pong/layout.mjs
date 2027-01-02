import { COURT } from './engine.mjs?v=stage-3';

// The court is always 800 units from goal to goal. Its other side stretches
// between 400 and 580 units so that it fills the screen, and on an upright
// screen the whole court is turned so the player's paddle is at the bottom.
export const MIN_ACROSS = 400;
export const MAX_ACROSS = 580;

export function courtFor(availableW, availableH) {
    const upright = availableH > availableW;
    const long = Math.max(0, upright ? availableH : availableW);
    const short = Math.max(0, upright ? availableW : availableH);
    const across = long && short
        ? Math.round(Math.max(MIN_ACROSS, Math.min(MAX_ACROSS, COURT.width * short / long)))
        : MAX_ACROSS;
    const scale = Math.min(long / COURT.width, short / across);
    const length = Math.floor(COURT.width * scale), breadth = Math.floor(across * scale);
    return { upright, across, width: upright ? breadth : length, height: upright ? length : breadth };
}

// Where a pointer is between the two walls, in court units.
export function acrossAt(event, rect, upright, across) {
    return upright
        ? (event.clientX - rect.left) / rect.width * across
        : (event.clientY - rect.top) / rect.height * across;
}

// Each player owns the half of the screen in front of their own goal.
export function sideAt(event, rect, upright) {
    return upright
        ? (event.clientY > rect.top + rect.height / 2 ? 0 : 1)
        : (event.clientX < rect.left + rect.width / 2 ? 0 : 1);
}
