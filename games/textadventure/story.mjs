import {
  rooms as originalRooms,
  items as originalItems,
  npcs as originalNPCs,
  DARK_ENDING,
  TRUE_ENDING,
  DOMINATION_ENDING,
} from "./data.js";
export const VERSION = 1;
export const SHARDS = ["shard_1", "shard_2", "shard_3", "shard_4", "shard_5"];
export const rooms = structuredClone(originalRooms);
export const items = {
  ...structuredClone(originalItems),
  shard_1: {
    id: "shard_1",
    name: "The Oath Shard",
    description:
      "The first fragment, entrusted to you by Aldric. A memory of an oath sleeps inside it.",
    isShard: true,
  },
  dragon_relic: {
    id: "dragon_relic",
    name: "Dragon seal",
    description:
      "A bronze scale-shaped seal bearing Pyraxis’s mark. Someone carried it away from his mountain.",
    room: "abandoned_mine",
  },
};
export const npcs = { ...structuredClone(originalNPCs), mira: { id: "mira", name: "Mira" } };
export const REGIONS = {
  "The Ruined Village": { name: "Ash & aftermath", color: "#d79d70", index: 0 },
  "The Enchanted Forest": {
    name: "The listening wood",
    color: "#a7bf97",
    index: 1,
  },
  "The King's Road": {
    name: "Roads of the old kingdom",
    color: "#d1b67d",
    index: 0,
  },
  "The Mountains": { name: "Stone & ancient fire", color: "#a7bad0", index: 2 },
  "The Cursed Marshes": {
    name: "Beneath the still water",
    color: "#88bcb6",
    index: 3,
  },
  "The Dark Citadel": {
    name: "The returning shadow",
    color: "#baa0cf",
    index: 4,
  },
};
export const MEMORIES = {
  shard_1: {
    title: "An oath in the dark",
    text: "A ring of candles. A hand closes over yours. There is a silver star on its finger. “Together,” a voice says, “we can end their fear.” You cannot see the face.",
  },
  shard_2: {
    title: "The first command",
    text: "You stand before a forest shrine with soldiers at your back. Somebody leans close and murmurs. “Open the road,” you say, and the old trees fall silent. You remember being proud of how loud your voice was.",
  },
  shard_3: {
    title: "The broken gate",
    text: "Iron doors shake under your palm. Behind them dwarves are singing, all on one low note, to keep you out. You remember thinking that it was beautiful. You remember pushing harder.",
  },
  shard_4: {
    title: "A promise to Pyraxis",
    text: "You press a bronze seal into the dragon’s claw. “No more villages,” you say, and you mean it. All the way down the mountain, somebody walks beside you and explains why it will have to be one more.",
  },
  shard_5: {
    title: "The night of forgetting",
    text: "You are on a throne, and you are crying, and somebody is drawing a chalk circle around you. A silver star shines on the hand that holds the chalk. “Let me carry it,” a voice whispers. Your name goes first. The Crown breaks. The last thing you hear is a sigh of relief.",
  },
};
for (const [i, id] of SHARDS.entries())
  if (items[id])
    items[id].name = [
      "Oath Shard",
      "Root Shard",
      "Stone Shard",
      "Ember Shard",
      "Tide Shard",
    ][i];
items.journal.readText =
  "Elara’s handwriting is round and quick. “The Crown never protected anybody. It makes the wearer’s will louder than everyone else’s. We called that peace.\n\n“To break it safely, set the pieces in the EMPTY frame. Do not wear it. While it is bound to the frame, its maker’s own blade can cut it.\n\n“I think there is a gentler way. The forest shrine has the waking words. With a willing witness to answer them, the pieces might simply be let go.”\n\nSomebody else has written in the margins, small and slanted, with every seven crossed. “How long can a mind be made to sleep? 7 years? 17?” Below it, in Elara’s hand: “Why is he asking me this?”";
items.journal.description =
  "Elara’s waterlogged ritual journal is protected by an old enchantment. Read its surviving pages to learn what the Crown binds.";
rooms.ancient_shrine.objects.push("shrine_dials");
rooms.ancient_shrine.examine.shrine_dials =
  "Three rings bear a root, a star and a flame. An inscription reads: “Begin with what holds us. Follow what guides us. End with what wakes us.” The forest bark and Aldric’s star charts may clarify the order.";
rooms.ancient_shrine.description =
  "Silver stones enclose a quiet clearing. A shard floats above a sealed altar. Three engraved rings—root, star and flame—wait beneath it. An ancient key hangs from a chain beside the altar.\n\nThe Whispering Woods lie NORTH.";
rooms.ancient_shrine.examine.altar_runes =
  "The sealed altar is built to awaken, not to be forced. Its three rings echo symbols carved in the forest. When awakened, it may reveal more than the shard.";
