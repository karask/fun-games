import test from "node:test";
import assert from "node:assert/strict";
import { createJourney, act, snapshot, restore, dialogueTopics, endingLines, epilogue, roomNPCs } from "../engine.mjs";
import { SCENES, ACHIEVEMENTS, endingOf, note, openBook } from "../secrets.mjs";
import { ENDINGS, DEDUCTIONS } from "../story.mjs";
import { missingKeepers } from "../dialogue.mjs";
import { parse } from "../parser.mjs";
import { patches } from "../art.mjs";
import { journey, awake } from "./routes.mjs";
const at = (s, room) => {
  s.room = room;
  s.conversation = null;
  if (!s.visited.includes(room)) s.visited.push(room);
};
const say = (s, npc, target) => {
  assert.ok(dialogueTopics(s, npc).some((t) => t.id === target), `${npc} offers ${target}`);
  act(s, { type: "talk", target: npc });
  act(s, { type: "reply", npc, target });
};
const offers = (s, npc, target) => dialogueTopics(s, npc).some((t) => t.id === target);
const ends = (s, id) => {
  assert.equal(endingOf(s), id);
  const lines = [...endingLines(s), ...epilogue(s)];
  assert.ok(lines.length > 8);
  for (const line of lines) assert.ok(typeof line === "string" && line.length > 5 && !/undefined|null|NaN/.test(line), line);
};
const admit = (s) => {
  act(s, { type: "examine", target: "wanted_poster" });
  say(s, "innkeeper", "face");
  say(s, "innkeeper", "admit");
};
// Everybody has heard the truth, and all five shards are in the pack.
function trusted() {
  const { state: s } = journey(undefined, { heal: true, solve: true });
  at(s, "crossroads_inn");
  if (!s.flags.mira_told) say(s, "mira", "truth");
  at(s, "kings_road");
  if (!s.flags.knight_honest) say(s, "wounded_knight", "show");
  at(s, "crossroads_inn");
  admit(s);
  return s;
}

