import { WIDTH, HEIGHT, EVENTS, ITEMS, TRAITS, TRAPS } from "./data.mjs";
import { traitOf } from "./engine.mjs";
import { alpha } from "./art/kit.mjs";
import { PAINTERS, createSpriteCache, isBoss } from "./art/sprites.mjs";
import { paintItem } from "./art/items.mjs";
import {
  DECOR,
  FLOOR_VARIANTS,
  PALETTES,
  WALL_VARIANTS,
  paintBanner,
  paintDecor,
  paintFloor,
  paintSconce,
  paintWallFace,
  paintWallTop,
  rimColor,
} from "./art/tiles.mjs";

const TILE = 32,
  UNIT = 0.38, // painter units to world units
  BOSS_UNIT = 0.44,
  LIGHT = 6; // light map pixels per tile
const BOLT = { Mage: "#6fe0ff" };
const FLIERS = /Bat|Ghost|Wraith|Lich|Vampire Lord|Archlich/;
// Painted height of creatures that are lower than a standing figure.
const HEIGHTS = {
  Slime: 70,
  Rat: 92,
  Spider: 100,
  Wolf: 110,
  Bat: 118,
  Goblin: 112,
  Ghost: 124,
};
const hash = (x, y, seed) => {
  let h = Math.imul(x * 374761393 + y * 668265263 + seed * 69069, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// World size of room features that are not the usual 44 units.
const SIZES = { stairs: 46, merchant: 62, captive: 54, hoard: 50 };
const center = (p) => ({ x: p.x * TILE + 16, y: p.y * TILE + 16 });

export function createRenderer(canvas, minimap) {
  const ctx = canvas.getContext("2d"),
    map = minimap.getContext("2d"),
    motion = matchMedia("(prefers-reduced-motion: reduce)"),
    sprites = createSpriteCache(),
    lightMap = document.createElement("canvas"),
    lights = lightMap.getContext("2d"),
    fogMap = document.createElement("canvas"),
    fog = fogMap.getContext("2d"),
    scratch = document.createElement("canvas"),
    ink = scratch.getContext("2d");
  fogMap.width = WIDTH;
  fogMap.height = HEIGHT;
  const fogPixels = fog.createImageData(WIDTH, HEIGHT),
    fogLevel = new Float32Array(WIDTH * HEIGHT).fill(1);
  let scale = 2,
    view = { w: 640, h: 416 },
    camera = { x: 0, y: 0 },
    cameraReady = false,
    tiles = new Map(),
    actors = new Map(),
    corpses = [],
    effects = [],
    particles = [],
    last = 0,
    state = null,
    floorKey = "",
    sconces = [],
    pointer = null,
    marker = null,
    shake = 0;

  function resize() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const across = box.width < 550 ? 9 : 15,
      ratio = Math.min(devicePixelRatio || 1, 3, 2600 / box.width);
    canvas.width = Math.round(box.width * ratio);
    canvas.height = Math.round(box.height * ratio);
    // Wide, short windows still show enough rows to see a boss coming.
    scale = Math.min(
      canvas.width / (across * TILE),
      canvas.height / (7.6 * TILE),
    );
    view = { w: canvas.width / scale, h: canvas.height / scale };
    lightMap.width = Math.ceil(view.w / TILE) * LIGHT + LIGHT;
    lightMap.height = Math.ceil(view.h / TILE) * LIGHT + LIGHT;
    tiles = new Map();
    cameraReady = false;
  }
  new ResizeObserver(resize).observe(canvas);

  /** Cached art at the current display resolution. */
  function art(key, paint) {
    let image = tiles.get(key);
    if (!image) tiles.set(key, (image = paint(TILE * scale)));
    return image;
  }
  const item = (name, size, t = 0) =>
    art(`item:${name}:${size}:${t}`, () =>
      paintItem(name, size * scale, t / 8),
    );

  function burst(p, count, color, o = {}) {
    if (motion.matches) return;
    for (let i = 0; i < count && particles.length < 260; i++) {
      const angle = o.angle ?? Math.random() * Math.PI * 2,
        spread = o.angle === undefined ? 0 : (Math.random() - 0.5) * 1.3,
        speed = (o.speed || 60) * (0.35 + Math.random());
      particles.push({
        x: p.x + (Math.random() - 0.5) * (o.area || 8),
        y: p.y + (Math.random() - 0.5) * (o.area || 8),
        vx: Math.cos(angle + spread) * speed,
        vy: Math.sin(angle + spread) * speed - (o.lift || 0),
        gravity: o.gravity ?? 120,
        size: (o.size || 2) * (0.6 + Math.random() * 0.8),
        life: (o.life || 0.55) * (0.6 + Math.random() * 0.7),
        age: 0,
        color,
        glow: o.glow,
      });
    }
  }
  function ingest(s) {
    const changed = floorKey !== `${s.seed}:${s.floor}`;
    if (changed) {
      floorKey = `${s.seed}:${s.floor}`;
      sconces = torchSpots(s);
      actors.clear();
      corpses = [];
      particles = [];
      fogLevel.fill(1);
      cameraReady = false;
      sprites.retain(
        new Set([s.player.class, ...s.enemies.map((e) => e.sprite)]),
      );
    }
    // Enemies that vanished since the last turn get a death animation.
    const alive = new Set(s.enemies.map((e) => e.id));
    for (const [id, actor] of actors)
      if (id !== "player" && !alive.has(id)) {
        if (actor.seen) {
          corpses.push({ ...actor, age: 0 });
          burst({ x: actor.x, y: actor.y - 8 }, 22, actor.color, {
            speed: 80,
            size: 2.6,
            life: 0.7,
          });
          burst({ x: actor.x, y: actor.y }, 10, "#d8cfe8", {
            speed: 30,
            gravity: -30,
            size: 4,
            life: 0.8,
          });
        }
        actors.delete(id);
      }
    state = s;
    const bolts = s.events.filter((e) => e.type === "bolt");
    for (const e of s.events) {
      const c = center(e),
        heavy = Number(e.text) >= 12;
      if (e.type === "bolt") {
        const n = bolts.indexOf(e);
        effects.push({ ...e, age: -n * 0.035, last: n === bolts.length - 1 });
        continue;
      }
      // Impacts land when the projectile or swing arrives.
      const delay =
        e.type === "hit"
          ? bolts.length
            ? bolts.length * 0.035
            : 0.07
          : e.type === "hurt"
            ? 0.1
            : 0;
      effects.push({ ...e, age: -delay });
      if (e.type === "hit")
        burst({ x: c.x, y: c.y - 8 }, heavy ? 16 : 9, "#ffe2a0", {
          speed: 95,
          life: 0.35,
          glow: true,
        });
      if (e.type === "hurt") {
        burst({ x: c.x, y: c.y - 8 }, 12, "#ff5a5a", { speed: 75 });
        shake = motion.matches ? 0 : Math.min(5, 2 + Number(e.text) * 0.2);
      }
      if (e.type === "heal")
        burst(c, 18, "#8dffa8", {
          speed: 14,
          lift: 38,
          gravity: -20,
          area: 24,
          life: 0.9,
          glow: true,
        });
      if (e.type === "loot")
        burst(c, 14, "#ffd86a", {
          speed: 22,
          lift: 45,
          gravity: 40,
          area: 18,
          life: 0.7,
          glow: true,
        });
      if (e.type === "level")
        burst(c, 40, "#ffe28a", {
          speed: 70,
          lift: 50,
          gravity: 60,
          life: 1,
          glow: true,
        });
      if (e.type === "blink") {
        burst({ x: c.x, y: c.y - 8 }, 20, "#a8f0ff", {
          speed: 45,
          gravity: -25,
          size: 3,
          life: 0.6,
          glow: true,
        });
        // The ghost arrives at once instead of gliding across the room.
        const ghost = s.enemies.find((o) => o.x === e.x && o.y === e.y);
        if (ghost) actors.delete(ghost.id);
      }
      if (e.type === "rise")
        burst(c, 22, "#b9ffd0", {
          speed: 30,
          lift: 40,
          gravity: 30,
          area: 20,
          life: 0.7,
          glow: true,
        });
      if (e.type === "impact")
        burst(c, 9, "#b8b2ac", { speed: 70, lift: 25, size: 3.4, life: 0.5 });
      const blast = {
        nova: ["#bdf2ff", 110],
        sunburst: ["#ffdf7a", 130],
        smoke: ["#a7adc8", 45],
        bash: ["#ffe9b8", 90],
        phoenix: ["#ff9a3a", 80],
      }[e.type];
      if (blast) {
        burst({ x: c.x, y: c.y - 6 }, e.type === "bash" ? 18 : 46, blast[0], {
          speed: blast[1],
          lift: e.type === "phoenix" ? 60 : 0,
          gravity: e.type === "smoke" ? -12 : 20,
          size: e.type === "smoke" ? 7 : 3.2,
          area: 16,
          life: e.type === "smoke" ? 1.2 : 0.75,
          glow: e.type !== "smoke",
        });
        if (e.type === "bash" && !motion.matches) shake = 5;
      }
      if (e.type === "coin")
        burst({ x: c.x, y: c.y - 6 }, 10, "#ffd45a", {
          speed: 30,
          lift: 55,
          gravity: 160,
          size: 2.6,
          life: 0.6,
          glow: true,
        });
      if (e.type === "trap") {
        const kind = s.traps.find((t) => t.x === e.x && t.y === e.y)?.type;
        burst(c, 26, { gas: "#9be04a", rune: "#ff8a3a" }[kind] || "#d6dee8", {
          speed: kind === "gas" ? 28 : 70,
          lift: 20,
          gravity: kind === "gas" ? -14 : 60,
          size: kind === "gas" ? 5 : 2.6,
          area: 20,
          life: kind === "gas" ? 1.1 : 0.6,
          glow: kind !== "gas",
        });
      }
      if (e.type === "dodge")
        burst(c, 18, "#9cf5cf", {
          speed: 45,
          gravity: -15,
          size: 3,
          life: 0.5,
        });
      if (e.type === "step")
        burst({ x: c.x, y: c.y + 12 }, 3, "#b7ad9d", {
          speed: 14,
          gravity: -8,
          size: 2,
          life: 0.35,
        });
      if (e.type === "lunge") {
        const player = actors.get("player");
        if (player && e.dx) player.face = Math.sign(e.dx);
      }
    }
    s.events = [];
    drawMinimap(s);
  }

  function drawMinimap(s) {
    const cell = 6;
    if (minimap.width !== WIDTH * cell) {
      minimap.width = WIDTH * cell;
      minimap.height = HEIGHT * cell;
    }
    map.clearRect(0, 0, minimap.width, minimap.height);
    const known = (p) => s.explored[p.y * WIDTH + p.x],
      seen = (p) => s.visible[p.y * WIDTH + p.x];
    for (let y = 0; y < HEIGHT; y++)
      for (let x = 0; x < WIDTH; x++) {
        if (!known({ x, y }) || s.map[y][x]) continue;
        map.fillStyle = seen({ x, y }) ? "#c9c3a4" : "#6d7568";
        map.fillRect(x * cell, y * cell, cell, cell);
      }
    const dot = (p, color, r) => {
      map.fillStyle = "#0b1214";
      map.beginPath();
      map.arc((p.x + 0.5) * cell, (p.y + 0.5) * cell, r + 1.5, 0, 7);
      map.fill();
      map.fillStyle = color;
      map.beginPath();
      map.arc((p.x + 0.5) * cell, (p.y + 0.5) * cell, r, 0, 7);
      map.fill();
    };
    if (known(s.stairs)) dot(s.stairs, "#b79bff", 5);
    for (const f of s.features)
      if (!f.used && known(f))
        dot(f, f.type === "merchant" ? "#ffcf5a" : "#7fe0ff", 4);
    for (const e of s.enemies) if (seen(e)) dot(e, "#ff6a5a", e.boss ? 7 : 4);
    dot(s.player, "#ffdf7a", 6);
  }

  const biomeOf = (s) => Math.min(3, Math.floor((s.floor - 1) / 3));
  const isWall = (s, x, y) => s.map[y]?.[x] !== 0;
  const torchSpots = (s) =>
    s.rooms
      .flatMap((r) => [r.x + 1, r.x + r.w - 2].map((x) => ({ x, y: r.y - 1 })))
      .filter(
        (t) =>
          t.y >= 0 &&
          isWall(s, t.x, t.y) &&
          !isWall(s, t.x, t.y + 1) &&
          !(s.secret?.x === t.x && s.secret.y === t.y),
      );

  function drawTiles(s, biome, time) {
    const x0 = Math.max(0, Math.floor(camera.x / TILE)),
      y0 = Math.max(0, Math.floor(camera.y / TILE)),
      x1 = Math.min(WIDTH - 1, Math.floor((camera.x + view.w) / TILE)),
      y1 = Math.min(HEIGHT - 1, Math.floor((camera.y + view.h) / TILE)),
      busy = new Set(
        [...s.features, ...s.items, ...s.traps, s.stairs].map(
          (p) => p.y * WIDTH + p.x,
        ),
      ),
      torches = new Set(sconces.map((p) => p.y * WIDTH + p.x));
    // A hair of overlap hides seams at fractional scales.
    const put = (image, x, y) =>
      ctx.drawImage(image, x * TILE, y * TILE, TILE + 0.3, TILE + 0.3);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const i = y * WIDTH + x,
          px = x * TILE,
          py = y * TILE,
          h = hash(x, y, s.floor);
        if (!s.explored[i]) continue;
        if (!isWall(s, x, y)) {
          // Plain slabs dominate; cracks, moss and other details stay occasional.
          const v =
              h < 0.8
                ? [0, 0, 2, 4, 4][Math.floor((h / 0.8) * 5)]
                : [1, 3, 5, 6, 7][Math.floor(((h - 0.8) / 0.2) * 5)] %
                  FLOOR_VARIANTS,
            image = art(`floor:${biome}:${v}`, (n) => paintFloor(biome, v, n));
          if (hash(x, y, 91) < 0.5) put(image, x, y);
          else {
            ctx.save();
            ctx.translate(px + TILE + 0.3, py);
            ctx.scale(-1, 1);
            ctx.drawImage(image, 0, 0, TILE + 0.3, TILE + 0.3);
            ctx.restore();
          }
          const d = hash(x, y, s.floor + 50);
          if (d < 0.07 && !busy.has(i)) {
            const kind = Math.floor((d / 0.07) * DECOR.length);
            put(
              art(`decor:${kind}`, (n) => paintDecor(kind, n)),
              x,
              y,
            );
          }
          // Walls cast a contact shadow onto the floor.
          if (isWall(s, x, y - 1)) {
            const g = ctx.createLinearGradient(0, py, 0, py + 13);
            g.addColorStop(0, "rgba(8,4,20,.62)");
            g.addColorStop(1, "rgba(8,4,20,0)");
            ctx.fillStyle = g;
            ctx.fillRect(px, py, TILE, 13);
          }
          if (isWall(s, x - 1, y)) {
            const g = ctx.createLinearGradient(px, 0, px + 8, 0);
            g.addColorStop(0, "rgba(8,4,20,.42)");
            g.addColorStop(1, "rgba(8,4,20,0)");
            ctx.fillStyle = g;
            ctx.fillRect(px, py, 8, TILE);
          }
        } else if (y + 1 < HEIGHT && !isWall(s, x, y + 1)) {
          const v = Math.floor(h * 1.6 * WALL_VARIANTS) % WALL_VARIANTS;
          put(
            art(`face:${biome}:${v}`, (n) => paintWallFace(biome, v, n)),
            x,
            y,
          );
          if (torches.has(i)) {
            const frame = motion.matches ? 0 : Math.floor(time * 9 + x) % 8;
            put(
              art(`torch:${biome}:${frame}`, (n) =>
                paintSconce(n, frame / 8, PALETTES[biome].light),
              ),
              x,
              y,
            );
          } else if (hash(x, y, 7) < 0.16)
            put(
              art(`banner:${biome}`, (n) => paintBanner(biome, n)),
              x,
              y,
            );
        } else {
          put(
            art(`top:${biome}`, (n) => paintWallTop(biome, n)),
            x,
            y,
          );
          ctx.fillStyle = rimColor(biome);
          if (!isWall(s, x, y - 1) && y) ctx.fillRect(px, py, TILE, 2.4);
          if (!isWall(s, x - 1, y) && x) ctx.fillRect(px, py, 2, TILE);
          if (!isWall(s, x + 1, y) && x < WIDTH - 1)
            ctx.fillRect(px + 30, py, 2, TILE);
        }
      }
  }
  function drawLight(s, biome, time) {
    const w = lightMap.width,
      h = lightMap.height,
      k = LIGHT / TILE;
    lights.setTransform(1, 0, 0, 1, 0, 0);
    lights.globalCompositeOperation = "source-over";
    lights.clearRect(0, 0, w, h);
    lights.fillStyle = "rgba(7,5,20,.66)";
    lights.fillRect(0, 0, w, h);
    lights.globalCompositeOperation = "destination-out";
    const glows = [],
      flicker = (n) =>
        motion.matches
          ? 1
          : 1 +
            Math.sin(time * 7 + n) * 0.04 +
            Math.sin(time * 13.7 + n * 3) * 0.025;
    const light = (x, y, r, power, color, tint = 0) => {
      const lx = (x - camera.x) * k,
        ly = (y - camera.y) * k,
        lr = r * k,
        g = lights.createRadialGradient(lx, ly, 0, lx, ly, lr);
      g.addColorStop(0, `rgba(0,0,0,${power})`);
      g.addColorStop(0.45, `rgba(0,0,0,${power * 0.7})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      lights.fillStyle = g;
      lights.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
      if (tint) glows.push([x, y, r * 0.85, color, tint]);
    };
    const player = actors.get("player") || center(s.player);
    light(player.x, player.y, 150, 0.95, "#ffd9a0", 0.1);
    for (const t of sconces)
      if (s.visible[t.y * WIDTH + t.x])
        light(
          t.x * TILE + 16,
          t.y * TILE + 18,
          96 * flicker(t.x),
          0.95,
          PALETTES[biome].light,
          0.34,
        );
    for (const f of [...s.features, { ...s.stairs, type: "stairs" }])
      if (!f.used && s.visible[f.y * WIDTH + f.x]) {
        const color = {
            camp: "#ff9a3c",
            shrine: "#6fe6ff",
            treasure: "#ff4a66",
            armory: "#ffcf6a",
            merchant: "#ffbf62",
            hoard: "#ffcf5a",
            fountain: "#5fe0ff",
            altar: "#ff5a6e",
            captive: "#b8c4e0",
            tome: "#b47bff",
            stairs: "#9f86ff",
          }[f.type],
          c = center(f);
        light(
          c.x,
          c.y,
          f.type === "camp" ? 90 * flicker(f.x) : 70,
          0.85,
          color,
          0.26,
        );
      }
    ctx.drawImage(lightMap, camera.x, camera.y, w / k, h / k);
    ctx.globalCompositeOperation = "lighter";
    for (const [x, y, r, color, a] of glows) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, alpha(color, a));
      g.addColorStop(1, alpha(color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = "source-over";
  }
  /** One mask pixel per tile, scaled up smoothly, gives soft fog edges. */
  function drawFog(s, dt) {
    const step = motion.matches ? 1 : Math.min(1, dt * 7);
    for (let i = 0; i < fogLevel.length; i++) {
      const target = s.visible[i] ? 0 : s.explored[i] ? 0.62 : 1;
      fogLevel[i] += (target - fogLevel[i]) * step;
      fogPixels.data[i * 4] = 7;
      fogPixels.data[i * 4 + 1] = 6;
      fogPixels.data[i * 4 + 2] = 16;
      fogPixels.data[i * 4 + 3] = fogLevel[i] * 255;
    }
    fog.putImageData(fogPixels, 0, 0);
    ctx.drawImage(fogMap, 0, 0, WIDTH * TILE, HEIGHT * TILE);
  }
  function drawObjects(s, time) {
    const beat = motion.matches ? 0 : Math.floor(time * 7) % 8;
    for (const t of s.traps) {
      if (!t.known || !s.explored[t.y * WIDTH + t.x]) continue;
      const c = center(t),
        name = t.type + (t.sprung ? "Sprung" : "");
      ctx.drawImage(
        item(name, 40, t.sprung ? 0 : beat),
        c.x - 20,
        c.y - 20,
        40,
        40,
      );
    }
    const crack = s.secret;
    if (crack && !crack.found && s.explored[crack.y * WIDTH + crack.x]) {
      const c = center(crack);
      ctx.drawImage(item("crack", 34, beat), c.x - 17, c.y - 17, 34, 34);
    }
    for (const f of [{ ...s.stairs, type: "stairs" }, ...s.features]) {
      if (!s.explored[f.y * WIDTH + f.x]) continue;
      const c = center(f),
        sealed = f.type === "stairs" && s.enemies.some((e) => e.boss);
      ctx.globalAlpha = f.used ? 0.45 : 1;
      const size = SIZES[f.type] || 44;
      ctx.drawImage(
        item(f.type, size, f.used ? 0 : beat),
        c.x - size / 2,
        c.y - size / 2 - (f.type === "stairs" ? 0 : 5 + (size - 44) / 2),
        size,
        size,
      );
      ctx.globalAlpha = 1;
      if (sealed) {
        ctx.strokeStyle = "#ff6a6a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 13 + Math.sin(time * 3), 0, 7);
        ctx.moveTo(c.x - 8, c.y - 8);
        ctx.lineTo(c.x + 8, c.y + 8);
        ctx.stroke();
      }
    }
    for (const i of s.items) {
      if (!s.visible[i.y * WIDTH + i.x]) continue;
      const c = center(i),
        lift = motion.matches ? 0 : Math.sin(time * 2.6 + i.x) * 2;
      ctx.fillStyle = "rgba(0,0,0,.4)";
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + 11, 8 - lift * 0.5, 3, 0, 0, 7);
      ctx.fill();
      if (ITEMS[i.item].rare) {
        // Rare relics stand in a column of golden light.
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 15);
        g.addColorStop(0, "rgba(255,214,110,.75)");
        g.addColorStop(1, "rgba(255,200,80,0)");
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.translate(c.x, c.y - 8);
        ctx.scale(1, 2.3);
        ctx.fillStyle = g;
        ctx.fillRect(-15, -15, 30, 30);
        ctx.restore();
      }
      ctx.drawImage(item(i.item, 32), c.x - 16, c.y - 19 + lift, 32, 32);
    }
  }
  function drawHazards(s, time) {
    for (const h of s.hazards) {
      if (!s.visible[h.y * WIDTH + h.x]) continue;
      const c = center(h),
        beat = motion.matches ? 0 : Math.floor(time * 9 + h.x * 3 + h.y) % 8;
      ctx.globalAlpha = h.turns > 1 ? 1 : 0.6;
      ctx.drawImage(item("fire", 40, beat), c.x - 20, c.y - 21, 40, 40);
      ctx.globalAlpha = 1;
    }
  }
  function drawThreats(s, time) {
    const pulse = motion.matches ? 0.5 : 0.5 + Math.sin(time * 6) * 0.5;
    for (const e of s.enemies)
      for (const t of e.intent?.tiles || []) {
        if (!s.visible[t.y * WIDTH + t.x]) continue;
        const x = t.x * TILE,
          y = t.y * TILE,
          g = ctx.createRadialGradient(x + 16, y + 16, 2, x + 16, y + 16, 21);
        g.addColorStop(0, `rgba(255,60,50,${0.12 + pulse * 0.14})`);
        g.addColorStop(1, `rgba(255,50,45,${0.42 + pulse * 0.24})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(x + 1.5, y + 1.5, 29, 29, 5);
        ctx.fill();
        ctx.strokeStyle = `rgba(255,${150 + pulse * 70},120,.95)`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // Corner ticks keep the warning readable without colour.
        ctx.beginPath();
        for (const [a, b] of [
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ]) {
          const inset = 8 + pulse * 2;
          ctx.moveTo(x + 16 + a * inset, y + 16 + b * (inset - 5));
          ctx.lineTo(x + 16 + a * inset, y + 16 + b * inset);
          ctx.lineTo(x + 16 + a * (inset - 5), y + 16 + b * inset);
        }
        ctx.stroke();
      }
  }
  function blit(sprite, flash) {
    if (!flash) {
      ctx.drawImage(sprite.image, sprite.x, sprite.y, sprite.w, sprite.h);
      return;
    }
    scratch.width = sprite.image.width;
    scratch.height = sprite.image.height;
    ink.globalCompositeOperation = "source-over";
    ink.drawImage(sprite.image, 0, 0);
    ink.globalCompositeOperation = "source-atop";
    ink.fillStyle = flash;
    ink.fillRect(0, 0, scratch.width, scratch.height);
    ctx.drawImage(scratch, sprite.x, sprite.y, sprite.w, sprite.h);
  }
  function drawActor(s, e, time, dt) {
    const player = e === s.player,
      id = player ? "player" : e.id,
      seen = player || s.visible[e.y * WIDTH + e.x],
      goal = center(e),
      name = PAINTERS[e.sprite || e.class] ? e.sprite || e.class : "Skeleton",
      unit = isBoss(name)
        ? BOSS_UNIT
        : UNIT * (e.elite ? 1.18 : e.small ? 0.62 : e.summoned ? 0.85 : 1);
    let actor = actors.get(id);
    if (
      !actor ||
      motion.matches ||
      Math.hypot(actor.x - goal.x, actor.y - goal.y) > 150
    )
      actors.set(
        id,
        (actor = { ...goal, face: actor?.face || (player ? 1 : -1) }),
      );
    const before = actor.x;
    const t = 1 - Math.exp(-dt * 16),
      moving = Math.hypot(actor.x - goal.x, actor.y - goal.y);
    if (player && Math.abs(goal.x - before) > 1)
      actor.face = Math.sign(goal.x - before);
    if (!player && s.player.x !== e.x) actor.face = Math.sign(s.player.x - e.x);
    actor.x += (goal.x - actor.x) * t;
    actor.y += (goal.y - actor.y) * t;
    Object.assign(actor, { name, unit, seen, color: e.color || "#ffffff" });
    if (!seen) return;
    const phase = (e.stun ? 0 : time / 1.5) + (player ? 0 : (e.id * 0.37) % 1),
      sprite = sprites.get(name, unit, motion.matches ? 0 : phase, !!e.intent),
      at = (type) =>
        effects.find(
          (f) => f.type === type && f.age >= 0 && f.x === e.x && f.y === e.y,
        ),
      hit = at(player ? "hurt" : "hit"),
      strike = !player && at("strike"),
      lunge = player && effects.find((f) => f.type === "lunge" && f.age < 0.22),
      wide = isBoss(name) ? 1.9 : 1;
    // Footprint: soft shadow plus a coloured ring for the hero, elites and bosses.
    ctx.fillStyle = "rgba(4,2,12,.5)";
    ctx.beginPath();
    ctx.ellipse(actor.x, actor.y + 12, 12 * wide, 4.4 * wide, 0, 0, 7);
    ctx.fill();
    if (player || e.elite || e.boss) {
      ctx.strokeStyle = player
        ? "#ffe08acc"
        : e.boss
          ? "#ff7a5acc"
          : "#c08bffcc";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(actor.x, actor.y + 12, 14 * wide, 5.4 * wide, 0, 0, 7);
      ctx.stroke();
    }
    let dx = 0,
      dy =
        motion.matches || FLIERS.test(name)
          ? 0
          : -Math.abs(Math.sin((moving / TILE) * Math.PI)) * 5,
      sx = 1,
      sy = 1;
    if (!motion.matches) {
      if (lunge) {
        const swing = Math.sin(Math.min(1, lunge.age / 0.22) * Math.PI) * 13;
        dx += lunge.dx * swing;
        dy += lunge.dy * swing;
      }
      if (strike && strike.age < 0.25) {
        const swing = Math.sin((strike.age / 0.25) * Math.PI) * 9;
        dx += Math.sign(s.player.x - e.x) * swing;
        dy += Math.sign(s.player.y - e.y) * swing;
      }
      if (hit && hit.age < 0.22) {
        const jolt = Math.sin((hit.age / 0.22) * Math.PI);
        dx += Math.sin(hit.age * 90) * 2.4 * jolt;
        sx += jolt * 0.1;
        sy -= jolt * 0.1;
      }
      if (e.intent) dx += Math.sin(time * 38) * 0.5;
      if (e.stun) dx += Math.sin(time * 21) * 0.4;
    }
    if (e.bones) {
      const rattle = e.bones === 1 && !motion.matches ? Math.sin(time * 40) : 0;
      ctx.drawImage(
        item("bones", 40),
        actor.x - 20 + rattle,
        actor.y - 16,
        40,
        40,
      );
      actor.top = actor.y - 12;
      return;
    }
    if (e.rage) halo(actor, time, "#ff4a34");
    if (e.stun) halo(actor, time, "#7fdcff");
    if (e.burn && !motion.matches && Math.random() < dt * 14)
      burst({ x: actor.x, y: actor.y }, 1, "#ff8a3a", {
        speed: 8,
        lift: 34,
        gravity: -20,
        area: 20,
        size: 3,
        life: 0.6,
        glow: true,
      });
    if (player && e.hidden && !motion.matches && Math.random() < dt * 12)
      burst({ x: actor.x, y: actor.y + 6 }, 1, "#8d93b0", {
        speed: 8,
        lift: 8,
        gravity: -10,
        area: 24,
        size: 5,
        life: 0.9,
      });
    if (player && e.weak) halo(actor, time, "#9a5bff");
    if (player && e.poison && !motion.matches && Math.random() < dt * 9)
      burst({ x: actor.x, y: actor.y - 6 }, 1, "#9be04a", {
        speed: 8,
        lift: 22,
        gravity: -10,
        area: 20,
        life: 0.8,
      });
    if (player && (e.guard || e.evade || e.empowered))
      halo(actor, time, e.empowered ? "#ffd45a" : "#7fdcff");
    ctx.save();
    ctx.translate(actor.x + dx, actor.y + 13 + dy);
    ctx.scale(actor.face * sx, sy);
    if (player && e.hidden) ctx.globalAlpha = 0.45;
    blit(
      sprite,
      hit && hit.age < 0.1
        ? player
          ? "rgba(255,70,70,.7)"
          : "rgba(255,255,255,.85)"
        : null,
    );
    ctx.restore();
    if (e.stun)
      ctx.drawImage(item("nova", 20), actor.x - 10, actor.y - 2, 20, 20);
    if (player && e.web)
      ctx.drawImage(item("web", 42), actor.x - 21, actor.y - 24, 42, 42);
    actor.top =
      actor.y + 13 - (HEIGHTS[name] || (isBoss(name) ? 172 : 134)) * unit;
  }
  function halo(p, time, color) {
    const r = 20 + (motion.matches ? 0 : Math.sin(time * 5));
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(
      p.x,
      p.y - 6,
      r * 0.55,
      p.x,
      p.y - 6,
      r * 1.25,
    );
    g.addColorStop(0, alpha(color, 0));
    g.addColorStop(0.6, alpha(color, 0.5));
    g.addColorStop(1, alpha(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(p.x - 30, p.y - 36, 60, 60);
    ctx.restore();
  }
  function drawStatus(e) {
    const actor = actors.get(e.id);
    if (!actor?.seen) return;
    const x = actor.x,
      y = Math.max(camera.y + (e.boss ? 52 : 12), actor.top);
    if (e.hp < e.maxHp || e.elite) {
      const w = e.boss ? 48 : 26;
      ctx.fillStyle = "#0b0714";
      ctx.beginPath();
      ctx.roundRect(x - w / 2 - 1, y - 1, w + 2, 5.4, 2.6);
      ctx.fill();
      ctx.fillStyle = e.boss ? "#ffb14f" : e.elite ? "#c792ff" : "#ff6458";
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y, Math.max(2, (w * e.hp) / e.maxHp), 3.4, 1.7);
      ctx.fill();
    }
    if (e.loot) ctx.drawImage(item(e.loot, 20), x + 7, y - 14, 20, 20);
    const tag = (text, fill, color) => {
      ctx.font = "800 8px system-ui, sans-serif";
      ctx.textAlign = "center";
      const w = Math.max(11, ctx.measureText(text).width + 7);
      ctx.fillStyle = fill;
      ctx.strokeStyle = "#1a0b16";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - 14, w, 11, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillText(text, x, y - 5.6);
    };
    if (e.bones) tag(`RISES ${e.bones}`, "#ffb454", "#2c1608");
    else if (e.intent) tag("!", "#ff5347", "#fff4d8");
    else if (e.stun) tag(`STUN ${e.stun}`, "#9be6ff", "#0f2a44");
    else if (e.exposed || e.recovery) tag("OPEN", "#8fe6b0", "#10301f");
  }
  function drawCorpses(dt) {
    corpses = corpses.filter((c) => (c.age += dt) < 0.5);
    for (const c of corpses) {
      const q = Math.max(0, c.age / 0.5);
      ctx.save();
      ctx.globalAlpha = 1 - q;
      ctx.translate(c.x, c.y + 13);
      ctx.scale(c.face * (1 + q * 0.25), 1 - q * 0.65);
      blit(
        sprites.get(c.name, c.unit, 0, false),
        q < 0.35 ? "rgba(255,255,255,.8)" : "rgba(90,40,120,.55)",
      );
      ctx.restore();
    }
  }
  function drawEffects(s, dt) {
    effects = effects.filter((e) => (e.age += dt) < 0.9);
    ctx.lineCap = "round";
    for (const e of effects) {
      if (e.age < 0) continue;
      const c = center(e),
        q = e.age / 0.9;
      if (e.type === "bolt" && e.age < 0.28) {
        const color = BOLT[s.player.class] || "#bfe8ff",
          f = 1 - e.age / 0.28,
          r = (e.last ? 22 : 13) * (0.6 + f * 0.6);
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(c.x, c.y - 6, 0, c.x, c.y - 6, r);
        g.addColorStop(0, `rgba(255,255,255,${f})`);
        g.addColorStop(0.35, alpha(color, f * 0.9));
        g.addColorStop(1, alpha(color, 0));
        ctx.fillStyle = g;
        ctx.fillRect(c.x - r, c.y - 6 - r, r * 2, r * 2);
        ctx.globalCompositeOperation = "source-over";
      }
      if (e.type === "lunge" && e.age < 0.2 && e.dx !== undefined) {
        // Crescent slash across the struck tile.
        const f = e.age / 0.2,
          a = Math.atan2(e.dy, e.dx);
        ctx.save();
        ctx.translate(c.x + e.dx * 22, c.y - 6 + e.dy * 22);
        ctx.rotate(a);
        ctx.globalAlpha = 1 - f * 0.7;
        ctx.fillStyle = "#fff7da";
        ctx.beginPath();
        ctx.arc(-8, 0, 20, -1.2 + f * 0.5, -1.2 + Math.min(1, f * 1.8) * 2.4);
        ctx.arc(
          -13,
          0,
          20,
          -1.2 + Math.min(1, f * 1.8) * 2.3,
          -1.2 + f * 0.5,
          true,
        );
        ctx.fill();
        ctx.restore();
      }
      if (["nova", "sunburst", "phoenix"].includes(e.type) && e.age < 0.5) {
        const f = e.age / 0.5,
          color = e.type === "nova" ? "#9fe9ff" : "#ffd86a",
          radius = (e.type === "nova" ? 112 : 144) * (1 - (1 - f) ** 3);
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(
          c.x,
          c.y,
          radius * 0.4,
          c.x,
          c.y,
          radius + 1,
        );
        g.addColorStop(0, alpha(color, 0));
        g.addColorStop(0.85, alpha(color, 0.55 * (1 - f)));
        g.addColorStop(1, alpha(color, 0));
        ctx.fillStyle = g;
        ctx.fillRect(c.x - radius, c.y - radius, radius * 2, radius * 2);
        ctx.globalCompositeOperation = "source-over";
      }
      if (e.type === "strike" && e.age < 0.35) {
        ctx.globalAlpha = 1 - e.age / 0.35;
        ctx.strokeStyle = "#ff9a6a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 10 + e.age * 70, 0, 7);
        ctx.stroke();
      }
      if ((e.type === "level" || e.type === "block") && e.age < 0.6) {
        ctx.globalAlpha = 1 - e.age / 0.6;
        ctx.strokeStyle = e.type === "level" ? "#ffe28a" : "#8fdcff";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(
          c.x,
          c.y - 4,
          12 + e.age * (e.type === "level" ? 70 : 26),
          0,
          7,
        );
        ctx.stroke();
      }
      const text = e.type === "level" ? "LEVEL UP" : e.text;
      if (text) {
        const pop = motion.matches ? 1 : 1 + Math.max(0, 0.16 - e.age) * 4,
          size = e.type === "hit" || e.type === "hurt" ? 13 : 10;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (1 - q) * 2.2);
        ctx.translate(
          c.x,
          c.y - 26 - (motion.matches ? 0 : 20 * (1 - (1 - q) ** 2)),
        );
        ctx.scale(pop, pop);
        ctx.font = `900 ${size}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.lineJoin = "round";
        ctx.lineWidth = 3.4;
        ctx.strokeStyle = "#160a1c";
        ctx.strokeText(text, 0, 0);
        ctx.fillStyle =
          {
            hurt: "#ff7a6a",
            heal: "#9dffae",
            block: "#a9e6ff",
            level: "#ffe28a",
          }[e.type] || "#fff3cd";
        ctx.fillText(text, 0, 0);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    particles = particles.filter((p) => (p.age += dt) < p.life);
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      const f = 1 - p.age / p.life;
      ctx.globalAlpha = f;
      ctx.globalCompositeOperation = p.glow ? "lighter" : "source-over";
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + f * 0.6), 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
  function drawInspection(s) {
    if (!pointer) return;
    const x = Math.floor(pointer.x / TILE + camera.x / TILE),
      y = Math.floor(pointer.y / TILE + camera.y / TILE);
    if (!s.visible[y * WIDTH + x]) return;
    // Tall monsters overlap the tile above, so their heads count too.
    const at = (row) =>
        s.enemies.find(
          (e) => e.x === x && e.y === row && s.visible[row * WIDTH + x],
        ),
      e = at(y) || at(y + 1),
      f = s.features.find((f) => f.x === x && f.y === y),
      t = s.traps.find((t) => t.known && t.x === x && t.y === y),
      crack = s.secret,
      cracked = crack && !crack.found && crack.x === x && crack.y === y,
      place = f && (EVENTS[f.type]?.name || f.type),
      text = e
        ? `${e.name} · ${e.hp}/${e.maxHp} HP · ${e.intent ? "attacks next turn" : e.kind}${e.exposed ? " · exposed" : ""}`
        : f
          ? `${place}${f.used ? " · spent" : " · use from beside it"}`
          : t
            ? `${t.sprung ? "sprung " : ""}${TRAPS[t.type].name}`
            : cracked
              ? "cracked wall · walk into it"
              : "",
      note = e ? TRAITS[traitOf(e)] : t && !t.sprung ? TRAPS[t.type].text : "";
    if (!text) return;
    ctx.font = "600 7.5px system-ui, sans-serif";
    ctx.textAlign = "left";
    // The ability wraps below the name so it fits a phone.
    const lines = [text],
      limit = Math.min(190, view.w - 24);
    for (const word of note ? note.split(" ") : []) {
      const joined = `${lines.at(-1)} ${word}`;
      if (lines.length > 1 && ctx.measureText(joined).width <= limit)
        lines[lines.length - 1] = joined;
      else lines.push(word);
    }
    const w = Math.max(...lines.map((t) => ctx.measureText(t).width)) + 14,
      h = lines.length * 10 + 6,
      left = Math.max(
        camera.x + 3,
        Math.min(camera.x + view.w - w - 3, camera.x + pointer.x + 8),
      ),
      top = Math.max(camera.y + 3, camera.y + pointer.y - h - 8);
    ctx.fillStyle = "#151022f2";
    ctx.strokeStyle = "#bfa56a";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.roundRect(left, top, w, h, 4);
    ctx.fill();
    ctx.stroke();
    lines.forEach((t, i) => {
      ctx.fillStyle = i ? "#d8cbe8" : "#f6e6bd";
      ctx.fillText(t, left + 7, top + 10.6 + i * 10);
    });
  }
  function draw(now) {
    requestAnimationFrame(draw);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (!state || document.hidden || !canvas.width) return;
    const s = state,
      time = now / 1000,
      biome = biomeOf(s);
    shake = Math.max(0, shake - dt * 18);
    sprites.begin(scale);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#070610";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const hero =
        cameraReady && actors.get("player")
          ? actors.get("player")
          : center(s.player),
      boss = s.enemies.find((e) => e.boss && s.visible[e.y * WIDTH + e.x]),
      lean = (from, to, limit) =>
        Math.max(-limit, Math.min(limit, (to - from) * 0.45)),
      // Sprites stand taller than their tile, so look slightly up, and share the view with a boss.
      follow = boss
        ? {
            x: hero.x + lean(hero.x, center(boss).x, 60),
            y: hero.y - 26 + lean(hero.y, center(boss).y, 50),
          }
        : { x: hero.x, y: hero.y - 8 },
      clamp = (value, size, world) =>
        world <= size
          ? (world - size) / 2
          : Math.max(0, Math.min(world - size, value)),
      goal = {
        x: clamp(follow.x - view.w / 2, view.w, WIDTH * TILE),
        y: clamp(follow.y - view.h / 2, view.h, HEIGHT * TILE),
      },
      t = motion.matches || !cameraReady ? 1 : 1 - Math.exp(-dt * 12);
    camera = {
      x: camera.x + (goal.x - camera.x) * t,
      y: camera.y + (goal.y - camera.y) * t,
    };
    cameraReady = true;
    ctx.setTransform(
      scale,
      0,
      0,
      scale,
      -camera.x * scale + Math.sin(now * 0.12) * shake * scale,
      -camera.y * scale + Math.cos(now * 0.1) * shake * scale,
    );
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    drawTiles(s, biome, time);
    drawObjects(s, time);
    drawLight(s, biome, time);
    drawFog(s, dt);
    drawHazards(s, time);
    drawThreats(s, time);
    if (pointer && !marker) {
      const x = Math.floor((pointer.x + camera.x) / TILE),
        y = Math.floor((pointer.y + camera.y) / TILE);
      if (s.explored[y * WIDTH + x] && !isWall(s, x, y)) {
        ctx.strokeStyle = "rgba(255,240,200,.5)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(x * TILE + 2.5, y * TILE + 2.5, 27, 27, 5);
        ctx.stroke();
      }
    }
    if (marker) {
      ctx.strokeStyle = "#ffe08a";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(marker.x * TILE + 4, marker.y * TILE + 4, 24, 24, 6);
      ctx.stroke();
    }
    drawCorpses(dt);
    for (const e of [...s.enemies, s.player].sort(
      (a, b) => a.y - b.y || (a === s.player) - (b === s.player),
    ))
      drawActor(s, e, time, dt);
    if (!motion.matches && Math.random() < dt * 5)
      particles.push({
        x: camera.x + Math.random() * view.w,
        y: camera.y + Math.random() * view.h,
        vx: (Math.random() - 0.5) * 8,
        vy: -6,
        gravity: -3,
        size: 1,
        life: 2.6,
        age: 0,
        color: PALETTES[biome].mote,
        glow: true,
      });
    drawEffects(s, dt);
    for (const e of s.enemies) drawStatus(e);
    drawInspection(s);
  }
  const locate = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * view.w,
      y: ((e.clientY - r.top) / r.height) * view.h,
    };
  };
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") pointer = locate(e);
  });
  // Touch inspection stays until the next touch.
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") pointer = null;
  });
  canvas.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse") pointer = null;
  });
  requestAnimationFrame(draw);
  return {
    ingest,
    /** Map tile under a pointer event. */
    tileAt(e) {
      const p = locate(e);
      return {
        x: Math.floor((p.x + camera.x) / TILE),
        y: Math.floor((p.y + camera.y) / TILE),
      };
    },
    /** Show what stands on a tile that was pressed and held. */
    inspect(e) {
      pointer = locate(e);
    },
    /** Highlight the destination of a tapped walk. */
    mark(tile) {
      marker = tile;
    },
    reset() {
      floorKey = "";
      actors.clear();
      effects = [];
      particles = [];
      corpses = [];
      marker = null;
      cameraReady = false;
    },
    pause() {
      state = null;
    },
  };
}
