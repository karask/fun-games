import { createKit } from "./kit.mjs";
import { HEROES } from "./heroes.mjs";
import { MONSTERS } from "./monsters.mjs";
import { BOSSES } from "./bosses.mjs";

export const PAINTERS = { ...HEROES, ...MONSTERS, ...BOSSES };
export const FRAMES = 12;
// Sprite cell in painter units, with room for wings, weapons and glows.
const CELL = { left: 108, up: 140, width: 216, height: 164 },
  BOSS_CELL = { left: 126, up: 192, width: 252, height: 218 };
export const isBoss = (name) => Object.hasOwn(BOSSES, name);
export const cellOf = (name) => (isBoss(name) ? BOSS_CELL : CELL);

/** Paint one animation frame and ground it with ambient shade near the floor. */
export function paintSprite(name, scale, t = 0, a = 0) {
  const cell = cellOf(name),
    canvas = document.createElement("canvas"),
    g = canvas.getContext("2d");
  canvas.width = Math.ceil(cell.width * scale);
  canvas.height = Math.ceil(cell.height * scale);
  g.setTransform(scale, 0, 0, scale, cell.left * scale, cell.up * scale);
  PAINTERS[name](createKit(g, t, a));
  const shade = g.createLinearGradient(0, -46, 0, 6);
  shade.addColorStop(0, "rgba(18,10,40,0)");
  shade.addColorStop(1, "rgba(18,10,40,.3)");
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = shade;
  g.fillRect(-cell.left, -cell.up, cell.width, cell.height);
  return canvas;
}

/**
 * Animation frames are painted on demand, a few per display frame, so starting a
 * floor never stalls. Until a frame exists its nearest painted neighbour is used.
 */
export function createSpriteCache() {
  let sheets = new Map(),
    scale = 1,
    budget = 0;
  return {
    begin(nextScale) {
      if (Math.abs(nextScale - scale) > 0.001) {
        scale = nextScale;
        sheets = new Map();
      }
      budget = 2;
    },
    /** Forget creatures that are no longer on this floor. */
    retain(names) {
      for (const key of sheets.keys())
        if (!names.has(key.slice(0, -2))) sheets.delete(key);
    },
    get(name, unit, t, windup) {
      const key = `${name}:${windup ? 1 : 0}`;
      let frames = sheets.get(key);
      if (!frames) sheets.set(key, (frames = Array(FRAMES).fill(null)));
      const want = Math.floor((((t % 1) + 1) % 1) * FRAMES);
      let image = frames[want];
      if (!image) {
        const nearest = () => {
          for (let i = 1; i < FRAMES; i++) {
            const found = frames[(want - i + FRAMES) % FRAMES];
            if (found) return found;
          }
          return null;
        };
        if (budget > 0 || !(image = nearest())) {
          budget--;
          image = frames[want] = paintSprite(
            name,
            unit * scale,
            want / FRAMES,
            windup ? 1 : 0,
          );
        }
      }
      const cell = cellOf(name);
      return {
        image,
        x: -cell.left * unit,
        y: -cell.up * unit,
        w: cell.width * unit,
        h: cell.height * unit,
      };
    },
  };
}
