"""Modelling kit for The Shattered Crown's scenes. Runs in Blender's Python (pip install bpy)."""
import bpy, math, random
from mathutils import Vector, Matrix, noise, Euler
from bpy_extras.object_utils import world_to_camera_view

R = random.Random(7)
TAU = math.tau

def reset(seed=7):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    R.seed(seed)
    _mats.clear()
    noise.seed_set(seed + 1)

def link(o):
    bpy.context.scene.collection.objects.link(o)
    return o

# ---------------------------------------------------------------- materials
_mats = {}

def col(h, a=1.0):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (a,)

def _new(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    return m, t, t.nodes, t.links

def mat(a, b=None, scale=3, rough=.8, bump=.3, metal=0., emit=None, power=0., stretch=(1, 1, 1),
        top=None, topmin=.55, crack=0., sss=0., alpha=None, coat=0., detail=8, objspace=True, bdist=.05):
    """Two-tone weathered surface. top = colour that settles on upward faces (moss, snow, ash)."""
    key = (a, b, scale, rough, bump, metal, emit, power, stretch, top, topmin, crack, sss, alpha, coat, detail, objspace, bdist)
    if key in _mats:
        return _mats[key]
    m, t, N, L = _new('m%d' % len(_mats))
    p = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    mp = N.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = stretch
    L.new(tc.outputs['Object' if objspace else 'Generated'], mp.inputs['Vector'])
    n = N.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    n.inputs['Roughness'].default_value = .62
    L.new(mp.outputs[0], n.inputs['Vector'])
    ramp = N.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = .32
    ramp.color_ramp.elements[1].position = .7
    ramp.color_ramp.elements[0].color = col(a)
    ramp.color_ramp.elements[1].color = col(b or a)
    L.new(n.outputs[0], ramp.inputs[0])
    out = ramp.outputs[0]
    height = n.outputs[0]
    if crack:
        v = N.new('ShaderNodeTexVoronoi')
        v.feature = 'DISTANCE_TO_EDGE'
        v.inputs['Scale'].default_value = crack
        L.new(mp.outputs[0], v.inputs['Vector'])
        cr = N.new('ShaderNodeValToRGB')
        cr.color_ramp.elements[0].color = (.12, .12, .12, 1)
        cr.color_ramp.elements[1].position = .06
        L.new(v.outputs[0], cr.inputs[0])
        mu = N.new('ShaderNodeMixRGB'); mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = .8
        L.new(out, mu.inputs[1]); L.new(cr.outputs[0], mu.inputs[2])
        out = mu.outputs[0]
        ma = N.new('ShaderNodeMath'); ma.operation = 'MULTIPLY'
        L.new(cr.outputs[0], ma.inputs[0]); L.new(height, ma.inputs[1])
        height = ma.outputs[0]
    if top:
        g = N.new('ShaderNodeNewGeometry')
        s = N.new('ShaderNodeSeparateXYZ')
        L.new(g.outputs['Normal'], s.inputs[0])
        ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'
        L.new(n.outputs[0], ad.inputs[0]); ad.inputs[1].default_value = .9
        L.new(s.outputs['Z'], ad.inputs[2])
        rr = N.new('ShaderNodeValToRGB')
        rr.color_ramp.elements[0].position = min(.98, topmin)
        rr.color_ramp.elements[1].position = min(1, topmin + .22)
        su = N.new('ShaderNodeMath'); su.operation = 'MULTIPLY'; su.inputs[1].default_value = .66
        L.new(ad.outputs[0], su.inputs[0]); L.new(su.outputs[0], rr.inputs[0])
        mx = N.new('ShaderNodeMixRGB')
        L.new(rr.outputs[0], mx.inputs[0]); L.new(out, mx.inputs[1]); mx.inputs[2].default_value = col(top)
        out = mx.outputs[0]
    L.new(out, p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if coat:
        p.inputs['Coat Weight'].default_value = coat
    if sss:
        p.inputs['Subsurface Weight'].default_value = sss
        p.inputs['Subsurface Radius'].default_value = (.3, .12, .06)
        p.inputs['Subsurface Scale'].default_value = .15
    if alpha is not None:
        p.inputs['Alpha'].default_value = alpha
    if emit:
        p.inputs['Emission Color'].default_value = col(emit)
        p.inputs['Emission Strength'].default_value = power
    if bump:
        bu = N.new('ShaderNodeBump')
        bu.inputs['Strength'].default_value = min(1, bump)
        bu.inputs['Distance'].default_value = bdist
        L.new(height, bu.inputs['Height']); L.new(bu.outputs[0], p.inputs['Normal'])
    _mats[key] = m
    return m

def glow(c, power=5):
    key = ('glow', c, power)
    if key not in _mats:
        m, t, N, L = _new('glow')
        N.remove(N['Principled BSDF'])
        e = N.new('ShaderNodeEmission')
        e.inputs[0].default_value = col(c); e.inputs[1].default_value = power
        L.new(e.outputs[0], N['Material Output'].inputs[0])
        _mats[key] = m
    return _mats[key]

def backdrop(stops, power=1., z0=0., z1=1.):
    """Glowing vertical gradient for skies seen through doors and windows. stops: (position, colour)."""
    m, t, N, L = _new('backdrop'); N.remove(N['Principled BSDF'])
    g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); mr = N.new('ShaderNodeMapRange'); r = N.new('ShaderNodeValToRGB'); e = N.new('ShaderNodeEmission')
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.2; n.inputs['Detail'].default_value = 8; ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .22; ad.inputs[2].default_value = -.11
    L.new(g.outputs['Position'], s.inputs[0]); L.new(s.outputs['Z'], mr.inputs[0]); mr.inputs['From Min'].default_value = z0; mr.inputs['From Max'].default_value = z1
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 3); L.new(g.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs[0]); L.new(n.outputs[0], ad.inputs[0])
    sm = N.new('ShaderNodeMath'); L.new(mr.outputs[0], sm.inputs[0]); L.new(ad.outputs[0], sm.inputs[1]); L.new(sm.outputs[0], r.inputs[0])
    el = r.color_ramp.elements
    while len(el) < len(stops): el.new(.5)
    for q, (p, c) in zip(sorted(el, key=lambda q: q.position), stops): q.position = p; q.color = col(c)
    for i, (p, c) in enumerate(stops): el[i].position = p; el[i].color = col(c)
    L.new(r.outputs[0], e.inputs[0]); e.inputs[1].default_value = power; L.new(e.outputs[0], N['Material Output'].inputs[0])
    return m

