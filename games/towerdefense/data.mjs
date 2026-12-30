// Every number that decides a battle lives here. Ranges and blast sizes are in
// tiles, speeds in world units per second (a tile is 48 units).
export const TILE = 48;

export const TOWER_ORDER = ["archer", "magic", "cannon", "ice", "dragon"];

export const TOWERS = {
  archer: {
    name: "Archer Tower",
    short: "Archer",
    desc: "Fast, cheap and hits flyers. Weak against armour.",
    speed: 460,
    tiers: [
      { cost: 70, damage: 14, rate: 1.4, range: 2.8 },
      { cost: 80, damage: 23, rate: 1.6, range: 3 },
      { cost: 130, damage: 36, rate: 1.8, range: 3.3 },
    ],
    paths: [
      {
        name: "Longbow",
        desc: "Shoots across half the realm. One shot in four hits for double.",
        cost: 230,
        damage: 92,
        rate: 1.25,
        range: 4.7,
        crit: 0.25,
      },
      {
        name: "Volley",
        desc: "Fires at three enemies at once.",
        cost: 230,
        damage: 36,
        rate: 1.9,
        range: 3.4,
        targets: 3,
      },
    ],
  },
  magic: {
    name: "Mage Tower",
    short: "Mage",
    desc: "Ignores armour and slows whatever it hits.",
    speed: 330,
    tiers: [
      { cost: 120, damage: 30, rate: 0.8, range: 2.6, slow: 0.6 },
      { cost: 130, damage: 52, rate: 0.9, range: 2.8, slow: 0.6 },
      { cost: 190, damage: 82, rate: 1, range: 3, slow: 0.55 },
    ],
    paths: [
      {
        name: "Storm",
        desc: "Lightning that jumps between up to five enemies.",
        cost: 290,
        damage: 95,
        rate: 1,
        range: 3.2,
        slow: 0.6,
        chain: 4,
      },
      {
        name: "Hex",
        desc: "Cursed enemies take 35% more damage from every tower.",
        cost: 270,
        damage: 85,
        rate: 1.2,
        range: 3.2,
        slow: 0.4,
        hex: 1.35,
      },
    ],
  },
  cannon: {
    name: "Cannon Tower",
    short: "Cannon",
    desc: "Blasts whole groups. Cannot hit flyers.",
    speed: 270,
    ground: true,
    tiers: [
      { cost: 150, damage: 42, rate: 0.5, range: 2.4, splash: 1 },
      { cost: 160, damage: 70, rate: 0.55, range: 2.6, splash: 1.1 },
      { cost: 220, damage: 110, rate: 0.6, range: 2.8, splash: 1.2 },
    ],
    paths: [
      {
        name: "Mortar",
        desc: "Enormous shells that reach five tiles away.",
        cost: 330,
        damage: 210,
        rate: 0.45,
        range: 5,
        splash: 1.6,
      },
      {
        name: "Quake",
        desc: "Every blast stuns the enemies it catches.",
        cost: 310,
        damage: 135,
        rate: 0.65,
        range: 2.9,
        splash: 1.4,
        stun: 0.7,
      },
    ],
  },
  ice: {
    name: "Frost Tower",
    short: "Frost",
    desc: "Freezes enemies solid for a moment. Little damage.",
    speed: 360,
    tiers: [
      { cost: 110, damage: 8, rate: 0.8, range: 2.5, freeze: 1.1 },
      { cost: 110, damage: 15, rate: 0.9, range: 2.7, freeze: 1.2, splash: 0.7 },
      { cost: 160, damage: 24, rate: 1, range: 2.9, freeze: 1.3, splash: 0.9 },
    ],
    paths: [
      {
        name: "Blizzard",
        desc: "Chills everything in range at once, flyers included.",
        cost: 280,
        damage: 30,
        rate: 0.8,
        range: 2.9,
        freeze: 1.1,
        slow: 0.55,
        pulse: true,
      },
      {
        name: "Shatter",
        desc: "Ice lances that hit frozen enemies three times as hard.",
        cost: 280,
        damage: 80,
        rate: 1.2,
        range: 3.2,
        freeze: 1.3,
        shatter: 3,
      },
    ],
  },
  dragon: {
    name: "Dragon Roost",
    short: "Dragon",
    desc: "Heavy fire that keeps burning. Hits flyers.",
    speed: 350,
    tiers: [
      { cost: 260, damage: 62, rate: 0.6, range: 3, burn: 14 },
      { cost: 260, damage: 100, rate: 0.7, range: 3.2, burn: 24 },
      { cost: 360, damage: 155, rate: 0.8, range: 3.5, burn: 38 },
    ],
    paths: [
      {
        name: "Inferno",
        desc: "Fireballs explode and set the whole crowd alight.",
        cost: 480,
        damage: 185,
        rate: 0.8,
        range: 3.5,
        burn: 65,
        splash: 1.3,
      },
      {
        name: "Hoard",
        desc: "A golden dragon. Its kills pay double.",
        cost: 420,
        damage: 240,
        rate: 0.95,
        range: 3.6,
        burn: 40,
        greed: 2,
      },
    ],
  },
};

/** The numbers a tower fights with, given its tier and chosen path. */
export const statsOf = (t) =>
  t.path == null ? TOWERS[t.type].tiers[t.tier] : TOWERS[t.type].paths[t.path];