test("a second journey opens with something new to say, and a first one does not", () => {
  for (const again of [false, true]) {
    const s = createJourney({ again });
    act(s, { type: "talk", target: "mira" });
    act(s, { type: "reply", npc: "mira", target: "lift" });
    act(s, { type: "talk", target: "aldric_village" });
    assert.equal(offers(s, "aldric_village", "rem_again"), again);
    if (!again) continue;
    say(s, "aldric_village", "rem_again");
    assert.ok(s.flags.scene_again);
    say(s, "aldric_village", "follow");
    assert.ok(!s.flags.opening && s.shards.includes("shard_1"));
  }
});
test("every hidden scene can be found in play, once, and survives saving", () => {
  const s = trusted(), once = (id, action, room) => {
    if (room) at(s, room);
    assert.ok(!s.flags[id], id + " waits");
    act(s, action);
    assert.ok(s.flags[id], id);
    const told = () => s.history.filter((h) => h.kind === "secret").length, n = told();
    act(s, action);
    assert.equal(told(), n, id + " plays once");
    assert.ok(restore(snapshot(s)), id + " saves");
  };
  once("scene_song", { type: "examine", target: "gate_runes" }, "dwarven_gate");
  act(s, { type: "examine", target: "banners" });
  act(s, { type: "connect", target: "banners", on: "wrist" });
  once("scene_whispers", { type: "examine", target: "whispers" }, "whispering_woods");
  once("scene_feast", { type: "search", target: "feast_table" }, "great_hall");
  at(s, "witchs_cabin");
  act(s, { type: "search", target: "shelves" });
  assert.ok(s.inventory.includes("miniature"));
  once("scene_portrait", { type: "use", target: "miniature", on: "mira" }, "crossroads_inn");
  say(s, "innkeeper", "stay");
  say(s, "innkeeper", "tonight");
  assert.ok(s.flags.scene_dream && !offers(s, "innkeeper", "tonight"));
  at(s, "kings_road");
  say(s, "wounded_knight", "name");
  at(s, "dragons_lair");
  say(s, "pyraxis", "sit");
  const early = journey(undefined, { solve: "early" }).state;
  at(early, "elders_hut");
  act(early, { type: "search", target: "threshold" });
  assert.ok(early.flags.scene_chalk && early.inventory.includes("chalk"));
  const found = { ...s.flags, ...early.flags, scene_again: true };
  for (const id of Object.keys(SCENES)) assert.ok(found[id], id);
});
test("the five keepers come only when everybody trusts you", () => {
  const s = trusted();
  assert.deepEqual(missingKeepers(s), []);
  say(s, "innkeeper", "five");
  for (const flag of ["mira_told", "knight_honest", "yarrow_trust", "inn_honest"]) {
    s.flags[flag] = false;
    assert.equal(missingKeepers(s).length, 1, flag);
    assert.ok(!offers(s, "innkeeper", "gather") && offers(s, "innkeeper", "who_would"));
    s.flags[flag] = true;
  }
  say(s, "innkeeper", "gather");
  ends(s, "keepers");
  assert.ok(patches(s).some((p) => p.id === "gathered") && patches(s).some((p) => p.id === "mira"));
});
test("the chalk ending needs both the chalk and Aldric’s last answer broken", () => {
  const { state: s } = journey(undefined, { solve: "early" });
  act(s, { type: "assemble" });
  act(s, { type: "finish", target: "chalk" });
  assert.equal(s.ending, null);
  at(s, "elders_hut");
  act(s, { type: "search", target: "threshold" });
  at(s, "throne_room");
  delete s.flags.aldric_broken;
  act(s, { type: "finish", target: "chalk" });
  assert.equal(s.ending, null);
  s.flags.aldric_broken = true;
  for (const bad of ["inn", "keepers", "unbound"]) {
    act(s, { type: "finish", target: bad });
    assert.equal(s.ending, null, bad + " cannot be chosen at the throne");
  }
  act(s, { type: "finish", target: "chalk" });
  ends(s, "chalk");
  const seen = patches(s).map((p) => p.id);
  assert.ok(seen.includes("circled") && !seen.includes("assembled"));
});
test("an honest traveller can stay at the inn, however little they have done", () => {
  const s = awake();
  at(s, "crossroads_inn");
  assert.ok(!offers(s, "innkeeper", "stay"));
  admit(s);
  say(s, "innkeeper", "stay");
  assert.match(parse(s, "ask innkeeper about for good").say, /end your journey/);
  say(s, "innkeeper", "for_good");
  ends(s, "inn");
});
test("the book keeps what was found, says each thing once, and ignores damage", () => {
  const old = [{ ending: "true", unbound: true }, { ending: "dark" }];
  const book = openBook(null, old);
  assert.deepEqual([...book.endings].sort(), ["dark", "unbound"]);
  assert.equal(book.finished, 2);
  const s = trusted();
  s.flags.scene_name = true;
  const news = note(book, s).map((n) => n.title);
  assert.ok(news.includes(SCENES.scene_name.title) && news.includes(ACHIEVEMENTS.nothing_hidden.title));
  assert.deepEqual(note(book, s), []);
  assert.deepEqual(openBook(JSON.parse(JSON.stringify(book)), old), book);
  for (const bad of [5, "x", [], { scenes: 3, awards: [null, "__proto__", "nope"], endings: {}, finished: -4 }])
    assert.deepEqual(openBook(bad), { scenes: [], awards: [], endings: [], finished: 0 });
  Object.assign(book, { scenes: Object.keys(SCENES), endings: Object.keys(ENDINGS) });
  s.ending = "true";
  const last = note(book, s).map((n) => n.title);
  assert.ok(last.includes(ACHIEVEMENTS.corners.title) && last.includes(ACHIEVEMENTS.all_ends.title));
});
test("every achievement can be earned in play", () => {
  const book = openBook(null), all = trusted();
  say(all, "mira", "night");
  say(all, "mira", "poster");
  at(all, "crystal_cavern");
  act(all, { type: "examine", target: "crystals" });
  at(all, "citadel_gate");
  act(all, { type: "ward" });
  for (const [on, target] of Object.values(DEDUCTIONS).flatMap((d) => d.pairs)) act(all, { type: "connect", target, on });
  at(all, "throne_room");
  const runs = [all, ...[{ abandon: true, solve: "early" }, {}].map((o) => journey(undefined, o).state)];
  for (const s of runs) {
    act(s, { type: "assemble" });
    act(s, { type: "finish", target: "true" });
    book.finished++;
    note(book, s);
  }
  // The last two need several journeys, and have a test of their own above.
  assert.deepEqual(Object.keys(ACHIEVEMENTS).filter((id) => !book.awards.includes(id)), ["corners", "all_ends"]);
});
