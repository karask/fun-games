// Medals and scores kept on this device.
import { REALMS } from "./realms.mjs";

const PROGRESS = "kingdom_defense_progress_v2",
  OLD_PROGRESS = "kingdom_defense_progress_v1",
  SCORES = "fun_games_towerdefense_highscores", // Shared with the Arcade Hub.
  SEEN = "kingdom_defense_seen",
  LEVEL = "kingdom_defense_difficulty";
export function read(key, fallback) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return data && typeof data === "object" ? data : fallback;
  } catch {
    return fallback;
  }
}
const write = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
};
const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;

export function progressFor(realm) {
  const saved = read(PROGRESS, {})[realm];
  if (saved && whole(saved.stars, 3) && whole(saved.score, 1e7)) return { stars: saved.stars, score: saved.score };
  // Medals from the three-realm version stay with the realm of the same name.
  const old = read(OLD_PROGRESS, {})[{ 0: 0, 1: 1, 5: 2 }[realm]];
  return { stars: old && whole(old.stars, 3) ? old.stars : 0, score: 0 };
}
export function bank(realm, stars, score) {
  const all = read(PROGRESS, {}),
    old = progressFor(realm);
  all[realm] = { stars: Math.max(stars, old.stars), score: Math.max(score, old.score) };
  return write(PROGRESS, all);
}
/** A campaign score is the best score from every realm added together. */
export const campaignScore = () => REALMS.reduce((sum, _, i) => sum + progressFor(i).score, 0);

const clean = (name) => String(name).replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 3);
export function scores() {
  const list = read(SCORES, []);
  return Array.isArray(list)
    ? list.filter((s) => s && typeof s.name === "string" && Number.isFinite(s.score)).map((s) => ({ name: clean(s.name), score: s.score })).slice(0, 5)
    : [];
}
export const isTop = (score) => score > 0 && (scores().length < 5 || score > scores().at(-1).score);
export const saveScore = (name, score) =>
  write(SCORES, [...scores(), { name: clean(name) || "AAA", score }].sort((a, b) => b.score - a.score).slice(0, 5));

export const seen = () => {
  const list = read(SEEN, []);
  return new Set(Array.isArray(list) ? list : []);
};
export const markSeen = (types) => write(SEEN, [...new Set([...seen(), ...types])]);
export function difficulty(next) {
  try {
    if (next) localStorage.setItem(LEVEL, next);
    const saved = localStorage.getItem(LEVEL);
    return ["easy", "normal", "hard"].includes(saved) ? saved : next || "normal";
  } catch {
    return next || "normal";
  }
}