// art: the painted character; size: scale of that painting on the map.
export const ENEMIES = {
  goblin: { name: "Goblin", art: "Goblin", size: 0.4, hp: 45, speed: 46, gold: 6,
    trait: "Numerous and simple-minded.", tip: "Archers handle them. Cannons love a crowd." },
  wolf: { name: "Dire Wolf", art: "Wolf", size: 0.38, hp: 38, speed: 84, gold: 6,
    trait: "Runs almost twice as fast as a goblin.", tip: "Slow or freeze it, and guard the last bend." },
  orc: { name: "Orc", art: "Orc", size: 0.46, hp: 150, armor: 9, speed: 34, gold: 12,
    trait: "Armour absorbs 9 damage from every hit.", tip: "Mages ignore armour. Big single hits work too." },
  bat: { name: "Night Bat", art: "Bat", size: 0.34, hp: 48, speed: 52, gold: 8, fly: true,
    trait: "Flies straight at the crystal, over everything.", tip: "Cannons cannot reach it. Keep archers near the castle." },
  skeleton: { name: "Skeleton", art: "Skeleton", size: 0.42, hp: 95, speed: 40, gold: 9, rise: 0.5,
    trait: "Gets up once after it falls.", tip: "Fire and frost stop it rising. So does a second volley." },
  spider: { name: "Brood Spider", art: "Spider", size: 0.42, hp: 130, speed: 42, gold: 10, brood: 3,
    trait: "Bursts into three spiderlings.", tip: "Kill it early, or keep a cannon where it dies." },
  spiderling: { name: "Spiderling", art: "Spider", size: 0.2, hp: 28, speed: 68, gold: 1,
    trait: "Small and quick.", tip: "Anything with a blast." },
  wraith: { name: "Wraith", art: "Wraith", size: 0.42, hp: 115, speed: 58, gold: 12, dodge: 0.3,
    trait: "Three shots in ten pass right through it.", tip: "Blasts and fast towers waste less." },
  troll: { name: "Troll", art: "Troll", size: 0.54, hp: 420, armor: 4, speed: 28, gold: 28, regen: 14,
    trait: "Heals itself all the time.", tip: "Concentrate fire. Burning stops the healing." },
  shaman: { name: "Bone Shaman", art: "Lich", size: 0.44, hp: 170, speed: 36, gold: 18, heal: 22,
    trait: "Heals every enemy walking near it.", tip: "Set a tower to target the strongest, or drop a meteor on it." },
  golem: { name: "Stone Golem", art: "Golem", size: 0.56, hp: 680, armor: 22, speed: 22, gold: 42, ward: 0.5,
    trait: "Heavy armour, and magic does half damage.", tip: "Cannons, dragons and Shatter towers break stone." },
  whelp: { name: "Dragon Whelp", art: "Dragon Whelp", size: 0.42, hp: 270, armor: 4, speed: 42, gold: 24, fly: true,
    trait: "A tough flyer that crosses the walls.", tip: "Mages, dragons and Longbows bring it down." },
  chieftain: { name: "Orc Chieftain", art: "Orc Chieftain", size: 0.58, boss: true, hp: 680, armor: 5, speed: 27, gold: 150,
    trait: "Drums his warband forward. Nearby enemies move faster.", tip: "Thin out his escort and keep mages on him." },
  minotaur: { name: "Horned Beast", art: "Minotaur", size: 0.78, boss: true, hp: 1900, armor: 8, speed: 30, gold: 180, charge: true,
    trait: "Charges at triple speed every nine seconds.", tip: "Freeze it in the middle of a charge." },
  giant: { name: "Frost Giant", art: "Giant", size: 0.82, boss: true, hp: 2400, armor: 14, speed: 24, gold: 200, stomp: true,
    immune: ["freeze"],
    trait: "Cannot be frozen. His stomp stuns nearby towers.", tip: "Spread your towers so one stomp cannot stop them all." },
  lichking: { name: "Lich King", art: "Archlich", size: 0.58, boss: true, hp: 3100, armor: 6, speed: 25, gold: 220, summon: "skeleton",
    trait: "Raises skeletons as he walks.", tip: "Keep area damage near the end of the road." },
  demon: { name: "Demon Lord", art: "Demon King", size: 0.6, boss: true, hp: 4600, armor: 12, speed: 25, gold: 240, enrage: true,
    immune: ["burn"],
    trait: "Cannot burn. Speeds up as he is wounded.", tip: "Save your frost and spells for the final stretch." },
  dragon: { name: "Ancient Dragon", art: "Ancient Dragon", size: 0.64, boss: true, hp: 8500, armor: 24, speed: 24, gold: 300, scorch: true,
    immune: ["burn", "freeze"],
    trait: "Cannot burn or freeze. Its breath silences a tower.", tip: "Hex it, and hit it from many sides." },
};

export const SPELLS = {
  meteor: { name: "Meteor", desc: "Tap the map to crush everything there.", cooldown: 40, radius: 1.7 },
  frost: { name: "Deep Freeze", desc: "Stops every enemy for a few seconds.", cooldown: 55, time: 3 },
};

export const DIFFICULTY = {
  easy: { name: "Easy", hp: 0.72, score: 0.7 },
  normal: { name: "Normal", hp: 1, score: 1 },
  hard: { name: "Hard", hp: 1.25, score: 1.5 },
};
