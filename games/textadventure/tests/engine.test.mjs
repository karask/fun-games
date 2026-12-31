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
import { rooms, SHARDS, DEDUCTIONS, EVIDENCE, PUZZLES } from "../story.mjs";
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
      s.inventory.push("rope", "pickaxe");
      doAct(s, "use", "rope", { on: "chasm" });
      assert.ok(!s.flags.chasm_crossed, "a bare rope slides off");
      doAct(s, "use", "pickaxe", { on: "rope" });
      doAct(s, "use", "grapnel", { on: "chasm" });
      assert.deepEqual(s.inventory.filter((id) => ["rope", "pickaxe", "grapnel"].includes(id)), ["pickaxe"]);
    } else {
      doAct(s, "search", "pillars");
      for (const symbol of ["wave", "sun", "reed", "wave", "sun"]) doAct(s, "puzzle", symbol);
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
  Object.assign(t.flags, { dragon_asked: true, dragon_q1: true, dragon_q2: true, dragon_q3: true });
  say(t, "pyraxis", "vow");
  assert.ok(!t.flags.dragon_permission && t.flags.vow_refused);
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
test("a wrong sequence gives nothing away until it is finished", () => {
  const s = awake();
  s.room = "ancient_shrine";
  doAct(s, "puzzle", "moon");
  doAct(s, "puzzle", "star");
  assert.deepEqual(s.puzzles.ancient_shrine, ["moon", "star"]);
  assert.equal(s.history.at(-1).kind, "action");
  doAct(s, "puzzle", "flame");
  assert.deepEqual(s.puzzles.ancient_shrine, []);
  assert.equal(s.history.at(-1).kind, "notice");
  assert.ok(!s.flags.shrine_awake);
});
test("the sluices can be solved from every position they can be left in", () => {
  const p = PUZZLES.sunken_temple, seen = new Map([[p.start.join(), 0]]), queue = [p.start];
  while (queue.length) {
    const now = queue.shift();
    for (const wheel of p.options) {
      const s = awake();
      s.room = "sunken_temple";
      s.flags.drain_found = true;
      s.puzzles.sunken_temple = [...now];
      doAct(s, "puzzle", wheel);
      const next = s.puzzles.sunken_temple, key = next.join();
      assert.equal(!!s.flags.chasm_crossed, key === p.answer.join());
      if (!seen.has(key)) seen.set(key, seen.get(now.join()) + 1), queue.push(next);
    }
  }
  assert.equal(seen.size, 27);
  assert.equal(seen.get(p.answer.join()), 5);
});
test("Pyraxis sends a bad answer down the mountain, and lets a better one back up", () => {
  const s = awake();
  s.visited.push("dragons_pass", "dragons_lair");
  s.flags.heat_survived = true;
  s.room = "dragons_lair";
  say(s, "pyraxis", "ask");
  assert.ok(!dialogueTopics(s, "pyraxis").some((t) => t.id === "q1_villages"), "an oath you never heard of cannot be named");
  say(s, "pyraxis", "q1_crown");
  assert.equal(s.room, "dragons_pass");
  assert.equal(s.conversation, null);
  assert.deepEqual(restore(snapshot(s)), s);
  s.inventory.push("dragon_relic");
  doAct(s, "move", "up");
  say(s, "pyraxis", "return_relic");
  say(s, "pyraxis", "ask");
  assert.ok(!dialogueTopics(s, "pyraxis").some((t) => t.id === "q2_me"), "not before the journal says so");
  say(s, "pyraxis", "q2_malachar");
  assert.equal(s.room, "dragons_pass");
  s.evidence.push("burns");
  doAct(s, "connect", "wrist", { on: "burns" });
  doAct(s, "move", "up");
  for (const topic of ["ask", "q2_me", "q3_star", "memory"]) say(s, "pyraxis", topic);
  assert.ok(s.flags.dragon_permission && s.flags.dragon_repaid);
});
test("frightening the dragon costs the shield, and fails without the word", () => {
  for (const word of [false, true]) {
    const s = awake();
    s.room = "dragons_lair";
    s.inventory.push("shield");
    if (word) s.evidence.push("shrine");
    say(s, "pyraxis", "demand");
    assert.equal(!!s.flags.dragon_permission, word);
    assert.ok(!s.inventory.includes("shield"));
    assert.equal(s.room, word ? "dragons_lair" : "dragons_pass");
  }
});
test("a journey saved before the new puzzles loads, with its tools and its progress", () => {
  const old = JSON.parse(snapshot(awake()));
  old.room = "sunken_temple";
  old.visited.push("sunken_temple");
  old.taken.push("pickaxe", "rope");
  old.inventory.push("rope");
  old.flags.rubble_cleared = old.flags.drain_found = true;
  old.puzzles = { ancient_shrine: ["root"], sunken_temple: ["wave", "reed"] };
  const s = restore(JSON.stringify(old));
  assert.deepEqual(s.puzzles.ancient_shrine, ["root"]);
  assert.deepEqual(s.puzzles.sunken_temple, PUZZLES.sunken_temple.start);
  doAct(s, "use", "rope", { on: "pickaxe" });
  doAct(s, "use", "grapnel", { on: "pillars" });
  assert.ok(s.flags.chasm_crossed);
});
