export const WIDTH = 30,
  HEIGHT = 20,
  SAVE_VERSION = 1;
export const DIRS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
export const CLASSES = {
  Fighter: {
    hp: 36,
    attack: 5,
    defense: 2,
    weapon: "sword",
    charges: 0,
    ability: "Guard",
    help: "Guard: brace for one enemy turn. Blocking empowers your next attack to cleave adjacent enemies.",
    power: {
      name: "Shield rush",
      label: "Rush",
      art: "rush",
      aim: true,
      cooldown: 8,
      help: "Charge up to 4 tiles, strike the first monster, push it back and stun it for 2 turns.",
    },
  },
  Mage: {
    hp: 26,
    attack: 4,
    defense: 0,
    weapon: "staff",
    charges: 6,
    ability: "Arc bolt",
    help: "Arc bolt: pick a direction to fire up to 6 tiles. Walls block bolts. Every third kill restores a charge.",
    power: {
      name: "Frost nova",
      label: "Nova",
      art: "nova",
      cooldown: 10,
      help: "Hits every monster in sight within 3 tiles and freezes it for 2 turns.",
    },
  },
  Priest: {
    hp: 32,
    attack: 4,
    defense: 1,
    weapon: "mace",
    charges: 3,
    ability: "Sanctuary",
    help: "Sanctuary: heal 10 HP and ward one turn. Shrines and new floors restore charges. Passive: potions heal +4 HP.",
    power: {
      name: "Sunburst",
      label: "Sun",
      art: "sunburst",
      cooldown: 10,
      help: "Burns every monster in sight within 4 tiles, the undead worst. Heal 2 HP for each.",
    },
  },
  Rogue: {
    hp: 28,
    attack: 4,
    defense: 1,
    weapon: "dagger",
    charges: 0,
    ability: "Shadowstep",
    help: "Shadowstep: pick a direction to step up to 2 tiles and evade the next attack. A successful dodge empowers your next hit. 3-turn cooldown.",
    power: {
      name: "Smoke bomb",
      label: "Smoke",
      art: "smoke",
      cooldown: 12,
      help: "Vanish for 3 turns: monsters stop attacking and your next hit is empowered. Striking reveals you, and guardians see through it.",
    },
  },
};
/** Hero level at which the second class ability opens. */
export const POWER_LEVEL = 3;
export const ITEMS = {
  potion: {
    name: "Crimson vial",
    type: "consumable",
    heal: 18,
    description: "Restore 18 HP. Costs one turn.",
  },
  greater: {
    name: "Royal elixir",
    type: "consumable",
    heal: 36,
    description: "Restore 36 HP. Costs one turn.",
  },
  sword: {
    name: "Iron sword",
    type: "weapon",
    attack: 3,
    description: "Reliable close combat.",
  },
  staff: {
    name: "Ash staff",
    type: "weapon",
    attack: 3,
    bolt: 3,
    description: "+3 arc bolt damage.",
  },
  mace: {
    name: "Pilgrim mace",
    type: "weapon",
    attack: 3,
    description: "A dependable shrine keeper’s weapon.",
  },
  dagger: {
    name: "Balanced dagger",
    type: "weapon",
    attack: 3,
    opportunity: 3,
    description: "+3 damage on an empowered Rogue strike.",
  },
  spear: {
    name: "Watchman spear",
    type: "weapon",
    attack: 2,
    reach: 2,
    description: "Aim to attack through an empty tile at range 2.",
  },
  axe: {
    name: "Executioner axe",
    type: "weapon",
    attack: 6,
    description: "Powerful adjacent strikes.",
  },
  runestaff: {
    name: "Runic staff",
    type: "weapon",
    attack: 4,
    bolt: 6,
    description: "+6 arc bolt damage.",
  },
  glaive: {
    name: "Moon glaive",
    type: "weapon",
    attack: 5,
    reach: 2,
    description: "Aim to attack at range 2.",
  },
  leather: {
    name: "Scout leathers",
    type: "armor",
    defense: 2,
    description: "Protection without restricting movement.",
  },
  plate: {
    name: "Warden plate",
    type: "armor",
    defense: 4,
    heavy: true,
    description: "Shadowstep travels only 1 tile; cooldown increases to 4.",
  },
  mail: {
    name: "Sanctum mail",
    type: "armor",
    defense: 3,
    maxHp: 6,
    description: "Balanced protection and +6 maximum HP.",
  },
  ember: {
    name: "Ember ring",
    type: "accessory",
    attack: 2,
    description: "+2 attack; favors aggressive play.",
  },
  blood: {
    name: "Sanguine ring",
    type: "accessory",
    leech: 2,
    description: "Recover 2 HP on a kill.",
  },
  focus: {
    name: "Focus ring",
    type: "accessory",
    bolt: 4,
    description: "+4 arc bolt damage.",
  },
  life: {
    name: "Root amulet",
    type: "accessory",
    maxHp: 12,
    description: "+12 maximum HP.",
  },
  // Rare relics. Each bends one rule through its `effect`.
  emberbrand: {
    name: "Emberbrand",
    type: "weapon",
    rare: true,
    attack: 6,
    effect: "burn",
    description: "Hits set monsters alight: 3 damage a turn for 3 turns.",
  },
  frostfang: {
    name: "Frostfang",
    type: "weapon",
    rare: true,
    attack: 5,
    opportunity: 3,
    effect: "frost",
    description: "Your first hit on each monster freezes it for a turn.",
  },
  oathaxe: {
    name: "Headsman’s oath",
    type: "weapon",
    rare: true,
    attack: 7,
    effect: "oath",
    description: "Every kill empowers your next attack.",
  },
  stormstaff: {
    name: "Stormcaller",
    type: "weapon",
    rare: true,
    attack: 4,
    bolt: 7,
    effect: "storm",
    description: "+7 arc bolt damage. Bolts leap on to a second monster.",
  },
  thornmail: {
    name: "Thornmail",
    type: "armor",
    rare: true,
    defense: 4,
    thorns: 4,
    description: "Monsters that strike you up close take 4 damage.",
  },
  mistcloak: {
    name: "Cloak of mist",
    type: "armor",
    rare: true,
    defense: 3,
    effect: "mist",
    description: "The first hit on every floor passes right through you.",
  },
  phoenix: {
    name: "Phoenix plume",
    type: "accessory",
    rare: true,
    maxHp: 6,
    effect: "phoenix",
    description:
      "A fatal blow burns the plume instead, and you rise at half HP.",
  },
  midas: {
    name: "Ring of greed",
    type: "accessory",
    rare: true,
    effect: "greed",
    description: "+50% gold. +1 attack for every 50 gold you carry, up to +5.",
  },
  hourglass: {
    name: "Cracked hourglass",
    type: "accessory",
    rare: true,
    attack: 1,
    effect: "time",
    description: "Abilities recover 2 turns sooner. +2 ability charges.",
  },
};
export const PERKS = {
  might: { name: "Tempered edge", description: "+2 attack.", attack: 2 },
  vigor: {
    name: "Deep roots",
    description: "+8 maximum HP and heal 8.",
    maxHp: 8,
  },
  resolve: { name: "Stone skin", description: "+1 defense.", defense: 1 },
  hunter: { name: "Reaper", description: "Heal 2 HP on every kill.", leech: 2 },
  scholar: {
    name: "Arcane reserve",
    description:
      "+2 ability capacity (Mage / Priest); +3 empowered damage (Fighter / Rogue).",
    reserve: 2,
  },
  veteran: {
    name: "Second wind",
    description:
      "Once per floor, a fatal hit leaves you at 1 HP. Unlocked by reaching floor 4.",
    unlock: 4,
    once: true,
  },
  execution: {
    name: "Finisher",
    description:
      "+4 damage against enemies below half HP. Unlocked by defeating a guardian.",
    unlock: 5,
    once: true,
  },
  opening: {
    name: "Opening strike",
    description: "+5 damage against unhurt monsters.",
    once: true,
  },
  bramble: {
    name: "Bramble skin",
    description: "Monsters that strike you up close take 3 damage.",
    thorns: 3,
    once: true,
  },
  alchemist: {
    name: "Alchemist",
    description: "Vials restore 8 more HP.",
    once: true,
  },
  ironwill: {
    name: "Iron will",
    description: "Immune to webs and weakness. Poison is halved.",
    once: true,
  },
  trapper: {
    name: "Trapper",
    description: "Traps never harm you, and hurt monsters twice as much.",
    once: true,
  },
  fortune: {
    name: "Fortune seeker",
    description: "+50% gold.",
    once: true,
  },
  swift: {
    name: "Swift hands",
    description: "Abilities recover 1 turn sooner, second abilities 3.",
    once: true,
  },
};
export const BIOMES = [
  {
    name: "Mosslight Keep",
    floor: "#28352f",
    wall: "#46534a",
    edge: "#70816b",
    light: "#d4ae59",
  },
  {
    name: "The Sunken Crypt",
    floor: "#292f40",
    wall: "#454761",
    edge: "#727b98",
    light: "#84b9d3",
  },
  {
    name: "Ember Halls",
    floor: "#3b2b2b",
    wall: "#60443f",
    edge: "#9b6d59",
    light: "#ed965b",
  },
  {
    name: "The Hollow Sanctum",
    floor: "#302a41",
    wall: "#534461",
    edge: "#9280a6",
    light: "#c08be8",
  },
];
// Name, base behaviour, colour, health multiplier, attack bonus.
export const MONSTERS = [
  ["Slime", "melee", "#95c76c", 1, 0],
  ["Rat", "melee", "#b5a491", 0.8, 0],
  ["Bat", "ranged", "#bc89d3", 0.7, -1],
  ["Goblin", "melee", "#78ac69", 0.9, -1],
  ["Skeleton", "ranged", "#ddd2ad", 0.8, 0],
  ["Zombie", "heavy", "#8e9875", 1.3, 0],
  ["Spider", "ranged", "#b49b71", 0.9, -1],
  ["Orc", "heavy", "#96a773", 1.1, 1],
  ["Wolf", "melee", "#9bafbb", 0.85, 0],
  ["Ghost", "ranged", "#9fcad4", 0.8, 0],
  ["Troll", "heavy", "#7ea585", 1.15, 0],
  ["Ogre", "heavy", "#ba9b74", 1.35, 1],
  ["Vampire", "melee", "#c27c98", 1, 0],
  ["Demon", "heavy", "#d36c55", 1.1, 0],
  ["Golem", "heavy", "#9a9487", 1.1, 1],
  ["Wraith", "ranged", "#9d8ace", 0.85, -1],
  ["Minotaur", "charge", "#b48e6b", 1.15, 1],
  ["Giant", "heavy", "#baad92", 1.3, 0],
  ["Lich", "ranged", "#ac94d9", 0.8, -1],
  ["Dragon Whelp", "ranged", "#c99458", 0.95, 0],
];
/** Signature ability of each regular monster, shown when it is first met. */
export const TRAITS = {
  Slime: "Splits into two slimelings when it dies.",
  Rat: "Bites, then darts out of reach.",
  Bat: "Flutters away from your first close attack. Bolts always hit.",
  Goblin: "Steals a potion and runs. Defeat it to get the potion back.",
  Skeleton: "Collapses, then rises again. Strike the bones to finish it.",
  Zombie: "Its hits poison you. Potions, camps and shrines cure poison.",
  Spider: "Its webs hold you for one move. You can still attack.",
  Orc: "Rages below half health: hits harder and never rests.",
  Wolf: "Pounces from up to three tiles away in a straight line.",
  Ghost: "Blinks elsewhere every other time it is hurt.",
  Troll: "Heals every turn unless you keep hitting it.",
  Ogre: "Its blows throw you back. Hitting a wall hurts more.",
  Vampire: "Heals itself with every bite.",
  Demon: "Its strikes leave burning ground.",
  Golem: "Stone skin halves damage unless it is marked OPEN.",
  Wraith: "Its touch weakens your attacks for three turns.",
  Minotaur: "Charges in a straight line. Step aside and it crashes, dazed.",
  Giant: "Hurls boulders that land on a cross of five tiles.",
  Lich: "Raises bone thralls to fight for it.",
  "Dragon Whelp": "Breathes fire three tiles ahead and sets the floor alight.",
};
export function lootPool(floor) {
  return floor < 4
    ? ["spear", "leather", "ember", "blood", "life"]
    : floor < 7
      ? ["axe", "plate", "focus", "blood", "mail"]
      : ["glaive", "runestaff", "mail", "life", "focus"];
}
export const LAYOUTS = {
  halls: { name: "Old halls", text: "Broad rooms and straight corridors." },
  caves: { name: "Winding caves", text: "Ragged walls and wide tunnels." },
  gallery: {
    name: "Pillared gallery",
    text: "One great chamber runs through the middle.",
  },
  warrens: { name: "Warrens", text: "Cramped dens and crooked passages." },
};
/**
 * Multipliers on monster health and attack, and on gold found. `depth` is added
 * to both monster multipliers for every floor below the first.
 */
