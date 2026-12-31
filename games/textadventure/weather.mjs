// Light drifting over the pictures: embers, fireflies, snow, mist and dust.
const KINDS = {
  ember: { n: 34, c: ["#ffb060", "#ff7a30"], r: [0.6, 1.7], vx: [-6, 10], vy: [-26, -9], glow: 5 },
  firefly: { n: 22, c: ["#dcffa0", "#a8ffd0"], r: [0.9, 1.8], vx: [-7, 7], vy: [-5, 5], glow: 9, blink: 1 },
  snow: { n: 60, c: ["#ffffff", "#dce8f8"], r: [0.6, 1.9], vx: [-34, -10], vy: [14, 38], glow: 0 },
  dust: { n: 30, c: ["#ffe6b8"], r: [0.4, 1.1], vx: [-4, 4], vy: [-3, 3], glow: 3, blink: 1, soft: 0.5 },
  spark: { n: 26, c: ["#b9a0ff", "#8fd0ff"], r: [0.6, 1.5], vx: [-4, 4], vy: [-14, -3], glow: 7, blink: 1 },
  mist: { n: 7, c: ["#cfe4da"], r: [90, 190], vx: [5, 13], vy: [0, 0], mist: 1 },
  haze: { n: 7, c: ["#c4b4e0"], r: [90, 190], vx: [4, 11], vy: [0, 0], mist: 1 },
};
const ROOMS = {
  ruined_village: ["ember"], elders_hut: ["dust"], whispering_woods: ["firefly", "dust"], ancient_shrine: ["firefly", "mist"],
  kings_road: ["dust"], crossroads_inn: ["dust"], dwarven_gate: ["snow"], abandoned_mine: ["dust"], crystal_cavern: ["spark"],
  dragons_pass: ["snow"], dragons_lair: ["ember"], marsh_path: ["mist", "firefly"], witchs_cabin: ["dust", "spark"], sunken_temple: ["mist", "dust"],
  shadow_vale: ["haze"], citadel_gate: ["haze", "spark"], great_hall: ["dust"], throne_room: ["spark"], cover: ["ember"],
};
const between = ([a, b]) => a + Math.random() * (b - a);
export function createWeather(canvas) {
  const c = canvas.getContext("2d");
  let bits = [], frame = 0, last = 0, w = 0, h = 0;
  function size() {
    const box = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    w = box.width; h = box.height;
    canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
    c.setTransform(d, 0, 0, d, 0, 0);
  }
  function draw(t) {
    frame = requestAnimationFrame(draw);
    if (t - last < 32) return;
    const dt = Math.min(0.1, (t - last) / 1000); last = t;
    c.clearRect(0, 0, w, h);
    for (const b of bits) {
      const k = b.kind;
      b.x += (b.vx + (k.mist ? 0 : Math.sin(t / 900 + b.p) * 5)) * dt; b.y += b.vy * dt;
      const m = k.mist ? b.r : 6;
      if (b.x < -m) b.x = w + m; if (b.x > w + m) b.x = -m;
      if (b.y < -m) b.y = h + m; if (b.y > h + m) b.y = -m;
      if (k.mist) {
        const g = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        g.addColorStop(0, b.c + "1c"); g.addColorStop(1, b.c + "00"); c.fillStyle = g;
        c.save(); c.translate(0, b.y * 0.62); c.scale(1, 0.38); c.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); c.restore();
        continue;
      }
      c.globalAlpha = (k.blink ? 0.25 + 0.75 * Math.max(0, Math.sin(t / 1100 + b.p)) : 0.85) * (k.soft || 1);
      c.fillStyle = b.c;
      if (k.glow) { const a = c.globalAlpha; c.globalAlpha = a * 0.16; c.beginPath(); c.arc(b.x, b.y, b.r * k.glow * 0.6, 0, 7); c.fill(); c.globalAlpha = a; }
      c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }
  return {
    show(room) {
      size();
      bits = (ROOMS[room] || []).flatMap((id) => {
        const kind = KINDS[id];
        return Array.from({ length: Math.round(kind.n * (kind.mist ? 1 : Math.min(1.4, 0.5 + w / 1100))) }, (_, i) => ({
          kind, x: Math.random() * w, y: kind.mist ? h * (0.45 + 0.5 * Math.random()) : Math.random() * h,
          vx: between(kind.vx), vy: between(kind.vy), r: between(kind.r), c: kind.c[i % kind.c.length], p: Math.random() * 7,
        }));
      });
    },
    run(on) {
      cancelAnimationFrame(frame); frame = 0;
      if (on) { last = performance.now(); frame = requestAnimationFrame(draw); } else c.clearRect(0, 0, w, h);
    },
  };
}
