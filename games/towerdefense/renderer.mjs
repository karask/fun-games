import { E, alpha, createKit, lit, poly } from "../tinydungeon/art/kit.mjs";
import { createSpriteCache } from "../tinydungeon/art/sprites.mjs";
import { SPELLS, TILE, TOWERS, statsOf } from "./data.mjs";
import { COLS, ROWS } from "./realms.mjs";
import { SCENERY, paintCastle, paintGate } from "./art/scenery.mjs";
import { boardSize, paintTerrain, project } from "./art/terrain.mjs";
import { THEMES, noise } from "./art/themes.mjs";
import { paintTower } from "./art/towers.mjs";

const UNIT = 0.47, // Painter units to world units: a tower fills a tile.
  FRAMES = 8;
const COLORS = { archer: "#ffe9b0", magic: "#c98bff", cannon: "#ffb14a", ice: "#a5ecff", dragon: "#ff7a2b", meteor: "#ff6a1f" };

/** Painted pictures kept for reuse; a few new ones are painted per frame. */
function createBakery() {
  let store = new Map(), scale = 1, budget = 0;
  return {
    begin(next) {
      if (Math.abs(next - scale) > 0.001) {
        scale = next;
        store = new Map();
      }
      budget = 2;
    },
    /** box: [left, up, width, height] in painter units. */
    get(key, frame, unit, box, paint, t = 0, a = 0) {
      const id = `${key}|${frame}`;
      let image = store.get(id);
      if (!image) {
        const older = store.get(`${key}|last`);
        if (budget <= 0 && older) return older;
        budget--;
        const s = unit * scale, canvas = document.createElement("canvas"), g = canvas.getContext("2d");
        canvas.width = Math.ceil(box[2] * s);
        canvas.height = Math.ceil(box[3] * s);
        g.setTransform(s, 0, 0, s, box[0] * s, box[1] * s);
        paint(createKit(g, t, a));
        image = { canvas, x: -box[0] * unit, y: -box[1] * unit, w: box[2] * unit, h: box[3] * unit };
        store.set(id, image);
      }
      store.set(`${key}|last`, image);
      return image;
    },
  };
}
export function towerPicture(type, tier, path, px) {
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d");
  canvas.width = canvas.height = px;
  const tall = path === 0 && type === "archer" ? 176 : 128 + tier * 14 + (path != null ? 12 : 0), s = px / tall;
  g.setTransform(s, 0, 0, s, px / 2, px - 24 * s);
  paintTower(createKit(g, 0.1, 0), type, tier, path);
  return canvas;
}