export const DIFFICULTIES = {
  easy: {
    name: "Easy",
    text: "Weaker monsters, more gold and two extra vials.",
    hp: 0.8,
    attack: 0.75,
    depth: 0,
    gold: 1.5,
    vials: 2,
    crowd: 0,
  },
  normal: {
    name: "Normal",
    text: "The dungeon as intended.",
    hp: 1,
    attack: 1,
    depth: 0.02,
    gold: 1,
    vials: 0,
    crowd: 0,
  },
  hard: {
    name: "Hard",
    text: "Tougher monsters, and more of them.",
    hp: 1.25,
    attack: 1.2,
    depth: 0.05,
    gold: 1,
    vials: 0,
    crowd: 0.4,
  },
};
export const TRAPS = {
  spikes: { name: "spike trap", text: "Stabs whoever steps on it." },
  gas: { name: "gas vent", text: "Poisons you, and chokes monsters." },
  rune: { name: "fire rune", text: "Sets the ground around it on fire." },
};
export const PRICES = {
  potion: 15,
  greater: 30,
  spear: 25,
  leather: 30,
  ember: 35,
  blood: 35,
  life: 45,
  axe: 45,
  plate: 55,
  focus: 45,
  mail: 55,
  glaive: 60,
  runestaff: 60,
};
/** Rare relics have no fixed list price. */
export const priceOf = (id) => (ITEMS[id].rare ? 90 : PRICES[id]);
export const saleOf = (id) => (ITEMS[id].rare ? 30 : 10);
export const EVENTS = {
  fountain: {
    name: "Whispering fountain",
    text: "The water glows, and something in it is humming.",
    options: [
      {
        name: "Drink deeply",
        description:
          "Half the time: full health. Otherwise +4 maximum HP, or poison.",
      },
      { name: "Fill a vial", description: "Gain a Crimson vial." },
    ],
  },
  altar: {
    name: "Forgotten altar",
    text: "The stone is warm. It is waiting for an offering.",
    options: [
      {
        name: "Offer blood",
        description: "Lose 10 HP. Gain +1 attack for good.",
        hp: 10,
      },
      {
        name: "Offer gold",
        description: "Pay 40 gold. Gain +1 defense for good.",
        gold: 40,
      },
    ],
  },
  captive: {
    name: "Caged captive",
    text: "“Please! The guards are close, but I hid something good.”",
    options: [
      {
        name: "Break the lock",
        description: "Choose one of three relics. Two guards come running.",
      },
      {
        name: "Hand over a vial",
        description: "Give one healing vial. They draw you a map of the floor.",
        vial: true,
      },
    ],
  },
  tome: {
    name: "Chained tome",
    text: "The pages turn by themselves, one ahead of your eyes.",
    options: [
      {
        name: "Read it aloud",
        description: "Gain a level at once, but lose 8 maximum HP.",
      },
      { name: "Burn it", description: "Its heat restores 15 HP." },
    ],
  },
};
export const RARES = Object.keys(ITEMS).filter((id) => ITEMS[id].rare);
