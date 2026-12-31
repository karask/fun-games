import test from "node:test";
import assert from "node:assert/strict";
import { act, createJourney, travel } from "../engine.mjs";
import { parse } from "../parser.mjs";
import { awake, journey } from "./routes.mjs";
const at = (room, more = {}) => {
  const s = awake();
  s.room = room;
  s.visited.push(room);
  Object.assign(s.flags, more.flags);
  s.inventory.push(...(more.carry || []));
  s.evidence.push(...(more.clues || []));
  return s;
};
const first = (s, line) => {
  const a = parse(s, line);
  return a.actions ? [a.actions[0].type, a.actions[0].target, a.actions[0].on || a.actions[0].npc].filter(Boolean).join(" ") : a.open || "say";
};
test("ordinary sentences reach the right action", () => {
  const hut = at("elders_hut", { carry: ["rope", "pickaxe"] });
  for (const [line, want] of [
    ["take the lantern", "take lantern"], ["pick up lamp", "take lantern"], ["Examine Aldric's charts", "examine star_charts"], ["x scrolls", "examine scrolls"],
    ["search the doorstep", "search threshold"], ["look at old man", "examine aldric_village"], ["talk to Aldric", "talk aldric_village"], ["ask Aldric about his ring", "reply ring aldric_village"],
    ["go east", "move east"], ["e", "move east"], ["go to the ruined village", "move east"], ["tie rope to pickaxe", "use rope pickaxe"], ["combine the pickaxe with the rope", "use pickaxe rope"],
    ["look", "look"], ["map", "map"], ["inventory", "pack"], ["read my journal", "journal"], ["hint", "hint"], ["star charts", "examine star_charts"], ["take the moon", "say"], ["dance", "say"], ["", "say"], ["use", "say"],
  ]) assert.equal(first(hut, line), want, line);
  assert.equal(first(at("marsh_path", { carry: ["lantern"] }), "use lantern on the wisps"), "use lantern wisps");
  assert.equal(first(at("abandoned_mine", { carry: ["pickaxe"] }), "break the rubble with the pickaxe"), "use pickaxe rubble");
  assert.equal(first(at("dwarven_gate", { carry: ["ancient_key"] }), "unlock the door with the key"), "use ancient_key keyhole");
  assert.equal(first(at("kings_road", { carry: ["healing_herb"] }), "give the herb to the knight"), "use healing_herb wounded_knight");
  assert.equal(first(at("dragons_pass", { clues: ["shrine"] }), "say Hearth!"), "hearth");
  assert.equal(first(at("sunken_temple"), "read elara's journal"), "read journal");
  assert.equal(first(at("citadel_gate"), "go to aldric's hut"), "travel elders_hut");
});
test("several signs can be typed in one line, and solve the puzzle", () => {
  for (const [room, line, flag, more] of [
    ["ancient_shrine", "turn the rings to root, star, flame", "shrine_awake"], ["crystal_cavern", "low high middle low", "cavern_quiet"],
    ["shadow_vale", "walk past oak, hammer, reed and mill", "vale_charted", { clues: ["memorial"] }], ["sunken_temple", "turn wave wave reed sun sun", "chasm_crossed", { flags: { drain_found: true } }],
  ]) {
    const s = at(room, more);
    for (const a of parse(s, line).actions) act(s, a);
    assert.ok(s.flags[flag], line);
  }
});
test("endings cannot be typed by accident, and strange input is harmless", () => {
  const { state: s } = journey();
  assert.ok(parse(s, "attack aldric").say);
  for (const line of ["__proto__", "use constructor on toString", "🙂", "x".repeat(500), "ask about", "give to", "go", "take", "turn"]) {
    const a = parse(s, line);
    assert.ok(a.say || a.actions || a.open, line);
  }
  assert.ok(parse(createJourney(), "lift the beam"));
});
