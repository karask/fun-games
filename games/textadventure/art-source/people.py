"""Carved-figurine style characters. Head space: 1 unit = half a head; face looks along -Y."""
from kit import *

def gs(v, w): return math.exp(-(v / w) ** 2)
def ss(a, b, x):
    t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)

EXPR = {  # brow inner lift, brow outer lift, mouth curve, upper lid, lower lid, mouth open
    'calm': (0, 0, .12, .34, .30, 0), 'kind': (.05, -.03, .55, .24, .16, 0), 'wary': (-.10, .05, -.25, .16, .20, 0),
    'cold': (-.15, .07, -.35, .10, .18, 0), 'afraid': (.13, -.05, -.45, .58, .42, .035), 'pain': (.12, -.07, -.6, .04, .02, .05), 'sad': (.11, -.05, -.4, .14, .26, 0),
}

def skin(a, b, red='#b0604a'):
    m = mat(a, b, scale=2.4, rough=.52, bump=.22, sss=.12, detail=12, bdist=.02)
    return m

def head(sk, age=.6, expr='calm', nose=1., wide=1., jaw=1., iris='#6f8fa3', gaze=(0, 0), brow='#d8d2c2', browsize=1.):
    bi, bo, mc, up, lo, mo = EXPR[expr]
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7, radius=1)
    o = bpy.context.object
    for v in o.data.vertices:
        d = v.co.copy(); x, y, z = d.x * .8 * wide, d.y * .95, d.z * 1.12
        if z < -.1:
            k = min(1, (-.1 - z) / 1.0); x *= 1 - (.36 / jaw) * k ** 1.3; y *= 1 - .12 * k
        if z > .5: y *= 1.02
        f = ss(.05, .45, -d.y); ax = abs(x); dy = 0
        dy += .075 * gs(z - .25 - (bi * .5 if ax < .3 else bo * .5), .09) * gs(ax - .3, .24)
        dy -= .17 * gs(z - .07, .13) * gs(ax - .33, .17)
        dy += .085 * gs(z + .17, .13) * gs(ax - .47, .15)
        t = max(0, min(1, (.2 - z) / .46))
        if z > -.36:
            amp = (.05 + .31 * t ** 1.25) * nose * (1 - ss(-.24, -.35, z) if z < -.24 else 1)
            dy += amp * gs(x, .075 + .06 * t) * ss(.38, .16, z)
        dy += .085 * nose * gs(ax - .125, .055) * gs(z + .235, .06)
        dy -= .05 * gs(ax - .07, .03) * gs(z + .315, .025)
        mz = -.49 + mc * (ax ** 2) * .8; win = ss(.36, .22, ax)
        dy += .05 * gs(z + .5, .16) * gs(x, .33)
        dy += .045 * win * gs(z - mz - .05 - mo, .032) + .055 * win * gs(z - mz + .06 + mo, .04)
        dy -= (.075 + mo * 2) * win * gs(z - mz, .015 + mo * .8)
        dy -= .02 * gs(z - mz + .14, .035) * gs(x, .16)
        dy += .11 * gs(z + .84, .14) * gs(x, .2)
        # folds of age
        tt = max(0, min(1, (-.2 - z) / .32)); fx = .19 + .17 * tt
        if -.56 < z < -.17: dy -= .034 * age * gs(ax - fx, .022) * math.sin(math.pi * max(.05, min(1, (-.17 - z) / .39)))
        dy -= .022 * age * gs(ax - .33, .15) * gs(z + .1 + .35 * (ax - .33) ** 2, .018)
        if .34 < z < .82: dy += .010 * age * math.sin(z * 62 + 1.6 * math.cos(x * 5)) * ss(.55, .2, ax) * ss(.34, .42, z) * ss(.82, .7, z)
        if z > .1 and z < .4: dy -= .02 * age * gs(ax - .05, .016) * gs(z - .25, .07) * (1.6 if bi < 0 else .8)
        if ax > .5 and abs(z - .08) < .2: dy -= .012 * age * abs(math.sin(z * 30 + ax * 9)) * ss(.5, .6, ax)
        dy -= .09 * age * gs(ax - .5, .13) * gs(z + .45, .16)
        y -= dy * f
        y -= .006 * noise.fractal((x * 5, y * 5, z * 5), .8, 2.2, 5) * f
        if f < .3: # temples and neck side
            x *= 1 - .03 * gs(z - .2, .2)
        v.co = (x, y, z)
    _finish_head(o, sk)
    parts = [o]
    white = mat('#b9b1a2', '#d6cfc2', scale=2, rough=.18, bump=0, coat=.8)
    for s in (-1, 1):
        ex, ey, ez = s * .325 * wide, -.615, .075
        eye = ball(.165, (ex, ey, ez), white, sub=5); parts.append(eye)
        g = Vector((gaze[0] * .5, -1, gaze[1] * .5)).normalized()
        q = g.to_track_quat('-Y', 'Z')
        ir = mat(iris, '#1c1e1c' if iris[1] < '5' else iris, scale=14, rough=.12, bump=0, coat=1, emit=iris, power=.12)
        for rad, off, mt in ((.078, .1475, ir), (.036, .1615, mat('#020202', rough=.05, bump=0, coat=1))):
            i = ball(rad, Vector((ex, ey, ez)) + g * off, mt, (1, .32, 1), 4); i.rotation_mode = 'QUATERNION'; i.rotation_quaternion = q; parts.append(i)
        hl = ball(.013, Vector((ex, ey, ez)) + g * .178 + Vector((-.028, 0, .034)), glow('#ffffff', 3), sub=2); parts.append(hl)
        for upper in (True, False):
            lid = ball(.18, (ex, ey, ez), sk, sub=5)
            tilt = (bi - bo) * -1.1 if upper else 0
            dead = []
            for p in lid.data.polygons:
                c = p.center; el = math.atan2(c.z, -c.y) if c.y < 0 or True else 0
                e = (up + tilt * (c.x * s / .18) - .45 * (c.x / .18) ** 2) if upper else (-lo + .35 * (c.x / .18) ** 2)
                if (upper and el < e) or (not upper and el > e) or c.y > .06: dead.append(p.index)
            import bmesh
            b = bmesh.new(); b.from_mesh(lid.data); b.faces.ensure_lookup_table()
            bmesh.ops.delete(b, geom=[b.faces[i] for i in dead], context='FACES'); b.to_mesh(lid.data); b.free()
            sm = lid.modifiers.new('s', 'SOLIDIFY'); sm.thickness = .022
            parts.append(lid)
        # brow tufts
        if browsize:
            roots = []
            for k in range(int(170 * browsize)):
                t = R.random(); bx = s * (.1 + .46 * t) * wide
                bz = .285 + (bi * (1 - t) + bo * t) * .95 + .055 * math.sin(math.pi * t) - .03 * t + R.uniform(-.035, .035) * browsize
                by = -math.sqrt(max(.05, 1 - (bx / .82) ** 2 - (bz / 1.13) ** 2)) * .95 - .045
                roots.append(((bx, by, bz), Vector((s * (.35 + t), -.45, .55 - 1.1 * t))))
            parts.append(strands(roots, brow, .13 * browsize, .0075, grav=-.1, seg=5, wild=.2))
    return parts