export function createRenderer(canvas) {
  const c = canvas.getContext("2d"), bakery = createBakery(), sprites = createSpriteCache();
  let width = 1, height = 1, dpr = 1, wide = false, scale = 1, ox = 0, oy = 0, ground = null, groundKey = "";
  let sparks = [], rings = [], words = [], bolts = [], breaths = [], shake = 0, clock = 0, flash = 0;
  const calm = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

  function resize() {
    const r = canvas.getBoundingClientRect();
    width = Math.max(1, r.width);
    height = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = Math.round(width * dpr), h = Math.round(height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    wide = width > height;
    const b = boardSize(wide), top = wide ? 14 : 8;
    scale = Math.min(width / b.w, height / (b.h + top));
    ox = (width - b.w * scale) / 2;
    oy = (height - (b.h + top) * scale) / 2 + top * scale;
  }
  const at = (x, y) => project(wide, x, y);
  const toCell = (px, py) => {
    const x = (px - ox) / scale, y = (py - oy) / scale, col = Math.floor((wide ? y : x) / TILE), row = Math.floor((wide ? x : y) / TILE);
    return col >= 0 && col < COLS && row >= 0 && row < ROWS ? { col, row } : null;
  };
  const toWorld = (px, py) => {
    const x = (px - ox) / scale, y = (py - oy) / scale;
    return wide ? { x: y, y: x } : { x, y };
  };
  const toScreen = (x, y) => {
    const p = at(x, y);
    return { x: p.x * scale + ox, y: p.y * scale + oy };
  };

  // ── Effects ──────────────────────────────────────────────────────────────
  function burst(x, y, color, count, speed = 60, { up = 0, size = 2.6, life = 0.6, gravity = 90 } = {}) {
    const p = at(x, y);
    for (let i = 0; i < (calm ? count / 3 : count); i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.8);
      sparks.push({ x: p.x, y: p.y - up, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - speed * 0.4, r: size * (0.5 + Math.random()), life, max: life, color, gravity });
    }
    if (sparks.length > 260) sparks.splice(0, sparks.length - 260);
  }
  const ring = (x, y, r, color, life = 0.4, fill = false) => rings.push({ ...at(x, y), r, color, life, max: life, fill });
  const word = (x, y, text, color, size = 12) => {
    if (words.length < 24) words.push({ ...at(x, y), text, color, size, life: 0.9 });
  };
  function react(e) {
    const up = e.fly ? 24 : 10;
    if (e.type === "kill") {
      burst(e.x, e.y, e.boss ? "#ffd76a" : "#d9c7ff", e.boss ? 60 : 9, e.boss ? 150 : 55, { up });
      ring(e.x, e.y, e.boss ? 90 : 20, "#fff3d0", e.boss ? 0.8 : 0.3);
      word(e.x, e.y - 14, `+${e.gold}`, "#ffd76a", e.boss ? 20 : 12);
      if (e.boss) shake = 0.6;
    } else if (e.type === "boom") {
      const color = COLORS[e.kind];
      if (e.r) ring(e.x, e.y, e.r, color, e.kind === "meteor" ? 0.6 : 0.36, true);
      burst(e.x, e.y, color, e.kind === "meteor" ? 50 : e.r ? 14 : 4, e.kind === "meteor" ? 170 : e.r ? 80 : 36, { up: e.fly ? 24 : 4, size: e.r ? 3.4 : 2 });
      if (e.kind === "cannon" || e.kind === "meteor") burst(e.x, e.y, "#5b4a52", e.kind === "meteor" ? 24 : 7, 50, { size: 6, life: 0.8, gravity: -20 });
      if (e.kind === "meteor") shake = 0.5;
    } else if (e.type === "bolt") bolts.push({ from: { ...at(e.x, e.y), up: 52 }, points: e.points.map((p) => ({ ...at(p.x, p.y), up: p.fly ? 26 : 12 })), life: 0.22 });
    else if (e.type === "pulse") ring(e.x, e.y, e.r, "#c9f3ff", 0.55, true);
    else if (e.type === "breath") breaths.push({ a: at(e.x, e.y), b: at(e.tx, e.ty), life: 0.7 });
    else if (e.type === "stomp") {
      ring(e.x, e.y, e.r, "#bfe2ff", 0.6, true);
      shake = 0.35;
    } else if (e.type === "summon" || e.type === "bones") burst(e.x, e.y, "#b6ffd2", 14, 50);
    else if (e.type === "heal") ring(e.x, e.y, 100, "#8dffa0", 0.6);
    else if (e.type === "miss") word(e.x, e.y - 20, "miss", "#cfd6ea", 10);
    else if (e.type === "crit") word(e.x, e.y - 20, `${e.amount}!`, "#ffb0a0", 13);
    else if (e.type === "build" || e.type === "upgrade") {
      burst(e.x, e.y, e.type === "build" ? "#e9d9b0" : "#ffe27a", 22, 80);
      ring(e.x, e.y, 34, "#ffe9b0", 0.45);
    } else if (e.type === "sell") burst(e.x, e.y, "#ffd76a", 14, 70);
    else if (e.type === "leak") {
      flash = 0.5;
      shake = 0.3;
    } else if (e.type === "cast" && e.spell === "frost") flash = -0.6;
  }
  function advance(dt) {
    clock += dt;
    shake = Math.max(0, shake - dt);
    flash = flash > 0 ? Math.max(0, flash - dt) : Math.min(0, flash + dt);
    for (const p of sparks) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.vx *= 0.97;
    }
    for (const list of [rings, words, bolts, breaths]) for (const o of list) o.life -= dt;
    const alive = (o) => o.life > 0;
    sparks = sparks.filter(alive);
    rings = rings.filter(alive);
    words = words.filter(alive);
    bolts = bolts.filter(alive);
    breaths = breaths.filter(alive);
  }
  const reset = () => {
    sparks = []; rings = []; words = []; bolts = []; breaths = [];
    shake = flash = 0;
    groundKey = "";
  };

  // ── Drawing ──────────────────────────────────────────────────────────────
  function drawGround(realm) {
    const key = [realm.index, canvas.width, canvas.height, wide].join();
    if (key !== groundKey) {
      groundKey = key;
      ground = document.createElement("canvas");
      ground.width = canvas.width;
      ground.height = canvas.height;
      const g = ground.getContext("2d"), s = scale * dpr;
      g.setTransform(s, 0, 0, s, ox * dpr, oy * dpr);
      paintTerrain(g, realm, wide, { x0: -ox / scale, y0: -oy / scale, x1: (width - ox) / scale, y1: (height - oy) / scale });
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(ground, 0, 0);
  }
  const shadow = (x, y, r, a = 0.32) => {
    c.fillStyle = `rgba(14,10,30,${a})`;
    c.beginPath();
    c.ellipse(x, y, r, r * 0.4, 0, 0, 7);
    c.fill();
  };
  const picture = (img, x, y, flip = 1, sx = 1, sy = 1) => {
    c.save();
    c.translate(x, y);
    c.scale(flip * sx, sy);
    c.drawImage(img.canvas || img.image, img.x, img.y, img.w, img.h);
    c.restore();
  };
  function drawTower(t, time) {
    const p = at(t.x, t.y + (wide ? 0 : 10));
    if (wide) p.y += 10;
    const a = t.shot > 0.1 ? 1 : 0, f = calm ? 0 : Math.floor((time * 0.5 + t.id * 0.37) * FRAMES) % FRAMES;
    const aim = t.aim && at(t.aim.x, t.aim.y);
    if (aim && Math.abs(aim.x - p.x) > 4) t.face = aim.x >= p.x ? 1 : -1;
    const key = `${t.type}${t.tier}${t.path ?? "-"}${a}`,
      img = bakery.get(key, a ? 0 : f, UNIT, [78, 196, 156, 226], (k) => paintTower(k, t.type, t.tier, t.path), a ? 0.1 : f / FRAMES, a);
    const age = t.age ?? 9, pop = age < 0.3 && !calm ? 1 + Math.sin((age / 0.3) * Math.PI) * 0.16 : 1;
    picture(img, p.x, p.y, t.face, 2 - pop, pop);
    if (t.stunned > 0) {
      const k = createKit(c, (time * 0.8) % 1);
      for (let i = 0; i < 3; i++) {
        const q = time * 4 + i * 2.1;
        k.fill(E(p.x + Math.cos(q) * 17, p.y - 34 + Math.sin(q) * 5, 3), "#ffe27a");
      }
    }
    // Rank pips.
    if (t.path == null && t.tier > 0) for (let i = 0; i <= t.tier; i++) {
      c.fillStyle = "#2a1a2e";
      c.fillRect(p.x - 8 + i * 6 - 1, p.y + 5, 5, 5);
      c.fillStyle = "#ffd76a";
      c.fillRect(p.x - 7 + i * 6, p.y + 6, 3, 3);
    }
  }
  function drawEnemy(e, time) {
    const p = at(e.x, e.y), d = wide ? { x: e.dy, y: e.dx } : { x: e.dx, y: e.dy };
    if (Math.abs(d.x) > 0.3) e.face = d.x > 0 ? 1 : -1;
    const held = e.frozen > 0 || e.stun > 0, size = e.def.size, r = size * 40;
    const t = held || calm ? 0.1 : e.def.fly ? time * 1.6 + e.id * 0.3 : e.dist / (e.def.boss ? 46 : 30),
      img = sprites.get(e.def.art, size, t, e.charge > 0 || (e.def.boss && e.timer < 0.5));
    const lift = e.def.fly ? 24 + Math.sin(time * 5 + e.id) * 3 : 0;
    shadow(p.x, p.y, r * (e.def.fly ? 0.7 : 1));
    if (e.down > 0) {
      const k = createKit(c, 0);
      k.at(p.x, p.y, 0, size, () => {
        for (const [x, y, rot] of [[-16, -4, 0.4], [12, -8, -0.5], [2, 2, 1.3]]) k.at(x, y, rot, 1, () => k.limb([-14, 0, 14, 0], 7, 7, "#eadfc0"));
        k.part(E(0, -14, 12, 11), "#eadfc0").fill(E(-4, -14, 3), "#22172b").fill(E(5, -14, 3), "#22172b");
        k.glow(0, -12, 50, "#8dffb0", 0.5 * (1.6 - e.down));
      });
      return;
    }
    const hop = held || e.def.fly || calm ? 0 : Math.abs(Math.sin(e.dist * 0.2)) * (e.def.boss ? 2 : 2.6),
      lean = held || calm ? 0 : Math.sin(e.dist * 0.2) * 0.05;
    c.save();
    c.translate(p.x, p.y - lift - hop);
    c.rotate(lean);
    c.scale(e.face || 1, 1);
    // Enemies step out of the dark between the standing stones.
    c.globalAlpha = Math.min(e.type === "wraith" ? 0.82 : 1, 0.1 + e.dist / 30);
    c.drawImage(img.image, img.x, img.y, img.w, img.h);
    if (e.hurt > 0) {
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = e.def.boss ? 0.15 : 0.35;
      c.drawImage(img.image, img.x, img.y, img.w, img.h);
    }
    c.restore();
    const y = p.y - lift;
    if (held) {
      const ice = bakery.get("iceblock", 0, 1, [50, 104, 100, 116], (k) => {
        g0(k);
      });
      c.save();
      c.globalAlpha = 0.72;
      c.translate(p.x, y);
      c.scale(size, size);
      c.drawImage(ice.canvas, ice.x, ice.y, ice.w, ice.h);
      c.restore();
    }
    if (e.burn > 0) {
      const f = Math.floor(time * 12 + e.id) % 6, img2 = bakery.get("fire", f, 0.5, [40, 60, 80, 70], (k) => {
        k.flame(-13, 0, 18, "#ff6a1f", "#ffe98a", 0).flame(12, 2, 22, "#ff8a2b", "#ffe98a", 0.4);
      }, f / 6);
      picture(img2, p.x, y - 2, 1, 0.6 + size, 0.6 + size);
    }
    if (e.slow > 0 && !held) {
      c.strokeStyle = "rgba(190,150,255,.85)";
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(p.x, y, r * 0.9, r * 0.36, 0, time * 5, time * 5 + 4.4);
      c.stroke();
    }
    if (e.hex > 0) {
      const k = createKit(c, 0);
      k.glow(p.x, y - size * 104, 14, "#8dff6a", 0.7).fill(poly(p.x, y - size * 112, p.x + 4, y - size * 102, p.x, y - size * 96, p.x - 4, y - size * 102), "#caff9a");
    }
  }
  const g0 = (k) => {
    k.part(poly(-34, 6, -42, -34, -26, -78, 4, -96, 34, -70, 42, -26, 32, 8), "#9fe0f7", { light: 1, depth: 12, opacity: 0.8 });
    k.line("M-26 -70L-14 -30L-28 0M4 -92L10 -52L30 -66M10 -52L22 -10", "#ffffff", 2.4, 0.9);
  };
  function drawBar(e) {
    if (e.def.boss || e.down > 0 || e.hp >= e.maxHp) return;
    const p = at(e.x, e.y), w = 14 + e.def.size * 24, y = p.y - (e.def.fly ? 24 : 0) - e.def.size * 100 - 7, f = Math.max(0, e.hp / e.maxHp);
    c.fillStyle = "rgba(24,14,34,.85)";
    c.beginPath();
    c.roundRect(p.x - w / 2 - 1, y - 1, w + 2, 5.4, 2.4);
    c.fill();
    c.fillStyle = f > 0.55 ? "#8fe05a" : f > 0.28 ? "#ffc44a" : "#ff6a55";
    c.beginPath();
    c.roundRect(p.x - w / 2, y, w * f, 3.4, 1.6);
    c.fill();
  }
  function drawShot(s) {
    const a = at(s.x, s.y), from = at(s.sx, s.sy), to = at(s.tx, s.ty), total = s.travelled + Math.hypot(to.x - a.x, to.y - a.y) || 1, f = s.travelled / total;
    const fly = s.target?.def.fly ? 26 : 10, high = 44 + (s.path === 0 && s.type === "archer" ? 10 : 0);
    const arc = s.type === "cannon" ? Math.sin(f * Math.PI) * (s.path === 0 ? 90 : 34) : s.type === "archer" ? Math.sin(f * Math.PI) * 10 : 0;
    const y = a.y - (high * (1 - f) + fly * f) - arc, angle = Math.atan2(to.y - fly - (from.y - high), to.x - from.x) - (arc ? Math.cos(f * Math.PI) * 0.5 * Math.sign(to.x - from.x || 1) : 0);
    shadow(a.x, a.y, s.type === "cannon" ? 5 : 3, 0.22);
    c.save();
    c.translate(a.x, y);
    c.rotate(angle);
    const color = COLORS[s.type];
    if (s.type === "archer") {
      for (const [w, col] of [[3.4, "#2a1a18"], [1.6, "#e6c78a"]]) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(-9, 0);
        c.lineTo(7, 0);
        c.stroke();
      }
      c.fillStyle = "#f3f7ff";
      c.beginPath();
      c.moveTo(11, 0);
      c.lineTo(5, -3);
      c.lineTo(5, 3);
      c.fill();
      c.fillStyle = s.path === 0 ? "#7fb0ff" : s.path === 1 ? "#ff8c80" : "#8fe08a";
      c.fillRect(-11, -2.4, 5, 4.8);
    } else {
      const r = s.type === "cannon" ? (s.path === 0 ? 7 : 5) : s.type === "dragon" ? 8 : 6;
      if (s.type !== "cannon") {
        const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 2.4);
        g.addColorStop(0, alpha(color, 0.75));
        g.addColorStop(1, alpha(color, 0));
        c.fillStyle = g;
        c.fillRect(-r * 2.4, -r * 2.4, r * 4.8, r * 4.8);
        const tail = c.createLinearGradient(-r * 4, 0, 0, 0);
        tail.addColorStop(0, alpha(color, 0));
        tail.addColorStop(1, alpha(color, 0.9));
        c.fillStyle = tail;
        c.beginPath();
        c.moveTo(-r * 4, 0);
        c.quadraticCurveTo(-r, -r, 0, -r * 0.7);
        c.lineTo(0, r * 0.7);
        c.quadraticCurveTo(-r, r, -r * 4, 0);
        c.fill();
      }
      if (s.type === "ice") {
        c.fillStyle = "#e9fbff";
        c.strokeStyle = "#2f7da0";
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(10, 0);
        c.lineTo(0, -3.6);
        c.lineTo(-7, 0);
        c.lineTo(0, 3.6);
        c.closePath();
        c.fill();
        c.stroke();
      } else {
        c.fillStyle = s.type === "cannon" ? "#2b2734" : "#fff4dc";
        c.beginPath();
        c.arc(0, 0, r * (s.type === "cannon" ? 1 : 0.55), 0, 7);
        c.fill();
        if (s.type === "cannon") {
          c.fillStyle = "#8d90a5";
          c.beginPath();
          c.arc(-r * 0.3, -r * 0.35, r * 0.3, 0, 7);
          c.fill();
        }
      }
    }
    c.restore();
    if (s.type === "dragon" && !calm && Math.random() < 0.4) sparks.push({ x: a.x, y, vx: 0, vy: -12, r: 2.4, life: 0.35, max: 0.35, color: "#ffa14a", gravity: 0 });
  }
  function drawRange(x, y, r, ok) {
    const p = at(x, y);
    c.fillStyle = ok ? "rgba(255,240,180,.13)" : "rgba(255,90,80,.13)";
    c.strokeStyle = ok ? "rgba(255,240,190,.9)" : "rgba(255,130,110,.9)";
    c.lineWidth = 1.8;
    c.setLineDash([7, 5]);
    c.lineDashOffset = calm ? 0 : -clock * 10;
    c.beginPath();
    c.arc(p.x, p.y, r, 0, 7);
    c.fill();
    c.stroke();
    c.setLineDash([]);
  }
  function drawTile(col, row, fill, stroke) {
    const p = at(col * TILE, row * TILE);
    c.beginPath();
    c.roundRect(p.x + 2, p.y + 2, TILE - 4, TILE - 4, 9);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 2;
      c.stroke();
    }
  }
  function drawMood(T, time) {
    if (calm) return;
    const x0 = -ox / scale, y0 = -oy / scale, w = width / scale, h = height / scale;
    for (let i = 0; i < 26; i++) {
      const a = noise(i, 1), b = noise(i, 2), s = noise(i, 3);
      let x, y, r, o, color;
      if (T.mood === "snow") {
        x = ((a + time * 0.012 * (1 + s)) % 1) * w + Math.sin(time + i) * 8;
        y = ((b + time * (0.03 + s * 0.03)) % 1) * h;
        [r, o, color] = [1.2 + s * 1.8, 0.85, "#ffffff"];
      } else if (T.mood === "embers") {
        x = a * w + Math.sin(time * 0.7 + i) * 14;
        y = h - ((b + time * (0.03 + s * 0.04)) % 1) * h;
        [r, o, color] = [0.9 + s * 1.5, 0.5 + 0.4 * Math.sin(time * 5 + i), T.light];
      } else {
        x = a * w + Math.sin(time * 0.3 + i * 2) * 26;
        y = b * h + Math.cos(time * 0.24 + i) * 20;
        [r, o, color] = [1 + s, Math.max(0, Math.sin(time * 1.1 + i * 1.7)) * (T.mood === "motes" ? 0.5 : 0.95), T.light];
      }
      c.fillStyle = alpha(color, Math.max(0, o));
      c.beginPath();
      c.arc(x0 + x, y0 + y, r, 0, 7);
      c.fill();
    }
  }

  /** view: {type, cell, tower, spell, spot} says what the player is pointing at. */
  function draw(s, view, dt) {
    advance(dt);
    const time = clock, T = THEMES[s.realm.theme];
    drawGround(s.realm);
    bakery.begin(scale * dpr);
    sprites.begin(scale * dpr);
    const jolt = calm ? 0 : shake * 9, k = scale * dpr;
    c.setTransform(k, 0, 0, k, ox * dpr + (Math.random() - 0.5) * jolt * dpr, oy * dpr + (Math.random() - 0.5) * jolt * dpr);

    if (view.type) for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++)
      if (s.realm.tiles[row][col] === null && !s.towers.some((t) => t.col === col && t.row === row)) drawTile(col, row, "rgba(255,250,210,.1)", "rgba(255,250,210,.28)");
    if (view.hovered && view.hovered !== view.tower) drawRange(view.hovered.x, view.hovered.y, statsOf(view.hovered).range * TILE, true);
    if (view.tower) {
      drawRange(view.tower.x, view.tower.y, statsOf(view.tower).range * TILE, true);
      drawTile(view.tower.col, view.tower.row, "rgba(255,226,122,.25)", "#ffe27a");
    } else if (view.cell) {
      const { col, row } = view.cell, ok = !view.blocked;
      if (view.type) drawRange((col + 0.5) * TILE, (row + 0.5) * TILE, TOWERS[view.type].tiers[0].range * TILE, ok);
      drawTile(col, row, ok ? "rgba(255,226,122,.3)" : "rgba(255,90,80,.35)", ok ? "#ffe27a" : "#ff8a78");
    }
    if (view.spell === "meteor" && view.spot) drawRange(view.spot.x, view.spot.y, SPELLS.meteor.radius * TILE, true);

    const things = [], add = (y, draw) => things.push({ y, draw });
    const f = calm ? 0 : Math.floor(time * 0.45 * FRAMES) % FRAMES;
    for (const d of s.realm.decor) {
      const p = at((d.x + 0.5) * TILE, (d.y + 0.5) * TILE), seed = noise(d.x + 3, d.y + 7), sway = (f + Math.floor(seed * 8)) % FRAMES;
      add(d.kind === "flower" ? -99 : p.y + 11, () => {
        if (d.kind !== "flower") shadow(p.x + 3, p.y + 12, d.kind === "reed" || d.kind === "mushroom" ? 9 : 17, 0.3);
        picture(bakery.get(`${s.realm.theme}${d.kind}${d.x},${d.y}`, sway, 0.47, [62, 122, 124, 146], (kit) => SCENERY[d.kind](kit, T, seed), sway / FRAMES), p.x, p.y + 12);
      });
    }
    for (const road of s.realm.roads.filter((r, i, all) => all.findIndex((o) => o.points[0][0] === r.points[0][0]) === i)) {
      const p = at(road.points[0][0], TILE * 0.32);
      add(p.y - 6, () => picture(bakery.get("gate", 0, 0.5, [80, 90, 160, 160], paintGate), p.x, p.y));
    }
    {
      const p = at(s.realm.castle.x, s.realm.castle.y + TILE * 0.62);
      if (wide) p.y = s.realm.castle.x + TILE * 0.55;
      add(p.y - 14, () => picture(bakery.get("castle", f, 0.62, [150, 250, 300, 280], paintCastle, f / FRAMES), p.x, p.y));
    }
    for (const t of s.towers) {
      t.age = (t.age ?? 0) + dt;
      add(at(t.x, t.y).y + 10, () => drawTower(t, time));
    }
    if (view.type && view.cell && !view.blocked) {
      const p = at((view.cell.col + 0.5) * TILE, (view.cell.row + 0.5) * TILE);
      add(p.y + 10, () => {
        c.globalAlpha = 0.75;
        picture(bakery.get(`${view.type}0-0`, 0, UNIT, [78, 196, 156, 226], (kit) => paintTower(kit, view.type, 0, null), 0), p.x, p.y + 10);
        c.globalAlpha = 1;
      });
    }
    for (const e of s.enemies) if (!e.def.fly) add(at(e.x, e.y).y, () => drawEnemy(e, time));
    things.sort((a, b) => a.y - b.y);
    for (const o of things) o.draw();
    for (const e of s.enemies) if (e.def.fly) drawEnemy(e, time);
    for (const r of rings) {
      const q = 1 - r.life / r.max, rad = r.r * (0.35 + 0.65 * Math.sqrt(q));
      c.strokeStyle = alpha(r.color, (1 - q) * 0.9);
      c.lineWidth = 4 * (1 - q) + 0.6;
      c.beginPath();
      c.arc(r.x, r.y, rad, 0, 7);
      if (r.fill) {
        const g = c.createRadialGradient(r.x, r.y, 0, r.x, r.y, rad);
        g.addColorStop(0, alpha(lit(r.color, 0.5), (1 - q) * 0.7));
        g.addColorStop(1, alpha(r.color, (1 - q) * 0.15));
        c.fillStyle = g;
        c.fill();
      }
      c.stroke();
    }
    for (const p of s.shots) drawShot(p);
    for (const m of s.meteors) {
      const p = at(m.x, m.y), h = m.fall * 620, kit = createKit(c, time % 1);
      shadow(p.x, p.y, 40 * (1 - m.fall), 0.4);
      kit.at(p.x + h * 0.4, p.y - h, 0.4, 0.8, () => {
        kit.flame(0, 16, 54, "#ff6a1f", "#ffe98a").part(E(0, 0, 20), "#6b3a34").line("M-10 -6L0 2L-4 12M0 2L12 -4", "#ffb14a", 2.6);
      });
    }
    c.lineJoin = "round";
    for (const b of bolts) {
      let prev = b.from;
      for (const p of b.points) {
        c.beginPath();
        c.moveTo(prev.x, prev.y - prev.up);
        for (let i = 1; i < 6; i++) c.lineTo(prev.x + ((p.x - prev.x) * i) / 6 + (Math.random() - 0.5) * 12, prev.y - prev.up + ((p.y - p.up - prev.y + prev.up) * i) / 6 + (Math.random() - 0.5) * 12);
        c.lineTo(p.x, p.y - p.up);
        c.strokeStyle = `rgba(90,190,255,${b.life * 3})`;
        c.lineWidth = 6;
        c.stroke();
        c.strokeStyle = `rgba(240,252,255,${b.life * 5})`;
        c.lineWidth = 2;
        c.stroke();
        prev = p;
      }
    }
    for (const b of breaths) for (let i = 0; i < 9; i++) {
      const q = (i / 9 + (0.7 - b.life)) % 1, r = 5 + q * 14;
      c.fillStyle = `rgba(255,${140 + i * 8},50,${b.life * 0.7})`;
      c.beginPath();
      c.arc(b.a.x + (b.b.x - b.a.x) * q, b.a.y - 46 + (b.b.y - b.a.y + 26) * q, r, 0, 7);
      c.fill();
    }
    for (const p of sparks) {
      c.globalAlpha = Math.min(1, (p.life / p.max) * 1.4);
      c.fillStyle = p.color;
      c.beginPath();
      c.arc(p.x, p.y, p.r * (0.4 + (0.6 * p.life) / p.max), 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    for (const e of s.enemies) drawBar(e);
    c.textAlign = "center";
    for (const w of words) {
      c.globalAlpha = Math.min(1, w.life * 2);
      c.font = `800 ${w.size}px "Exo 2", system-ui, sans-serif`;
      c.lineWidth = 3;
      c.strokeStyle = "#24142e";
      const y = w.y - 16 - (0.9 - w.life) * 24;
      c.strokeText(w.text, w.x, y);
      c.fillStyle = w.color;
      c.fillText(w.text, w.x, y);
    }
    c.globalAlpha = 1;
    drawMood(T, time);
    if (flash) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      const g = c.createRadialGradient(canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.3, canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.7);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, flash > 0 ? `rgba(230,40,50,${flash})` : `rgba(150,225,255,${-flash})`);
      c.fillStyle = g;
      c.fillRect(0, 0, canvas.width, canvas.height);
    }
  }
  return { resize, draw, react, reset, toCell, toWorld, toScreen, get wide() { return wide; } };
}