rooms.whispering_woods.examine.silver_bark =
  "Under the silver bark, an old inscription reads: “The ROOT remembers first. The STAR watches second.” Its final line has been scraped away. These symbols recur at the southern shrine.";
rooms.ruined_village.examine.rune =
  "A line with two branches, on the inside of your left wrist. It is not a scar and it is not ink. It is warm, even when the rest of you is cold.";
rooms.ruined_village.examine.burn_marks =
  "This fire did not spread from a hearth. It came outward from one point, all at once. On the last standing wall it has left a shape taller than you are: a line with two branches.";
rooms.elders_hut.objects.push("threshold");
rooms.elders_hut.examine.star_charts =
  "The notes are small and slanted, with every seven crossed. Beside the waking constellation: “After root and star, the FLAME opens the eye.” The dates go back seventeen years. Last week has been ringed in red, and so has the week after next.";
rooms.elders_hut.examine.scrolls =
  "Four of the scrolls name four places: a shrine, a cavern, a lair, a temple. The distances are measured to the pace. Under them lies a drawing of the Crown, with a knotted string to show the size of the brow. You try the string on your own head. It is two fingers too short.";
rooms.elders_hut.examine.threshold =
  "A line of white chalk runs across the sill and on around the whole hut. Outside it the ground is black. The ash has drifted up to the line and stopped. Boots have scuffed it, and it has been drawn over again, more than once. It was here before the fire.";
rooms.crystal_cavern.examine.crystals =
  "Pictures move in the crystal. Somebody is setting a shard into the column of light. They are in no hurry. You cannot see the face, only the hands: old hands, careful, with a silver star on one finger. They step back to check that it is straight.";
rooms.sunken_temple.objects.push("drain_mechanism");
rooms.sunken_temple.examine.temple_carvings =
  "A carved sequence shows a receding WAVE, a REED lifting from mud, and the rising SUN. Beneath it: “Let water depart, let earth breathe, let day return.” A seam in the nearby pillar may hide the old drainage controls.";
rooms.sunken_temple.examine.drain_mechanism =
  "Three stone switches control the sluices: wave, reed and sun. The temple carvings describe the order. Search the pillars to uncover the mechanism.";
rooms.sunken_temple.description =
  "Half-submerged columns surround an island of dry stone. A crown shard and a waterlogged journal rest across a flooded chasm. Both are too far away to handle or read.\n\nSturdy PILLARS could anchor a rope. Carvings beside them may offer another way across. The witch’s cabin lies WEST.";
rooms.dragons_pass.examine.heat_shimmer =
  "Ancient protective magic holds the heat here, as much as the dragon’s breath. A warded shield could turn it aside. Someone who has awakened the forest shrine might know its calming word.";
rooms.dragons_lair.description =
  "Gold and ancient offerings lie beneath vaulted stone. Pyraxis watches you from a bed of bronze shields. One claw rests beside the Ember Shard. He is neither asleep nor hostile.\n\nYou will need his permission to take the fragment. The mountain pass lies DOWN.";
rooms.shadow_vale.exits.down = "kings_road";
rooms.shadow_vale.description =
  "Mist folds the valley into uncertain paths. Memorial stones emerge and vanish between leaning cypresses. A citadel waits somewhere to the SOUTH.\n\nA compass attuned to darkness could guide you. Without one, the memorial inscriptions may preserve the old route. You can return DOWN to the King’s Road.";
rooms.shadow_vale.examine.memorial_stones =
  "Names of ruined villages cover the stones. Their sequence follows your journey: village, forest, mountains, marsh. Small arrows beneath the names point toward the next memorial. Read together, they chart a safe path through the valley. The destruction recorded here follows your own route.";
rooms.citadel_gate.objects.push("citadel_ward");
rooms.citadel_gate.examine.citadel_ward =
  "The gate is bound by a ward that recognizes its maker’s rune. You could acknowledge the mark on your wrist. A royal witness could also command the gate to admit you.";
rooms.citadel_gate.description =
  "Black iron gates stand beneath watchful gargoyles. A pale ward bars the entrance. It stirs as you approach, almost in recognition.\n\nThe Shadow Vale lies NORTH. The Great Hall is SOUTH, beyond the ward.";
rooms.great_hall.examine.banners =
  "Every banner carries the same sign, gold on red: a line with two branches. Beneath one, a dedication reads: “To Malachar, who promised us peace.” Somebody has polished the letters. You can see your face in them.";
rooms.witchs_cabin.description =
  "A crooked house rests above the marsh on timber stilts. Yarrow tends a copper cauldron, then falls silent when she sees your face. A compass and a warded shield wait on a shelf.\n\nShe seems to recognize something you have forgotten. The temple lies EAST; the marsh path lies NORTH.";
