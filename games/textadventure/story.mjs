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
      "A bronze seal in the shape of a scale, with Pyraxis’s mark on the front. On the back, a king has had one line engraved: “No more burning villages.”",
    room: "abandoned_mine",
  },
  grapnel: {
    id: "grapnel",
    name: "Rope and hook",
    description: "The pickaxe, tied fast to the end of the rope. It would bite into wood or stone, and hold.",
  },
  miniature: {
    id: "miniature",
    name: "Small portrait",
    description: "A village green, painted on a piece of roof slate no bigger than your hand. Children are running. A big man in a white apron is laughing at whoever held the brush.",
  },
  chalk: {
    id: "chalk",
    name: "Stub of chalk",
    description: "White chalk, worn down to a stub by one careful hand. It drew the line around the hut. Once, it drew a circle around you.",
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
  "Three rings, side by side, and every ring carries the same six signs: moon, river, crown, root, star, flame. Somebody has left them at moon, river and crown. The inscription says only: “Three, and in order.”";
rooms.ancient_shrine.description =
  "Silver stones enclose a quiet clearing. A shard floats above a sealed altar. Three engraved rings wait beneath it. An ancient key hangs from a chain beside the altar.\n\nThe Whispering Woods lie NORTH.";
rooms.ancient_shrine.examine.altar_runes =
  "The sealed altar is built to awaken, not to be forced. Its three rings echo symbols carved in the forest. When awakened, it may reveal more than the shard.";
rooms.whispering_woods.examine.silver_bark =
  "Six signs are cut into the oldest trunk. Under them, in the old hand: “What drinks in the dark goes first.” The crown was added later, with a different knife, and the bark has closed around it the way it closes around a wound. The last line has been scraped away.";
rooms.ruined_village.examine.rune =
  "A line with two branches, on the inside of your left wrist. It is not a scar and it is not ink. It is warm, even when the rest of you is cold.";
rooms.ruined_village.examine.burn_marks =
  "This fire did not spread from a hearth. It came outward from one point, all at once. On the last standing wall it has left a shape taller than you are: a line with two branches.";
rooms.elders_hut.objects.push("threshold");
rooms.elders_hut.examine.star_charts =
  "The notes are small and slanted, with every seven crossed. Beside a sketch of the forest altar: “FLAME never answers alone. It only ever follows a STAR.” The dates go back seventeen years. Last week has been ringed in red, and so has the week after next.";
rooms.elders_hut.examine.scrolls =
  "Four of the scrolls name four places: a shrine, a cavern, a lair, a temple. The distances are measured to the pace. Under them lies a drawing of the Crown, with a knotted string to show the size of the brow. You try the string on your own head. It is two fingers too short.";
rooms.elders_hut.examine.threshold =
  "A line of white chalk runs across the sill and on around the whole hut. Outside it the ground is black. The ash has drifted up to the line and stopped. Boots have scuffed it, and it has been drawn over again, more than once. It was here before the fire.";
rooms.crystal_cavern.examine.crystals =
  "Pictures move in the crystal. Somebody is setting a shard into the column of light. They are in no hurry. You cannot see the face, only the hands: old hands, careful, with a silver star on one finger. As they step back, the column closes like ice over a pond. When you let go, the crystal rings: some low, some high, some in the middle.";
rooms.sunken_temple.objects.push("drain_mechanism");
rooms.sunken_temple.examine.temple_carvings =
  "Three measures are cut into the slab, like rulers for water. In the first, the WAVE lies at the very bottom. In the last, the SUN stands at the very top. The one between them, the REED’s, has been broken away, and only its feet are left. Beneath: “Set all three true, and the water will go home.”";
rooms.sunken_temple.examine.drain_mechanism =
  "Three bronze wheels: wave, reed and sun. Each has a mark for LOW, HALF and HIGH. They are linked under the stone, so that whichever wheel you turn, a second one turns with it.";
rooms.sunken_temple.description =
  "Half-submerged columns surround an island of dry stone. A crown shard and a waterlogged journal rest across a flooded chasm. Both are too far away to handle or read.\n\nSturdy PILLARS stand on the far side, where a hook might catch. Carvings beside them may offer another way across. The witch’s cabin lies WEST.";
rooms.dragons_pass.examine.heat_shimmer =
  "Ancient protective magic holds the heat here, as much as the dragon’s breath. A warded shield could turn it aside. Someone who has awakened the forest shrine might know its calming word.";
rooms.dragons_lair.description =
  "Gold and ancient offerings lie beneath vaulted stone. Pyraxis watches you from a bed of bronze shields. One claw rests beside the Ember Shard. He is neither asleep nor hostile.\n\nYou will need his permission to take the fragment. The mountain pass lies DOWN.";
rooms.shadow_vale.exits.down = "kings_road";
rooms.shadow_vale.description =
  "Mist folds the valley into uncertain paths. Memorial stones emerge and vanish between leaning cypresses. A citadel waits somewhere to the SOUTH.\n\nA compass attuned to darkness could guide you. The memorial inscriptions may preserve the old route. You can return DOWN to the King’s Road.";
rooms.shadow_vale.examine.memorial_stones =
  "Every place you have walked through is on these stones. Four stand in front of the others, and each has a sign: a MILL, an OAK, a REED, a HAMMER. Under the names is one line: “Walk past us in the order we fell, and you will not be lost.”";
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
rooms.marsh_path.examine.glowing_fungi =
  "The fungi pulse slowly, as though breathing, and light up the reeds around them. Where the water is deep, the reeds have rotted. Where it has drawn back, they are straw. The living ones all stand with the water HALF way up.";
rooms.dwarven_gate.examine.gate_runes =
  "The wards are laid out like a song, one note to a line: “One for the MOUNTAIN. One for the LAMP. One for the DOOR. And one for the MOUNTAIN again, so that it knows we are here.” The outer lines have cracked, as if somebody leaned on them.";
rooms.abandoned_mine.examine.dwarf_skeletons =
  "They fell facing the gate. Each has a mark on the helmet and a stone pipe on a cord. The miners wear a MOUNTAIN, and their pipes are as long as your arm, for a low note. The LAMP bearers’ are as short as a finger, and high. Those with a DOOR on the brow kept the gate, and theirs are in between.";
// Clues say what was seen or heard. What they mean together is for the traveller to work out: see DEDUCTIONS.
export const EVIDENCE = {
  oath: { group: "aldric", title: "The hand in the memory", source: "The Oath Shard", text: "Somebody swore an oath with you by candlelight. There was a silver star on their finger." },
  ring: { group: "aldric", title: "Aldric’s ring", source: "Aldric", text: "Aldric wears a silver star, worn smooth. He covers it when he sees you looking." },
  ward: { group: "aldric", title: "A line of chalk", source: "The doorway of Aldric’s hut", text: "A chalk line runs all the way round the hut. The ash stopped at it. It was drawn before the fire." },
  vessel: { group: "aldric", title: "The size of a brow", source: "Aldric’s scrolls", text: "A drawing of the Crown, with a string to measure the head that will wear it. It does not fit yours." },
  charts: { group: "aldric", title: "Seventeen years of notes", source: "Aldric’s star charts", text: "Small, slanted writing with crossed sevens. The dates go back seventeen years. One note is about the forest altar: flame only ever follows a star." },
  pinned: { group: "aldric", title: "Half a poster", source: "Crossroads Inn", text: "An old man in grey hung up the wanted poster a week before the fire. He tore the face off himself." },
  hands: { group: "aldric", title: "Careful hands", source: "Visions in the Crystal Cavern", text: "Somebody placed the shard in the cavern on purpose. Old hands, with a silver star on one finger." },
  circle: { group: "aldric", title: "The chalk circle", source: "The Tide Shard", text: "On the night you forgot, somebody with a silver star drew a chalk circle around your throne." },
  margin: { group: "aldric", title: "Notes in the margin", source: "Elara’s journal", text: "Somebody asked Elara how long a mind can be made to sleep. Small, slanted writing, with every seven crossed." },
  yarrow: { group: "aldric", title: "The one behind the chair", source: "Yarrow", text: "Yarrow’s village burned the winter after the dwarves stopped singing. She remembers somebody behind the Dark Lord’s chair, who leaned down and spoke before every order." },
  mira: { group: "aldric", title: "Chalk, for the ants", source: "Mira", text: "The day before the fire, Aldric was on his knees, drawing round his hut with chalk. He told Mira it was for ants." },
  aldric: { group: "aldric", title: "His own words", source: "Aldric", text: "Aldric has admitted what he did. He is not sorry. He is impatient." },
  wrist: { group: "identity", title: "The mark on your wrist", source: "Your wrist", text: "A line with two branches, warm to the touch. It is older than anything you remember." },
  burns: { group: "identity", title: "The shape in the scorch marks", source: "Ruined Village", text: "The fire spread outward from one point. It burned a shape into the wall: a line with two branches." },
  knight: { group: "identity", title: "Signed in fire", source: "The knight", text: "The knight saw a shape burning in the air, as if someone had signed it. Afterwards he heard somebody weeping." },
  portrait: { group: "identity", title: "Eyes on a poster", source: "Wanted poster", text: "The face has been torn away, but the eyes are left. You have seen them in still water." },
  memorial: { group: "identity", title: "A road of names", source: "Shadow Vale", text: "Everywhere you have walked is on these stones. Mill, oak, reed, hammer: “Walk past us in the order we fell.”" },
  recognition: { group: "identity", title: "The gate knows you", source: "Citadel Gate", text: "The ward on the citadel opened for the mark on your wrist. It was made to." },
  banners: { group: "identity", title: "A name on the banners", source: "Great Hall", text: "The banners carry a line with two branches. Beneath one: “To Malachar, who promised us peace.”" },
  promise: { group: "identity", title: "What the king swore", source: "The dragon’s seal", text: "A king gave Pyraxis his word, in bronze: no more burning villages." },
  forest: { group: "places", title: "What drinks in the dark", source: "Silver bark, Whispering Woods", text: "Six signs: moon, river, crown, root, star, flame. “What drinks in the dark goes first.” The crown does not belong with them." },
  shrine: { group: "crown", title: "The waking words", source: "The awakened shrine", text: "Root, star, flame. The word “Hearth” calms old wards. Power can be let go, if a willing witness answers." },
  song: { group: "places", title: "A song in four lines", source: "Runes on the Dwarven Gate", text: "One note for the mountain, one for the lamp, one for the door, and one for the mountain again." },
  voices: { group: "places", title: "Pipes of three lengths", source: "The dead in the mine", text: "Miners wear a mountain and play low. Lamp bearers play high. Those who kept the door are in between." },
  drain: { group: "places", title: "Three water marks", source: "Temple carvings", text: "The wave lies at the bottom. The sun stands at the top. The reed’s mark, between them, is broken off." },
  reeds: { group: "places", title: "Where reeds can live", source: "Marsh Path", text: "Too deep, and they rot. Too dry, and they are straw. The living ones stand half in the water." },
  ritual: { group: "crown", title: "What the Crown does", source: "Elara’s journal", text: "It makes one will louder than all the others. In the empty frame it can be cut, or let go. On somebody’s head, it cannot." },
};
export const OBJECT_EVIDENCE = {
  rune: "wrist", burn_marks: "burns", star_charts: "charts", scrolls: "vessel", threshold: "ward", crystals: "hands",
  silver_bark: "forest", temple_carvings: "drain", glowing_fungi: "reeds", gate_runes: "song", dwarf_skeletons: "voices", memorial_stones: "memorial", gate_iron: "recognition", banners: "banners",
};
export const MEMORY_EVIDENCE = { shard_1: "oath", shard_5: "circle" };
// Conclusions. Any one of the pairs is enough.
export const DEDUCTIONS = {
  d_fire: { group: "identity", title: "The fire came from you", pairs: [["wrist", "burns"], ["wrist", "knight"], ["burns", "recognition"]],
    text: "The mark on your wrist is the shape in the fire. You were not a champion who came too late to save the village. You were there first." },
  d_name: { group: "identity", title: "You are Malachar", pairs: [["banners", "wrist"], ["banners", "recognition"], ["banners", "burns"], ["banners", "portrait"], ["banners", "knight"]],
    text: "The Dark Lord’s sign is on your skin. The enemy you were sent to undo is the person you were. It is a name. What it means tomorrow has not been settled." },
  d_oath: { group: "identity", title: "The promise was yours", pairs: [["promise", "burns"], ["promise", "wrist"], ["promise", "knight"]],
    text: "A king swore there would be no more burning villages. You woke in one, and the fire had your mark on it. You know whose promise that was." },
  d_altar: { group: "places", title: "How the altar wakes", pairs: [["forest", "charts"]],
    text: "The bark tells you what goes first. The chart tells you what flame has to follow. There are only three rings, and that settles all of them." },
  d_song: { group: "places", title: "The dwarves’ song", pairs: [["song", "voices"]],
    text: "The gate has the verse, and the dead have the voices. Put them together and it is four notes long. They sang it to keep something shut. It might also ask something to open." },
  d_sluice: { group: "places", title: "The broken measure", pairs: [["drain", "reeds"]],
    text: "The mark that is missing from the temple wall is still standing in the marsh, in living reeds." },
  d_stones: { group: "places", title: "The order they fell", pairs: [["memorial", "yarrow"]],
    text: "Your first command was given in the forest. Yarrow’s village burned after the dwarves stopped singing. And the mill was only last week." },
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
  places: "What do the old places ask of you?",
};
// Nothing here says whether a guess is warm: a sequence is only judged once it is complete.
export const PUZZLES = {
  ancient_shrine: {
    name: "Turn the three rings",
    options: ["moon", "root", "crown", "flame", "river", "star"],
    answer: ["root", "star", "flame"],
    flag: "shrine_awake",
    clue: "shrine",
    step: (id) => `You turn a ring until it shows the ${id}.`,
    wrong: "The stones hum, and think about it, and fall silent. The rings turn back to moon, river and crown. Nothing is lost.",
    done: "Root, star, flame. The altar opens. Beneath the fragment, the word HEARTH glows. Old wards can be calmed by speaking it. A second inscription describes letting power go, in the presence of a willing witness.",
  },
  crystal_cavern: {
    name: "Sing to the column",
    options: ["low", "middle", "high"],
    answer: ["low", "high", "middle", "low"],
    flag: "cavern_quiet",
    step: (id) => `You strike a crystal. The ${id} note hangs in the air.`,
    wrong: "The column flares. Your four notes come back at you out of the rock, much too loud, in what might be your own old voice. Then it is quiet again.",
    done: "Low, high, middle, low. The last note does not stop. The whole mountain takes it up, as if it had been waiting years for somebody to start. The light thins to mist, and the shard is only a shard, hanging in the air.",
  },
  shadow_vale: {
    name: "Walk past the stones",
    options: ["mill", "oak", "reed", "hammer"],
    answer: ["oak", "hammer", "reed", "mill"],
    flag: "vale_charted",
    step: (id) => `You find the ${id} in the mist, put your hand on it, and walk on.`,
    wrong: "The mist closes. When it opens, you are back at the first stone. It does not feel like a punishment. It feels like being asked again.",
    done: "Oak, hammer, reed, mill. You say each name as you pass, and you are not sure when you began to say them aloud. Behind the last stone the mist has drawn back from a road.",
  },
  // Each wheel moves two water marks on by one step: low, half, high, and round to low again.
  sunken_temple: {
    name: "Set the sluices",
    options: ["wave", "reed", "sun"],
    levels: ["low", "half", "high"],
    start: ["high", "half", "high"],
    answer: ["low", "half", "high"],
    turns: { wave: [0, 1], reed: [1, 2], sun: [2, 0] },
    flag: "chasm_crossed",
    done: "The third mark clicks home. Somewhere below, a door that has been shut for a hundred years gives way, and the water goes out with a long sigh. There is a causeway under it, and it leads to the shard and the journal.",
  },
};
export const ENDINGS = {
  dark: {
    title: "The Shadow Falls",
    subtitle: "You entrusted the ritual to Aldric.",
    hint: "He has only ever asked you for one thing.",
    lines: DARK_ENDING,
  },
  true: {
    title: "The Dawn Breaks",
    subtitle: "You released the realm from the Crown.",
    hint: "What the maker’s hand has made, the maker’s blade can cut.",
    lines: TRUE_ENDING,
  },
  domination: {
    title: "The Shadow Endures",
    subtitle: "You chose to claim the Crown’s power.",
    hint: "There is a throne, and it is your size.",
    lines: DOMINATION_ENDING,
  },
  unbound: {
    title: "The Quiet Morning",
    subtitle: "You let the shards go. There was never a Crown again.",
    hint: "Elara thought there was a gentler way. It takes the shrine’s words, her book, and somebody who trusts you.",
    lines: [],
  },
  keepers: {
    title: "The Five Keepers",
    subtitle: "You gave the Crown away, one piece at a time.",
    hint: "Five shards do not have to go to the citadel. Ask the innkeeper what he would do, when everybody you have met has heard the truth from you.",
    lines: [
      "They come in over two days. The knight is first, because he is early for everything. Yarrow brings soup. Mira sits by the door, where she can leave.",
      "The last guest does not fit. He lies down across the yard, and one great gold eye looks in at the window. The innkeeper polishes the same cup for an hour.",
      "You put five shards on the bar, and you tell them your name.",
      "Nobody shouts. That is the worst of it. You tell them all of it, in order, village by village, and when you forget one, Mira says it for you.",
      "“It only works whole,” you say. “And it only works for one person. So I would like it to be five.”",
      "The knight takes the first, for the road. Yarrow takes the second and drops it in her pocket with the string. Pyraxis closes a claw around the third. The innkeeper says he is not that sort of man, and then puts the fourth under the bar, with the good glasses.",
      "Mira looks at the last one for a long time. “And who watches you?” she asks.",
      "“You do,” you say. “If you’re willing.”",
      "That night a light burns in the citadel, high up, where an old man is waiting for somebody to bring him a Crown. It burns the next night, too. After a month or so, it goes out.",
      "There is a trial in the spring, in the open air, because no hall is big enough for everyone you wronged. It takes eleven days. You are there for all of them. Afterwards they hand you a shovel, and point at the mill.",
    ],
  },
  chalk: {
    title: "An Old Man by the Road",
    subtitle: "You did to Aldric what he did to you.",
    hint: "Aldric took your memory with a line of chalk. He left some behind. Break his last answer first.",
    lines: [
      "You take the chalk out of your pocket. Aldric looks at it, and for the first time since you met him, he does not have a sentence ready.",
      "“You don’t know the words,” he says.",
      "But you do. You were there. You heard every one of them, sitting on that throne, crying, while your name went first.",
      "You draw the circle slowly, because it has to be right. He could step over it. You both watch his feet. He does not step over it. Perhaps he is tired. Perhaps he wants to know what it was like.",
      "“Will it hurt?” he asks.",
      "“No,” you tell him. “That was the cruel part.”",
      "His name goes first. Then the court, the chair, the seventeen years of notes. Last of all goes the small slanted hand that crossed its sevens. The ring slides off a finger that no longer knows to hold it.",
      "Without anyone who wants it, the Crown burns lower, and lower, and is only metal. You take the blade down and cut it in five. It is not even difficult.",
      "“Forgive me,” says the old man on the floor. He is looking at the dawn in the tall window. “I seem to have lost my way. Do you live near here?”",
      "You help him up. It is a long way down, and he leans on you. He asks what your name is. You find that you have to think about what to tell him. Now you know exactly what was done to you, and what it is to have done it.",
    ],
  },
  inn: {
    title: "The Innkeeper’s Hand",
    subtitle: "You stopped, and put the shards on a shelf.",
    hint: "Nobody ever said you had to go on. An honest traveller can ask for a room, for good.",
    lines: [
      "“For good,” you say.",
      "The innkeeper looks at you, and at the road, and at you. Then he throws you a cloth.",
      "There is a great deal to learn. Which stair creaks. How long to leave the stew. Which of the carters pays, and which one has a daughter who is ill and should not be asked to.",
      "The shards go on the top shelf, behind the vinegar. Some nights they hum. You get up, and wash glasses until they stop.",
      "Nobody saves the realm that winter. Nobody ends it, either. Travellers come in with snow on their shoulders, and say that it is bad to the south, and you put a bowl in front of them.",
      "Once, an old man in grey stands outside in the dark for most of an evening. He does not come in. In the morning there is a line of chalk across the step.",
      "You fetch a bucket, and scrub it off, and open for breakfast.",
    ],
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
