import {
  VERSION,
  rooms,
  items,
  npcs,
  SHARDS,
  MEMORIES,
  EVIDENCE,
  OBJECT_EVIDENCE,
  PUZZLES,
  ENDINGS,
  DEDUCTIONS,
  MEMORY_EVIDENCE,
} from "./story.mjs";
import { SCENES } from "./secrets.mjs";
import { GREETINGS, topicsFor, replyFor, caseAgainstAldric } from "./dialogue.mjs";
const own = (o, k) => Object.hasOwn(o, k);
const OBJECT_NAMES = { threshold: "Doorstep", rune: "Mark on your wrist", drain_mechanism: "Sluice wheels", glowing_fungi: "Fungi and reeds" };
export const nameOf = (id) =>
  items[id]?.name ||
  npcs[id]?.name ||
  OBJECT_NAMES[id] ||
  id.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
export function record(s, text, kind = "action", speaker = "") {
  s.history.push({ id: ++s.serial, room: s.room, text, kind, speaker });
  if (s.history.length > 600) s.history.shift();
}
export function discover(s, id) {
  if (!own(EVIDENCE, id) || s.evidence.includes(id)) return false;
  s.evidence.push(id);
  record(s, `New clue: ${EVIDENCE[id].title}.`, "discovery");
  return true;
}
// Two clues that explain each other become a conclusion.
const linked = (d, a, b) => d.pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
export const openConnections = (s) =>
  Object.keys(DEDUCTIONS).filter(
    (id) => !s.flags[id] && DEDUCTIONS[id].pairs.some((p) => p.every((e) => s.evidence.includes(e))),
  );
