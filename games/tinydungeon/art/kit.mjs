// Vector painting kit. Painters describe shapes in a feet-centred space
// (x right, y up is negative, a person is about 100 units tall) and the kit adds
// consistent light: tinted outlines, a cel shadow, and a warm top-left rim.
const SHADOW = "#150c26",
  LIGHT = "#fff0cd";
export function rgb(hex) {
  const h =
    hex.length === 4 ? "#" + [...hex.slice(1)].map((c) => c + c).join("") : hex;
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
}
export function mix(a, b, t) {
  const x = rgb(a),
    y = rgb(b);
  return (
    "#" +
    x
      .map((v, i) =>
        Math.round(v + (y[i] - v) * t)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
export const dark = (c, t = 0.3) => mix(c, SHADOW, t);
export const lit = (c, t = 0.3) => mix(c, LIGHT, t);
export const alpha = (c, a) => `rgba(${rgb(c).join(",")},${a})`;
const n = (v) => Math.round(v * 100) / 100;

// Path builders. All return absolute M/L/C/Z strings so bounds can be derived.
export function poly(...p) {
  let d = `M${n(p[0])} ${n(p[1])}`;
  for (let i = 2; i < p.length; i += 2) d += `L${n(p[i])} ${n(p[i + 1])}`;
  return d + "Z";
}
export function E(x, y, rx, ry = rx) {
  const a = rx * 0.5523,
    b = ry * 0.5523;
  return `M${n(x - rx)} ${n(y)}C${n(x - rx)} ${n(y - b)} ${n(x - a)} ${n(y - ry)} ${n(x)} ${n(y - ry)}C${n(x + a)} ${n(y - ry)} ${n(x + rx)} ${n(y - b)} ${n(x + rx)} ${n(y)}C${n(x + rx)} ${n(y + b)} ${n(x + a)} ${n(y + ry)} ${n(x)} ${n(y + ry)}C${n(x - a)} ${n(y + ry)} ${n(x - rx)} ${n(y + b)} ${n(x - rx)} ${n(y)}Z`;
}
function spline(p, closed, tension) {
  const count = p.length / 2,
    at = (i) => {
      const j = closed
        ? (i + count) % count
        : Math.max(0, Math.min(count - 1, i));
      return [p[j * 2], p[j * 2 + 1]];
    };
  let d = `M${n(p[0])} ${n(p[1])}`;
  for (let i = 0; i < (closed ? count : count - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)],
      k = tension / 3;
    d += `C${n(b[0] + (c[0] - a[0]) * k)} ${n(b[1] + (c[1] - a[1]) * k)} ${n(c[0] - (e[0] - b[0]) * k)} ${n(c[1] - (e[1] - b[1]) * k)} ${n(c[0])} ${n(c[1])}`;
  }
  return d;
}
/** Smooth closed shape through the given points. */
export const blob = (...p) => spline(p, true, 0.56) + "Z";
/** Smooth open line through the given points. */
export const curve = (...p) => spline(p, false, 0.56);
/** Tapered tube along a smooth centre line. */
export function tube(p, w0, w1 = w0, bulge = 0) {
  const pts = [],
    count = p.length / 2,
    at = (i) => {
      const j = Math.max(0, Math.min(count - 1, i));
      return [p[j * 2], p[j * 2 + 1]];
    };
  for (let i = 0; i < count - 1; i++)
    for (let s = 0; s < 6; s++) {
      const t = s / 6,
        [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      pts.push(
        [0, 1].map(
          (k) =>
            0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
        ),
      );
    }
  pts.push(at(count - 1));
  const left = [],
    right = [];
  pts.forEach((q, i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)],
      len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      t = i / (pts.length - 1),
      w = (w0 + (w1 - w0) * t + bulge * Math.sin(t * Math.PI)) / 2,
      nx = (-(b[1] - a[1]) / len) * w,
      ny = ((b[0] - a[0]) / len) * w;
    left.push([q[0] + nx, q[1] + ny]);
    right.unshift([q[0] - nx, q[1] - ny]);
    if (i === pts.length - 1 && w1 > 2)
      left.push([
        q[0] + ((b[0] - a[0]) / len) * w * 0.9,
        q[1] + ((b[1] - a[1]) / len) * w * 0.9,
      ]);
  });
  return blob(...left.flat(), ...right.flat());
}
function bounds(d) {
  const v = d.match(/-?[\d.]+/g).map(Number);
  let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
  for (let i = 0; i < v.length; i += 2) {
    x0 = Math.min(x0, v[i]);
    x1 = Math.max(x1, v[i]);
    y0 = Math.min(y0, v[i + 1]);
    y1 = Math.max(y1, v[i + 1]);
  }
  return [x0, y0, x1, y1];
}

/** t is a 0..1 loop position; a is 1 while winding up an attack. */
export function createKit(g, t = 0, a = 0) {
  const base = g.getTransform().inverse();
  const wave = (offset = 0, speed = 1) =>
    Math.sin((t * speed + offset) * Math.PI * 2);
  // Light always comes from the top left of the picture, even in rotated parts.
  function toLocal(x, y) {
    const m = base.multiply(g.getTransform()),
      det = m.a * m.d - m.b * m.c || 1;
    return [(m.d * x - m.c * y) / det, (-m.b * x + m.a * y) / det];
  }
  const k = {
    g,
    t,
    a,
    wave,
    part(d, color, o = {}) {
      const path = new Path2D(d),
        [x0, y0, x1, y1] = bounds(d),
        size = Math.min(x1 - x0, y1 - y0),
        {
          line = 2.2,
          shade = 0.42,
          light = 0.4,
          depth = Math.min(9, size * 0.24),
          rim = Math.min(3, size * 0.1),
          opacity = 1,
          to,
        } = o;
      g.save();
      g.globalAlpha *= opacity;
      const [lx, ly] = toLocal(-0.5, -0.86),
        cx = (x0 + x1) / 2,
        cy = (y0 + y1) / 2,
        h = Math.hypot(x1 - x0, y1 - y0) / 2.4,
        grad = g.createLinearGradient(
          cx + lx * h,
          cy + ly * h,
          cx - lx * h,
          cy - ly * h,
        );
      grad.addColorStop(0, lit(color, 0.16));
      grad.addColorStop(0.45, color);
      grad.addColorStop(1, to || dark(color, 0.3));
      if (line) {
        g.lineJoin = "round";
        g.lineWidth = line * 2;
        g.strokeStyle = dark(color, 0.8);
        g.stroke(path);
      }
      g.fillStyle = grad;
      g.fill(path);
      g.save();
      g.clip(path);
      const crescent = (dx, dy, fill) => {
        const [x, y] = toLocal(dx, dy),
          inv = new Path2D();
        inv.rect(x0 - 60, y0 - 60, x1 - x0 + 120, y1 - y0 + 120);
        inv.addPath(path, new DOMMatrix([1, 0, 0, 1, x, y]));
        g.fillStyle = fill;
        g.fill(inv, "evenodd");
      };
      if (shade)
        crescent(-depth * 0.75, -depth, alpha(dark(color, 0.72), shade));
      if (light) crescent(rim * 0.7, rim, alpha(lit(color, 0.75), light));
      if (o.inside) o.inside();
      g.restore();
      g.restore();
      return k;
    },
    limb(p, w0, w1, color, o = {}) {
      return k.part(tube(p, w0, w1, o.bulge || 0), color, o);
    },
    fill(d, color, opacity = 1) {
      g.save();
      g.globalAlpha *= opacity;
      g.fillStyle = color;
      g.fill(new Path2D(d));
      g.restore();
      return k;
    },
    line(d, color, w = 2, opacity = 1) {
      g.save();
      g.globalAlpha *= opacity;
      g.lineCap = g.lineJoin = "round";
      g.lineWidth = w;
      g.strokeStyle = color;
      g.stroke(new Path2D(d));
      g.restore();
      return k;
    },
    glow(x, y, r, color, opacity = 0.6) {
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, alpha(color, opacity));
      grad.addColorStop(0.4, alpha(color, opacity * 0.4));
      grad.addColorStop(1, alpha(color, 0));
      g.save();
      g.globalCompositeOperation = "lighter";
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
      g.restore();
      return k;
    },
    /** Burning eye: slanted almond with a hot core. */
    ember(x, y, r, color, slant = 0.35) {
      k.at(x, y, slant, 1, () => {
        k.fill(E(0, 0, r * 1.5, r * 1.05), "#140a18");
        k.fill(E(0, 0, r * 1.15, r * 0.72), color);
        k.fill(E(r * 0.1, 0, r * 0.55, r * 0.4), "#fffbe2");
      });
      return k.glow(x, y, r * (3 + a * 2), color, 0.55);
    },
    /** Living eye with sclera, iris, pupil and catchlight. */
    eye(x, y, r, iris, o = {}) {
      k.fill(E(x, y, r * 1.16, r * 1.16), "#1b1020");
      k.fill(E(x, y, r, r), o.white || "#fbf3dc");
      k.fill(E(x + r * 0.22, y + r * 0.08, r * 0.62, r * 0.68), iris);
      k.fill(
        E(
          x + r * 0.28,
          y + r * 0.1,
          r * (o.slit ? 0.14 : 0.32),
          r * (o.slit ? 0.56 : 0.36),
        ),
        "#140b16",
      );
      k.fill(E(x - r * 0.12, y - r * 0.28, r * 0.22), "#ffffff");
      if (o.lid)
        k.part(
          `M${x - r * 1.4} ${y - r * 1.5}L${x + r * 1.5} ${y - r * 1.4}L${x + r * 1.35} ${y - r * (0.1 - (o.tilt || 0))}L${x - r * 1.35} ${y - r * (0.5 + (o.tilt || 0))}Z`,
          o.lid,
          { line: 0, light: 0 },
        );
      return k;
    },
    at(x, y, rot, scale, fn) {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      if (Array.isArray(scale)) g.scale(...scale);
      else g.scale(scale, scale);
      fn();
      g.restore();
      return k;
    },
    /** Row of pointed teeth along a straight edge. */
    teeth(x0, y0, x1, y1, count, len, color = "#f6ead0") {
      for (let i = 0; i < count; i++) {
        const u = i / count,
          v = (i + 1) / count,
          ax = x0 + (x1 - x0) * u,
          ay = y0 + (y1 - y0) * u,
          bx = x0 + (x1 - x0) * v,
          by = y0 + (y1 - y0) * v;
        k.fill(
          poly(
            ax,
            ay,
            bx,
            by,
            (ax + bx) / 2,
            (ay + by) / 2 + len * (i % 2 ? 0.7 : 1),
          ),
          color,
        );
      }
      return k;
    },
    flame(x, y, s, color = "#ff8a2b", core = "#ffe98a", phase = 0) {
      const w = wave(phase) * s * 0.14,
        v = wave(phase + 0.4, 2) * s * 0.08;
      k.glow(x, y - s * 0.5, s * 1.7, color, 0.5);
      k.fill(
        blob(
          x,
          y,
          x - s * 0.42,
          y - s * 0.3,
          x - s * 0.26 + v,
          y - s * 0.72,
          x + w,
          y - s * 1.45,
          x + s * 0.24,
          y - s * 0.75 + v,
          x + s * 0.42,
          y - s * 0.3,
        ),
        color,
      );
      k.fill(
        blob(
          x,
          y - s * 0.04,
          x - s * 0.22,
          y - s * 0.26,
          x + w * 0.6,
          y - s * 0.86,
          x + s * 0.22,
          y - s * 0.26,
        ),
        core,
      );
      return k;
    },
  };
  return k;
}
