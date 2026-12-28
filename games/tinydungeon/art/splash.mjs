import { PALETTES, paintFloor, paintSconce, paintWallFace } from "./tiles.mjs";
import { alpha } from "./kit.mjs";
import { cellOf, isBoss, paintSprite } from "./sprites.mjs";

/** The party against the dragon, composed for any banner shape. */
export function paintSplash(canvas, width, height) {
  const ratio = Math.min(devicePixelRatio || 1, 2.5),
    g = canvas.getContext("2d"),
    narrow = width < 560 || width < height * 1.6,
    ground = height * 0.95,
    unit = (height / 270) * (narrow ? 0.74 : 0.92),
    middle = width * (narrow ? 0.5 : 0.66);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  // Hall: brick wall, flagstones, then firelight.
  const tile = 46,
    floorTop = height * 0.68;
  for (let x = 0; x * tile < width; x++) {
    for (let y = 1; floorTop - y * tile > -tile; y++)
      g.drawImage(
        paintWallFace(2, (x * 7 + y * 3) % 4 === 1 ? 1 : 0, tile * ratio),
        x * tile,
        floorTop - y * tile,
        tile + 0.5,
        tile + 0.5,
      );
    for (let y = 0; floorTop + y * tile < height; y++)
      g.drawImage(
        paintFloor(2, (x * 5 + y * 3) % 5, tile * ratio),
        x * tile,
        floorTop + y * tile,
        tile + 0.5,
        tile + 0.5,
      );
  }
  g.fillStyle = "rgba(10,6,26,.62)";
  g.fillRect(0, 0, width, height);
  g.globalCompositeOperation = "lighter";
  const glow = (x, y, r, color, a) => {
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, alpha(color, a));
    f.addColorStop(1, alpha(color, 0));
    g.fillStyle = f;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  glow(middle, height * 0.55, height * 0.95, "#ff7a30", 0.5);
  g.globalCompositeOperation = "source-over";
  for (const x of narrow
    ? [middle + 175 * unit]
    : [middle - 175 * unit, middle + 175 * unit])
    g.drawImage(
      paintSconce(70 * ratio, 0.2, PALETTES[2].light),
      x - 35,
      height * 0.24,
      70,
      70,
    );
  const put = (name, x, y, s, flip, a = 0) => {
    const image = paintSprite(name, s * ratio, 0.12, a),
      boss = isBoss(name);
    g.save();
    g.translate(x, y);
    g.fillStyle = "rgba(5,2,14,.5)";
    g.beginPath();
    g.ellipse(0, 0, (boss ? 70 : 30) * s, (boss ? 13 : 8) * s, 0, 0, 7);
    g.fill();
    if (flip) g.scale(-1, 1);
    g.drawImage(
      image,
      -cellOf(name).left * s,
      -cellOf(name).up * s,
      image.width / ratio,
      image.height / ratio,
    );
    g.restore();
  };
  put("Ancient Dragon", middle, ground - 34 * unit, unit * 1.12, false, 1);
  const party = narrow ? 0.76 : 0.82;
  put("Mage", middle - 128 * unit, ground - 12 * unit, unit * party, false);
  put("Priest", middle + 128 * unit, ground - 12 * unit, unit * party, true);
  put("Fighter", middle - 58 * unit, ground, unit * party * 1.08, false);
  put("Rogue", middle + 60 * unit, ground, unit * party * 1.08, true);
}
