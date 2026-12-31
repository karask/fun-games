import test from "node:test";
import assert from "node:assert/strict";
import {
  createJourney,
  openConnections,
  endingLines,
  act,
  availableItems,
  exits,
  snapshot,
  restore,
  dialogueTopics,
  travel,
} from "../engine.mjs";
import { rooms, SHARDS, DEDUCTIONS, EVIDENCE } from "../story.mjs";
import { journey, awake } from "./routes.mjs";
const doAct = (s, type, target, extra = {}) =>
  act(s, { type, target, ...extra });
test("fresh worlds reset independently and entering the Great Hall is safe", () => {
  const a = awake();
  doAct(a, "take", "lantern");
  const b = awake();
  assert.ok(availableItems(b).includes("lantern"));
  assert.ok(!availableItems(a).includes("lantern"));
  a.room = "citadel_gate";
  a.flags.citadel_open = true;
  doAct(a, "move", "south");
  assert.equal(a.room, "great_hall");
  assert.ok(a.history.length);
});
test("reading the journal obeys the same reachability rule as pickup", () => {
  const s = awake();
  s.room = "sunken_temple";
  doAct(s, "read", "journal");
  assert.equal(s.evidence.includes("ritual"), false);
  doAct(s, "take", "journal");
  assert.equal(s.inventory.includes("journal"), false);
  s.flags.chasm_crossed = true;
  doAct(s, "read", "journal");
  assert.ok(s.evidence.includes("ritual"));
});
test("saves restore mutable room state and reject malformed data", () => {
  const s = awake();
  doAct(s, "take", "lantern");
  assert.deepEqual(restore(snapshot(s)), s);
  assert.equal(restore("{}"), null);
  assert.equal(restore("{"), null);
  const bad = JSON.parse(snapshot(s));
  bad.inventory.push("__proto__");
  assert.equal(restore(JSON.stringify(bad)), null);
});
test("talking is safe; final actions are explicit and require the assembled Crown", () => {
  const s = awake();
  s.room = "throne_room";
  s.flags.crown_assembled = true;
  doAct(s, "talk", "aldric_throne");
  assert.equal(s.ending, null);
  assert.ok(dialogueTopics(s, "aldric_throne").length);
  doAct(s, "finish", "true");
  assert.equal(s.ending, null);
  s.inventory.push("sword");
  doAct(s, "finish", "true");
  assert.equal(s.ending, "true");
  const history = s.history.length;
  doAct(s, "move", "north");
  assert.equal(s.history.length, history);
});
test("temple supports rope and hidden sluices; shrine uses learned symbols", () => {
  for (const method of ["rope", "sluices"]) {
    const s = awake();
    s.room = "sunken_temple";
    if (method === "rope") {
      s.inventory.push("rope");
      doAct(s, "use", "rope", { on: "chasm" });
    } else {
      doAct(s, "search", "pillars");
      for (const symbol of ["wave", "reed", "sun"]) doAct(s, "puzzle", symbol);
    }
    assert.ok(s.flags.chasm_crossed);
  }
  const s = awake();
  s.room = "ancient_shrine";
  assert.ok(!availableItems(s).includes("shard_2"));
  for (const symbol of ["root", "star", "flame"]) doAct(s, "puzzle", symbol);
  assert.ok(availableItems(s).includes("shard_2"));
  assert.ok(s.evidence.includes("shrine"));
});

import { validateContent, epilogue } from "../engine.mjs";
const permutations = (a) =>
  a.length
    ? a.flatMap((v, i) =>
        permutations(a.filter((_, j) => j !== i)).map((rest) => [v, ...rest]),
      )
    : [[]];
