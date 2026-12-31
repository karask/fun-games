// Chooses which rendered pictures to show for a journey's current state. Pictures and spot positions come from art-source/.
import pictures from "./art/index.mjs";
import { rooms, items } from "./story.mjs";
import { exits, objects, roomNPCs, availableItems, nameOf } from "./engine.mjs";

const STATES = {
  ruined_village: { mira: (f) => f.opening && !f.mira_saved && !f.mira_left, aldric: (f) => f.opening && f.aldric_here },
  elders_hut: { gone: (f) => f.aldric_gone },
  crossroads_inn: { mira: (f) => f.mira_saved || f.gathered, gathered: (f) => f.gathered },
  witchs_cabin: { mira: (f) => f.mira_left },
  ancient_shrine: { awake: (f) => f.shrine_awake },
  kings_road: { healed: (f) => f.knight_healed },
  dwarven_gate: { opened: (f) => f.gate_opened },
  abandoned_mine: { cleared: (f) => f.rubble_cleared },
  dragons_pass: { cooled: (f) => f.heat_survived },
  marsh_path: { lit: (f) => f.marsh_lit },
  sunken_temple: {
    roped: (f) => f.chasm_crossed && !f.temple_drained,
    drained: (f) => f.temple_drained,
    drain_found: (f) => f.drain_found,
  },
  shadow_vale: { charted: (f) => f.vale_charted },
  citadel_gate: { open: (f) => f.citadel_open },
  throne_room: { assembled: (f) => f.crown_assembled && !f.circled, circled: (f) => f.circled },
};
// Somebody arriving or leaving goes over everything else.
const FIGURES = ["mira", "aldric", "gone"];
export const picture = (name) => new URL(`./art/${name}.webp`, import.meta.url).href;
export const pictureData = pictures;

// Items a traveller can see, even when something still keeps them out of reach.
export function visibleItems(s, room = s.room) {
  return [
    ...rooms[room].items,
    ...(room === "abandoned_mine" && s.flags.relic_found ? ["dragon_relic"] : []),
  ].filter((id) => !s.taken.includes(id));
}
export function patches(s, room = s.room) {
  const all = pictures[room]?.patches || {};
  const states = STATES[room] || {};
  const seen = visibleItems(s, room);
  const on = Object.keys(all).filter((id) =>
    states[id] ? states[id](s.flags) : seen.includes(id) && !s.flags.gathered, // the guests stand in front of the rest
  );
  // Changes to the place itself sit beneath the things lying in it.
  return on
    .sort((a, b) => !!states[b] - !!states[a])
    .map((id) => ({ id, src: picture(`${room}-${id}`), box: all[id], layer: FIGURES.includes(id) ? 3 : states[id] ? 1 : 2 }));
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function hotspots(s) {
  const at = pictures[s.room]?.spots || {};
  const reach = availableItems(s);
  const list = [
    ...exits(s).map((e) => ({
      id: "exit:" + e.direction,
      kind: "exit",
      label: `${rooms[e.to].title}`,
      direction: e.direction,
      open: e.open,
    })),
    ...objects(s).map((id) => ({ id, kind: "object", label: nameOf(id) })),
    ...visibleItems(s).map((id) => ({
      id,
      kind: "item",
      label: items[id].name,
      reachable: reach.includes(id),
    })),
    ...roomNPCs(s).map((id) => ({ id, kind: "person", label: nameOf(id) })),
  ];
  return list
    .filter((h) => at[h.id])
    .map((h) => ({
      ...h,
      x: clamp(at[h.id][0], 0.05, 0.95),
      y: clamp(at[h.id][1], 0.09, 0.9),
    }));
}
// Push overlapping spots apart so that each keeps its own touch target.
export function spread(spots, width, height, gap) {
  const p = spots.map((h) => ({ ...h, px: h.x * width, py: h.y * height }));
  const edge = gap / 2;
  for (let round = 0; round < 60; round++) {
    let moved = false;
    for (let i = 0; i < p.length; i++)
      for (let j = i + 1; j < p.length; j++) {
        let dx = p[j].px - p[i].px,
          dy = p[j].py - p[i].py;
        const d = Math.hypot(dx, dy);
        if (d >= gap - 0.5) continue;
        if (d < 0.01) [dx, dy] = [1, 0];
        const k = (gap - d) / 2 / (d || 1);
        p[i].px -= dx * k;
        p[i].py -= dy * k;
        p[j].px += dx * k;
        p[j].py += dy * k;
        moved = true;
      }
    for (const q of p) {
      q.px = clamp(q.px, edge, width - edge);
      q.py = clamp(q.py, edge, height - edge);
    }
    if (!moved) break;
  }
  return p;
}
export function face(id, flags = {}) {
  if (id === "aldric_throne") return "face-aldric-cold";
  if (id === "mira")
    return flags.opening
      ? "face-mira-afraid"
      : flags.mira_told || (flags.mira_saved && flags.mira_met)
        ? "face-mira-kind"
        : "face-mira-wary";
  if (id === "aldric_village")
    return flags.aldric_questioned || flags.aldric_confronted || (flags.opening && flags.aldric_careful)
      ? "face-aldric-wary"
      : "face-aldric-kind";
  if (id === "yarrow")
    return flags.yarrow_intimidated
      ? "face-yarrow-afraid"
      : flags.yarrow_trust
        ? "face-yarrow-kind"
        : "face-yarrow-wary";
  if (id === "wounded_knight")
    return flags.knight_healed ? "face-knight-healed" : "face-knight-hurt";
  if (id === "innkeeper")
    return !flags.inn_lied && !flags.yarrow_intimidated && (flags.knight_healed || flags.mira_saved || flags.inn_honest)
      ? "face-innkeeper-kind"
      : "face-innkeeper-wary";
  return flags.dragon_intimidated
    ? "face-pyraxis-cold"
    : flags.dragon_permission
      ? "face-pyraxis-kind"
      : "face-pyraxis-watchful";
}
