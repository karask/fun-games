import assert from "node:assert/strict";
import { createJourney, act, exits, snapshot, restore } from "../engine.mjs";
// The opening, played through to the moment Aldric hands over the first shard.
export const OPENING = (options = {}) => [
  { type: "examine", target: "rune" },
  { type: "talk", target: "mira" },
  { type: "reply", target: options.abandon ? "leave" : "lift", npc: "mira" },
  { type: "talk", target: "aldric_village" },
  { type: "reply", target: options.answer || "rem_nothing", npc: "aldric_village" },
  { type: "reply", target: "follow", npc: "aldric_village" },
];
export function awake(options) {
  const s = createJourney();
  for (const a of OPENING(options)) act(s, a);
  return s;
}
export function journey(
  order = ["shard_2", "shard_3", "shard_4", "shard_5"],
  options = {},
) {
  let s = createJourney();
  const actions = [];
  const run = (type, target, extra = {}) => {
    const a = { type, target, ...extra };
    actions.push(a);
    act(s, a);
    const restored = restore(snapshot(s));
    assert.ok(restored, "every intermediate state restores");
    s = restored;
  };
  function go(to) {
    const queue = [[s.room, []]],
      seen = new Set([s.room]);
    while (queue.length) {
      const [room, path] = queue.shift();
      if (room === to) {
        for (const direction of path) run("move", direction);
        return;
      }
      for (const e of exits(s, room))
        if (e.open && !seen.has(e.to)) {
          seen.add(e.to);
          queue.push([e.to, [...path, e.direction]]);
        }
    }
    throw Error("No route to " + to + " from " + s.room);
  }
  for (const { type, target, ...extra } of OPENING(options)) run(type, target, extra);
  run("take", "lantern");
  run("examine", "star_charts");
  run("examine", "scrolls");
  run("examine", "threshold");
  if (options.solve) {
    run("talk", "aldric_village");
    run("reply", "ring", { npc: "aldric_village" });
    run("connect", "ring", { on: "oath" });
  }
  go("ruined_village");
  run("examine", "rune");
  run("examine", "burn_marks");
  go("whispering_woods");
  run("examine", "silver_bark");
  if (options.heal) run("take", "healing_herb");
  go("ancient_shrine");
  for (const symbol of ["root", "star", "flame"]) run("puzzle", symbol);
  run("take", "ancient_key");
  if (options.heal) {
    go("kings_road");
    run("use", "healing_herb", { on: "wounded_knight" });
  }
  go("dwarven_gate");
  run("examine", "gate_runes");
  run("use", "ancient_key", { on: "keyhole" });
  go("abandoned_mine");
  run("take", "pickaxe");
  run("use", "pickaxe", { on: "rubble" });
  run("examine", "dwarf_skeletons");
  go("crystal_cavern");
  if (options.solve) run("connect", "song", { on: "voices" });
  for (const note of ["low", "high", "middle", "low"]) run("puzzle", note);
  go("abandoned_mine");
  if (options.dragon === "return_relic") {
    run("search", "dwarf_skeletons");
    run("take", "dragon_relic");
  }
  go("marsh_path");
  run("examine", "glowing_fungi");
  run("use", "lantern", { on: "wisps" });
  go("witchs_cabin");
  run("talk", "yarrow");
  if (options.abandon && !options.threaten) {
    run("reply", "honest", { npc: "yarrow" });
    assert.ok(!s.flags.yarrow_trust, "Yarrow sends the traveller to Mira first");
    run("talk", "mira");
    run("reply", "sorry", { npc: "mira" });
    run("talk", "yarrow");
  }
  run("reply", options.threaten ? "threaten" : "honest", { npc: "yarrow" });
  if (options.dragon === "demand" || options.shield) run("take", "shield");
  if (options.compass) run("take", "compass");
  if (options.rope) {
    go("crossroads_inn");
    run("take", "rope");
    run("use", "rope", { on: "pickaxe" });
  }
  go("sunken_temple");
  if (options.rope) run("use", "grapnel", { on: "pillars" });
  else {
    run("search", "pillars");
    run("examine", "temple_carvings");
    for (const symbol of ["wave", "sun", "reed", "wave", "sun"]) run("puzzle", symbol);
  }
  run("read", "journal");
  if (options.solve) {
    run("connect", "charts", { on: "margin" });
    run("connect", "vessel", { on: "ritual" });
    run("connect", "ward", { on: "burns" });
    if (options.solve === "early") {
      go("elders_hut");
      run("talk", "aldric_village");
      run("reply", "accuse", { npc: "aldric_village" });
      assert.ok(s.flags.aldric_gone && s.conversation === null);
    }
  }
  go("witchs_cabin");
  if (!options.threaten) run("talk", "yarrow");
  if (!options.threaten) run("reply", "unbinding", { npc: "yarrow" });
  go("dragons_pass");
  if (options.shield) run("use", "shield", { on: "heat_shimmer" });
  else run("hearth");
  for (const shard of order) {
    go(
      {
        shard_2: "ancient_shrine",
        shard_3: "crystal_cavern",
        shard_4: ["demand", "return_relic"].includes(options.dragon) ? "dragons_lair" : "crossroads_inn",
        shard_5: "sunken_temple",
      }[shard],
    );
    if (shard === "shard_4") {
      const say = (topic) => run("reply", topic, { npc: "pyraxis" });
      if (!["demand", "return_relic"].includes(options.dragon)) {
        run("talk", "innkeeper");
        run("reply", "rumors", { npc: "innkeeper" });
      }
      if (options.dragon !== "demand" && !s.flags.d_fire) run("connect", "wrist", { on: "burns" });
      go("dragons_lair");
      run("talk", "pyraxis");
      if (options.dragon === "demand") say("demand");
      else {
        if (options.dragon === "return_relic") say("return_relic");
        say("ask");
        if (options.dragon !== "return_relic") say("q1_villages");
        say("q2_me");
        say("q3_star");
        say(options.dragon === "memory" || (options.dragon === "return_relic" && options.abandon && options.threaten) ? "memory" : "vow");
      }
    }
    run("take", shard);
    assert.ok(s.shards.includes(shard));
  }
  go("shadow_vale");
  run("examine", "memorial_stones");
  if (options.compass) run("use", "compass", { on: "memorial_stones" });
  else for (const stone of ["oak", "hammer", "reed", "mill"]) run("puzzle", stone);
  go("citadel_gate");
  if (!options.heal) run("ward");
  go("great_hall");
  run("examine", "banners");
  go("throne_room");
  run("take", "sword");
  return { state: s, actions };
}