items.shard_4.pickupText = "The shard is warm from the dragon’s side. It goes cold as soon as you touch it.";
items.sword.pickupText = "You lift the sword down. The leather on the grip is worn through in places, and your fingers go exactly to those places.";
rooms.throne_room.examine.throne =
  "You put your hand on the armrest, and for a moment you see the room from the other side: the long carpet, the bent heads, and at the edge of your sight, a grey sleeve.";
// Clues say what was seen or heard. What they mean together is for the traveller to work out: see DEDUCTIONS.
export const EVIDENCE = {
  oath: { group: "aldric", title: "The hand in the memory", source: "The Oath Shard", text: "Somebody swore an oath with you by candlelight. There was a silver star on their finger." },
  ring: { group: "aldric", title: "Aldric’s ring", source: "Aldric", text: "Aldric wears a silver star, worn smooth. He covers it when he sees you looking." },
  ward: { group: "aldric", title: "A line of chalk", source: "The doorway of Aldric’s hut", text: "A chalk line runs all the way round the hut. The ash stopped at it. It was drawn before the fire." },
  vessel: { group: "aldric", title: "The size of a brow", source: "Aldric’s scrolls", text: "A drawing of the Crown, with a string to measure the head that will wear it. It does not fit yours." },
  charts: { group: "aldric", title: "Seventeen years of notes", source: "Aldric’s star charts", text: "Small, slanted writing with crossed sevens. The dates go back seventeen years. One note says that flame follows root and star." },
  pinned: { group: "aldric", title: "Half a poster", source: "Crossroads Inn", text: "An old man in grey hung up the wanted poster a week before the fire. He tore the face off himself." },
  hands: { group: "aldric", title: "Careful hands", source: "Visions in the Crystal Cavern", text: "Somebody placed the shard in the cavern on purpose. Old hands, with a silver star on one finger." },
  circle: { group: "aldric", title: "The chalk circle", source: "The Tide Shard", text: "On the night you forgot, somebody with a silver star drew a chalk circle around your throne." },
  margin: { group: "aldric", title: "Notes in the margin", source: "Elara’s journal", text: "Somebody asked Elara how long a mind can be made to sleep. Small, slanted writing, with every seven crossed." },
  yarrow: { group: "aldric", title: "The one behind the chair", source: "Yarrow", text: "Yarrow remembers somebody who stood behind the Dark Lord’s chair. The orders came after he had leaned down and spoken." },
  mira: { group: "aldric", title: "Chalk, for the ants", source: "Mira", text: "The day before the fire, Aldric was on his knees, drawing round his hut with chalk. He told Mira it was for ants." },
  aldric: { group: "aldric", title: "His own words", source: "Aldric", text: "Aldric has admitted what he did. He is not sorry. He is impatient." },
  wrist: { group: "identity", title: "The mark on your wrist", source: "Your wrist", text: "A line with two branches, warm to the touch. It is older than anything you remember." },
  burns: { group: "identity", title: "The shape in the scorch marks", source: "Ruined Village", text: "The fire spread outward from one point. It burned a shape into the wall: a line with two branches." },
  knight: { group: "identity", title: "Signed in fire", source: "The knight", text: "The knight saw a shape burning in the air, as if someone had signed it. Afterwards he heard somebody weeping." },
  portrait: { group: "identity", title: "Eyes on a poster", source: "Wanted poster", text: "The face has been torn away, but the eyes are left. You have seen them in still water." },
  memorial: { group: "identity", title: "A road of names", source: "Shadow Vale", text: "The memorial stones name every burned village, in order. The order is the road you walked to get here." },
  recognition: { group: "identity", title: "The gate knows you", source: "Citadel Gate", text: "The ward on the citadel opened for the mark on your wrist. It was made to." },
  banners: { group: "identity", title: "A name on the banners", source: "Great Hall", text: "The banners carry a line with two branches. Beneath one: “To Malachar, who promised us peace.”" },
  forest: { group: "crown", title: "Two of three words", source: "Silver bark, Whispering Woods", text: "Root comes first, then star. The last line has been scraped off." },
  shrine: { group: "crown", title: "The waking words", source: "The awakened shrine", text: "Root, star, flame. The word “Hearth” calms old wards. Power can be let go, if a willing witness answers." },
  drain: { group: "crown", title: "The old sluices", source: "Temple carvings", text: "Wave, reed, sun: water leaves, earth breathes, day returns." },
  ritual: { group: "crown", title: "What the Crown does", source: "Elara’s journal", text: "It makes one will louder than all the others. In the empty frame it can be cut, or let go. On somebody’s head, it cannot." },
};
export const OBJECT_EVIDENCE = {
  rune: "wrist", burn_marks: "burns", star_charts: "charts", scrolls: "vessel", threshold: "ward", crystals: "hands",
  silver_bark: "forest", temple_carvings: "drain", memorial_stones: "memorial", gate_iron: "recognition", banners: "banners",
};
export const MEMORY_EVIDENCE = { shard_1: "oath", shard_5: "circle" };
// Conclusions. Any one of the pairs is enough.
export const DEDUCTIONS = {
  d_fire: { group: "identity", title: "The fire came from you", pairs: [["wrist", "burns"], ["wrist", "knight"], ["burns", "recognition"]],
    text: "The mark on your wrist is the shape in the fire. You were not a champion who came too late to save the village. You were there first." },
  d_name: { group: "identity", title: "You are Malachar", pairs: [["banners", "wrist"], ["banners", "recognition"], ["banners", "burns"], ["banners", "portrait"], ["banners", "knight"]],
    text: "The Dark Lord’s sign is on your skin. The enemy you were sent to undo is the person you were. It is a name. What it means tomorrow has not been settled." },
  d_face: { group: "aldric", title: "He knew who you were", pairs: [["portrait", "pinned"]],
    text: "Aldric had your picture before he “found” you. He made sure nobody on the road would recognise you, you least of all." },
  d_expected: { group: "aldric", title: "He knew the fire was coming", pairs: [["ward", "burns"], ["ward", "mira"], ["ward", "charts"], ["mira", "burns"], ["mira", "charts"]],
    text: "He protected his own hut before it came. He did not warn a single person." },
  d_served: { group: "aldric", title: "He stood behind the throne", pairs: [["ring", "oath"], ["ring", "yarrow"], ["oath", "yarrow"]],
    text: "It is the same man. Aldric was never the Dark Lord’s enemy. He swore the oath with him, and then he stood close enough to be listened to." },
  d_hid: { group: "aldric", title: "The shards were never scattered", pairs: [["hands", "ring"], ["hands", "vessel"], ["hands", "oath"]],
    text: "He placed them himself, one by one, and measured the way. This is not a search. It is a road he built, for you to walk." },
  d_forgot: { group: "aldric", title: "He took your memory", pairs: [["charts", "margin"], ["circle", "ring"], ["circle", "ward"], ["circle", "mira"], ["ring", "margin"]],
    text: "You did not lose your memory in the fire. It was taken out, carefully, by somebody who had worked on how to do it. It was Aldric." },
  d_wearer: { group: "aldric", title: "The Crown is meant for him", pairs: [["vessel", "ritual"]],
    text: "The Crown obeys whoever wears it, and he has measured it for a smaller head than yours. You are not restoring the realm. You are fetching something." },
};
export const ALDRIC_DEDUCTIONS = ["d_face", "d_expected", "d_served", "d_hid", "d_forgot", "d_wearer"];
export const QUESTIONS = {
  identity: "Who were you before the village burned?",
  aldric: "Why was Aldric waiting when you woke?",
  crown: "What does the Crown really do?",
};
export const PUZZLES = {
  ancient_shrine: {
    name: "Awaken the altar",
    options: ["root", "star", "flame"],
    answer: ["root", "star", "flame"],
    flag: "shrine_awake",
  },
  sunken_temple: {
    name: "Open the sluices",
    options: ["sun", "wave", "reed"],
    answer: ["wave", "reed", "sun"],
    flag: "chasm_crossed",
  },
};
export const ENDINGS = {
  dark: {
    title: "The Shadow Falls",
    subtitle: "You entrusted the ritual to Aldric.",
    lines: DARK_ENDING,
  },
  true: {
    title: "The Dawn Breaks",
    subtitle: "You released the realm from the Crown.",
    lines: TRUE_ENDING,
  },
  domination: {
    title: "The Shadow Endures",
    subtitle: "You chose to claim the Crown’s power.",
    lines: DOMINATION_ENDING,
  },
};
export const MAP_POS = {
  elders_hut: [0, 1],
  ruined_village: [1, 1],
  kings_road: [2, 1],
  crossroads_inn: [2, 0],
  whispering_woods: [1, 0],
  ancient_shrine: [0, 0],
  dwarven_gate: [3, 1],
  abandoned_mine: [4, 1],
  crystal_cavern: [5, 1],
  dragons_pass: [3, 0],
  dragons_lair: [4, 0],
  marsh_path: [1, 2],
  witchs_cabin: [1, 3],
  sunken_temple: [2, 3],
  shadow_vale: [3, 2],
  citadel_gate: [4, 2],
  great_hall: [4, 3],
  throne_room: [5, 3],
};