def _finish_head(o, m):
    o.data.materials.clear(); o.data.materials.append(m)
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))

def hairmat(c, rough=.45):
    m = mat(c, c, scale=3, rough=rough, bump=0)
    key = ('hair', c)
    import kit
    if key not in kit._mats:
        m = bpy.data.materials.new('hair'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links
        p = N['Principled BSDF']; g = N.new('ShaderNodeNewGeometry'); h = N.new('ShaderNodeHueSaturation'); r = N.new('ShaderNodeMapRange')
        r.inputs['To Min'].default_value = .45; r.inputs['To Max'].default_value = 1.35
        h.inputs['Color'].default_value = col(c); L.new(g.outputs['Random Per Island'], r.inputs[0]); L.new(r.outputs[0], h.inputs['Value']); L.new(h.outputs[0], p.inputs['Base Color'])
        p.inputs['Roughness'].default_value = rough; p.inputs['Sheen Weight'].default_value = .2
        kit._mats[key] = m
    return kit._mats[key]

def strands(roots, c, length, rad, grav=.5, seg=9, wild=.15, curl=0., avoid=None, clump=.0):
    """roots: (point, direction). Tapered strands that fall under gravity and slide over `avoid`."""
    v, f = [], []
    for p, d in roots:
        p = Vector(p); d = Vector(d).normalized(); L_ = length * R.uniform(.65, 1.15); st = L_ / seg
        ph = R.uniform(0, TAU); cx, cz = p.x, p.z
        cl = Vector((noise.noise((cx * 4, cz * 4, 1)), noise.noise((cx * 4, cz * 4, 9)), 0)) * clump
        pts = [p.copy()]
        for k in range(seg):
            d = (d + Vector((0, 0, -grav * .35)) + cl * .3 + Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, .6))) * wild * .22 + Vector((math.cos(ph + k * 1.1), math.sin(ph + k * 1.1), 0)) * curl).normalized()
            p = p + d * st
            if avoid: p = avoid(p)
            pts.append(p.copy())
        b = len(v); r0 = rad * R.uniform(.7, 1.3)
        for k, q in enumerate(pts):
            t = (pts[min(k + 1, seg)] - pts[max(k - 1, 0)]).normalized(); a = t.orthogonal().normalized(); bb = t.cross(a)
            r = r0 * (1 - (k / seg) ** 2.2 * .92)
            for i in range(4): v.append(q + (a * math.cos(i * TAU / 4) + bb * math.sin(i * TAU / 4)) * r)
        for k in range(seg):
            for i in range(4): f.append((b + k * 4 + i, b + k * 4 + (i + 1) % 4, b + k * 4 + 4 + (i + 1) % 4, b + k * 4 + 4 + i))
    return mesh(v, f, hairmat(c), True, 'hair')

def skull(wide=1., pad=.02):
    def av(p):
        q = Vector((p.x / (.8 * wide + pad), p.y / (.95 + pad), p.z / (1.12 + pad)))
        l = q.length
        return p / l if l < 1 and p.z > -1. else p
    return av

def scalp(n, line=.55, wide=1., back=1., side=.0):
    out = []
    while len(out) < n:
        d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized()
        front = -d.y
        lim = line if front > .35 else (line * max(0, (front + .3) / .65) - .55 * (1 - max(0, (front + .3) / .65)))
        if abs(d.x) < .3 and front > .2: lim += .06
        if d.z < lim - side: continue
        p = Vector((d.x * .8 * wide, d.y * .95, d.z * 1.12))
        n_ = Vector((d.x / .8, d.y / .95, d.z / 1.12)).normalized()
        w = Vector((.9 * (1 if d.x > 0 else -1) * min(1, abs(d.x) * 3 + .25), .55, -.75)); w -= n_ * w.dot(n_)
        out.append((p, w.normalized() + n_ * .22))
    return out