def glass(c, emit=0., rough=.08, ior=1.45, trans=.85):
    key = ('glass', c, emit, rough, trans)
    if key not in _mats:
        m, t, N, L = _new('glass')
        p = N['Principled BSDF']
        p.inputs['Base Color'].default_value = col(c)
        p.inputs['Roughness'].default_value = rough
        p.inputs['IOR'].default_value = ior
        p.inputs['Transmission Weight'].default_value = trans
        if emit:
            p.inputs['Emission Color'].default_value = col(c)
            p.inputs['Emission Strength'].default_value = emit
        _mats[key] = m
    return _mats[key]

def water(c='#0d2326', rough=.06, wave=.25, scale=3.):
    m, t, N, L = _new('water')
    p = N['Principled BSDF']
    p.inputs['Base Color'].default_value = col(c)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Specular IOR Level'].default_value = .8
    tc = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 3
    b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = wave; b.inputs['Distance'].default_value = .08
    L.new(tc.outputs['Object'], n.inputs[0]); L.new(n.outputs[0], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal'])
    return m

# common surfaces
def stone(tone='#4a4d50', light='#8a8b85', moss=None, crack=1.2, scale=2.5, topmin=.6):
    return mat(tone, light, scale=scale, rough=.88, bump=.7, crack=crack, top=moss, topmin=topmin, bdist=.08)
def wood(a='#2c1d13', b='#6d4b30', scale=2.2, axis='z'):
    s = {'x': (.35, 5, 5), 'y': (5, .35, 5), 'z': (5, 5, .35)}[axis]
    return mat(a, b, scale=scale, rough=.75, bump=.7, stretch=s, bdist=.03)
def gold(): return mat('#8a5a1a', '#e0a840', scale=5, rough=.28, bump=.12, metal=1)
def iron(a='#23262a', b='#5a5f63'): return mat(a, b, scale=6, rough=.42, bump=.25, metal=.9)
def cloth(a, b=None): return mat(a, b or a, scale=9, rough=.95, bump=.35, bdist=.015)

# ---------------------------------------------------------------- meshes
def mesh(verts, faces, m=None, smooth=False, name='mesh', loc=(0, 0, 0)):
    d = bpy.data.meshes.new(name)
    d.from_pydata([tuple(v) for v in verts], [], faces)
    d.update()
    if smooth:
        d.polygons.foreach_set('use_smooth', [True] * len(d.polygons))
    if m: d.materials.append(m)
    o = bpy.data.objects.new(name, d); o.location = loc
    return link(o)

def _finish(o, m, bevel=0, smooth=False, rot=None):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if rot: o.rotation_euler = rot
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2
    if smooth: o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    return o

def box(size, loc, m, rot=None, bevel=.02, rough=0.):
    x, y, z = [s / 2 for s in size]
    v = [(sx * x, sy * y, sz * z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    if rough:
        v = [tuple(c + R.uniform(-rough, rough) for c in p) for p in v]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return _finish(mesh(v, f, m, loc=loc), m, bevel, rot=rot)

def lathe(profile, m, loc=(0, 0, 0), seg=28, rot=None, smooth=True, wobble=0., scale=(1, 1, 1), folds=0, fold=.0):
    """profile: list of (radius, z). folds/fold add cloth pleats that deepen toward the hem."""
    v, f = [], []
    n = len(profile)
    top = max(z for _, z in profile); bot = min(z for _, z in profile)
    ph = R.uniform(0, 9)
    for r, z in profile:
        k = (top - z) / max(1e-6, top - bot)
        for i in range(seg):
            a = TAU * i / seg
            rr = r * (1 + (fold * k * math.sin(a * folds + ph + math.sin(a * 2 + ph) * 1.3) if folds else 0))
            if wobble: rr *= 1 + wobble * noise.noise((math.cos(a) * 1.5, math.sin(a) * 1.5, z * 1.7 + ph))
            v.append((rr * math.cos(a), rr * math.sin(a), z))
    for j in range(n - 1):
        for i in range(seg):
            f.append((j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i))
    f.append(tuple(range(seg))[::-1]); f.append(tuple((n - 1) * seg + i for i in range(seg)))
    o = mesh(v, f, m, smooth, loc=loc)
    if rot: o.rotation_euler = rot
    o.scale = scale
    return o

def cyl(r, h, loc, m, r2=None, seg=20, rot=None, bevel=0., smooth=True, wobble=0.):
    o = lathe([(r, -h / 2), (r if r2 is None else r2, h / 2)], m, loc, seg, rot, smooth, wobble)
    if smooth: _edge(o)
    return o

def _edge(o):
    try:
        for p in o.data.polygons:
            if len(p.vertices) > 4: p.use_smooth = False
    except Exception: pass

def ball(r, loc, m, scale=(1, 1, 1), sub=4, bumpy=0., freq=1., rot=None, smooth=True):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc)
    o = bpy.context.object
    if bumpy:
        off = Vector((R.uniform(-50, 50), R.uniform(-50, 50), R.uniform(-50, 50)))
        for v in o.data.vertices:
            v.co *= 1 + bumpy * noise.fractal(v.co * freq / r + off, .9, 2.1, 4)
    o.scale = scale
    return _finish(o, m, 0, smooth, rot)

def rock(r, loc, m, scale=(1, 1, .7), jag=.55, sub=4):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1, location=loc)
    o = bpy.context.object
    off = Vector((R.uniform(-50, 50), R.uniform(-50, 50), R.uniform(-50, 50)))
    # slice with random planes for faceted, quarried faces, then roughen
    planes = [(Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(), R.uniform(.55, .85)) for _ in range(9)]
    for v in o.data.vertices:
        c = v.co.copy()
        for n_, d in planes:
            k = c.dot(n_)
            if k > d: c -= n_ * (k - d) * .92
        c *= 1 + jag * .28 * noise.fractal(c * 2.2 + off, .8, 2.2, 5)
        v.co = c * r
    o.scale = scale; o.rotation_euler = (0, 0, R.uniform(0, TAU))
    return _finish(o, m, 0, True)

def tube(points, radii, m, seg=10, smooth=True, bark=0., cap=True):
    pts = [Vector(p) for p in points]
    if not hasattr(radii, '__len__'): radii = [radii] * len(pts)
    v, f = [], []
    up = Vector((0, 0, 1))
    prev = None
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if prev is None:
            a = d.cross(up if abs(d.z) < .9 else Vector((1, 0, 0))).normalized()
        else:
            a = (prev - d * prev.dot(d)).normalized()
        prev = a
        b = d.cross(a)
        for s in range(seg):
            t = TAU * s / seg
            r = radii[i]
            if bark: r *= 1 + bark * noise.noise((math.cos(t) * 2.5, math.sin(t) * 2.5, i * .35 + p.x)) + bark * .5 * math.sin(t * 5 + p.x)
            v.append(p + (a * math.cos(t) + b * math.sin(t)) * r)
    for i in range(len(pts) - 1):
        for s in range(seg):
            f.append((i * seg + s, i * seg + (s + 1) % seg, (i + 1) * seg + (s + 1) % seg, (i + 1) * seg + s))
    if cap:
        f.append(tuple(range(seg))[::-1]); f.append(tuple((len(pts) - 1) * seg + s for s in range(seg)))
    return mesh(v, f, m, smooth)

def curve_pts(ps, n=24):
    """Catmull-Rom through points."""
    ps = [Vector(p) for p in ps]
    P = [ps[0] * 2 - ps[1]] + ps + [ps[-1] * 2 - ps[-2]]
    out = []
    segs = len(ps) - 1
    for k in range(n + 1):
        t = k / n * segs; i = min(int(t), segs - 1); t -= i
        a, b, c, d = P[i], P[i + 1], P[i + 2], P[i + 3]
        out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out

def terrain(fn, m, x=(-20, 20), y=(-8, 40), res=.25, smooth=True):
    nx = int((x[1] - x[0]) / res) + 1; ny = int((y[1] - y[0]) / res) + 1
    v = []
    for j in range(ny):
        for i in range(nx):
            X = x[0] + i * res; Y = y[0] + j * res
            v.append((X, Y, fn(X, Y)))
    f = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]
    return mesh(v, f, m, smooth, 'terrain')