test("every shard order supports all three endings and an unbound release", () => {
  for (const order of permutations(SHARDS.slice(1))) {
    const { state } = journey(order);
    assert.equal(state.shards.length, 5);
    for (const ending of ["dark", "true", "domination"]) {
      const s = restore(snapshot(state));
      doAct(s, "assemble");
      doAct(s, "talk", "aldric_throne");
      assert.equal(s.ending, null);
      doAct(s, "finish", ending);
      assert.equal(s.ending, ending);
      assert.ok(epilogue(s).length >= 5);
    }
    const s = restore(snapshot(state));
    doAct(s, "unmake");
    assert.equal(s.ending, "true");
    assert.ok(s.flags.unbound);
    assert.ok(!s.flags.crown_assembled);
  }
});
test("optional tools and relationship branches remain viable", () => {
  for (const dragon of ["return_relic", "memory", "vow", "demand"]) {
    const { state: s } = journey(undefined, {
      dragon,
      heal: true,
      rope: true,
      shield: true,
      compass: true,
      threaten: dragon === "demand",
    });
    assert.ok(s.flags.knight_helped);
    assert.ok(s.flags.chasm_crossed);
    assert.ok(s.flags.dragon_permission);
    if (dragon === "demand") {
      assert.ok(s.flags.yarrow_intimidated);
      assert.ok(!s.flags.unbinding_known);
    }
    if (dragon === "return_relic")
      assert.ok(!s.inventory.includes("dragon_relic"));
  }
});
test("content references, partial puzzles, hints and travel locks are valid", () => {
  assert.deepEqual(validateContent(), []);
  const s = awake();
  s.room = "ancient_shrine";
  s.visited.push(s.room);
  doAct(s, "puzzle", "root");
  const loaded = restore(snapshot(s));
  doAct(loaded, "puzzle", "star");
  doAct(loaded, "puzzle", "flame");
  assert.ok(loaded.flags.shrine_awake);
  for (let i = 0; i < 5; i++) doAct(loaded, "hint");
  assert.equal(loaded.hints.ancient_shrine, 3);
  assert.equal(travel(loaded, "throne_room"), false);
  assert.equal(travel(loaded, "citadel_gate"), false);
});
test("inspections reflect solved obstacles and collected scenes remove shards", async () => {
  const s = awake();
  s.room = "ancient_shrine";
  for (const symbol of ["root", "star", "flame"]) doAct(s, "puzzle", symbol);
  doAct(s, "examine", "altar_runes");
  assert.match(s.history.at(-1).text, /open altar/);
  const { patches, pictureData } = await import("../art.mjs");
  for (const room of Object.keys(rooms)) assert.ok(pictureData[room], room);
  const shown = () => patches(s).some((p) => p.id === "shard_2");
  assert.ok(shown());
  s.taken.push("shard_2");
  assert.ok(!shown());
});