def beard_roots(n, low=.9, wide=1., mous=True):
    out = []
    while len(out) < n:
        a = R.uniform(-1.35, 1.35); z = R.uniform(-1.02, -.18)
        x = math.sin(a) * .8 * wide * math.sqrt(max(0, 1 - (z / 1.12) ** 2)); k = min(1, max(0, (-.1 - z))) 
        x *= 1 - .3 * k ** 1.3
        ax = abs(x)
        if z > -.62 and ax < .2 + (.05 if z < -.5 else 0): continue
        if z > -.28 and ax < .56: continue
        if z > -.5 and ax < .33: continue
        y = -.95 * math.sqrt(max(0, 1 - (x / .8) ** 2 - (z / 1.12) ** 2)) * (1 - .12 * k)
        out.append(((x, y, z), Vector((x * .8, y * .9, -.6))))
    if mous:
        for _ in range(n // 5):
            t = R.uniform(.02, 1); s = R.choice((-1, 1)); x = s * t * .3
            out.append(((x, -1.0 + .12 * t, -.375 - .05 * t + R.uniform(-.02, .02)), Vector((s * (.5 + t), -.5, -.35))))
    return out

def robe_bust(m, trim=None, wid=1.55, z=-1.1, folds=11):
    a = lathe([(1.9, -3.2), (1.75, -2.4), (1.6, -1.95), (1.25, -1.62), (.8, -1.42), (.56, -1.28), (.5, -1.12)], m, seg=140, folds=folds, fold=.07, scale=(1.12, .66, 1)); a.location.z = .05
    sh = [ball(.62, (s * 1.28, .05, -1.98), m, (1, .85, .8), 4, bumpy=.05) for s in (-1, 1)]
    neck = None
    return [a] + sh

def aldric(expr='kind', gaze=(0, 0)):
    sk = skin('#a8745a', '#d9ad8c')
    p = head(sk, 1, expr, 1.1, .95, 1., '#7d97a6', gaze, '#d9d3c4', 1.35)
    av = skull(.95, .03)
    p.append(strands(scalp(1500, .74, .95), '#d8d2c4', 1.75, .011, .8, 13, .09, avoid=av, clump=.5))
    p.append(strands(beard_roots(1900, wide=.95), '#e2dccd', 1.35, .0105, .42, 12, .13, clump=.55))
    for s in (-1, 1): p.append(ear(s, sk, .95))
    c = cloth('#3b3d49', '#5b5c69'); p += robe_bust(c, folds=13)
    p.append(lathe([(.78, -1.52), (.86, -1.3), (.74, -1.0), (.7, -.95), (.62, -1.05), (.55, -1.4)], cloth('#2b2d38', '#474857'), seg=60, folds=7, fold=.05, scale=(1.05, .95, 1)))
    # scholar's chain with a star clasp
    ch = [Vector((math.sin(a) * .95, -.72 - .42 * math.cos(a) , -1.42 - .75 * math.cos(a) ** 2)) for a in [(-1.25 + 2.5 * i / 26) for i in range(27)]]
    for q in ch: p.append(ball(.045, q, gold(), (1, .6, 1), 2))
    return p

def ear(s, sk, wide=1.):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1); o = bpy.context.object
    for v in o.data.vertices:
        x, y, z = v.co; r = math.hypot(y, z)
        x = x * .3 - (.22 * gs(r, .55) if x > 0 else 0); v.co = (x * .22, y * .15 * (1 + .25 * z), z * .24)
    _finish_head(o, sk); o.location = (s * .77 * wide, .06, -.02); o.rotation_euler = (.15, 0, s * -.45 + (math.pi if s < 0 else 0))
    return o

def yarrow(expr='wary', gaze=(0, 0)):
    sk = skin('#8f6248', '#c39472')
    p = head(sk, .8, expr, 1.0, .93, .82, '#7a9a58', gaze, '#8d9189', .75)
    sk_ = skull(.93, .03)
    def av(q):  # parted: hair falls beside the face, not over it
        q = sk_(q)
        if q.y < -.1 and q.z < .8:
            m = .70 * min(1, (.8 - q.z) / .45)
            if abs(q.x) < m: q = Vector((math.copysign(m, q.x), q.y, q.z))
        return q
    p.append(strands(scalp(2100, .6, .93), '#a9ada2', 2.35, .012, 1.5, 17, .07, .02, avoid=av, clump=.28))
    for s in (-1, 1):  # beaded braids in front of the shoulders
        base = curve_pts([(s * .72, -.3, -.2), (s * .86, -.55, -.9), (s * .78, -.95, -1.7), (s * .7, -1.02, -2.4)], 40)
        for k in range(3):
            pts = [q + Vector((math.cos(i * .62 + k * TAU / 3), math.sin(i * .62 * 2 + k * TAU / 3) * .6, 0)) * .055 for i, q in enumerate(base)]
            p.append(tube(pts, .062, hairmat('#8f948a'), 8))
        for i, c in ((14, '#b4562e'), (17, '#4e8a86'), (34, '#c79a3c')): p.append(ball(.105, base[i], mat(c, rough=.3, bump=.1, coat=.5), (1, 1, .7), 3))
    c = cloth('#2c3b30', '#4d5f48'); p += robe_bust(c, folds=9)
    shawl = cloth('#5b2f22', '#8a4c32')
    p.append(lathe([(1.68, -2.2), (1.45, -1.72), (.98, -1.42), (.72, -1.18), (.66, -1.08), (.6, -1.16)], shawl, seg=130, folds=17, fold=.05, scale=(1.14, .78, 1)))
    # hood worn back
    v, f = [], []; n, k = 34, 10
    for j in range(k + 1):
        t = j / k
        for i in range(n + 1):
            a = -2.15 + 4.3 * i / n; rx = 1.0 + .13 * math.sin(t * math.pi) - .1 * t; rz = 1.3 + .1 * math.sin(t * math.pi) - .15 * t
            v.append((math.sin(a) * rx, -.18 + 1.05 * t + .04 * math.sin(i * 1.7), math.cos(a) * rz * (1 - .15 * t) + .02))
    for j in range(k):
        for i in range(n): f.append((j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i))
    h = mesh(v, f, c, True); q = h.modifiers.new('s', 'SOLIDIFY'); q.thickness = .07; p.append(h)
    p.append(ball(.13, (0, -1.02, -1.5), mat('#c98a2c', '#e8b95a', rough=.15, bump=0, coat=1), (1, .5, 1.2), 4))
    return p