def fbm(x, y, s=1., o=5):
    return noise.fractal((x * s, y * s, 3.7), .9, 2.1, o)

def copy(o, loc, rot=(0, 0, 0), scale=1.):
    c = bpy.data.objects.new(o.name, o.data)
    for md in o.modifiers:
        if md.type == 'BEVEL':
            b = c.modifiers.new('b', 'BEVEL'); b.width = md.width; b.segments = md.segments
    c.location = loc; c.rotation_euler = rot
    c.scale = scale if hasattr(scale, '__len__') else (scale,) * 3
    return link(c)

def join(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    v, f, mi, sm, mats = [], [], [], [], []
    for o in objs:
        e = o.evaluated_get(dg); d = e.to_mesh(); base = len(v); w = o.matrix_world
        v += [w @ p.co for p in d.vertices]
        idx = []
        for mt in o.data.materials:
            if mt not in mats: mats.append(mt)
            idx.append(mats.index(mt))
        for p in d.polygons:
            f.append([base + i for i in p.vertices]); mi.append(idx[p.material_index] if idx else 0); sm.append(p.use_smooth)
        e.to_mesh_clear()
    for o in objs: bpy.data.objects.remove(o)
    j = mesh(v, f, None)
    for mt in mats: j.data.materials.append(mt)
    j.data.polygons.foreach_set('material_index', mi); j.data.polygons.foreach_set('use_smooth', sm)
    return j

def place(objs, loc, rot=0., scale=1.):
    """Move a group built around the origin."""
    M = Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Diagonal((scale,) * 3).to_4x4()
    bpy.context.view_layer.update()
    for o in objs: o.matrix_world = M @ o.matrix_world
    return objs

class group:
    """Collects every object created inside a with-block."""
    def __enter__(s): s.before = set(bpy.data.objects); return s
    def __exit__(s, *a): s.objs = [o for o in bpy.data.objects if o not in s.before]

# ---------------------------------------------------------------- plants
def leafy(c, trans=.4):
    key = ('leaf', c, trans)
    if key not in _mats:
        m, t, N, L = _new('leaf')
        p = N['Principled BSDF']
        info = N.new('ShaderNodeNewGeometry'); hsv = N.new('ShaderNodeHueSaturation')
        hsv.inputs['Color'].default_value = col(c)
        mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .45; mr.inputs['To Max'].default_value = 1.6
        L.new(info.outputs['Random Per Island'], mr.inputs[0]); L.new(mr.outputs[0], hsv.inputs['Value'])
        L.new(hsv.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .6
        tr = N.new('ShaderNodeBsdfTranslucent'); L.new(hsv.outputs[0], tr.inputs[0])
        mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = trans
        L.new(p.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N['Material Output'].inputs[0])
        _mats[key] = m
    return _mats[key]

def leaf_cloud(centers, m, count=300, size=.16, spread=.8, flat=.7):
    v, f = [], []
    for c in centers:
        c = Vector(c)
        for _ in range(count):
            p = c + Vector((R.gauss(0, spread), R.gauss(0, spread), R.gauss(0, spread * flat)))
            q = Euler((R.uniform(-1.2, 1.2), R.uniform(-1.2, 1.2), R.uniform(0, TAU))).to_matrix()
            s = size * R.uniform(.6, 1.3); b = len(v)
            for a in ((0, -1, 0), (.42, -.1, .12), (0, 1, 0), (-.42, -.1, .12)): v.append(p + q @ (Vector(a) * s))
            f += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
    return mesh(v, f, m)

def tree(loc, h=6., r=.35, m=None, leaves=None, lean=(0, 0), depth=4, twist=.35, leafn=160, leafs=.16, seed=None, roots=True, first=.4, spread=.6):
    rr = random.Random(seed if seed is not None else R.random())
    tips, parts = [], []
    def grow(p, d, length, rad, lv):
        n = 9 if lv == 0 else 6
        pts, rs = [p.copy()], [rad * (1.7 if lv == 0 and roots else 1)]
        kids = []
        for i in range(1, n + 1):
            d = (d + Vector((rr.gauss(0, 1), rr.gauss(0, 1), rr.gauss(0, .5))) * twist * .35).normalized()
            if lv: d = (d + Vector((0, 0, .08))).normalized()
            p = p + d * length / n
            pts.append(p.copy()); rs.append(rad * (1 - .62 * i / n) if lv < depth else rad * (1 - .9 * i / n))
            if lv < depth and i / n > (first if lv == 0 else .3) and rr.random() < (.75 if lv == 0 else .5): kids.append((p.copy(), d.copy(), rs[-1]))
        parts.append(tube(pts, rs, m, seg=14 if lv == 0 else max(4, 9 - lv * 2), bark=.12 if lv == 0 else .05))
        if lv < depth:
            for q, dd, rad2 in kids + [(p, d, rs[-1])] * 2:
                a = rr.uniform(0, TAU); s = dd.orthogonal().normalized(); s.rotate(Matrix.Rotation(a, 3, dd))
                nd = (dd * (1 - spread * .5) + s * spread + Vector((0, 0, .1))).normalized()
                grow(q, nd, length * rr.uniform(.45, .68), rad2 * .72, lv + 1)
        if lv >= depth - 1: tips.append(p)
    grow(Vector((0, 0, -.2)), Vector((lean[0], lean[1], 1)).normalized(), h * .6, r, 0)
    if roots:
        for i in range(6):
            a = TAU * i / 6 + rr.uniform(-.4, .4); l = r * rr.uniform(3, 5.5)
            parts.append(tube(curve_pts([(0, 0, r * 1.6), (math.cos(a) * l * .35, math.sin(a) * l * .35, r * .5), (math.cos(a) * l, math.sin(a) * l, -.12)], 8), [r * .6 * (1 - k / 11) for k in range(9)], m, seg=8, bark=.15))
    if leaves: parts.append(leaf_cloud(tips, leaves, leafn, leafs, .55))
    o = join(parts); o.location = loc
    return o

def pine(loc, h=7., m=None, leaves=None, seed=None):
    rr = random.Random(seed if seed is not None else R.random())
    trunk = tube([(0, 0, -.2), (0, 0, h * .5), (0, 0, h)], [h * .025, h * .018, .01], m, 8)
    v, f = [], []
    layers = int(h * 3.2)
    for i in range(layers):
        k = i / layers; z = h * (.1 + .9 * k); rad = h * .24 * (1 - k) ** .85 + .06
        for j in range(12):
            a = TAU * (j + rr.random()) / 12; L_ = rad * rr.uniform(.75, 1.1)
            d = Vector((math.cos(a), math.sin(a), -.38)); side = Vector((-math.sin(a), math.cos(a), 0))
            for s in range(9):
                t = (s + .5) / 9; p = Vector((0, 0, z)) + d * L_ * t; w = rad * .17 * (1.15 - t)
                b = len(v)
                for q in ((-1, .0), (1, .0)):
                    v.extend([p, p + side * q[0] * w * 1.7 + d * w * 1.1 + Vector((0, 0, -w * .4)), p + d * w * 1.5])
                f += [(b, b + 1, b + 2), (b + 3, b + 4, b + 5)]
    o = join([trunk, mesh(v, f, leaves)]); o.location = loc
    return o

def grass(fn, m, n=9000, x=(-8, 8), y=(-4, 12), h=.22, keep=None, w=.012, bend=.6):
    v, f = [], []
    for _ in range(n):
        X, Y = R.uniform(*x), R.uniform(*y)
        if keep and not keep(X, Y): continue
        z = fn(X, Y); a = R.uniform(0, TAU); hh = h * R.uniform(.4, 1.4); L_ = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-L_.y, L_.x, 0)) * w * R.uniform(.7, 1.6)
        p = Vector((X, Y, z - .02)); b = len(v)
        q = p + Vector((0, 0, hh * .6)) + L_ * hh * .15 * bend; t = p + Vector((0, 0, hh)) + L_ * hh * .6 * bend
        v.extend([p - s, p + s, q + s * .8, q - s * .8, t]); f += [(b, b + 1, b + 2, b + 3), (b + 3, b + 2, b + 4)]
    return mesh(v, f, m)