const say = (s, npc, target) => {
  doAct(s, "talk", npc);
  doAct(s, "reply", target, { npc });
  return s.history.map((h) => h.text).join("\n");
};
test("the opening holds the traveller until they have chosen, whatever they do", () => {
  const s = createJourney();
  assert.ok(exits(s).every((e) => !e.open));
  assert.deepEqual(s.shards, []);
  assert.deepEqual(restore(snapshot(s)), s);
  for (let i = 0; i < 4; i++) doAct(s, "examine", "burn_marks");
  assert.ok(s.flags.aldric_here, "Aldric steps in by himself");
  say(s, "aldric_village", "rem_fire");
  doAct(s, "reply", "follow", { npc: "aldric_village" });
  assert.ok(s.flags.mira_left, "walking away is a choice too");
  assert.equal(s.room, "elders_hut");
  assert.deepEqual(s.shards, ["shard_1"]);
  assert.ok(!s.flags.opening && s.evidence.includes("oath"));
  assert.deepEqual(restore(snapshot(s)), s);
});
test("a journey saved before the new story still loads and can be finished", () => {
  const { state } = journey();
  for (const flag of Object.keys(state.flags)) if (/^(mira|told|d)_/.test(flag)) delete state.flags[flag];
  state.evidence = state.evidence.filter((id) => ["wrist", "burns", "charts", "forest", "shrine", "yarrow", "ritual", "drain", "memorial", "recognition", "banners"].includes(id));
  const s = restore(snapshot(state));
  assert.ok(s);
  doAct(s, "assemble");
  doAct(s, "finish", "true");
  assert.equal(s.ending, "true");
  assert.ok(epilogue(s).every((l) => !l.includes("Mira")));
});
test("what you did to Mira follows you", () => {
  const s = awake({ abandon: true });
  s.room = "witchs_cabin";
  say(s, "yarrow", "honest");
  assert.ok(!s.flags.yarrow_trust);
  say(s, "mira", "sorry");
  say(s, "yarrow", "honest");
  assert.ok(s.flags.yarrow_trust);
  const t = awake({ abandon: true });
  t.room = "dragons_lair";
  say(t, "pyraxis", "vow");
  assert.ok(!t.flags.dragon_permission, "Pyraxis refuses the promise");
  t.shards.push("shard_2");
  say(t, "pyraxis", "memory");
  assert.ok(t.flags.dragon_permission, "the truth still works");
  const saved = awake();
  saved.room = "crossroads_inn";
  assert.ok(dialogueTopics(saved, "mira").length);
});
test("a lie at the inn costs the rope until it is put right", () => {
  const s = awake({ abandon: true });
  s.room = "crossroads_inn";
  doAct(s, "examine", "wanted_poster");
  say(s, "innkeeper", "face");
  say(s, "innkeeper", "deny");
  doAct(s, "take", "rope");
  assert.ok(!s.inventory.includes("rope"));
  say(s, "innkeeper", "admit");
  doAct(s, "take", "rope");
  assert.ok(s.inventory.includes("rope"));
});
test("hiding the mark from the knight closes his way in, and yours still works", () => {
  for (const [choice, open] of [["hide", false], ["show", true]]) {
    const s = awake();
    s.room = "kings_road";
    s.inventory.push("healing_herb");
    doAct(s, "use", "healing_herb", { on: "wounded_knight" });
    say(s, "wounded_knight", choice);
    s.room = "shadow_vale";
    s.flags.vale_charted = true;
    doAct(s, "move", "south");
    assert.equal(!!s.flags.citadel_open, open);
    if (!open) doAct(s, "ward");
    assert.ok(s.flags.citadel_open);
  }
});
test("conclusions come only from the right pairs, and every one can be reached", () => {
  const s = awake();
  s.evidence = Object.keys(EVIDENCE);
  doAct(s, "connect", "drain", { on: "forest" });
  assert.equal(s.history.at(-1).kind, "notice");
  for (const [id, d] of Object.entries(DEDUCTIONS)) {
    assert.ok(openConnections(s).includes(id));
    doAct(s, "connect", d.pairs[0][1], { on: d.pairs[0][0] });
    assert.ok(s.flags[id], id);
    assert.equal(s.history.at(-1).kind, "insight");
  }
  assert.deepEqual(openConnections(s), []);
  assert.ok(restore(snapshot(s)));
  const blank = awake();
  doAct(blank, "connect", "ring", { on: "oath" });
  assert.ok(!blank.flags.d_served, "clues not found cannot be used");
});
test("facing Aldric early empties his chair, and the endings know", () => {
  for (const solve of ["early", "late"]) {
    const { state: s } = journey(undefined, { solve });
    assert.equal(!!s.flags.aldric_gone, solve === "early");
    doAct(s, "assemble");
    say(s, "aldric_throne", "confront");
    assert.ok(s.flags.aldric_broken);
    const plain = journey().state;
    doAct(plain, "assemble");
    for (const x of [s, plain]) doAct(x, "finish", "true");
    assert.notDeepEqual(endingLines(s), endingLines(plain));
    assert.notDeepEqual(epilogue(s), epilogue(plain));
  }
});
test("no line anywhere is missing or broken", () => {
  for (const options of [{}, { abandon: true }, { abandon: true, threaten: true, dragon: "memory" }, { solve: "early", heal: true }, { answer: "rem_enough" }]) {
    const { state: s } = journey(undefined, options);
    for (const h of s.history) assert.ok(h.text && !/undefined|NaN|\[object|=>/.test(h.text), h.text);
  }
});