def knight(expr='pain', gaze=(0, 0), blood=True):
    sk = skin('#97644c', '#cf9f80')
    p = head(sk, .35, expr, .95, 1., 1.12, '#5d7f92', gaze, '#4a3222', .8)
    av = skull(1, .02)
    p.append(strands(scalp(1900, .56), '#4d3423', .75, .013, .6, 9, .16, .04, avoid=av, clump=.9))
    p.append(strands(beard_roots(1500), '#4a3020', .22, .009, .3, 5, .3, clump=.4))
    for s in (-1, 1): p.append(ear(s, sk))
    if blood:
        p.append(tube(curve_pts([(.3, -.93, .62), (.36, -.92, .42), (.52, -.8, .2), (.6, -.7, -.1), (.58, -.68, -.4)], 14), [.012, .03, .024, .028, .02, .026, .02, .018, .02, .016, .02, .014, .012, .01, .008], mat('#3d0806', '#64100c', rough=.25, bump=.1, coat=.6), 8))
    mail = iron('#33383d', '#7c8489'); st = mat('#4a5157', '#a4adb2', scale=4, rough=.3, bump=.18, metal=1, crack=0)
    p.append(lathe([(1.05, -1.75), (.85, -1.45), (.68, -1.2), (.6, -1.0), (.55, -1.02)], mail, seg=60, folds=30, fold=.012, scale=(1.05, .95, 1)))
    p.append(lathe([(1.35, -3.3), (1.42, -2.6), (1.36, -2.1), (1.1, -1.72), (.82, -1.55), (.86, -1.48), (.7, -1.5)], st, seg=80, scale=(1.05, .72, 1)))
    for s in (-1, 1):
        for i in range(4): p.append(ball(.66 - i * .03, (s * (1.32 + i * .1), .03, -1.88 - i * .2), st, (1, .92, .55), 4, rot=(0, s * (.3 + i * .13), 0)))
        for i in range(3): p.append(ball(.035, (s * (1.0 + .12 * i), -.68 + .05 * i, -1.95 - .06 * i), gold(), sub=2))
    # royal crest: crown over crossed swords
    cr = []
    for s in (-1, 1): cr.append(box((.055, .04, .62), (0, -1.06, -2.38), gold(), (0, s * .75, 0), .01))
    cr.append(box((.34, .06, .07), (0, -1.05, -2.02), gold(), bevel=.01))
    for i in (-1, 0, 1): cr.append(cyl(.05, .17, (i * .13, -1.05, -1.92 + (.03 if i == 0 else 0)), gold(), .005, 8))
    p += cr
    cape = cloth('#3f1416', '#6b2324')
    p.append(lathe([(1.75, -3.2), (1.6, -2.3), (1.25, -1.75), (.9, -1.4)], cape, (0, .45, 0), 90, folds=11, fold=.09, scale=(1.1, .55, 1)))
    return p

def innkeeper(expr='wary', gaze=(0, 0)):
    sk = skin('#a3664b', '#dba281')
    p = head(sk, .55, expr, 1.15, 1.12, 1.35, '#6b4a2c', gaze, '#5a3318', 1.1)
    av = skull(1.12, .02)
    p.append(strands(scalp(1000, .86, 1.12), '#6a3b1c', .5, .012, .5, 7, .25, .03, avoid=av, clump=.6))
    r = [q for q in beard_roots(3600, wide=1.12) if abs(q[0][0]) > .52 or -.46 < q[0][2]]
    p.append(strands(r, '#7a441f', .42, .012, .35, 8, .25, .04, clump=.7))
    for s in (-1, 1): p.append(ear(s, sk, 1.12))
    p.append(ball(.6, (0, -.02, -.98), sk, (1.15, .95, .55), 4))
    p += robe_bust(cloth('#8d8068', '#b8ab8c'), folds=8)
    ve = cloth('#3a2015', '#5e3521')
    p.append(lathe([(2.0, -3.2), (1.86, -2.4), (1.66, -1.95), (1.18, -1.6), (.98, -1.52)], ve, (0, 0, .07), 90, folds=5, fold=.02, scale=(1.0, .78, 1)))
    for i in range(3): p.append(ball(.06, (0, -1.02 - .16 * i, -1.85 - .28 * i), gold(), (1, .5, 1), 3))
    v = lathe([(.56, -1.62), (.6, -1.45), (.5, -1.3)], cloth('#8d8068', '#c3b797'), seg=40, folds=6, fold=.05); p.append(v)
    return p

