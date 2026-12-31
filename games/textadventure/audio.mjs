// Plays the recordings in sound/. Nothing is created or downloaded before the first tap, and each file is fetched only when it is first needed.
const LOOP = [0.1, 18.1]; // every ambience file repeats itself after 18 seconds, see sound-source/make.py
const FADE = 1.4;
const REST = 40; // seconds of quiet before the same music starts again
const fetched = async (name) => {
  const r = await fetch(new URL(`./sound/${name}.mp3`, import.meta.url).href);
  if (!r.ok) throw Error(name);
  return r.arrayBuffer();
};
export function createAudio(host = globalThis, load = fetched) {
  let ctx, effects, music, enabled = true, active = true, levels = { effects: 0.8, music: 0.5 };
  let place = null, track = null, ambience = null, song = null, rest = null;
  const buffers = new Map(), voices = new Set(), last = new Map();
  const running = () => ctx && ctx.state === "running" && enabled && active;

  function buffer(name, keep = true) {
    if (buffers.has(name)) return buffers.get(name);
    // A sound that cannot be loaded is only a missing sound. It may work the next time.
    const p = load(name).then((data) => ctx.decodeAudioData(data)).catch(() => (buffers.delete(name), null));
    if (keep) buffers.set(name, p);
    return p;
  }
  function voice(data, out, level = 1, fade = 0) {
    const source = ctx.createBufferSource(), gain = ctx.createGain(), now = ctx.currentTime;
    source.buffer = data;
    source.connect(gain);
    gain.connect(out);
    gain.gain.setValueAtTime(fade ? 0.0001 : level, now);
    if (fade) gain.gain.linearRampToValueAtTime(level, now + fade);
    return {
      source,
      end(over) {
        const t = ctx.currentTime;
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(gain.gain.value, t);
        gain.gain.linearRampToValueAtTime(0.0001, t + over);
        source.stop(t + over + 0.05);
      },
    };
  }
  async function startPlace() {
    if (!running() || !levels.effects || (ambience?.name || null) === place) return;
    ambience?.v?.end(FADE);
    const mine = (ambience = place ? { name: place } : null);
    if (!mine) return;
    const data = await buffer(place);
    if (ambience !== mine) return;
    if (!data || !ctx) return void (ambience = null);
    mine.v = voice(data, effects, 0.9, FADE);
    Object.assign(mine.v.source, { loop: true, loopStart: LOOP[0], loopEnd: LOOP[1] });
    mine.v.source.start(0, LOOP[0]);
  }
  async function startMusic() {
    if (!running() || !levels.music || (song?.name || null) === track) return;
    host.clearTimeout?.(rest);
    song?.v?.end(2.5);
    const mine = (song = track ? { name: track } : null);
    if (!mine) return;
    const data = await buffer("music-" + track, false);
    if (song !== mine) return;
    if (!data) return void (song = null);
    mine.v = voice(data, music, 1, 1.5);
    mine.v.source.onended = () => {
      if (song === mine)
        rest = host.setTimeout?.(() => {
          if (song !== mine) return;
          song = null;
          startMusic();
        }, REST * 1000);
    };
    mine.v.source.start(0);
  }
  function silence() {
    host.clearTimeout?.(rest);
    for (const v of [ambience?.v, song?.v, ...voices]) v?.source.stop();
    voices.clear();
    ambience = song = null;
  }
  function sync() {
    if (!ctx) return;
    effects.gain.value = levels.effects;
    music.gain.value = levels.music;
    if (!enabled) silence();
    if (!enabled || !active) {
      if (ctx.state === "running") ctx.suspend();
      return;
    }
    if (ctx.state === "running") {
      startPlace();
      startMusic();
    }
  }
  async function unlock() {
    if (!enabled || !active) return;
    try {
      const Audio = host.AudioContext || host.webkitAudioContext;
      if (!Audio) return;
      if (!ctx) {
        ctx = new Audio();
        [effects, music] = [ctx.createGain(), ctx.createGain()];
        effects.connect(ctx.destination);
        music.connect(ctx.destination);
      }
      if (ctx.state !== "running") await ctx.resume();
      sync();
    } catch {
      // No sound here. The game does not need it.
    }
  }
  // cues: names, or { name, rate, delay } for one that is pitched or comes later
  async function play(...cues) {
    if (!running() || !levels.effects) return;
    for (const cue of cues.map((c) => (typeof c === "string" ? { name: c } : c))) {
      const key = cue.name + (cue.rate || ""), now = ctx.currentTime;
      if (voices.size >= 8 || now - (last.get(key) ?? -1) < 0.08) continue;
      last.set(key, now);
      const slot = { source: { stop() {} } };
      voices.add(slot);
      buffer(cue.name).then((data) => {
        if (!voices.delete(slot) || !data || !running()) return;
        const v = voice(data, effects);
        v.source.playbackRate.value = cue.rate || 1;
        voices.add(v);
        v.source.onended = () => voices.delete(v);
        v.source.start(Math.max(ctx.currentTime, now + (cue.delay || 0)));
      });
    }
  }
  return {
    unlock,
    play,
    configure(options) {
      const level = (v, d) => Math.max(0, Math.min(1, Number(v ?? d) || 0));
      enabled = !!options.sound;
      levels = { effects: level(options.effects, 0.8), music: level(options.music, 0.5) };
      if (enabled && active && ctx && ctx.state !== "running") unlock();
      else sync();
      if (!levels.effects && ambience) ambience = void ambience.v?.end(0.1) || null;
      if (!levels.music && song) song = void song.v?.end(0.1) || null;
    },
    // Where the traveller is, and which music belongs there. null means none.
    setScene(nextPlace, nextTrack) {
      place = nextPlace;
      track = nextTrack;
      sync();
    },
    setActive(value) {
      active = value;
      if (active && ctx) unlock();
      else sync();
    },
  };
}