function connect(s, a, b) {
  if (a === b || ![a, b].every((id) => s.evidence.includes(id))) {
    record(s, "Choose two clues from your journal.", "notice");
    return;
  }
  const matches = Object.keys(DEDUCTIONS).filter((id) => linked(DEDUCTIONS[id], a, b)),
    fresh = matches.find((id) => !s.flags[id]);
  if (fresh) {
    s.flags[fresh] = true;
    record(s, `${DEDUCTIONS[fresh].title}. ${DEDUCTIONS[fresh].text}`, "insight");
  } else if (matches.length) record(s, "You have already followed that thought to its end.", "notice");
  else record(s, "You turn the two over in your mind. They do not explain each other.", "notice");
}
const freshPuzzles = () => Object.fromEntries(Object.entries(PUZZLES).map(([id, p]) => [id, [...(p.start || [])]]));
// The puzzle that can be worked on here and now, if there is one.
export function puzzleHere(s) {
  const p = PUZZLES[s.room];
  if (!p || s.flags[p.flag]) return null;
  if (s.room === "sunken_temple" && !s.flags.drain_found) return null;
  if (s.room === "shadow_vale" && !s.evidence.includes("memorial")) return null;
  if (s.room === "crystal_cavern" && s.taken.includes("shard_3")) return null;
  return p;
}
// `again`: somebody has already seen how a journey ends.
export function createJourney({ again = false } = {}) {
  const s = {
    version: VERSION,
    room: "ruined_village",
    inventory: [],
    taken: [],
    shards: [],
    flags: { opening: true, ...(again ? { again: true } : {}) },
    visited: ["ruined_village"],
    evidence: [],
    history: [],
    serial: 0,
    actions: 0,
    puzzles: freshPuzzles(),
    hints: {},
    conversation: null,
    ending: null,
  };
  record(s, "You do not know your name. You reach for it, and there is only smoke. Close by, somebody is calling for help.", "arrival");
  return s;
}
// A scene that is easy to miss. It plays once in a journey.
function secret(s, id, text) {
  if (s.flags[id]) return false;
  s.flags[id] = true;
  record(s, text, "secret");
  return true;
}
// The opening ends when Aldric brings the traveller to his hut and hands over the first shard.
function receiveShard(s) {
  delete s.flags.opening;
  s.room = "elders_hut";
  s.conversation = null;
  s.visited.push("elders_hut");
  s.inventory.push("shard_1");
  s.shards.push("shard_1");
  record(
    s,
    "He sits you down until the room stops moving. Then he puts something in your hand: a splinter of the Crown, black fire folded inside gold. “I saved this one,” Aldric says. “There are four more. Take the lantern by the door, and go quickly.”",
    "arrival",
  );
  record(s, MEMORIES.shard_1.text, "memory");
  discover(s, MEMORY_EVIDENCE.shard_1);
}
export function reachable(s, id) {
  if (s.inventory.includes(id)) return true;
  if (
    !(
      rooms[s.room].items.includes(id) ||
      (id === "dragon_relic" &&
        s.room === "abandoned_mine" &&
        s.flags.relic_found)
    ) ||
    s.taken.includes(id)
  )
    return false;
  if (["journal", "shard_5"].includes(id) && !s.flags.chasm_crossed)
    return false;
  if (id === "shard_2" && !s.flags.shrine_awake) return false;
  if (id === "shard_3" && !s.flags.cavern_quiet) return false;
  if (id === "shard_4" && !s.flags.dragon_permission) return false;
  return true;
}
export function availableItems(s) {
  return [
    ...rooms[s.room].items,
    ...(s.room === "abandoned_mine" && s.flags.relic_found
      ? ["dragon_relic"]
      : []),
  ].filter((id) => !s.taken.includes(id) && reachable(s, id));
}
export function roomNPCs(s) {
  const f = s.flags;
  switch (s.room) {
    case "ruined_village":
      return f.opening
        ? [...(f.mira_saved || f.mira_left ? [] : ["mira"]), ...(f.aldric_here ? ["aldric_village"] : [])]
        : [];
    case "elders_hut":
      return f.aldric_gone ? [] : ["aldric_village"];
    case "crossroads_inn":
      return ["innkeeper", ...(f.mira_saved ? ["mira"] : [])];
    case "witchs_cabin":
      return ["yarrow", ...(f.mira_left ? ["mira"] : [])];
    case "throne_room":
      return f.crown_assembled ? ["aldric_throne"] : [];
    default:
      return rooms[s.room].npcs;
  }
}
export function objects(s) {
  return Object.keys(rooms[s.room].examine).filter(
    (id) => id !== "drain_mechanism" || s.flags.drain_found,
  );
}
const GATES = {
  dwarven_gate: {
    east: [
      "abandoned_mine",
      "gate_opened",
      "An ancient key could open the dwarven lock.",
    ],
  },
  abandoned_mine: {
    east: [
      "crystal_cavern",
      "rubble_cleared",
      "The mine’s rubble needs a strong tool.",
    ],
  },
  marsh_path: {
    south: [
      "witchs_cabin",
      "marsh_lit",
      "A steady lantern can turn the wisps aside.",
    ],
  },
  dragons_pass: {
    up: [
      "dragons_lair",
      "heat_survived",
      "Use a warded shield, or a word learned from the awakened shrine.",
    ],
  },
  kings_road: {
    up: [
      "shadow_vale",
      "all_shards",
      "The trail appears when all five shards resonate.",
    ],
  },
  shadow_vale: {
    south: [
      "citadel_gate",
      "vale_charted",
      "The mist turns you round. The memorial stones say something about the way.",
    ],
  },
  citadel_gate: {
    south: [
      "great_hall",
      "citadel_open",
      "The ward recognizes its maker—or a royal witness.",
    ],
  },
};
export function exits(s, roomId = s.room) {
  const result = Object.entries(rooms[roomId].exits).map(([direction, to]) => ({
    direction,
    to,
    open: true,
    reason: "",
  }));
  for (const [direction, [to, flag, reason]] of Object.entries(
    GATES[roomId] || {},
  )) {
    const index = result.findIndex((e) => e.direction === direction);
    const e = { direction, to, open: !!s.flags[flag], reason };
    if (index >= 0) result[index] = e;
    else result.push(e);
  }
  if (s.flags.opening)
    for (const e of result)
      Object.assign(e, {
        open: false,
        reason: s.flags.aldric_here
          ? "The smoke is too thick to find the way alone. The old man is waiting."
          : "Your legs will not carry you that far yet. Somebody is calling, close by.",
      });
  return result;
}
function enter(s, id) {
  s.room = id;
  s.conversation = null;
  if (!s.visited.includes(id)) {
    s.visited.push(id);
    record(s, `You arrive at ${rooms[id].title}.`, "arrival");
  } else record(s, `You return to ${rooms[id].title}.`, "arrival");
  if (id === "elders_hut" && s.flags.aldric_careful && !s.flags.aldric_gone && !s.evidence.includes("vessel") && !s.flags.scrolls_burned) {
    s.flags.scrolls_burned = true;
    record(s, "There is a smell of burnt paper. Most of the scrolls are gone from the desk. Aldric is brushing ash from his sleeve.", "special");
  }
  if (id === "citadel_gate" && s.flags.knight_healed && !s.flags.citadel_open && !s.flags.knight_refused) {
    if (s.flags.knight_deceived) {
      s.flags.knight_refused = true;
      record(
        s,
        "The knight is waiting under the gate. As you come near, the ward leans toward your wrist, and he sees it. “You let me thank you,” he says. He puts his seal back inside his glove and stands aside. “Open it yourself. I think you know how.”",
        "dialogue",
        "The knight",
      );
    } else {
      s.flags.citadel_open = true;
      s.flags.knight_helped = true;
      record(
        s,
        s.flags.knight_honest
          ? "The knight is waiting under the gate, leaning on his sword like a stick. “I told you I’d need a head start.” He sets his seal to the ward, and it goes out. “I know who I’m letting in,” he says. “I’m letting you in.”"
          : "The knight is waiting under the gate, leaning on his sword like a stick. “You gave me this day,” he says. “I’ll spend it here.” He sets his seal to the ward, and it goes out.",
        "dialogue",
        "The knight",
      );
    }
  }
  if (id === "throne_room" && !s.flags.finale_seen) {
    s.flags.finale_seen = true;
    record(
      s,
      "This is where the road ends. You can still leave and come back. Nothing here is decided until you decide it.",
      "special",
    );
  }
}
export function travel(s, to) {
  if (s.ending || !s.visited.includes(to) || to === s.room) return false;
  const queue = [s.room],
    seen = new Set(queue);
  let found = false;
  for (let i = 0; i < queue.length; i++) {
    if (queue[i] === to) {
      found = true;
      break;
    }
    for (const e of exits(s, queue[i]))
      if (e.open && s.visited.includes(e.to) && !seen.has(e.to)) {
        seen.add(e.to);
        queue.push(e.to);
      }
  }
  if (!found) return false;
  s.actions++;
  enter(s, to);
  return true;
}
export function describe(s) {
  const r = rooms[s.room],
    has = (id) => !s.taken.includes(id);
  switch (s.room) {
    case "ancient_shrine":
      return `${s.flags.shrine_awake ? "The awakened altar glows with warm starlight. The waking word “Hearth” remains on its rim." : "Three silent rings guard the altar. Each can be turned to any of six signs."}\n\n${has("shard_2") ? "The Root Shard waits above the altar." : "The shard’s resting place is empty."} ${has("ancient_key") ? "An ancient key hangs beside it." : ""}\n\nThe Whispering Woods lie NORTH.`;
    case "sunken_temple":
      return `${s.flags.chasm_crossed ? (s.flags.temple_drained ? "The sluices stand open. A stone causeway crosses the drained chasm." : "Your rope bridge links the columns to the central island.") : "Dark water separates you from the central island. There are pillars on the far side, where a hook might catch. The carved slab hints at another way."}\n\n${has("shard_5") ? "The Tide Shard rests on the pedestal." : ""} ${has("journal") ? "Elara’s journal lies beside it." : ""}\n\nThe witch’s cabin lies WEST.`;
    case "dragons_lair":
      return `${s.flags.dragon_permission ? "Pyraxis has agreed to release his charge." : "Pyraxis rests one claw on the Ember Shard. Talk to him before attempting to take it."} ${has("shard_4") ? "The shard glows among the offerings." : "Its place among the offerings is empty."}\n\nThe mountain pass lies DOWN.`;
    case "witchs_cabin":
      return `Yarrow tends a copper cauldron in the crooked house above the marsh. ${s.flags.yarrow_intimidated ? "She keeps her distance." : s.flags.yarrow_trust ? "She looks up with cautious hope." : "Her eyes linger on your face."}${s.flags.mira_left ? " The woman from under the beams is here, with a blanket round her shoulders." : ""}\n\n${has("shield") ? "A warded shield rests against the wall." : ""} ${has("compass") ? "A brass compass waits on a shelf." : ""}\n\nThe temple lies EAST. The marsh lies NORTH.`;
    case "shadow_vale":
      return `${s.flags.vale_charted ? "You have charted a safe path between the memorial stones." : "Mist folds the valley’s paths back on themselves. Memorial stones stand among the cypresses, and there is something written on them."}\n\nThe citadel lies SOUTH. The King’s Road lies DOWN; you can still return to the realm.`;
    case "citadel_gate":
      return `${s.flags.citadel_open ? "The ward is quiet and the black gates stand open." : "A pale ward seals the black iron gates. It watches the rune on your wrist."}\n\nThe Great Hall lies SOUTH. The valley lies NORTH.`;
    case "throne_room":
      return `${s.flags.crown_assembled ? "The Crown burns in its frame, whole, on nobody’s head. Aldric stands a few steps from it. He has not touched it. He is waiting for you." : "A black throne stands under a tall window. In front of it is an empty crown frame with five sockets. The shards pull toward it so hard that you have to lean back."}\n\n${has("sword") ? "Your old blade hangs beside the throne." : "The sword’s mount is empty."} You can leave NORTH to the Great Hall.`;
    case "kings_road":
      return `${s.flags.knight_healed ? r.descriptionKnightHealed : r.description}${s.flags.all_shards ? "\n\nThe five fragments reveal a hidden trail UP to Shadow Vale." : ""}`;
    case "elders_hut":
      return `A small, tidy hut. Outside, everything burned. In here there is not even soot. ${s.flags.scrolls_burned ? "Star charts cover the walls. The desk is nearly bare, and there is ash in the candle dish." : "Star charts cover the walls, and scrolls are stacked on the desk."}\n\n${s.flags.aldric_gone ? "The carved chair is empty." : "Aldric sits in a carved chair, turning a ring on his finger."} ${has("lantern") ? "A brass LANTERN hangs beside the door." : "The lantern’s hook is empty."}\n\nThe ruined village lies EAST, across the doorstep.`;
    case "ruined_village":
      if (s.flags.opening)
        return `You wake on hot ash. ${s.flags.mira_saved ? "The beams you moved lie smoking where you dropped them." : s.flags.mira_left ? "The voice under the beams has stopped." : "A house has come down beside you, and an arm is reaching out from under the beams."} There was a village here. On the one wall still standing, something has burned a shape.\n\nYour own wrist aches.${s.flags.aldric_here ? " An old man in grey is watching you through the smoke." : ""}`;
      return `${r.description}${s.flags.mira_saved ? "\n\nThe beams you lifted lie where you dropped them. Small footprints run north." : s.flags.mira_left ? "\n\nThe beams have been dragged aside, and there is a hollow in the ash. Somebody came back for her. The footprints lead south, to the marsh." : ""}`;
    case "crossroads_inn":
      return (!has("rope") && !has("wanted_poster")
        ? r.descriptionNoItems
        : !has("rope")
          ? r.descriptionNoRope
          : !has("wanted_poster")
            ? r.descriptionNoPoster
            : r.description) + (s.flags.mira_saved ? "\n\nThe woman you pulled from under the beams stands at the end of the bar. She has washed most of the soot off." : "");
    case "whispering_woods":
      return has("healing_herb") ? r.description : r.descriptionNoHerb;
    case "dwarven_gate":
      return s.flags.gate_opened ? r.descriptionOpen : r.description;
    case "abandoned_mine":
      return s.flags.rubble_cleared
        ? r.descriptionCleared
        : has("pickaxe")
          ? r.description
          : r.descriptionNoPickaxe;
    case "crystal_cavern":
      return !has("shard_3")
        ? r.descriptionNoShard
        : s.flags.cavern_quiet
          ? "The crystals are still humming, very softly, the last note of the dwarves’ song. The Stone Shard hangs in the mist where the column was. Nothing is holding it now.\n\nThe mine tunnels lie WEST."
          : "Crystals as tall as houses, blue and violet, lit from inside. In the middle of the cavern a shard turns slowly in a column of light. When you reach for it, your hand stops as if at a window.\n\nThe crystals ring when you touch them: some low, some high, some in between.\n\nThe mine tunnels lie WEST.";
    case "dragons_pass":
      return s.flags.heat_survived ? r.descriptionPassable : r.description;
    case "marsh_path":
      return s.flags.marsh_lit ? r.descriptionLit : r.description;
    default:
      return r.description;
  }
}
function inspect(s, id, read = false) {
  const r = rooms[s.room];
  if (s.flags.opening && id === "rune") {
    record(s, "There is a mark on the inside of your wrist: a line with two branches. It is warm. It is the only thing about you that you are sure is yours.", "observation");
    discover(s, "wrist");
    return;
  }
  if (id === "gate_runes" && s.flags.cavern_quiet &&
    secret(s, "scene_song", "You put your palm on the runes, where it was before, and this time you do not push. You hum. Low, high, middle, low.\n\nFor a while there is only the wind. Then, from a long way down, under the mine and under the roots of the mine, somebody hums it back. It is one voice, and then it is a great many. The cracked lines fill with light, from the bottom up, like a cup.\n\nIt does not mean that you are forgiven. You think it might mean that somebody got out.")) return;
  if (id === "whispers" && (s.flags.d_name || s.flags.identity_accepted) &&
    secret(s, "scene_whispers", "You have stopped trying to hear them, and so you do.\n\nThey are names. That is all it ever was. Every tree has a few, and passes them on to the next one when the wind comes, so that none of them is ever put down. You stand there a long time. There are a great many.\n\nNear the end, one of the oldest trees says yours. It says it in the same voice as the others.")) return;
  if (objects(s).includes(id)) {
    const resolved = {
      altar_runes:
        s.flags.shrine_awake &&
        "The open altar remembers ROOT, STAR, FLAME. The waking word HEARTH glows below the emptying sockets.",
      shrine_dials:
        s.flags.shrine_awake &&
        "The rings rest at root, star and flame. The altar is awake.",
      keyhole:
        s.flags.gate_opened &&
        "The dwarven lock stands open. Its key has completed its purpose.",
      rubble:
        s.flags.rubble_cleared &&
        "Broken stones have been cleared from the eastern passage.",
      scrolls:
        s.flags.scrolls_burned &&
        "Ash, mostly. One corner has survived in the candle dish: a drawing of the Crown, with a knotted string to show the size of the brow. You try the string on your own head. It is two fingers too short.",
      heat_shimmer:
        s.flags.heat_survived &&
        "The ward has quieted. You can pass safely into the lair.",
      pillars:
        s.flags.chasm_crossed &&
        (s.flags.temple_drained
          ? "The old pillars overlook a drained stone causeway."
          : "Your rope is secured between the pillars, forming a safe crossing."),
      memorial_stones:
        s.flags.vale_charted && "Oak, hammer, reed, mill. The road runs on behind the last of them. You know all four names now.",
      crown_frame:
        s.flags.crown_assembled &&
        "The whole Crown rests in the EMPTY frame. Its current is contained; no wearer has claimed it.",
    };
    record(s, resolved[id] || r.examine[id], read ? "reading" : "observation");
    if (OBJECT_EVIDENCE[id]) discover(s, OBJECT_EVIDENCE[id]);
    return;
  }
  if (!own(items, id) || !reachable(s, id)) {
    record(
      s,
      "You cannot reach or inspect that from here. Find a safe way closer.",
      "notice",
    );
    return;
  }
  const item = items[id];
  record(
    s,
    read
      ? item.readText || item.examineText || item.description
      : item.examineText || item.description,
    read ? "reading" : "observation",
  );
  if (id === "dragon_relic") discover(s, "promise");
  if (id === "wanted_poster") discover(s, "portrait");
  if (id === "journal" && read) {
    discover(s, "ritual");
    discover(s, "margin");
  }
}
function take(s, id) {
  if (!own(items, id) || !availableItems(s).includes(id)) {
    record(
      s,
      "That is not available to take. Look for what guards it or how to reach it.",
      "notice",
    );
    return;
  }
  if (id === "rope" && s.flags.inn_lied && !s.flags.mira_saved) {
    record(s, "“Not that,” says the innkeeper, without looking up. “I lend to people who tell me the truth.”", "dialogue", "Innkeeper");
    return;
  }
  s.inventory.push(id);
  s.taken.push(id);
  record(s, items[id].pickupText || `You take the ${nameOf(id)}.`, "pickup");
  if (id === "dragon_relic") {
    record(s, items[id].description, "observation");
    discover(s, "promise");
  }
  if (SHARDS.includes(id)) {
    s.shards.push(id);
    record(s, MEMORIES[id].text, "memory");
    if (MEMORY_EVIDENCE[id]) discover(s, MEMORY_EVIDENCE[id]);
    if (s.shards.length === 5) {
      s.flags.all_shards = true;
      record(
        s,
        "Five memories resonate together. A new trail has appeared UP from the King’s Road. You may investigate further before entering the citadel.",
        "special",
      );
    }
  }
}
function find(s, id) {
  s.inventory.push(id);
  s.taken.push(id);
}
function search(s, id) {
  if (!objects(s).includes(id)) {
    record(s, "Search something within this room.", "notice");
    return;
  }
  if (
    s.room === "sunken_temple" &&
    ["pillars", "drain_mechanism"].includes(id)
  ) {
    if (!s.flags.drain_found) {
      s.flags.drain_found = true;
      record(
        s,
        "Behind a loose facing stone you uncover three bronze wheels: wave, reed and sun. Each points to a mark: low, half or high. They are linked somewhere under the stone. When you nudge one, another moves too.",
        "discovery",
      );
    } else
      record(s, "The three sluice wheels are already uncovered.", "notice");
    return;
  }
  if (s.room === "abandoned_mine" && id === "dwarf_skeletons") {
    inspect(s, id);
    if (!s.flags.relic_found) {
      s.flags.relic_found = true;
      record(
        s,
        "Beneath a fallen breastplate, you uncover a bronze dragon seal. Pyraxis’s mark is engraved on its back.",
        "discovery",
      );
    } else
      record(
        s,
        s.taken.includes("dragon_relic")
          ? "You have already recovered the dragon seal."
          : "The dragon seal remains among the bones.",
        "notice",
      );
    return;
  }
  if (id === "threshold" && s.flags.aldric_gone && !s.taken.includes("chalk")) {
    find(s, "chalk");
    secret(s, "scene_chalk", "The line has been broken from the inside, by a man in a hurry. In the crack under the sill there is a stub of chalk, and behind it a scrap of paper, folded very small.\n\nIt is a list of reasons. It is in the slanted hand, with the sevens crossed. “He was unhappy. He asked me to. He would have done worse. I would have done better.” Each one has been struck out, and written again underneath. The last line has not been struck out. It says: “I was afraid of him, and then I was not.”");
    return;
  }
  if (id === "shelves" && !s.taken.includes("miniature")) {
    find(s, "miniature");
    record(s, "Behind the beetles there is a small portrait on a piece of slate. It shows a village green, and children running. “I took that from the ashes,” says Yarrow, without turning round. “If you know whose it is, give it back.”", "pickup");
    return;
  }
  if (id === "feast_table" && s.evidence.includes("banners") &&
    secret(s, "scene_feast", "Twelve places have a silver plate. The thirteenth has a wooden bowl, and the glass is upside down. There is a note under it, in a round, quick hand.\n\n“I came to say no to your face, and you kept me waiting three hours, so I am saying it to your spoon. You were kind once. I was there. I have written it all down and hidden it somewhere wet. When you are ready to be ashamed of yourself, go and read it. Your friend, still, Elara.”\n\nSomebody has read it before. The folds are worn soft, as if it had been opened every night.")) return;
  inspect(s, id);
  record(
    s,
    "You find no concealed object. Any inscription you noticed has been recorded in your journal.",
    "notice",
  );
}
function solve(s, symbol) {
  const p = puzzleHere(s);
  if (!p) {
    record(s, "There is nothing here to set or turn.", "notice");
    return;
  }
  const now = s.puzzles[s.room];
  if (symbol === "again") {
    s.puzzles[s.room] = [...(p.start || [])];
    record(s, "You put everything back the way you found it.", "notice");
    return;
  }
  if (!p.options.includes(symbol)) return;
  let solved;
  if (p.turns) {
    for (const i of p.turns[symbol]) now[i] = p.levels[(p.levels.indexOf(now[i]) + 1) % p.levels.length];
    solved = now.every((v, i) => v === p.answer[i]);
    const [a, b] = p.turns[symbol].map((i) => `the ${p.options[i]} mark moves to ${now[i]}`);
    record(s, `You turn the ${symbol} wheel. ${a[0].toUpperCase() + a.slice(1)}, and ${b}.`, "action");
  } else {
    now.push(symbol);
    record(s, p.step(symbol), "action");
    if (now.length < p.answer.length) return;
    solved = now.every((v, i) => v === p.answer[i]);
    s.puzzles[s.room] = [];
    if (!solved) {
      s.flags["wrong_" + s.room] = true;
      record(s, p.wrong, "notice");
    }
  }
  if (!solved) return;
  s.flags[p.flag] = true;
  if (s.room === "sunken_temple") s.flags.temple_drained = true;
  record(s, p.done, "special");
  if (p.clue) discover(s, p.clue);
}
function consume(s, id) {
  s.inventory = s.inventory.filter((i) => i !== id);
}
function use(s, id, on) {
  if (id === "crown_shards" && on === "crown_frame") {
    assemble(s);
    return;
  }
  if (!s.inventory.includes(id)) {
    record(s, "Use something you are carrying.", "notice");
    return;
  }
  if (
    !objects(s).includes(on) &&
    !roomNPCs(s).includes(on) &&
    !s.inventory.includes(on) &&
    !reachable(s, on)
  ) {
    record(s, "That target is not within reach here.", "notice");
    return;
  }
  if (id === "healing_herb" && on === "wounded_knight") {
    if (s.flags.knight_healed) {
      record(s, "The knight is already recovering.", "notice");
      return;
    }
    consume(s, id);
    s.flags.knight_healed = true;
    discover(s, "knight");
    record(
      s,
      "The leaves go to blue light between your fingers. The knight breathes in, all the way, for the first time in days. “There was a mark in the fire,” he says. “I scratched a warning about it.” His eyes have gone to your sleeve. “What’s wrong with your wrist?”",
      "dialogue",
      "The knight",
    );
    return;
  }
  if (id === "miniature" && on === "mira") {
    consume(s, id);
    s.flags.mira_met = true;
    secret(s, "scene_portrait", "Mira takes the slate in both hands. She does not say anything. She puts her thumb over the big man in the apron, very lightly, as if he might be asleep.\n\n“That’s Tam,” she says. “That’s my dad. I painted it. I was nine. I got his ears wrong, and he wouldn’t let me fix them. He said they were an improvement.” She laughs, and then it is not laughing.\n\nAfter a while she wipes her face on her sleeve and props the slate up on the table, so that it is looking at both of you. “There,” she says. “Now he can keep an eye on you.”");
    return;
  }
  if (id === "chalk" && on === "aldric_throne") {
    record(s, "This would decide the realm’s fate. Use the choices beside the Crown.", "notice");
    return;
  }
  if ([id, on].includes("rope") && [id, on].includes("pickaxe")) {
    consume(s, "rope");
    consume(s, "pickaxe");
    s.inventory.push("grapnel");
    record(s, "You tie the pickaxe to the end of the rope, with a knot your hands know and you do not. Swung hard enough, it would catch on almost anything.", "pickup");
    return;
  }
  const combinations = {
    "ancient_key:keyhole": [
      "gate_opened",
      "The ancient key turns. The dwarven doors open; the mine lies EAST.",
      true,
    ],
    "pickaxe:rubble": [
      "rubble_cleared",
      "Stone gives way. A luminous cavern opens to the EAST.",
      false,
    ],
    "grapnel:rubble": [
      "rubble_cleared",
      "You swing the pickaxe, rope and all. Stone gives way. A luminous cavern opens to the EAST.",
      false,
    ],
    "lantern:wisps": [
      "marsh_lit",
      "The lantern’s steady flame drives the wisps aside. The southern path is clear.",
      false,
    ],
    "shield:heat_shimmer": [
      "heat_survived",
      "The shield’s runes take the heat. You can now climb UP to Pyraxis.",
      false,
    ],
    "shield:cavern_mouth": [
      "heat_survived",
      "The shield’s runes turn the heat aside. The lair lies UP.",
      false,
    ],
    "grapnel:pillars": ["chasm_crossed", "The hook skids, drops, and bites. You make the line fast between the pillars, add a second for your hands, and cross. The pickaxe comes back with you. The rope stays. The shard and the journal are within reach.", true],
    "grapnel:chasm": ["chasm_crossed", "The hook skids, drops, and bites. You make the line fast between the pillars, add a second for your hands, and cross. The pickaxe comes back with you. The rope stays. The shard and the journal are within reach.", true],
    "compass:memorial_stones": [
      "vale_charted",
      "You set the compass down on the nearest stone and walk away from it, backwards, until the needle loses you. It swings, thinks, and settles on the south. There is a road there, under the mist.",
      false,
    ],
  };
  const combo = combinations[`${id}:${on}`];
  if (combo) {
    if (s.flags[combo[0]]) {
      record(
        s,
        "That obstacle is already resolved. You keep your item.",
        "notice",
      );
      return;
    }
    s.flags[combo[0]] = true;
    if (combo[2]) consume(s, id);
    if (id === "grapnel" && combo[2]) s.inventory.push("pickaxe");
    record(s, combo[1], "action");
    return;
  }
  if (id === "dragon_relic" && on === "pyraxis") {
    respond(s, "pyraxis", "return_relic");
    return;
  }
  if (id === "sword" && ["crown_frame", "aldric_throne"].includes(on)) {
    record(
      s,
      "This would decide the realm’s fate. Use the explicit final choices beside the Crown; ordinary item use does not commit an ending.",
      "notice",
    );
    return;
  }
  const feedback =
    id === "compass" && on === "dark_sky"
      ? "The needle swings toward the citadel, past it, and all the way round, and stops at you. You take a step to the left. It follows. It would be more use if it were not in your hand."
      : id === "rope" && ["chasm", "pillars"].includes(on)
      ? "You throw the rope across. It slides off the wet stone and into the water, and you haul it back. It needs something on the end that will bite."
      : on === "chasm" || on === "pillars"
      ? "Too wide to jump. You need a line that will hold on the far side, or a way to send the water home."
      : on === "rubble"
        ? "The rubble needs a tool that can break stone."
        : on === "keyhole"
          ? "The dwarven lock needs a matching key."
          : on === "heat_shimmer"
            ? "The heat needs a protective ward, not force."
            : on === "crown_frame"
              ? "Gather all five fragments. The empty frame can contain them until you choose what follows."
              : "Those objects share no useful connection yet. Inspect the target for a clue, or consult a hint.";
  record(s, feedback, "notice");
}
function assemble(s) {
  if (
    s.room !== "throne_room" ||
    s.flags.crown_assembled ||
    !SHARDS.every((id) => s.inventory.includes(id))
  ) {
    record(
      s,
      "All five fragments must be present at the empty throne-room frame.",
      "notice",
    );
    return;
  }
  s.inventory = s.inventory.filter((id) => !SHARDS.includes(id));
  s.flags.crown_assembled = true;
  s.conversation = null;
  record(
    s,
    `The shards tear out of your hands and slam into the frame, one after another. Black fire climbs to the ceiling, and stops there, held.\n\nFootsteps, behind you. ${
      s.flags.aldric_gone
        ? "Aldric walks past you without hurrying, as if he had only stepped out for a moment. “There,” he says. “I said you would.”"
        : caseAgainstAldric(s).length >= 2
          ? "Aldric comes in out of the dark. You had wondered when he would. “You did it,” he says, with tears in his eyes. You watch his hands instead."
          : "It is Aldric. There are tears in his eyes. “You did it,” he says. “By the stars. The realm is saved.” He holds out his hand for the Crown. “May I?”"
    }`,
    "special",
  );
}
export function dialogueTopics(s, id) {
  return roomNPCs(s).includes(id) ? topicsFor(s, id) : [];
}
function talk(s, id) {
  if (!roomNPCs(s).includes(id)) {
    record(s, "That person is not here.", "notice");
    return;
  }
  s.conversation = id;
  record(s, GREETINGS[id](s), "dialogue", nameOf(id));
}
function respond(s, id, topic) {
  if (!dialogueTopics(s, id).some((t) => t.id === topic)) {
    record(
      s,
      "That question is not available with what you know here.",
      "notice",
    );
    return;
  }
  const reply = replyFor(s, id, topic);
  for (const flag of reply.set || []) s.flags[flag] = true;
  for (const flag of reply.clear || []) delete s.flags[flag];
  for (const item of reply.spend || []) consume(s, item);
  record(s, reply.text, "dialogue", nameOf(id));
  for (const clue of reply.learn || []) discover(s, clue);
  if (reply.go) {
    s.room = reply.go;
    s.conversation = null;
    if (!s.visited.includes(reply.go)) s.visited.push(reply.go);
  }
  if (reply.ending) {
    s.ending = reply.ending;
    s.conversation = null;
    record(s, ENDINGS[reply.ending].subtitle, "ending");
    return;
  }
  if (reply.leave) receiveShard(s);
  // Somebody who has just left cannot go on talking.
  else if (s.conversation && !roomNPCs(s).includes(s.conversation)) s.conversation = null;
}
export function epilogue(s) {
  const f = s.flags, dawn = ["true", "keepers", "chalk"].includes(s.ending), king = s.ending === "domination";
  if (s.ending === "inn")
    return [
      f.mira_saved ? "Mira brings the bread on Tuesdays. She stays a little longer each time." : f.mira_left ? "Mira hears where you are. She takes the other road." : null,
      f.knight_healed ? "The knight stops by in the spring. He has a new sword, and an old question, and he does not ask it." : "Carters talk about a man in armour, by the milestone. You walk out there one evening with a spade.",
      f.yarrow_trust ? "Yarrow sends up a jar of something for your sleep. It does not work. She sends another." : "In the marsh, a lamp burns late.",
      f.dragon_permission ? "Pyraxis watches the roads. One light on them never goes out." : "On the mountain, somebody goes on waiting for a king.",
      s.shards.length > 1 ? `Behind the vinegar, ${["", "", "two", "three", "four", "five"][s.shards.length]} pieces of a Crown are getting dusty.` : "Behind the vinegar, one piece of a Crown is getting dusty.",
    ].filter(Boolean);
  return [
    f.mira_saved
      ? dawn
        ? "Mira rebuilds the mill first. Over the door she carves two names: her father’s, and under it, smaller, the one you went by at the end."
        : king
          ? "Mira hears who sits on the throne. She thinks about the beam. She never tells anyone that it was you who lifted it."
          : "Mira keeps the bakery oven lit through the dark years. When people ask if anyone ever fought back, she says that somebody once lifted a beam."
      : f.mira_left
        ? f.mira_amends
          ? dawn
            ? "Mira does not forgive you. She does plant something where the beams were, and she does not mind who asks her about it."
            : "Mira remembers that you came back once to say you were sorry. She wonders what it was worth."
          : "Mira lives. When the story is told, she adds the part about the morning somebody walked past her."
        : null,
    f.scene_portrait && dawn ? "There is a slate on the wall of the new mill. The ears are still wrong." : null,
    f.knight_healed
      ? f.knight_deceived
        ? "The knight tells the truth about you whenever he is asked, including the part where you did not."
        : dawn
          ? "The knight walks the forty-seven leagues to the capital. He tells the story of a stranger with a marked wrist and a handful of blue leaves."
          : king
            ? "The knight hides his seal and goes into the hills. Being grateful to you is the hardest thing he has ever done."
            : "The knight leads what survivors he can find away from Aldric’s road."
      : "Nobody comes for the knight. In spring, somebody finds the milestone, and the word he scratched on his crest.",
    f.yarrow_trust
      ? dawn
        ? "Yarrow sleeps through the night. She had forgotten that people do."
        : "Yarrow closes her door. She does not regret the soup. She regrets nearly everything else."
      : f.yarrow_intimidated
        ? "Yarrow moves deeper into the marsh, where it is harder to be found by people with your face."
        : "Yarrow watches the northern sky from her step, and does not learn what you decided until it is over.",
    f.dragon_repaid
      ? "Pyraxis keeps the bronze seal where the morning can reach it."
      : f.dragon_vow
        ? dawn
          ? "Pyraxis watches the roads all winter. Nothing burns. He finds that he is surprised."
          : "Pyraxis watches the roads. He counts the fires. He does not accept another promise from anyone, ever."
        : f.dragon_intimidated
          ? "Pyraxis goes further into the mountain and pulls the stones in after him."
          : "Pyraxis thinks about the traveller who said it without being asked. He tells the story to the coins.",
    s.ending === "keepers" ? "Nobody ever finds out where Aldric went. Some years later, a traveller mentions a village where an old man in grey is teaching the children to read. He crosses his sevens."
    : s.ending === "chalk" ? "The old man lives in the hut by the ruins. He is good company. Every autumn he finds a piece of chalk in his hand, and he cannot think what it is for."
    : f.aldric_broken
      ? "You faced Aldric with all of it, and he had nothing left to hide behind."
      : f.aldric_confronted
        ? "You faced Aldric with what you had worked out. There was more, and he knew it."
        : caseAgainstAldric(s).length
          ? "You had begun to understand what Aldric was. You never said it to him."
          : "Some things about Aldric never did add up: the ring, the chalk, the hut that didn’t burn.",
  ].filter(Boolean);
}
export function endingLines(s) {
  const known = caseAgainstAldric(s).length;
  if (s.flags.unbound && s.ending === "true")
    return [
      "You lay the five shards around the empty frame. You do not put them in.",
      "“Root,” you say, “to remember.” And you do remember. All of it. You stand there and let it come.",
      "“Star, to witness.” Far away in the marsh, another voice says it with you.",
      "“Flame, to let go.”",
      "The shards rise, and drift apart, and go out one by one, like windows at the end of an evening. There is no Crown. There will not be one again.",
      known >= 3
        ? "Aldric comes in running. You have never seen him run. He looks at the empty frame, and at you, and you watch him understand that he taught you patience."
        : "Aldric comes in running. “What have you done?” The kindness is gone from his face, and what is behind it is only tired, and very old.",
      "The years he took from other people leave him all at once. The silver star rings on the stone, and rolls, and stops.",
      "You still know who you were. You will know it tomorrow as well. Nobody is going to take it from you this time, not even as a mercy.",
      "Dawn comes in through the tall window. It is a long walk back to the village, and there is a great deal to carry.",
    ];
  const lines = [...(ENDINGS[s.ending]?.lines || [])];
  if (s.ending === "dark" && known >= 2)
    lines.splice(0, 1, "You know what he is. You have known for a while. But you are so tired of being the one who decides. “Go ahead,” you say.");
  if (s.ending === "true" && s.flags.aldric_confronted) {
    lines[2] = "“Not that,” says Aldric. It is the first time you have heard him afraid. “Anything but that. I have worked so long.”";
    lines[3] = "He has no mask left to drop. You took it from him, one clue at a time.";
  }
  if (s.ending === "domination" && s.flags.aldric_confronted)
    lines[1] = "He sees it coming. After all you have told him, he can hardly be surprised. But he looks disappointed, and that is somehow worse.";
  return lines;
}
function finish(s, type) {
  if (
    s.room !== "throne_room" ||
    !own(ENDINGS, type) ||
    !s.flags.crown_assembled
  ) {
    record(
      s,
      "A final decision requires the bound Crown in its empty frame.",
      "notice",
    );
    return;
  }
  if (type === "chalk" ? !(s.inventory.includes("chalk") && s.flags.aldric_broken) : !["dark", "true", "domination"].includes(type)) {
    record(s, "That is not something you can do here, or not yet.", "notice");
    return;
  }
  if (type !== "dark" && type !== "chalk" && !s.inventory.includes("sword")) {
    record(
      s,
      "Take the dark-steel blade from the wall before choosing that path.",
      "notice",
    );
    return;
  }
  s.ending = type;
  if (type === "chalk") s.flags.circled = true;
  s.conversation = null;
  record(s, ENDINGS[type].subtitle, "ending");
}
const HINTS = {
  opening: [
    "Someone nearby needs you more than your name does.",
    "Look at the fallen beams, and at the mark on your wrist. An old man will come soon.",
    "Talk to the woman under the beams and decide. Then answer Aldric and go with him.",
  ],
  elders_hut: [
    "Notice what Aldric studied before you arrived.",
    "One of his charts is about the altar in the forest. Take the lantern, too.",
    "Read the star charts, the scrolls and the doorstep, and look at Aldric’s ring. The lantern is for the marsh.",
  ],
  whispering_woods: [
    "The oldest tree has something to say about the shrine to the south.",
    "Read the silver bark. It tells you which sign goes first, and which one does not belong.",
    "What drinks in the dark is the ROOT. The rest is in Aldric’s star charts. The blue herb is for somebody on the King’s Road.",
  ],
  ancient_shrine: [
    "Two people wrote about these rings, long apart and in different places.",
    "The silver bark in the woods tells you what goes first. Aldric’s star charts tell you how flame behaves. There are only three rings.",
    "ROOT, then STAR, then FLAME. Take the shard and the key.",
  ],
  dwarven_gate: [
    "The lock wants its key. The runes want to be read.",
    "The key hangs in the forest shrine. The runes are a song: remember the order of its lines.",
    "Use the ANCIENT KEY on the KEYHOLE. Read the GATE RUNES, because you will need the song inside.",
  ],
  abandoned_mine: [
    "The dead here can still tell you something.",
    "Look at the skeletons, and at what they carry. Then search them.",
    "Each helmet sign has a pipe: mountain is low, lamp is high, door is in the middle. The dragon’s seal is under the breastplate. Use the PICKAXE on the RUBBLE.",
  ],
  crystal_cavern: [
    "The dwarves sang to keep something shut.",
    "The gate outside has the lines of the song. The dead in the mine have the notes.",
    "Mountain, lamp, door, mountain: LOW, HIGH, MIDDLE, LOW.",
  ],
  marsh_path: [
    "The lights do not like a steadier light.",
    "Aldric’s lantern will move the wisps. And look at where the living reeds stand.",
    "Use the LANTERN on the WISPS. The living reeds stand HALF in the water. Remember that in the temple.",
  ],
  crossroads_inn: [
    "The innkeeper knows more than he says, and he likes the truth.",
    "Ask him about the poster, and about the dragon. The rope is useful, but not by itself.",
    "He knows what the king swore to the dragon. Take the ROPE and use it with the PICKAXE from the mine.",
  ],
  sunken_temple: (s) => s.flags.drain_found ? [
    "Every wheel moves two marks. The slab shows where two of the three belong.",
    "The wave belongs at the bottom, and the sun at the top. The reed’s mark is broken off, but living reeds on the marsh path stand where they should.",
    "Set wave LOW, reed HALF, sun HIGH. From the start: turn WAVE twice, REED once and SUN twice.",
  ] : [
    "There are two ways across the water.",
    "A hook on a rope would catch on the pillars. Or search the pillars for the old sluices.",
    "Use the ROPE with the PICKAXE, then use the hook on the PILLARS. Or search the PILLARS and set the three wheels.",
  ],
  dragons_pass: [
    "The heat is held by an old ward.",
    "Yarrow has a shield. The awakened shrine also teaches a calming word.",
    "Use SHIELD on HEAT SHIMMER, or choose SPEAK HEARTH after awakening the shrine.",
  ],
  dragons_lair: [
    "Pyraxis has three questions. The answers are things you have found, or things you have worked out.",
    "What the king swore is on the dragon’s own seal, lost in the mine, and in the innkeeper’s rhyme. Who broke the oath is something your journal can tell you, if you compare the mark on your wrist with the fire.",
    "“No more burning villages.” “I did.” “A silver star.” The second answer appears once you have connected your mark to the fire in the journal. Bringing back the seal answers the first question for you.",
  ],
  shadow_vale: [
    "The stones want to be passed in an order.",
    "It is the order in which the places burned. Your shard memories are in that order, and Yarrow knows when her village fell. Or you could try a compass that is not in your hand.",
    "OAK, HAMMER, REED, MILL. Or use the COMPASS on the MEMORIAL STONES.",
  ],
  citadel_gate: [
    "The gate recognizes authority.",
    "Your wrist rune or the healed knight can answer it.",
    "Examine your RUNE in the ruined village, then choose ACKNOWLEDGE THE MARK here. Healing the knight opens this gate automatically.",
  ],
  throne_room: [
    "You can contain power without giving it to anyone.",
    "Elara’s journal explains the empty frame and the maker’s blade. Yarrow may know an alternative.",
    "Take the SWORD. Bind all five fragments, then explicitly choose an ending. For an unbound release, learn the shrine words, read the JOURNAL and ask a trusted Yarrow for her vow.",
  ],
};
export function hint(s) {
  if (s.flags.opening) {
    const step = s.flags.aldric_here ? 2 : Math.min(1, s.hints[s.room] || 0);
    s.hints[s.room] = step + 1;
    record(s, HINTS.opening[step], "hint");
    return step + 1;
  }
  const level = Math.min(2, s.hints[s.room] || 0);
  s.hints[s.room] = level + 1;
  const fallback = [
    "Inspect what blocks the nearby exits. Your journal records clues you have found.",
    "Connect a carried tool to the obstacle it can physically solve. Use the map to revisit explored places.",
    "Key opens the dwarven lock; pickaxe clears rubble; lantern disperses wisps. Search the mine’s skeletons for an optional gift to the dragon.",
  ];
  const steps = HINTS[s.room] || fallback;
  record(s, (typeof steps === "function" ? steps(s) : steps)[level], "hint");
  if (openConnections(s).length)
    record(s, "Two of the clues in your journal explain each other.", "hint");
  return level + 1;
}
export function act(s, a) {
  if (s.ending || !a || typeof a.type !== "string") return false;
  const { type, target, on, npc } = a;
  s.actions++;
  switch (type) {
    case "move": {
      const e = exits(s).find((e) => e.direction === target);
      if (!e?.open) {
        record(s, e?.reason || "There is no path in that direction.", "notice");
        return false;
      }
      enter(s, e.to);
      break;
    }
    case "examine":
      inspect(s, target);
      break;
    case "read":
      inspect(s, target, true);
      break;
    case "take":
      take(s, target);
      break;
    case "search":
      search(s, target);
      break;
    case "use":
      use(s, target, on);
      break;
    case "puzzle":
      solve(s, target);
      break;
    case "talk":
      talk(s, target);
      break;
    case "reply":
      respond(s, npc, target);
      break;
    case "connect":
      connect(s, target, on);
      break;
    case "assemble":
      assemble(s);
      break;
    case "finish":
      finish(s, target);
      break;
    case "hearth":
      if (s.room === "dragons_pass" && s.evidence.includes("shrine")) {
        s.flags.heat_survived = true;
        record(
          s,
          "“Hearth.” The old ward quiets, and the heat folds away from the ascending path.",
          "action",
        );
      } else
        record(
          s,
          "You have not learned a word that can change this place.",
          "notice",
        );
      break;
    case "ward":
      if (s.room === "citadel_gate" && s.evidence.includes("wrist")) {
        s.flags.citadel_open = true;
        discover(s, "recognition");
        record(
          s,
          "You acknowledge the mark instead of hiding it. The ward recognizes its maker and opens. What you do beyond it remains your choice.",
          "action",
        );
      } else
        record(
          s,
          "Investigate the rune on your wrist, or seek a royal witness.",
          "notice",
        );
      break;
    case "unmake":
      if (
        s.room === "throne_room" &&
        !s.flags.crown_assembled &&
        s.flags.unbinding_known &&
        SHARDS.every((id) => s.inventory.includes(id))
      ) {
        s.flags.unbound = true;
        s.inventory = s.inventory.filter((id) => !SHARDS.includes(id));
        s.ending = "true";
        s.conversation = null;
        record(
          s,
          "You release the fragments through the unbinding vow, without restoring the Crown.",
          "ending",
        );
      } else
        record(
          s,
          "An unbound release needs all five fragments, the shrine’s words, Elara’s record, and Yarrow’s willing vow.",
          "notice",
        );
      break;
    case "hint":
      hint(s);
      break;
    default:
      s.actions--;
      return false;
  }
  // Aldric has been watching. He steps in if the traveller takes too long.
  if (s.flags.opening && !s.flags.aldric_here && !s.conversation && s.actions >= 4) {
    s.flags.aldric_here = true;
    record(s, "An old man comes out of the smoke, leaning on a staff. “Leave it, friend,” he calls. “We have to go!”", "special");
  }
  return true;
}
export function snapshot(s) {
  return JSON.stringify(s);
}
export function restore(text) {
  try {
    if (typeof text !== "string" || text.length > 1000000) return null;
    const s = JSON.parse(text);
    if (
      s.version !== VERSION ||
      !own(rooms, s.room) ||
      (s.ending !== null && !own(ENDINGS, s.ending)) ||
      !Number.isSafeInteger(s.actions) ||
      s.actions < 0 ||
      !Number.isSafeInteger(s.serial) ||
      s.serial < 0
    )
      return null;
    const ids = (a, table, max) =>
      Array.isArray(a) &&
      a.length <= max &&
      new Set(a).size === a.length &&
      a.every((id) => typeof id === "string" && own(table, id));
    if (
      !ids(s.inventory, items, 30) ||
      !ids(s.taken, items, 30) ||
      !ids(s.shards, MEMORIES, 5) ||
      !ids(s.visited, rooms, 18) ||
      !s.visited.includes(s.room) ||
      !ids(s.evidence, EVIDENCE, 60)
    )
      return null;
    if (
      !s.flags ||
      Object.getPrototypeOf(s.flags) !== Object.prototype ||
      Object.keys(s.flags).length > 200 ||
      Object.entries(s.flags).some(
        ([key, v]) => !/^\w{1,40}$/.test(key) || typeof v !== "boolean",
      )
    )
      return null;
    if (!s.shards.includes("shard_1") && !s.flags.opening) return null;
    if (!s.puzzles || typeof s.puzzles !== "object") return null;
    // Journeys from before a puzzle existed, or from before it changed, find it untouched.
    const kept = freshPuzzles();
    for (const [id, p] of Object.entries(PUZZLES)) {
      const v = own(s.puzzles, id) && s.puzzles[id];
      if (!Array.isArray(v)) continue;
      if (p.levels ? v.length === p.start.length && v.every((x) => p.levels.includes(x)) : v.length < p.answer.length && v.every((x) => p.options.includes(x))) kept[id] = v;
    }
    s.puzzles = kept;
    // The pickaxe used to break on the rubble. Now it is needed again.
    if (s.taken.includes("pickaxe") && !s.inventory.includes("pickaxe") && !s.inventory.includes("grapnel")) s.inventory.push("pickaxe");
    if (
      !s.hints ||
      Object.entries(s.hints).some(
        ([id, v]) => !own(rooms, id) || !Number.isInteger(v) || v < 1 || v > 3,
      )
    )
      return null;
    if (
      !Array.isArray(s.history) ||
      s.history.length > 600 ||
      s.history.some(
        (h) =>
          !h ||
          !Number.isSafeInteger(h.id) ||
          h.id < 1 ||
          h.id > s.serial ||
          !own(rooms, h.room) ||
          typeof h.text !== "string" ||
          h.text.length > 15000 ||
          typeof h.kind !== "string" ||
          typeof h.speaker !== "string",
      )
    )
      return null;
    if (
      s.conversation !== null &&
      (!own(npcs, s.conversation) || !roomNPCs(s).includes(s.conversation))
    )
      return null;
    return s;
  } catch {
    return null;
  }
}
export function validateContent() {
  const errors = [];
  for (const [id, r] of Object.entries(rooms)) {
    if (id !== r.id) errors.push(`Room id ${id}`);
    for (const to of Object.values(r.exits))
      if (!own(rooms, to)) errors.push(`Exit ${id} → ${to}`);
    for (const item of r.items)
      if (!own(items, item)) errors.push(`Item ${item}`);
    for (const npc of r.npcs) if (!own(npcs, npc)) errors.push(`NPC ${npc}`);
  }
  for (const id of SHARDS)
    if (!own(items, id) || !own(MEMORIES, id)) errors.push(`Shard ${id}`);
  for (const id of Object.values(OBJECT_EVIDENCE))
    if (!own(EVIDENCE, id)) errors.push(`Evidence ${id}`);
  for (const [id, d] of Object.entries(DEDUCTIONS))
    for (const clue of d.pairs.flat())
      if (!own(EVIDENCE, clue)) errors.push(`Deduction ${id} → ${clue}`);
  for (const [id, x] of Object.entries(SCENES)) if (!x.title || !x.hint) errors.push(`Scene ${id}`);
  for (const id of Object.keys(npcs)) if (!own(GREETINGS, id)) errors.push(`Greeting ${id}`);
  return errors;
}