def mira(expr='wary', gaze=(0, 0)):
    """Baker of the burned village: auburn hair under a scarf, soot on her face."""
    sk = skin('#8d6250', '#dcae94')
    p = head(sk, .05, expr, .62, .95, 1.0, '#5f7a4a', gaze, '#4a2415', .55)
    base = skull(.95, .03)
    def av(q):
        q = base(q)
        if q.y < -.1 and q.z < .72:
            m_ = .68 * min(1, (.72 - q.z) / .4)
            if abs(q.x) < m_: q = Vector((math.copysign(m_, q.x), q.y, q.z))
        return q
    p.append(strands(scalp(2100, .62, .95), '#6b2f18', 1.75, .012, 1.4, 15, .10, .05, avoid=av, clump=.4))
    sc = cloth('#7c3a24', '#b3603a')
    v, f = [], []; n, k = 40, 14
    for j in range(k + 1):
        a = .30 + (math.pi * .60) * j / k    # from above the brow over the crown to the nape
        for i in range(n + 1):
            b = -math.pi / 2 + math.pi * i / n; r = 1.045 + .012 * math.sin(i * .9 + j * .7)
            x = math.sin(b) * .84 * r; q = math.cos(b)
            v.append((x, (-math.cos(a) * q * .95 + .12) * r, (math.sin(a) * q * 1.12 + .10) * r))
    for j in range(k):
        for i in range(n): f.append((j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i))
    h = mesh(v, f, sc, True); q = h.modifiers.new('s', 'SOLIDIFY'); q.thickness = .035; p.append(h)
    p += robe_bust(cloth('#5a5348', '#94897a'), folds=8)
    p.append(lathe([(2.02, -2.75), (1.98, -2.3), (1.72, -1.78), (1.12, -1.42), (.74, -1.2), (.64, -1.12), (.58, -1.2)], cloth('#3c4a52', '#6d7f88'), seg=130, folds=14, fold=.035, scale=(1.1, .82, 1)))
    soot = mat('#2a1c16', '#4a342a', scale=9, rough=1, bump=.2)
    for x, y, z, r in ((.46, -.72, -.14, .055), (-.3, -.80, .52, .05), (.2, -.80, -.66, .04)): p.append(ball(r, (x, y, z), soot, (1.4, .25, .6), 3))
    return p

def trapped(loc, rot=0.):
    """Mira pinned on her side under fallen roof beams, one arm reaching out."""
    with group() as g:
        with group() as b: standing(mira, 'afraid', (0, 0, 0), 0, ('#5a5348', '#94897a'), arms=((.36, -.34, 1.52), (-.30, -.38, 1.12)), hem=.34)
        bpy.context.view_layer.update()
        M = Matrix.Translation((0, 0, .27)) @ Matrix.Rotation(.18, 4, 'Z') @ Matrix.Rotation(math.radians(66), 4, 'Y')
        for o in b.objs: o.matrix_world = M @ o.matrix_world
        ch = mat('#060504', '#241a14', scale=3, rough=.7, bump=1, stretch=(4, 4, .8), bdist=.06)
        tube([(.20, -1.0, .06), (.55, 0, .62), (.82, .9, .95)], [.12, .13, .11], ch, 10, bark=.4)
        tube([(-.35, -.6, .10), (.35, .1, .50), (1.3, .7, .55)], [.09, .1, .08], ch, 10, bark=.4)
        for i in range(9): box((R.uniform(.5, 1.1), .1, .05), (R.uniform(-.2, .9), R.uniform(-.5, .5), .5 + R.uniform(-.12, .1)), ch, (R.uniform(-.3, .3), R.uniform(-.3, .3), R.uniform(0, 3)))
    return place(g.objs, loc, rot)

def dragon_head(expr='calm'):
    """Pyraxis: horned head on a curved neck."""
    a, b = '#2b1a12', '#8a4a24'
    sc = scales(a, b, 16); horn = mat('#2a211a', '#b59b74', scale=5, rough=.45, bump=.5, stretch=(1, 1, 6))
    p = []
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7, radius=1); o = bpy.context.object
    for v in o.data.vertices:
        d = v.co.copy(); t = (-d.y + 1) / 2   # 0 back, 1 snout tip
        y = -d.y * -1.55; w = .78 - .42 * ss(.35, .8, t) + .07 * gs(t - .93, .08); h = .72 - .34 * ss(.3, .75, t) + .07 * gs(t - .93, .06)
        x, z = d.x * w, d.z * h
        ax = abs(x)
        if d.z > 0:
            z += .17 * gs(t - .52, .10) * gs(ax - .36, .14)         # brow
            z -= .12 * gs(t - .62, .07) * gs(ax - .34, .1)          # socket
            z += .06 * gs(t - .92, .045) * gs(ax - .16, .07)        # nostril rim
            z += .05 * gs(ax, .06) * abs(math.sin(t * 34)) * ss(.45, .6, t)
        mzy = -.06 - .09 * math.sin(t * 5)
        if t > .32: # jaw line
            k = gs(z - mzy, .022) * ss(.32, .42, t); x *= 1 - .22 * k
        x *= 1 + .12 * gs(t - .3, .12) * ss(.1, -.3, d.z)
        v.co = (x, y, z)
    _finish_head(o, sc); p.append(o)
    for s in (-1, 1):
        ey = -.42; e = Vector((s * .40, ey, .235))
        p.append(ball(.125, e, mat('#c9700f', '#ffb62e', scale=20, rough=.1, bump=0, coat=.5, emit='#ff8a10', power=.35), sub=5))
        d = Vector((s * .78, -.62, .1)).normalized()
        q = ball(.05, e + d * .098, mat('#050302', rough=.05, bump=0, coat=1), (.32, .5, 1.75), 4); q.rotation_euler = (0, 0, math.atan2(d.y, d.x) + math.pi / 2); p.append(q)
        tl = {'calm': .10, 'kind': .03, 'cold': .17}.get(expr, .1)
        lid = ball(.15, e + Vector((s * -.005, .01, .075 - tl * .55)), sc, (1.05, 1.25, .62), 5, rot=(.1 + (.35 if expr == 'cold' else -.05), s * .5, 0)); p.append(lid)
        p.append(ball(.14, e + Vector((0, .01, -.1)), sc, (1, 1.2, .4), 4))
        hp = curve_pts([(s * .38, .25, .5), (s * .56, .75, .85), (s * .78, 1.45, 1.0), (s * .82, 2.1, 1.35)], 26)
        p.append(tube(hp, [.19 * (1 - i / 27) ** .75 * (1 + .09 * math.sin(i * 2.4)) + .004 for i in range(27)], horn, 16))
        for i in range(5):
            a0 = Vector((s * (.62 - i * .035), .1 + .17 * i - .3, -.02 - .10 * i))
            p.append(tube(curve_pts([a0, a0 + Vector((s * .2, .22, .02)), a0 + Vector((s * .3, .55, .1))], 8), [.075 * (1 - k / 9) + .004 for k in range(9)], horn, 10))
        for i in range(7):  # teeth
            t = .5 + i * .065; y = -((t * 2 - 1) * 1.55)
            w = .8 * (.78 - .42 * ss(.35, .8, t)) * math.sqrt(max(.02, 1 - (2 * t - 1) ** 2))
            p.append(cyl(.026, .11, (s * (w + .015), y, -.09 - .09 * math.sin(t * 5) - .035), mat('#b7a684', '#e2d6b8', scale=6, rough=.3, bump=.1), .003, 8, (math.pi, 0, 0)))
        p.append(ball(.045, (s * .15, -1.44, .13), mat('#0a0504', rough=.9, bump=0), (1, .8, .7), 3))
    for i in range(14):  # crest along the neck
        t = i / 13; q = Vector((0, .35 + 1.9 * t, .62 + .35 * math.sin(t * 2.2) - .2 * t))
        p.append(tube([q, q + Vector((0, .16, .22)), q + Vector((0, .42, .34 * (1 - t * .4)))], [.075, .05, .004], horn, 8))
    nk = curve_pts([(0, .3, .02), (0, 1.1, .1), (.1, 1.9, -.35), (.2, 2.2, -1.5), (.2, 2.0, -3.0), (.1, 1.5, -5.0)], 30)
    p.append(tube(nk, [.62 + .5 * (i / 30) ** 1.2 for i in range(31)], sc, 40))
    return p

