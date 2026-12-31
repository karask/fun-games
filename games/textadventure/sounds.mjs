// Decides which recordings belong to a place, and to something that has just happened.
import { rooms, REGIONS } from "./story.mjs";
export const PLACE_SOUND = {
  ruined_village: "village", elders_hut: "hut", whispering_woods: "woods", ancient_shrine: "shrine", kings_road: "road", crossroads_inn: "inn",
  dwarven_gate: "peaks", dragons_pass: "peaks", abandoned_mine: "mine", crystal_cavern: "cavern", dragons_lair: "lair", marsh_path: "marsh",
  witchs_cabin: "cabin", sunken_temple: "temple", shadow_vale: "vale", citadel_gate: "vale", great_hall: "citadel", throne_room: "throne",
};
export const REGION_MUSIC = ["ash", "forest", "mountain", "marsh", "citadel"];
export const ENDING_MUSIC = { true: "dawn", dark: "shadow", domination: "shadow", keepers: "dawn", chalk: "shadow", inn: "title" };
export const musicFor = (room) => REGION_MUSIC[REGIONS[rooms[room].region].index];
const STEPS = { ruined_village: "ash", kings_road: "ash", dragons_pass: "ash", shadow_vale: "ash", whispering_woods: "leaves", ancient_shrine: "leaves", marsh_path: "wet" };
export const stepFor = (room) => "step-" + (STEPS[room] || "stone");
export const FLAG_SOUND = {
  mira_saved: "beam", gate_opened: "gate", citadel_open: "gate", rubble_cleared: "rubble", marsh_lit: "flame", heat_survived: "ward", shrine_awake: "ward",
  temple_drained: "drain", cavern_quiet: "song", vale_charted: "mist", knight_healed: "herb", crown_assembled: "crown", unbound: "shard",
  dragon_intimidated: "fire", dragon_permission: "dragon", dragon_repaid: "dragon", aldric_gone: "step-stone",
};
const PUZZLE_SOUND = { ancient_shrine: () => "ring", sunken_temple: () => "wheel", shadow_vale: () => "step-ash" };
// The three notes are one crystal at three speeds, so that they are truly in tune: a fourth and an octave.
export const NOTES = { low: 0.75, middle: 1, high: 1.5 };
export const KIND_SOUND = { reading: "page", hint: "page", notice: "notice", insight: "insight", discovery: "clue", special: "clue", secret: "memory", memory: "memory" };
export const memo = (s) => ({ room: s.room, flags: { ...s.flags }, taken: s.taken.length, carried: s.inventory.length, serial: s.serial, shards: s.shards.length });

export function cuesFor(was, s, action = {}) {
  const cues = [], fresh = s.history.filter((h) => h.id > was.serial), kinds = fresh.map((h) => h.kind);
  if (s.shards.length > was.shards) return ["shard", { name: "memory", delay: 1.3 }];
  if (action.type === "puzzle") {
    if (was.room === "crystal_cavern") NOTES[action.target] && cues.push({ name: "crystal", rate: NOTES[action.target] });
    else if (PUZZLE_SOUND[was.room]) cues.push(PUZZLE_SOUND[was.room]());
    if (kinds.includes("notice") && action.target !== "again") cues.push({ name: "wrong", delay: 0.5 });
  }
  const burned = action.target === "demand" && s.inventory.length < was.carried;
  const changed = burned ? "fire" : Object.keys(FLAG_SOUND).filter((f) => s.flags[f] && !was.flags[f]).map((f) => FLAG_SOUND[f])[0]
    || (s.flags.chasm_crossed && !was.flags.chasm_crossed && "rope");
  if (changed) cues.push(cues.length ? { name: changed, delay: 0.6 } : changed);
  if (s.room !== was.room && action.type !== "reply") cues.push(stepFor(s.room));
  if (cues.length) return cues;
  if (action.npc === "pyraxis" || (action.type === "talk" && action.target === "pyraxis")) return ["dragon"];
  if (s.taken.length > was.taken || kinds.includes("pickup")) return ["take"];
  const kind = ["secret", "insight", "reading", "discovery", "special", "hint", "notice"].find((k) => kinds.includes(k));
  return kind ? [KIND_SOUND[kind]] : [];
}
export const ALL_SOUNDS = [...new Set([
  ...Object.values(PLACE_SOUND), ...[...REGION_MUSIC, ...Object.values(ENDING_MUSIC), "title"].map((m) => "music-" + m),
  ...Object.keys(rooms).map(stepFor), ...Object.values(FLAG_SOUND), ...Object.values(PUZZLE_SOUND).map((f) => f()), ...Object.values(KIND_SOUND),
  "crystal", "wrong", "rope", "fire", "take", "shard",
])];