def fern(loc, m, r=.7, fronds=11):
    v, f = [], []
    for i in range(fronds):
        a = TAU * i / fronds + R.uniform(-.2, .2); L_ = r * R.uniform(.7, 1.15)
        d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0))
        for k in range(14):
            t = k / 14; p = d * L_ * t + Vector((0, 0, L_ * (1.1 * t - 1.15 * t * t))); w = L_ * .26 * math.sin(math.pi * (.12 + .88 * t)) ** .8 * (1 - t * .5)
            for q in (-1, 1):
                b = len(v); v.extend([p, p + s * q * w + d * .1 * L_ + Vector((0, 0, -w * .25)), p + d * L_ * .055]); f.append((b, b + 1, b + 2))
    return mesh(v, f, m, loc=loc)

def mushroom(loc, m, stem, s=.12):
    a = lathe([(s * .16, 0), (s * .12, s * .8)], stem, seg=10)
    b = lathe([(s * .2, s * .72), (s * .62, s * .7), (s * .55, s * .95), (s * .3, s * 1.18), (.001, s * 1.25)], m, seg=16)
    o = join([a, b]); o.location = loc; o.rotation_euler = (R.uniform(-.25, .25), R.uniform(-.25, .25), 0)
    return o

# ---------------------------------------------------------------- lights, sky and camera
def world(top, horizon, strength=1., sun=None, pow_=.55, below=None):
    """Vertical colour ramp sky."""
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    N, L = w.node_tree.nodes, w.node_tree.links
    N.clear()
    out = N.new('ShaderNodeOutputWorld'); bg = N.new('ShaderNodeBackground')
    tc = N.new('ShaderNodeTexCoord'); s = N.new('ShaderNodeSeparateXYZ'); rp = N.new('ShaderNodeValToRGB')
    L.new(tc.outputs['Generated'], s.inputs[0]); L.new(s.outputs['Z'], rp.inputs[0])
    e = rp.color_ramp.elements
    e[0].position = 0; e[0].color = col(horizon); e[1].position = pow_; e[1].color = col(top)
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.6; n.inputs['Detail'].default_value = 9; n.inputs['Roughness'].default_value = .6
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 3.4)
    L.new(tc.outputs['Generated'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs[0])
    cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .38; cr.color_ramp.elements[1].position = .72
    cr.color_ramp.elements[0].color = (.62, .62, .62, 1); cr.color_ramp.elements[1].color = (1.5, 1.45, 1.4, 1)
    L.new(n.outputs[0], cr.inputs[0])
    mu = N.new('ShaderNodeMixRGB'); mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1
    L.new(rp.outputs[0], mu.inputs[1]); L.new(cr.outputs[0], mu.inputs[2])
    L.new(mu.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = strength
    L.new(bg.outputs[0], out.inputs[0])
    return w

def fog(density=.02, c='#ffffff', size=(80, 80, 20), loc=(0, 20, 9), aniso=.35):
    m, t, N, L = _new('fog'); N.remove(N['Principled BSDF'])
    v = N.new('ShaderNodeVolumeScatter'); v.inputs['Color'].default_value = col(c)
    v.inputs['Density'].default_value = density; v.inputs['Anisotropy'].default_value = aniso
    L.new(v.outputs[0], N['Material Output'].inputs['Volume'])
    o = box(size, loc, m, bevel=0); return o

def lamp(kind, loc, energy, c='#ffffff', size=.2, target=None, spot=1., blend=.5):
    d = bpy.data.lights.new(kind, kind); d.energy = energy; d.color = col(c)[:3]
    if kind == 'SUN': d.angle = size
    elif kind == 'AREA': d.size = size
    else: d.shadow_soft_size = size
    if kind == 'SPOT': d.spot_size = spot; d.spot_blend = blend
    o = bpy.data.objects.new(kind, d); o.location = loc
    if kind == 'AREA': o.visible_glossy = False; o.visible_camera = False
    if target is not None: o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return link(o)

def camera(loc, target, lens=32, dof=None, fstop=2.8):
    c = bpy.data.cameras.new('cam'); c.lens = lens; c.clip_end = 500
    o = bpy.data.objects.new('cam', c); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    if dof: c.dof.use_dof = True; c.dof.focus_distance = dof; c.dof.aperture_fstop = fstop
    bpy.context.scene.camera = link(o)
    return o

def moon(loc, r=1.4, c='#dfe6ee', p=3):
    return ball(r, loc, glow(c, p), sub=4)

def spot2d(loc):
    s = bpy.context.scene; bpy.context.view_layer.update()
    p = world_to_camera_view(s, s.camera, Vector(loc))
    return [round(p.x, 4), round(1 - p.y, 4)]

# ---------------------------------------------------------------- props
def shard(loc, s=.35, c='#ffd27a', light=60):
    """A splinter of the Crown: a cut crystal whose facets each hold a different depth of its own light."""
    n = 6; rings = [(-.72, .20), (-.18, .40), (.42, .34), (.86, .16)]; wob = (1, .82, 1.1, .9, 1.06, .8)
    v = [(math.cos(TAU * (i + k * .5) / n) * r * wob[i], math.sin(TAU * (i + k * .5) / n) * r * wob[i], z + .07 * math.sin(i * 2.3 + k)) for k, (z, r) in enumerate(rings) for i in range(n)] + [(.03, 0, -1.1), (.07, 0, 1.3)]
    f = []
    for k in range(3):
        for i in range(n):
            a, b, d, e = k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i
            f += [(a, b, e), (b, d, e)]
    f += [((i + 1) % n, i, 4 * n) for i in range(n)] + [(3 * n + i, 3 * n + (i + 1) % n, 4 * n + 1) for i in range(n)]
    hue = Vector(col(c)[:3]); deep = hue * hue * .55
    o = mesh([tuple(q * s for q in a) for a in v], f, None, loc=loc); o.rotation_euler = (.1, .22, .5)
    for q, p_ in enumerate((.08, .2, .38, .65, 1.3)):
        m, t, N, L = _new('shard%d' % q); p = N['Principled BSDF']; t_ = q / 4
        k = deep.lerp(hue, min(1, t_ * 1.4)).lerp(Vector((1, 1, 1)), .35 if q == 4 else 0)
        p.inputs['Base Color'].default_value = (*(hue * .2), 1); p.inputs['Roughness'].default_value = .08; p.inputs['Metallic'].default_value = .1
        p.inputs['Coat Weight'].default_value = 1; p.inputs['Emission Color'].default_value = (*k, 1); p.inputs['Emission Strength'].default_value = p_
        o.data.materials.append(m)
    pat = (1, 3, 0, 2, 4, 1, 2, 0, 3, 1, 2, 3, 0, 2)
    for i, p in enumerate(o.data.polygons): p.material_index = pat[(i * 5 + i // 7) % len(pat)]; p.use_smooth = False
    l = lamp('POINT', Vector(loc) + Vector((0, -s * 1.1, 0)), light, c, .15)
    return [o, l]

def lantern(loc, s=1., lit=True, power=40, hang=0):
    br = mat('#4a3114', '#b07a30', scale=8, rough=.35, bump=.2, metal=1)
    with group() as g:
        cyl(.13 * s, .05 * s, (0, 0, 0), br); cyl(.15 * s, .03 * s, (0, 0, -.03 * s), br)
        lathe([(.14 * s, .3 * s), (.15 * s, .33 * s), (.07 * s, .41 * s), (.035 * s, .45 * s), (.035 * s, .48 * s)], br)
        for i in range(6):
            a = TAU * i / 6; cyl(.008 * s, .3 * s, (math.cos(a) * .12 * s, math.sin(a) * .12 * s, .17 * s), br, seg=6)
        tube([(math.cos(a) * .09 * s, 0, (.48 + math.sin(a) * .1) * s) for a in [math.pi * k / 12 for k in range(13)]], .008 * s, br, 6)
        if hang: tube([(0, 0, .58 * s), (0, 0, .58 * s + hang)], .008 * s, br, 6)
        if lit:
            ball(.045 * s, (0, 0, .15 * s), glow('#ffb347', 60), (1, 1, 2), 3)
            lamp('POINT', (0, 0, .2 * s), power, '#ff9d45', .06 * s)
    return place(g.objs, loc)

def candle(loc, h=.18, power=6, s=1.):
    w = mat('#b9a27a', '#e6d6b0', scale=8, rough=.5, bump=.2, sss=.3)
    with group() as g:
        lathe([(.035 * s, 0), (.033 * s, h * .8), (.03 * s, h)], w, seg=12, wobble=.2)
        ball(.012 * s, (0, 0, h + .035 * s), glow('#ffc060', 70), (1, 1, 2.6), 2)
        if power: lamp('POINT', (0, 0, h + .06), power, '#ff9d45', .03)
    return place(g.objs, loc)

def wall_blocks(x0, x1, z0, z1, y, m, bw=.9, bh=.42, depth=.4, skip=None, ax='x', jitter=.03):
    """Masonry made of individually bevelled blocks, merged into one mesh."""
    objs = []; row = 0; z = z0
    while z < z1 - .01:
        x = x0 - (bw * .5 if row % 2 else 0)
        while x < x1:
            w = bw * R.uniform(.8, 1.2); a, b = max(x, x0), min(x + w, x1)
            if skip:
                cs = [bool(skip(p, q)) for p in (a, (a + b) / 2, b) for q in (z, z + bh)]
                if any(cs) and not all(cs):  # trim blocks that straddle an opening
                    nx_, nz_ = 6, 3
                    for i in range(nx_):
                        for j in range(nz_):
                            p = a + (b - a) * (i + .5) / nx_; q = z + bh * (j + .5) / nz_
                            if not skip(p, q):
                                e = ((b - a) / nx_ + .002, depth, bh / nz_ + .002)
                                objs.append(box(e if ax == 'x' else (e[1], e[0], e[2]), (p, y, q) if ax == 'x' else (y, p, q), m, bevel=0))
                    x += w; continue
            if b - a > .06 and not (skip and skip((a + b) / 2, z + bh / 2)):
                d = depth + R.uniform(-jitter, jitter) * 2
                c = ((a + b) / 2, y, z + bh / 2) if ax == 'x' else (y, (a + b) / 2, z + bh / 2)
                sz = (b - a - .015, d, bh - .015) if ax == 'x' else (d, b - a - .015, bh - .015)
                objs.append(box(sz, c, m, bevel=.03, rough=jitter * .5))
            x += w
        z += bh; row += 1
    return join(objs) if objs else None

def arch_blocks(cx, y, z, r, m, depth=.6, n=13, thick=.45, a0=0., a1=math.pi):
    objs = []
    for i in range(n):
        a = a0 + (a1 - a0) * (i + .5) / n; w = (a1 - a0) * (r + thick / 2) / n - .02
        objs.append(box((thick, depth + (.08 if i == n // 2 else 0), w), (cx + math.cos(a) * (r + thick / 2), y, z + math.sin(a) * (r + thick / 2)), m, rot=(0, -a, 0), bevel=.03, rough=.01))
    return join(objs)

def column(loc, h=4., r=.4, m=None, broken=False, flute=12):
    with group() as g:
        box((r * 3, r * 3, r * .5), (0, 0, r * .25), m, bevel=.04)
        lathe([(r * 1.35, r * .5), (r * 1.4, r * .7), (r * 1.1, r * .9), (r * 1.18, r * 1.05), (r, r * 1.2)], m, seg=36)
        v, f, seg, n = [], [], flute * 6, 14
        top = h if not broken else h * .9
        for j in range(n + 1):
            for i in range(seg):
                a = TAU * i / seg; k = j / n
                rr = r * (1 - .1 * k) * (1 - .07 * abs(math.sin(a * flute / 2)) ** .5 * -1 - .07)
                z = r * 1.2 + (top - r * 1.2) * k
                if broken and j == n: z += r * 1.1 * noise.noise((math.cos(a) * 1.3, math.sin(a) * 1.3, h)) + r * .7 * math.cos(a)
                v.append((rr * math.cos(a), rr * math.sin(a), z))
        for j in range(n):
            for i in range(seg): f.append((j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i))
        f.append(tuple(n * seg + i for i in range(seg))); mesh(v, f, m, True)
        if not broken:
            lathe([(r * .95, h), (r * 1.1, h + r * .15), (r * 1.4, h + r * .5)], m, seg=36)
            box((r * 3, r * 3, r * .4), (0, 0, h + r * .7), m, bevel=.04)
    o = join(g.objs); o.location = loc
    return o

def planks(w, d, loc, m, n=8, t=.06, along='y', rough=.01, gap=.015):
    objs = []
    for i in range(n):
        q = w / n; c = -w / 2 + q * (i + .5)
        sz = (q - gap, d * R.uniform(.98, 1), t); p = (c, 0, R.uniform(-.008, .008))
        if along == 'x': sz = (sz[1], sz[0], t); p = (0, c, p[2])
        objs.append(box(sz, p, m, bevel=.008, rough=rough))
    o = join(objs); o.location = loc
    return o

# ---------------------------------------------------------------- render
def setup(w=1600, h=900, samples=96, exposure=0., look='AgX - Medium High Contrast', bounces=6):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; c = s.cycles
    c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .04
    c.max_bounces = bounces; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 6; c.volume_bounces = 0
    c.sample_clamp_indirect = 4; c.caustics_reflective = False; c.caustics_refractive = False
    c.use_denoising = True
    try: c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    except Exception as e: print('denoise', e)
    s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100
    s.render.image_settings.file_format = 'PNG'
    for a, b in (('view_transform', 'AgX'), ('look', look)):
        try: setattr(s.view_settings, a, b)
        except Exception as e: print(a, e)
    s.view_settings.exposure = exposure
    s.render.use_persistent_data = True

def render(path, region=None):
    s = bpy.context.scene
    s.render.use_border = bool(region); s.render.use_crop_to_border = bool(region)
    if region:
        x0, y0, x1, y1 = region
        s.render.border_min_x = x0; s.render.border_max_x = x1; s.render.border_min_y = 1 - y1; s.render.border_max_y = 1 - y0
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
