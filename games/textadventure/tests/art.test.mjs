import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { roomNPCs } from "../engine.mjs";
import { rooms, npcs } from "../story.mjs";
import { patches, hotspots, spread, face, pictureData } from "../art.mjs";
import { journey, awake } from "./routes.mjs";
const file = (name) => new URL(`../art/${name}.webp`, import.meta.url);

test("every place has a picture, and every patch in it has a file", () => {
  for (const id of [...Object.keys(rooms), "cover", "realm_map"]) {
    assert.ok(existsSync(file(id)), id);
    assert.ok(pictureData[id], id);
    for (const p of Object.keys(pictureData[id].patches)) assert.ok(existsSync(file(`${id}-${p}`)), `${id}-${p}`);
  }
  for (const id of Object.keys(rooms)) assert.ok(pictureData.realm_map.spots[id], id + " on the map");
});
test("everything a traveller can act on can be tapped in the picture", () => {
  for (const [id, room] of Object.entries(rooms)) {
    const s = awake();
    s.room = id;
    Object.assign(s.flags, { drain_found: true, relic_found: true, crown_assembled: true, all_shards: true });
    s.flags[id === "crossroads_inn" ? "mira_saved" : "mira_left"] = true;
    if (id === "ruined_village") Object.assign(s.flags, { opening: true, aldric_here: true, mira_saved: false, mira_left: false });
    const npcsHere = roomNPCs(s);
    const seen = hotspots(s).map((h) => h.id);
    if (["ruined_village", "crossroads_inn", "witchs_cabin"].includes(id)) assert.ok(npcsHere.includes("mira"));
    for (const want of [...Object.keys(room.examine), ...room.items, ...npcsHere, ...Object.keys(room.exits).map((d) => "exit:" + d)])
      assert.ok(seen.includes(want), `${id}: ${want}`);
  }
});
test("taking an item removes it from the picture, and opening a way changes it", () => {
  const s = awake();
  assert.ok(patches(s).some((p) => p.id === "lantern"));
  s.taken.push("lantern");
  assert.ok(!patches(s).some((p) => p.id === "lantern"));
  s.room = "sunken_temple";
  s.flags.chasm_crossed = true;
  assert.ok(patches(s).some((p) => p.id === "roped"));
  s.flags.temple_drained = true;
  const ids = patches(s).map((p) => p.id);
  assert.ok(ids.includes("drained") && !ids.includes("roped"));
});
test("tap targets never overlap on a phone or a monitor", () => {
  const s = journey().state;
  for (const id of Object.keys(rooms)) {
    s.room = id;
    s.taken = [];
    s.flags.mira_left = id === "witchs_cabin";
    s.flags.opening = s.flags.aldric_here = id === "ruined_village";
    s.flags.mira_saved = id === "crossroads_inn";
    for (const [w, h] of [[360, 202], [390, 219], [1072, 603]]) {
      const p = spread(hotspots(s), w, h, 42);
      for (let i = 0; i < p.length; i++) {
        assert.ok(p[i].px >= 20 && p[i].px <= w - 20 && p[i].py >= 20 && p[i].py <= h - 20, `${id} edge`);
        for (let j = i + 1; j < p.length; j++)
          assert.ok(Math.hypot(p[i].px - p[j].px, p[i].py - p[j].py) > 36, `${id} ${w}: ${p[i].id} / ${p[j].id}`);
      }
    }
  }
});
test("every character has a face for each mood", () => {
  const moods = [{}, { opening: true }, { opening: true, aldric_careful: true }, { mira_told: true }, { inn_lied: true }, { aldric_confronted: true }, { yarrow_trust: true }, { yarrow_intimidated: true }, { knight_healed: true }, { dragon_permission: true }, { dragon_intimidated: true }];
  for (const id of Object.keys(npcs)) for (const f of moods) assert.ok(existsSync(file(face(id, f))), face(id, f));
});
