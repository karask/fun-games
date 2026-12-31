// Turns a typed line into the same actions the buttons send. It only reads the journey.
// The answer is { actions: [...] }, { open: "map" | "journal" | "pack" | "look" } or { say: "why not" }.
import { rooms, items, PUZZLES } from "./story.mjs";
import { nameOf, objects, exits, roomNPCs, puzzleHere, dialogueTopics } from "./engine.mjs";
import { ENDS_JOURNEY } from "./dialogue.mjs";
import { visibleItems } from "./art.mjs";

const DIRECTIONS = { n: "north", s: "south", e: "east", w: "west", u: "up", d: "down" };
for (const d of Object.values(DIRECTIONS)) DIRECTIONS[d] = d;
// Other words people use for things. Names and ids are matched as well.
const ALSO = {
  threshold: "chalk line sill step door", rune: "wrist mark arm sleeve", burn_marks: "scorch burns wall shape", scrolls: "papers desk drawing",
  star_charts: "charts chart stars map", keyhole: "lock doors door gate", gate_runes: "song wards writing", rubble: "rocks stones collapse",
  dwarf_skeletons: "skeleton bones dead dwarves dwarf pipes helmets", wisps: "lights light wisp", glowing_fungi: "mushrooms reed", heat_shimmer: "heat air",
  cavern_mouth: "cave mouth", standing_stones: "monoliths", altar_runes: "altar", shrine_dials: "rings ring dials", chasm: "water gap", pillars: "pillar column columns",
  temple_carvings: "carving slab wall measures", drain_mechanism: "sluices wheel mechanism switches", memorial_stones: "memorials stone names", dark_sky: "sky darkness",
  gate_iron: "gates iron", citadel_ward: "ward", notice_board: "board papers", silver_bark: "bark tree trees oak", whispers: "voices wind", crystals: "crystal column",
  treasure_hoard: "gold treasure coins", dragon_bones: "bones", crown_frame: "frame crown", feast_table: "table", milestones: "milestone", knight_crest: "crest armour breastplate",
  aldric_village: "old man scholar", aldric_throne: "old man scholar", mira: "woman girl", wounded_knight: "soldier man", innkeeper: "barman keeper", yarrow: "woman", pyraxis: "dragon",
  miniature: "picture painting slate portrait", chalk: "chalk",
  healing_herb: "leaves plant blue", wanted_poster: "face", ancient_key: "", dragon_relic: "bronze relic", grapnel: "grapple grappling line", journal: "book diary elara", sword: "blade", lantern: "lamp light", pickaxe: "pick axe",
};
const SMALL = new Set("a an the at to of on in into with my your his her some this that is are please it for from up down over under about and".split(" "));
const clean = (t) => t.toLowerCase().replace(/[’']s\b/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const words = (t) => clean(t).split(" ").filter((w) => w && !SMALL.has(w));
const alike = (a, b) => a === b || a + "s" === b || b + "s" === a || (a.length > 3 && b.startsWith(a));

function pick(phrase, ids, label = nameOf) {
  const asked = words(phrase);
  if (!asked.length) return { none: true };
  let best = [], top = 0;
  for (const id of ids) {
    const own = words(label(id) + " " + id.replaceAll("_", " ")), also = words(ALSO[id] || "");
    let score = 0;
    for (const w of asked) score += own.some((o) => alike(w, o)) ? 3 : also.some((o) => alike(w, o)) ? 2 : -2;
    // The last word names the thing: “Aldric’s charts” are charts, and a “knight” is a knight before he is a knight’s crest.
    const head = asked.at(-1);
    if ([...own, ...also].some((o) => alike(head, o))) score++;
    if (alike(head, words(label(id)).at(-1) || "")) score++;
    if (score > top) [best, top] = [[id], score];
    else if (score === top && score > 0) best.push(id);
  }
  if (best.length === 1) return { id: best[0] };
  return best.length ? { say: `Which one: ${best.map(label).join(" or ")}?` } : { none: true };
}
const scope = (s) => [...new Set([...objects(s), ...visibleItems(s), ...roomNPCs(s), ...s.inventory])];
const one = (s, phrase, ids, then) => {
  const hit = pick(phrase, ids);
  if (hit.id) return then(hit.id);
  return { say: hit.say || (words(phrase).length ? `You see no “${clean(phrase)}” here.` : "Do that to what?") };
};
const act = (type, target, extra) => ({ actions: [{ type, target, ...extra }] });
const useOn = (s, tool, target) =>
  one(s, tool, s.inventory, (id) => one(s, target, scope(s).filter((x) => x !== id), (on) => act("use", id, { on })));

function go(s, where) {
  const w = clean(where).replace(/^(to|into|the|back|toward|towards) /, "").replace(/^the /, "");
  if (DIRECTIONS[w]) return act("move", DIRECTIONS[w]);
  const near = exits(s), title = (id) => rooms[id].title;
  const hit = pick(w, [...new Set([...near.map((e) => e.to), ...s.visited])].filter((id) => id !== s.room), title);
  if (!hit.id) return { say: hit.say || (w ? `You know no way to “${w}” from here.` : "Which way?") };
  const door = near.find((e) => e.to === hit.id);
  return door ? act("move", door.direction) : act("travel", hit.id);
}
function symbols(s, rest) {
  const p = puzzleHere(s);
  if (!p) return null;
  const said = clean(rest).split(" ").filter((w) => p.options.includes(w));
  return said.length ? { actions: said.map((target) => ({ type: "puzzle", target })) } : null;
}
function ask(s, rest) {
  const [, who, about] = /^(.*?)\s+(?:about|for|if|why|what|who|whether)\s+(.*)$/.exec(rest) || [null, rest, ""];
  return one(s, who, roomNPCs(s), (npc) => {
    if (!about) return act("talk", npc);
    const topics = dialogueTopics(s, npc), hit = pick(about, topics.map((t) => t.id), (id) => topics.find((t) => t.id === id).label);
    if (ENDS_JOURNEY.includes(hit.id)) return { say: `That would end your journey. If you mean it, talk to ${nameOf(npc)} and choose it there.` };
    return hit.id ? act("reply", hit.id, { npc }) : { say: hit.say || `${nameOf(npc)} has nothing to say about that now.` };
  });
}

export const HELP =
  "Try: look, examine the altar, take the key, search the pillars, read the journal, use lantern on wisps, tie rope to pickaxe, talk to Mira, ask Yarrow about the shield, turn the wave wheel, say hearth, go north, go to the inn, map, journal, pack, hint.";

export function parse(s, line) {
  const text = clean(line);
  if (!text) return { say: HELP };
  const [verb, ...tail] = text.split(" "), rest = tail.join(" ");
  if (DIRECTIONS[text]) return act("move", DIRECTIONS[text]);
  const bare = symbols(s, text);
  if (bare && text.split(" ").every((w) => PUZZLES[s.room].options.includes(w))) return bare;
  let m;
  switch (verb) {
    case "help": return { say: HELP };
    case "hint": return { actions: [{ type: "hint" }] };
    case "map": case "m": return { open: "map" };
    case "journal": case "clues": case "connect": case "compare": case "j":
      return { open: "journal" };
    case "inventory": case "pack": case "i": case "inv": return { open: "pack" };
    case "go": case "walk": case "run": case "travel": case "climb": case "enter": case "return": case "head":
      if (/^(past|by) /.test(rest) && symbols(s, rest)) return symbols(s, rest);
      return go(s, rest);
    case "look": case "l": case "examine": case "x": case "inspect": case "study": case "watch":
      if (!words(rest).length || rest === "around") return { open: "look" };
      return one(s, rest, scope(s), (id) => act("examine", id));
    case "read":
      if (/journal|clues/.test(rest) && !scope(s).includes("journal")) return { open: "journal" };
      return one(s, rest, scope(s), (id) => act(items[id]?.readText ? "read" : "examine", id));
    case "search": case "check":
      return one(s, rest, scope(s), (id) => act(objects(s).includes(id) ? "search" : "examine", id));
    case "take": case "get": case "grab": case "steal":
    case "pick": {
      const what = rest.replace(/^up /, "");
      const held = pick(what, s.inventory), loose = pick(what, visibleItems(s));
      if (!loose.id && held.id) return { say: `You already have it.` };
      return one(s, what, scope(s), (id) => act("take", id));
    }
    case "drop": return { say: "You may need it. You keep it." };
    case "talk": case "speak": return one(s, rest, roomNPCs(s), (id) => act("talk", id));
    case "ask": case "tell": return ask(s, rest);
    case "say": case "shout": case "whisper":
      if (rest === "hearth") return { actions: [{ type: "hearth" }] };
      return { say: "Nothing answers." };
    case "acknowledge": case "show":
      if (s.room === "citadel_gate" && /mark|rune|wrist/.test(rest)) return { actions: [{ type: "ward" }] };
      break;
    case "bind": case "assemble": return { actions: [{ type: "assemble" }] };
    case "finish": case "attack": case "kill": case "destroy": case "wear": case "strike": case "shatter":
      if (s.room === "throne_room") return { say: "That would end the journey. Use the choices beside the Crown, so that it cannot happen by accident." };
      return { say: "You have done enough of that, somewhere behind the smoke." };
    case "turn": case "press": case "set": case "push": case "ring": case "sing": case "play": case "touch": case "hit": {
      const found = symbols(s, rest);
      if (found) return found;
      if (puzzleHere(s)) return { say: `You could name one of these: ${PUZZLES[s.room].options.join(", ")}.` };
      break;
    }
  }
  // Two things together, whatever the verb: "use rope on pickaxe", "break rubble with pickaxe", "give herb to knight".
  if ((m = /^(?:break|open|unlock|clear|dig|smash|cross|block|heal|light|cure|repel) (.+) (?:with|using) (.+)$/.exec(text))) return useOn(s, m[2], m[1]);
  if ((m = /^(?:use|put|tie|give|show|offer|join|combine|hold|throw|place|raise|point|wave|attach|return|set) (.+?) (?:on|onto|to|with|and|at|in|into|across|against|between|toward|towards|over) (.+)$/.exec(text)))
    return useOn(s, m[1], m[2]);
  if (/^(use|give|show|combine|tie|open|unlock|break|clear)$/.test(verb)) {
    if (!rest) return { say: `${verb[0].toUpperCase() + verb.slice(1)} what?` };
    return { say: `Say what with, as in “use lantern on wisps”.` };
  }
  const thing = pick(text, scope(s));
  if (thing.id) return act(roomNPCs(s).includes(thing.id) ? "talk" : "examine", thing.id);
  return { say: `You are not sure how to “${verb}”. ${HELP}` };
}
