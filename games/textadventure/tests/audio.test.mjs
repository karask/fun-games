import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { createAudio } from "../audio.mjs";
import { ALL_SOUNDS, PLACE_SOUND, cuesFor, memo } from "../sounds.mjs";
import { act, createJourney } from "../engine.mjs";
import { rooms } from "../story.mjs";
import { journey } from "./routes.mjs";
function fake() {
  const world = { contexts: 0, sources: [], loaded: [] };
  const param = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
  world.AudioContext = class {
    constructor() { world.contexts++; world.ctx = this; this.state = "suspended"; this.currentTime = 0; this.destination = {}; }
    async resume() { this.state = "running"; }
    async suspend() { this.state = "suspended"; }
    async decodeAudioData(data) { return { name: data }; }
    createGain() { return { gain: param(), connect() {} }; }
    createBufferSource() {
      const o = { playbackRate: param(), connect() {}, start() { o.started = true; }, stop() { o.stopped = true; } };
      world.sources.push(o);
      return o;
    }
  };
  world.load = async (name) => { world.loaded.push(name); if (name === "broken") throw Error(name); return name; };
  world.playing = () => world.sources.filter((o) => o.started && !o.stopped).map((o) => o.buffer.name);
  return world;
}
const settle = () => new Promise((r) => setTimeout(r, 5));
test("nothing is made or downloaded before a tap, and only what is needed after it", async () => {
  const w = fake(), audio = createAudio(w, w.load);
  audio.setScene("village", "ash");
  audio.play("take");
  assert.deepEqual([w.contexts, w.loaded.length], [0, 0]);
  await audio.unlock();
  await settle();
  assert.deepEqual(w.playing().sort(), ["music-ash", "village"]);
  audio.setScene("road", "ash");
  await settle();
  assert.deepEqual(w.playing().sort(), ["music-ash", "road"], "the music carries on into the next place");
  for (let i = 0; i < 20; i++) audio.play("take");
  await settle();
  assert.equal(w.playing().filter((n) => n === "take").length, 1, "repeated sounds are throttled");
});
test("quick travel leaves only the last place sounding", async () => {
  const w = fake(), audio = createAudio(w, w.load);
  await audio.unlock();
  for (const p of ["village", "road", "peaks", "mine"]) audio.setScene(p, "ash");
  await settle();
  assert.deepEqual(w.playing().sort(), ["mine", "music-ash"]);
});
test("muting, hiding the page, missing files and missing audio are all harmless", async () => {
  const w = fake(), audio = createAudio(w, w.load);
  audio.setScene("mine", "mountain");
  await audio.unlock();
  await settle();
  audio.play("broken");
  await settle();
  audio.setActive(false);
  assert.equal(w.ctx.state, "suspended");
  audio.setActive(true);
  await settle();
  assert.equal(w.ctx.state, "running");
  audio.configure({ sound: true, effects: 0.5, music: 0 });
  await settle();
  assert.deepEqual(w.playing(), ["mine"]);
  audio.configure({ sound: false });
  assert.deepEqual(w.playing(), []);
  audio.play("take");
  await settle();
  assert.deepEqual(w.playing(), []);
  audio.configure({ sound: true, effects: 0.5, music: 0.5 });
  await settle();
  assert.deepEqual(w.playing().sort(), ["mine", "music-mountain"]);
  await createAudio({}).unlock();
});
test("every sound has its file, every file is used, and every place has a sound", () => {
  const files = readdirSync(new URL("../sound/", import.meta.url)).map((f) => f.replace(".mp3", "")).sort();
  assert.deepEqual([...ALL_SOUNDS].sort(), files);
  for (const id of Object.keys(rooms)) assert.ok(PLACE_SOUND[id], id);
  assert.ok(existsSync(new URL("../sound/notice.mp3", import.meta.url)));
});
test("a whole journey asks only for sounds that exist, and its great moments are heard", () => {
  const heard = new Set();
  for (const options of [{ solve: "early", heal: true, dragon: "return_relic" }, { rope: true, dragon: "demand", threaten: true }]) {
    const { actions } = journey(undefined, options), s = createJourney();
    for (const a of [...actions, { type: "assemble" }]) {
      const was = memo(s);
      act(s, a);
      const cues = cuesFor(was, s, a);
      assert.ok(cues.length <= 3);
      for (const c of cues) heard.add(c.name || c);
    }
  }
  for (const c of heard) assert.ok(ALL_SOUNDS.includes(c), c);
  for (const c of ["beam", "shard", "memory", "gate", "rubble", "song", "drain", "rope", "fire", "dragon", "herb", "crown", "mist", "insight"]) assert.ok(heard.has(c), c);
});