def scales(a, b, scale=16, belly=False):
    import kit
    key = ('scales', a, b, scale)
    if key in kit._mats: return kit._mats[key]
    m, t, N, L = kit._new('scales'); p = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = scale
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, .62, 1); L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], v.inputs['Vector'])
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = col(b); r.color_ramp.elements[1].color = col(a); r.color_ramp.elements[1].position = .75
    L.new(v.outputs['Distance'], r.inputs[0])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.7; n.inputs['Detail'].default_value = 6; L.new(tc.outputs['Object'], n.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .45; mr.inputs['To Max'].default_value = 1.5; L.new(n.outputs[0], mr.inputs[0])
    h = N.new('ShaderNodeHueSaturation'); L.new(r.outputs[0], h.inputs['Color']); L.new(mr.outputs[0], h.inputs['Value']); L.new(h.outputs[0], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .36; p.inputs['Metallic'].default_value = .35
    iv = N.new('ShaderNodeMath'); iv.operation = 'SUBTRACT'; iv.inputs[0].default_value = 1; L.new(v.outputs['Distance'], iv.inputs[1])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .9; bu.inputs['Distance'].default_value = .05; L.new(iv.outputs[0], bu.inputs['Height']); L.new(bu.outputs[0], p.inputs['Normal'])
    kit._mats[key] = m; return m

PORTRAITS = {
    'aldric-kind': (aldric, 'kind', 'hut'), 'aldric-wary': (aldric, 'wary', 'hut'), 'aldric-cold': (aldric, 'cold', 'throne'),
    'yarrow-wary': (yarrow, 'wary', 'marsh'), 'yarrow-kind': (yarrow, 'kind', 'marsh'), 'yarrow-afraid': (yarrow, 'afraid', 'marsh'),
    'mira-afraid': (mira, 'afraid', 'road'), 'mira-wary': (mira, 'wary', 'inn'), 'mira-kind': (mira, 'kind', 'inn'),
    'knight-hurt': (knight, 'pain', 'road'), 'knight-healed': (knight, 'calm', 'road'),
    'innkeeper-wary': (innkeeper, 'wary', 'inn'), 'innkeeper-kind': (innkeeper, 'kind', 'inn'),
    'pyraxis-watchful': (dragon_head, 'calm', 'lair'), 'pyraxis-kind': (dragon_head, 'kind', 'lair'), 'pyraxis-cold': (dragon_head, 'cold', 'lair'),
}
LIGHT = {  # key, rim, fill, backdrop
    'hut': ('#ffc58a', '#7fa3c9', '#46546a', '#3a2a1c'), 'throne': ('#b9a4ff', '#ff8a5a', '#3a3358', '#17131f'), 'marsh': ('#ffc88e', '#5fd0b4', '#3b5a58', '#14292a'),
    'road': ('#ffe0b8', '#8db4d8', '#55606c', '#39413f'), 'inn': ('#ffb468', '#e07a40', '#4e4038', '#2a1a10'), 'lair': ('#ffad5c', '#ff5a24', '#4a3550', '#1c0f0c'),
}

def portrait(name, path, w=640, h=760, samples=90):
    fn, expr, li = PORTRAITS[name]
    reset(11)
    dr = fn is dragon_head
    with group() as g: fn(expr, blood=False) if name == 'knight-healed' else fn(expr)
    turn = {'aldric': .32, 'yarrow': -.34, 'knight': -.3, 'mira': .3, 'innkeeper': .28, 'pyraxis': .52}[name.split('-')[0]]
    place(g.objs, (0, 0, 0), turn)
    k, r, fi, bk = LIGHT[li]
    world(bk, bk, .5)
    lamp('AREA', (-3.4, -4.2, 2.8), 420 if not dr else 620, k, 1.8, (0, 0, 0))
    lamp('AREA', (3.6, 2.6, 2.2), 620, r, 1.4, (0, 0, -.2))
    lamp('AREA', (3.2, -4.5, -.6), 70, fi, 3, (0, 0, -.4))
    lamp('AREA', (-3, 3.2, 3.4), 200, r, 1.2, (0, 0, 0))
    bd = mat(bk, bk, scale=.4, rough=1, bump=0)
    box((40, .2, 30), (0, 11, 0), bd, bevel=0)
    for _ in range(26): ball(R.uniform(.06, .16), (R.uniform(-6, 6), R.uniform(7, 10), R.uniform(-4, 4)), glow(k if R.random() < .7 else r, R.uniform(.5, 3)), sub=3)
    if dr: camera((0, -9.5, .5), (.15, 0, .12), 75, 8.6, .35)
    else: camera((0, -9.2, .25), (0, 0, -.42), 78, 8.35, .3)
    setup(w, h, samples, .55); render(path)


U = .125  # one head unit in metres

def standing(fn, expr, loc, rot=0., robe=('#3b3d49', '#5b5c69'), arms=((.42, -.3, 1.08), (-.42, -.3, 1.08)), sit=False, hem=.42, gaze=(0, 0)):
    """Full figure: portrait head and shoulders over a floor-length robe, with sleeves and hands."""
    z = 1.62 if not sit else 1.27
    with group() as g:
        with group() as h: fn(expr, gaze)
        place(h.objs, (0, -.02, z), 0, U)
        c = cloth(*robe); sk = skin('#a8745a', '#d9ad8c')
        if sit:
            lathe([(.40, 0), (.38, .3), (.30, .56), (.24, .78), (.21, 1.05)], c, seg=120, folds=15, fold=.08, scale=(1, .8, 1))
            lathe([(.36, 0), (.34, .25), (.3, .48), (.2, .58), (.01, .6)], c, (0, -.28, 0), 120, folds=15, fold=.09, scale=(1, .95, 1))
        else:
            lathe([(hem, 0), (hem * .9, .35), (.27, .85), (.225, 1.12), (.22, 1.36)], c, seg=140, folds=15, fold=.11, scale=(1, .72, 1))
            lathe([(.24, 1.0), (.25, 1.04), (.24, 1.08)], wood('#2a160c', '#5a3a20'), seg=60, scale=(1.02, .76, 1))
        for i, t in enumerate(arms):
            if not t: continue
            s = 1 if t[0] > 0 else -1; sh = Vector((s * .185, 0, z - .24)); e = Vector((s * .30, .02 + t[1] * .25, (sh.z + t[2]) / 2 - .09)); w = Vector(t)
            tube(curve_pts([sh, e, w], 12), [.075, .078, .078, .075, .072, .07, .07, .072, .075, .079, .084, .089, .094], c, 22, bark=.10)
            d = (w - e).normalized(); tube([w - d * .06, w + d * .05], [.034, .036], sk, 10); ball(.047, w + d * .085, sk, (.85, 1.1, .7), 4)
            for k in range(4): q = w + d * .1 + Vector(((k - 1.5) * .022, 0, 0)); tube(curve_pts([q, q + d * .045 + Vector((0, 0, -.012)), q + d * .07 + Vector((0, 0, -.045))], 5), [.013, .013, .012, .011, .01, .008], sk, 8)
    return place(g.objs, loc, rot)

def fallen_knight(loc, rot=0., healed=False):
    st = mat('#4a5157', '#a4adb2', scale=4, rough=.32, bump=.18, metal=1); cape = cloth('#3f1416', '#6b2324')
    with group() as g:
        with group() as h: knight('calm' if healed else 'pain', blood=not healed)
        place(h.objs, (0, 0, .82), 0, U)
        for o in h.objs: pass
        bpy.context.view_layer.update()
        M = Matrix.Translation((0, 0, .1)) @ Matrix.Rotation(-.18 if healed else -.3, 4, 'X') @ Matrix.Rotation(0 if healed else .16, 4, 'Y') @ Matrix.Translation((0, 0, -.1))
        for o in h.objs: o.matrix_world = M @ o.matrix_world
        lathe([(.2, .02), (.21, .2), (.19, .45)], st, (0, .06, 0), 40, scale=(1, .8, 1))
        for s, k in ((-1, .34), (1, .12)):
            hip = Vector((s * .1, -.02, .13)); kn = Vector((s * .2, -.42, .13 + k)); an = Vector((s * .24, -.85, .08))
            tube([hip, hip.lerp(kn, .5), kn], [.095, .1, .075], st, 16); ball(.085, kn, st, (1, 1, 1.1), 4); tube([kn, kn.lerp(an, .4), an], [.07, .075, .05], st, 16)
            ball(.075, an + Vector((0, -.08, -.02)), st, (.75, 1.7, .7), 4)
        for s, t in ((-1, (-.12, -.26, .34)), (1, (.46, -.3, .05))):
            sh = Vector((s * .2, .08, .6)); w = Vector(t); e = sh.lerp(w, .5) + Vector((s * .12, .04, -.05))
            tube(curve_pts([sh, e, w], 8), .055, st, 14); ball(.06, e, st, sub=4); ball(.055, w, iron(), (.9, 1.2, .7), 4)
        v = lathe([(.55, 0), (.5, .03), (.34, .1), (.2, .4)], cape, (0, .2, -.01), 90, folds=9, fold=.2, scale=(1.2, .7, 1))
        # sword and shield beside him
        box((.055, .95, .012), (.72, -.45, .03), st, (0, 0, .35), .004); box((.26, .04, .035), (.56, -.02, .04), gold(), (0, 0, .35), .008); cyl(.018, .2, (.52, .1, .04), wood(), rot=(math.pi / 2, 0, .35))
    return place(g.objs, loc, rot)

def dragon(loc, rot=0., s=1., expr='calm'):
    """Pyraxis at rest: neck raised, forelegs crossed, wings folded, tail curled round."""
    sc = scales('#24140d', '#7d4020', 9); horn = mat('#2a211a', '#b59b74', scale=5, rough=.45, bump=.5, stretch=(1, 1, 6))
    mem = mat('#3a130c', '#7c3018', scale=1.6, rough=.5, bump=.5, sss=.25)
    with group() as g:
        with group() as h: dragon_head(expr)
        # drop the portrait's neck tube: the body supplies one
        nk = h.objs and [o for o in h.objs if len(o.data.vertices) == 31 * 40]
        for o in nk: bpy.data.objects.remove(o)
        hs = [o for o in bpy.data.objects if o not in g.before]
        place(hs, (0, 0, 0), .32, .74)
        bpy.context.view_layer.update()
        M = Matrix.Translation((-1.9, -2.75, 3.0)) @ Matrix.Rotation(.2, 4, 'X')
        for o in hs: o.matrix_world = M @ o.matrix_world
        body = curve_pts([(-1.9, -2.4, 3.0), (-1.85, -1.75, 3.2), (-1.35, -.9, 2.7), (-.6, -.35, 1.75), (.5, 0, 1.25), (2.0, .25, 1.15), (3.4, 0, .85), (4.4, -.9, .5), (4.5, -2.0, .32), (3.6, -2.9, .24), (2.3, -3.1, .18), (1.3, -2.8, .12)], 90)
        rad = []
        for i in range(91):
            t = i / 90
            rad.append(.34 + .16 * ss(0, .2, t) + .62 * gs(t - .42, .13) + .1 * gs(t - .3, .06) if t < .45 else max(.015, (1.12) * (1 - ss(.42, 1.02, t)) ** 1.15 + .02))
        tube(body, rad, sc, 44)
        for i in range(5, 84, 3):
            q = body[i]; r = rad[i]; d = (body[i + 1] - body[i - 1]).normalized(); up = (Vector((0, 0, 1)) - d * d.z).normalized(); b = q + up * r * .94; k = .2 + r * .26
            tube([b, b + up * k * .7 + d * k * .3, b + up * k + d * k * .85], [k * .3, k * .19, .004], horn, 8)
        for i in range(8, 40, 2):  # belly plates
            q = body[i]; r = rad[i]; d = (body[i + 1] - body[i - 1]).normalized(); dn = (Vector((-.2, -.6, -1)) - d * Vector((-.2, -.6, -1)).dot(d)).normalized()
            o = ball(r * .62, q + dn * r * .5, mat('#7a5330', '#c08d52', scale=5, rough=.45, bump=.2), (.9, .42, .8), 4); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Y', 'Z')
        for sd, pts, f in ((-1, [(-.9, -.8, 1.7), (-1.5, -1.5, .95), (-1.35, -2.3, .3), (-1.5, -3.1, .16)], 1), (1, [(-.2, -.9, 1.5), (.2, -1.8, 1.0), (-.3, -2.6, .3), (-.7, -3.3, .16)], 1), (1, [(2.1, -.5, 1.1), (2.7, -1.5, 1.15), (1.9, -1.9, .35), (1.3, -2.3, .15)], 1.2)):
            c = curve_pts(pts, 20); tube(c, [(.42 - .26 * ss(0, .75, i / 20)) * f for i in range(21)], sc, 24)
            e = Vector(pts[-1]); dr = (Vector(pts[-1]) - Vector(pts[-2])); dr.z = 0; dr.normalize()
            for a in (-.55, 0, .55):
                w = Matrix.Rotation(a, 3, 'Z') @ dr
                tube(curve_pts([e, e + w * .28 + Vector((0, 0, .1)), e + w * .5 + Vector((0, 0, -.02))], 6), [.11, .12, .1, .09, .085, .08, .07], sc, 12)
                tube(curve_pts([e + w * .46, e + w * .62 + Vector((0, 0, .06)), e + w * .76 + Vector((0, 0, -.1))], 6), [.065, .06, .05, .04, .028, .015, .003], horn, 10)
        for sd in (-1, 1):  # half-folded wings
            sh = Vector((.1, -.25 if sd < 0 else .5, 2.0)); el = sh + Vector((1.0, .5 * sd - .1, 1.9)); wr = el + Vector((-1.2, .3 * sd, 1.15))
            tube(curve_pts([sh, el, wr], 14), [.2 - .009 * i for i in range(15)], sc, 14)
            tips = [wr + Vector((1.6, .1 * sd, .55)), wr + Vector((3.0, .25 * sd, -.3)), wr + Vector((3.8, .3 * sd, -1.5)), wr + Vector((3.7, .25 * sd, -2.6))]
            anchors = [curve_pts([wr, wr.lerp(t, .5) + Vector((0, 0, .32)), t], 14) for t in tips] + [curve_pts([el, sh.lerp(body[52], .5) + Vector((0, 0, .75)), body[52] + Vector((0, 0, .5))], 14)]
            for a in anchors[:-1]: tube(a, [.065 * (1 - i / 16) + .006 for i in range(15)], horn, 8)
            v, f = [], []
            for a, b in zip(anchors, anchors[1:]):
                base = len(v); N_ = 8
                for i in range(15):
                    for k in range(N_ + 1):
                        t = k / N_; q = a[i].lerp(b[i], t); sag = math.sin(math.pi * t) * (i / 14)
                        q = q.lerp(wr, sag * .16) + Vector((0, -.12 * sag * sd, 0)); v.append(q)
                for i in range(14):
                    for k in range(N_): f.append((base + i * (N_ + 1) + k, base + i * (N_ + 1) + k + 1, base + (i + 1) * (N_ + 1) + k + 1, base + (i + 1) * (N_ + 1) + k))
            w = mesh(v, f, mem, True); q = w.modifiers.new('s', 'SOLIDIFY'); q.thickness = .015
    return place([o for o in g.objs], loc, rot, s)
