// Three journeys kept side by side in this browser. The first uses the names the game has always used,
// so journeys saved before there were slots carry on where they were.
import { restore, snapshot } from "./engine.mjs";
export const SLOTS = [1, 2, 3];
const PREFIX = "shattered_crown_";
const key = (name, slot) => PREFIX + name + "_v1" + (slot === 1 ? "" : "_" + slot);
export function createSaves(storage) {
  const saves = { ok: true };
  const read = (k) => {
    try {
      return storage.getItem(k);
    } catch {
      saves.ok = false;
      return null;
    }
  };
  const write = (k, v) => {
    try {
      if (v === null) storage.removeItem(k);
      else storage.setItem(k, v);
    } catch {
      saves.ok = false;
    }
  };
  // Kept in memory too, so that a browser without storage still works until the page closes.
  const runs = {},
    checkpoints = {};
  for (const slot of SLOTS) {
    const run = restore(read(key("run", slot)));
    runs[slot] = run?.ending ? null : run;
    checkpoints[slot] = restore(read(key("checkpoint", slot)));
  }
  const wanted = Number(read(PREFIX + "slot_v1"));
  saves.slot = SLOTS.includes(wanted) ? wanted : 1;
  if (!runs[saves.slot]) saves.slot = SLOTS.find((n) => runs[n]) || saves.slot;
  saves.run = (slot = saves.slot) => runs[slot];
  saves.checkpoint = (slot = saves.slot) => checkpoints[slot];
  saves.empty = () => SLOTS.find((n) => !runs[n]) || null;
  saves.select = (slot) => {
    saves.slot = slot;
    write(PREFIX + "slot_v1", String(slot));
  };
  saves.saveRun = (s) => {
    runs[saves.slot] = s ? restore(snapshot(s)) : null;
    write(key("run", saves.slot), s ? snapshot(s) : null);
  };
  saves.saveCheckpoint = (s) => {
    checkpoints[saves.slot] = s ? restore(snapshot(s)) : null;
    write(key("checkpoint", saves.slot), s ? snapshot(s) : null);
  };
  saves.json = (name, fallback) => {
    try {
      return JSON.parse(read(PREFIX + name)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  saves.setJson = (name, value) => write(PREFIX + name, JSON.stringify(value));
  return saves;
}
