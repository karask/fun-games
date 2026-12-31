"""The eighteen places of The Shattered Crown, plus the cover. Each function builds one scene and returns
   spots  {id: 3-D point}  tappable things, projected to picture coordinates
   layers {state: (show, hide, box)}  objects that differ between game states, rendered as patches"""
from kit import *
import people as P
from people import ss

def sun(rot, e, c, size=.03):
    o = lamp('SUN', (0, 0, 10), e, c, size); o.rotation_euler = [math.radians(a) for a in rot]; return o

def cottage(loc, w=2.2, d=1.7, h=1.25, rot=0., slate=('#231a14', '#6a5444'), wall=('#7a6a52', '#b3a182'), windows=(-.55, .55), door=0., light=9):
    """Small timbered house: plaster gables, overlapping shingles, chimney, lit windows. Front faces -y."""
    with group() as g:
        pl = mat(*wall, scale=2.5, bump=.5); tm = wood('#1c120b', '#5a3c24', 3); sl = mat(*slate, scale=5, rough=.9, bump=.8); st = stone('#3a3734', '#8a837a', None, 1.4)
        rise = d * .62; ang = math.atan2(rise, d / 2 + .0)
        box((w + .12, d + .12, .22), (0, 0, .06), st, bevel=.04); box((w, d, h), (0, 0, h / 2 + .1), pl)
        for s in (-1, 1):
            mesh([(s * w / 2, -d / 2, h + .1), (s * w / 2, d / 2, h + .1), (s * w / 2, 0, h + .1 + rise), (s * (w / 2 - .06), -d / 2, h + .1), (s * (w / 2 - .06), d / 2, h + .1), (s * (w / 2 - .06), 0, h + .1 + rise)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], pl)
            for y in (-1, 1): box((.09, .09, h), (s * (w / 2 + .005), y * (d / 2 + .005), h / 2 + .1), tm, bevel=.015)
            box((.07, d + .05, .09), (s * (w / 2 + .02), 0, h + .1), tm, bevel=.015); box((.06, .08, rise * .95), (s * (w / 2 + .02), 0, h + .1 + rise * .47), tm, bevel=.01)
        for z in (.2, h + .08): box((w + .08, .07, .09), (0, -d / 2 - .02, z), tm, bevel=.015)
        L_ = math.hypot(d / 2, rise) + .24; rows = 9
        for s in (-1, 1):
            n = Vector((0, s * math.sin(ang), math.cos(ang))); dn = Vector((0, s * math.cos(ang), -math.sin(ang)))
            for k in range(rows):
                c = Vector((0, 0, h + .13 + rise)) + dn * (L_ * (k + .5) / rows) + n * .045; cols = int(w * 6)
                for i in range(cols + 1): x = -w / 2 - .12 + (w + .24) * (i + (.5 if k % 2 else 0)) / (cols + .5); box(((w + .24) / cols * .96, L_ / rows * 1.35, .03), (x, c.y, c.z + R.uniform(0, .012)), sl, (-s * (ang - .07), R.uniform(-.03, .03), R.uniform(-.04, .04)), .006)
        tube([(-w / 2 - .16, 0, h + .2 + rise), (w / 2 + .16, 0, h + .2 + rise)], .05, tm, 8)
        cx = w * .28; wall_blocks(cx - .17, cx + .17, h + .4, h + rise + .6, d * .12, st, .17, .11, .34); box((.42, .42, .07), (cx, d * .12, h + rise + .62), st, bevel=.02)
        y = -d / 2 - .02; gl = glow('#ffb45a', light)
        if door is not None: box((.42, .05, .86), (door, y, .55), wood('#24160d', '#5f3c22', 6)); [box((.06, .08, .92), (door + s * .24, y - .01, .57), tm, bevel=.01) for s in (-1, 1)]; box((.56, .09, .07), (door, y - .01, 1.02), tm, bevel=.01); box((.6, .3, .08), (door, y - .14, .06), st, bevel=.02)
        for x in windows:
            box((.32, .02, .36), (x, y - .01, .78), gl, bevel=0); [box((.045, .06, .46), (x + s * .18, y - .02, .78), tm, bevel=.01) for s in (-1, 1)]; [box((.42, .07, .045), (x, y - .02, .78 + s * .2), tm, bevel=.01) for s in (-1, 1)]; box((.02, .05, .36), (x, y - .025, .78), tm, bevel=0); box((.32, .05, .02), (x, y - .025, .78), tm, bevel=0)
    return place(g.objs, loc, rot)

def ruined_village():
    f = lambda x, y: .3 * fbm(x, y, .2) + .07 * fbm(x, y, 1.1) + .10 * max(0, abs(x) - 2.2) + .015 * y
    terrain(f, mat('#15110f', '#4b4039', scale=1.3, rough=.95, bump=1, top='#6b625a', topmin=.88, bdist=.12), (-20, 20), (-6, 45), .2)
    ch = mat('#060504', '#241a14', scale=3, rough=.7, bump=1, stretch=(4, 4, .8), bdist=.06); st = stone('#2b2724', '#77706a', None, 1.6)
    def ruin(x, y, r, w=3.4, d=3., h=2.6, seed=0):
        with group() as g:
            wall_blocks(-w / 2, w / 2, 0, h, d / 2, st, .55, .3, .34, lambda a, z: z > h * (.55 + .5 * noise.noise((a * .9, seed, 0))) or (abs(a - .3) < .42 and .7 < z < 1.7))
            wall_blocks(-d / 2, d / 2, 0, h, -w / 2, st, .55, .3, .34, lambda a, z: z > h * (.4 + .6 * noise.noise((a * .8, seed, 5))), 'y')
            wall_blocks(-w / 2, -.45, 0, h * .5, -d / 2, st, .55, .3, .34, lambda a, z: z > h * (.3 + .4 * noise.noise((a, seed, 9))))
            for sx in (-w / 2, 0, w / 2):
                tube([(sx, d / 2, h * .5), (sx + R.uniform(-.2, .2), .1, h * R.uniform(1.25, 1.6))], [.1, .07], ch, 8, bark=.4)
                if R.random() < .7: tube([(sx, -d / 2, h * R.uniform(.2, .8)), (sx, .1, h * 1.4)], [.09, .05], ch, 8, bark=.4)
            tube([(-w / 2, .1, h * 1.35), (w * .3, .1, h * 1.5)], [.1, .06], ch, 8, bark=.4)
            for _ in range(9): box((R.uniform(.7, 2), .12, .1), (R.uniform(-w / 2, w / 2), R.uniform(-d / 2, d / 2), R.uniform(.1, .4)), ch, (R.uniform(-.4, .4), R.uniform(-.5, .5), R.uniform(0, 3)))
        return place(g.objs, (x, y, f(x, y) - .1), r)
    ruin(-4.4, 4.6, .35, seed=1); ruin(4.6, 5.6, -.45, 3.8, 3.2, 3., 2); ruin(-5.6, 12, .2, seed=3); ruin(5.2, 13.5, -.1, seed=4)
    # the one standing gable, with the rune-shaped scorch
    with group() as g:
        pw = mat('#6b6052', '#b5a68f', scale=1.6, rough=.95, bump=.8)
        wall_blocks(-1.7, 1.7, 0, 3.0, 0, pw, .5, .27, .3, lambda a, z: z > 2.55 - .55 * abs(a) + .45 * noise.noise((a * 1.7, 3, 0)))
        soot = mat('#050403', '#1a1310', scale=5, rough=1, bump=.6); em = glow('#ff6a24', 2.2)
        for k in range(46):
            a = R.uniform(0, TAU); l = R.uniform(.35, 1.15) * (1 if R.random() < .6 else .6); w0 = R.uniform(.05, .13)
            tube([(math.cos(a) * .1, -.155, 1.25), (math.cos(a) * l * .5, -.16, 1.25 + math.sin(a) * l * .45), (math.cos(a) * l, -.15, 1.25 + math.sin(a) * l * .9)], [w0, w0 * .7, .006], soot, 6)
        for a, b in (((0, 1.72), (0, .74)), ((0, 1.72), (-.32, 1.17)), ((0, 1.72), (.32, 1.17)), ((-.32, 1.17), (.32, 1.17))):
            tube([(a[0] + (b[0] - a[0]) * t + R.uniform(-.012, .012), -.27, a[1] + (b[1] - a[1]) * t) for t in [k / 7 for k in range(8)]], [R.uniform(.006, .016) for _ in range(8)], em, 6)
        for s in (-1, 1): tube([(s * 1.62, -.1, -.2), (s * 1.6, -.1, 2.5 - s * .5)], .09, ch, 8, bark=.4)
        tube([(-1.6, -.1, 2.6), (.9, .4, 3.3)], [.09, .05], ch, 8, bark=.4); tube([(1.6, -.1, .3), (.4, -.9, .05)], .07, ch, 8, bark=.4)
    place(g.objs, (2.35, 2.2, f(2.35, 2.2) - .1), -.28)
    for _ in range(80):
        x, y = R.uniform(-7, 7), R.uniform(-3, 12)
        if abs(x) > .9: rock(R.uniform(.05, .2), (x, y, f(x, y)), st, sub=2)
    for x, y in ((-2.4, 2.6), (-3.6, 5), (4.2, 5.2), (-1.7, 6.4), (3.1, 8.5), (-5, 11)):
        for _ in range(14): ball(R.uniform(.02, .05), (x + R.gauss(0, .3), y + R.gauss(0, .3), f(x, y) + .04), glow('#ff5a18', R.uniform(4, 22)), sub=1)
        lamp('POINT', (x, y, f(x, y) + .35), 26, '#ff6a24', .2)
    # belongings
    cp = iron('#1a1512', '#5a4a3c'); lathe([(.05, 0), (.2, .04), (.25, .18), (.2, .3), (.22, .33)], cp, (-1.25, .5, f(-1.25, .5)), rot=(.6, .3, 0))
    doll = cloth('#6d3d36', '#9a6358'); ball(.075, (1.02, -.35, f(1.02, -.35) + .1), cloth('#a08a6c'), sub=3); lathe([(.12, 0), (.05, .2)], doll, (1.02, -.33, f(1.02, -.33) + .02), rot=(1.35, 0, .5), folds=6, fold=.2)
    dead = [tree((x, y, f(x, y)), h, .22, mat('#0c0a09', '#2b231e', scale=3, bump=.9, stretch=(3, 3, .7)), None, depth=3, seed=s) for x, y, h, s in ((-7.5, 8, 7, 4), (7.8, 9, 7, 5), (-2.8, 17, 8, 6), (3.2, 21, 8, 7))]
    # Aldric's untouched hut, far left, one window lit
    hx, hy = -1.9, 10.5; cottage((hx, hy, f(hx, hy) + .02), 2.2, 1.8, 1.3, .3, windows=(.6,), door=-.35, light=5); lamp('POINT', (hx + .7, hy - 1.5, f(hx, hy) + .9), 26, '#ffab52')
    world('#26344a', '#e8945c', .6, pow_=.4); fog(.008, '#dcc4b8', (60, 60, 14), (0, 24, 6)); sun((-74, 0, 24), 5, '#ffc090', .04); lamp('AREA', (-3, -4, 5), 330, '#a8c0e8', 4, (0, 4, .5))
    sun((50, 20, 0), .25, '#8fa8c8', .5)
    camera((0, -4.6, 1.5), (0, 6, 1.75), 27)
    # the morning you wake: Mira under the beams, and Aldric coming through the smoke
    with group() as mi: P.trapped((-1.75, .75, f(-1.0, .75) + .1), .1); lamp('POINT', (-.35, -.35, f(-.4, 0) + .75), 16, '#ffc89a', .3)
    with group() as al: P.standing(P.aldric, 'kind', (.62, 3.0, f(.62, 3.0)), -.12, arms=((.4, -.3, 1.05), (-.36, -.34, 1.02))); tube([(1.06, 2.62, f(1.0, 2.6)), (1.04, 2.68, .9), (1.02, 2.72, 1.75)], [.022, .026, .035], wood('#3a2614', '#8a6238'), 8, bark=.6)
    return dict(exp=.95, spots={'burn_marks': (2.3, 2.1, 1.45), 'rune': (-.55, -1.8, .55), 'exit:west': (-1.8, 9.6, 1.35), 'exit:north': (.6, 14, 1.2), 'exit:south': (-1.9, 1.2, .5), 'mira': (-.55, .75, .85), 'aldric_village': (.62, 2.9, 1.5)},
        layers={'mira': (mi.objs, [], None), 'aldric': (al.objs, [], None)})

def elders_hut():
    wl = wood('#2a1b10', '#7a5a38', 2, 'x'); pl = mat('#6a5b45', '#a08d6d', scale=2.4, rough=.95, bump=.5)
    planks(7, 6, (0, 1, 0), wood('#23150c', '#6a472a', 2, 'y'), 18)
    box((7, .2, 3.6), (0, 3.4, 1.7), pl); box((.2, 7, 3.6), (-3.3, .5, 1.7), pl); box((.2, 7, 3.6), (3.3, .5, 1.7), pl)
    for x in (-3.15, -1.1, 1.15, 3.15): tube([(x, 3.27, 0), (x, 3.27, 3.4)], .11, wood('#1c110a', '#51351f'), 8, bark=.2)
    for y in (-.6, 1.2, 3): tube([(-3.4, y, 2.85), (3.4, y, 2.85)], .13, wood('#1c110a', '#51351f', 2, 'x'), 10, bark=.2)
    box((7, 7, .1), (0, .5, 3.3), wl)
    parch = mat('#8f7a50', '#cdb98a', scale=3, rough=.95, bump=.2); ink = mat('#2a2118'); bl = mat('#16233d', '#2a3f63', scale=3, rough=.9, bump=.2); sil = mat('#cbb37a', rough=.4, metal=.6, bump=0, emit='#e8cf90', power=.5)
    def chart(x, z, w, h, m, pts, dot):
        box((w, .012, h), (x, 3.27, z), m, bevel=.003, rough=.01)
        for a, b in zip(pts, pts[1:]): tube([(x + a[0] * w, 3.258, z + a[1] * h), (x + b[0] * w, 3.258, z + b[1] * h)], .004, dot, 4)
        for a in pts: ball(.022, (x + a[0] * w, 3.258, z + a[1] * h), dot, (1, .3, 1), 2)
        for k in (.18, .3, .42):
            tube([(x + math.cos(t) * h * k, 3.26, z + math.sin(t) * h * k) for t in [TAU * i / 40 for i in range(41)]], .0025, dot, 4)
    chart(-.02, 1.95, 1.75, 1.05, bl, [(-.38, .2), (-.2, -.2), (-.02, .16), (.14, .3), (.3, -.05), (.2, -.32), (-.02, .16)], sil)
    chart(-1.75, 2.05, .8, .9, parch, [(-.3, .3), (0, .1), (.3, .32), (.1, -.3)], ink); chart(-1.95, 1.2, .6, .5, parch, [(-.3, 0), (.2, .3), (.3, -.2)], ink)
    # desk with scrolls
    dk = wood('#2b170b', '#7c4f2a', 2, 'x'); box((2.1, .85, .07), (-1.35, 2.55, .8), dk)
    for x in (-2.3, -.4):
        for y in (2.2, 2.9): box((.08, .08, .8), (x, y, .4), dk)
    for row, n in ((0, 5), (1, 4), (2, 3)):
        for i in range(n): cyl(.048, .5, (-2.12 + i * .1 + row * .05, 2.6, .885 + row * .085), parch, rot=(math.pi / 2, 0, R.uniform(-.06, .06)), wobble=.05)
    box((.62, .45, .008), (-1.2, 2.4, .842), parch, (0, 0, .15), .002, .006)
    for i in range(7): box((.42 * R.uniform(.6, 1), .004, .001), (-1.2, 2.24 + i * .05, .848), ink, (0, 0, .15), 0)
    for i, c in enumerate(('#5a2320', '#23403a', '#4a3a1c')): box((.34, .25, .06), (-.62, 2.62, .87 + i * .062), mat(c, bump=.2), (0, 0, .2 * i - .1), .008)
    ball(.12, (-.62, 2.62, 1.18), mat('#23344a', '#9a8455', scale=5, rough=.35, bump=.2, coat=.4), sub=5); tube([(-.62 + math.cos(a) * .15, 2.62, 1.18 + math.sin(a) * .15) for a in [TAU * i / 24 for i in range(25)]], .008, gold(), 6)
    candle((-1.7, 2.38, .84), .2, 16); candle((-1.58, 2.33, .84), .12, 0); candle((-.95, 2.75, .84), .15, 9)
    # herbs, shelf and jars
    for i in range(6):
        with group() as g: leaf_cloud([(0, 0, -.2)], leafy(R.choice(('#5e6b38', '#6b5a2c', '#4b5a40'))), 60, .09, .06, 2); tube([(0, 0, 0), (0, 0, -.12)], .012, ink, 5)
        place(g.objs, (-2.8 + i * .5, 1.25, 2.72), 0)
    # doorway to the ashen village
    dr = wood('#1d1109', '#5a3b22'); st = stone('#3a3a38', '#77756c')
    arch_blocks(2.05, 3.26, 1.55, .55, st, .3, 9, .22)
    for s in (-1, 1): wall_blocks(2.05 + s * .66 - .11, 2.05 + s * .66 + .11, 0, 1.55, 3.26, st, .24, .26, .3)
    sky = backdrop([(0, '#2a1c16'), (.2, '#5a3626'), (.36, '#d88a58'), (.62, '#7a7286'), (1, '#3a4a66')], .8, 0, 2.1)
    box((1.1, .04, 1.55), (2.05, 3.29, .77), sky, bevel=0); ball(.55, (2.05, 3.31, 1.55), sky, (1, .06, 1))
    bk = mat('#0a0807', '#1a1310'); box((1.1, .01, .42), (2.05, 3.262, .21), mat('#1c1411', '#3a2a20'), bevel=0)
    for x, h, w, a_ in ((1.62, .95, .035, .05), (1.8, .7, .03, -.1), (2.28, 1.12, .03, .06), (2.46, .82, .035, -.04), (1.71, .9, .025, 1.35), (2.36, 1.02, .025, 1.75)): box((w, .012, h if abs(a_) < 1 else .4), (x, 3.256, (.35 + h) / 2 if abs(a_) < 1 else h - .05), bk, (0, a_, 0), 0)
    for i in range(16): box((.075, .012, .045), (1.6 + (i % 8) * .055, 3.254, .4 + (i // 8) * .05), bk, bevel=0)
    for i in range(12): ball(.008, (R.uniform(1.65, 2.5), 3.25, R.uniform(.32, .46)), glow('#ff7a2a', 8), sub=1)
    # rug and chair
    lathe([(1.25, 0), (1.25, .02)], mat('#4a1f1a', '#7d3a2a', scale=6, rough=1, bump=.6), (.85, .9, .035), 60, scale=(1.25, .85, 1), smooth=False); lathe([(.95, 0), (.95, .024)], mat('#2a3440', '#4c5a66', scale=6, rough=1, bump=.6), (.85, .9, .036), 60, scale=(1.25, .85, 1), smooth=False)
    with group() as g:
        w = wood('#25140a', '#6f4626')
        box((.72, .66, .08), (0, .1, .48), w); box((.72, .08, 1.5), (0, .42, .78), w); [box((.08, .08, .5), (x, y, .25), w) for x in (-.32, .32) for y in (-.18, .4)]
        for s in (-1, 1): box((.08, .62, .07), (s * .37, .08, .74), w); ball(.07, (s * .33, .42, 1.55), w, sub=3)
        with group() as old: P.standing(P.aldric, 'kind', (0, .08, .12), 0, sit=True, arms=((.3, -.42, .82), (-.3, -.42, .82)))
    place(g.objs, (.62, 1.35, .02), -.18)
    with group() as stf: tube([(1.32, .95, .03), (1.36, 1.35, 1.0), (1.38, 1.5, 1.75)], [.022, .026, .035], wood('#3a2614', '#8a6238'), 8, bark=.6); tube(curve_pts([(1.38, 1.5, 1.72), (1.47, 1.5, 1.86), (1.4, 1.5, 1.95), (1.32, 1.5, 1.86)], 12), .025, wood('#3a2614', '#8a6238'), 8, bark=.5)
    tube(curve_pts([(1.36, 3.25, 2.05), (1.36, 3.05, 2.2), (1.36, 2.9, 2.15)], 8), .014, iron(), 6)
    with group() as g: lantern((1.36, 2.9, 1.57), 1.0, True, 34)
    chk = mat('#b9b2a2', '#f0ece0', scale=30, rough=1, bump=.6); tube([(1.45 + i * .1, 2.98 + .012 * math.sin(i * 2.1), .036) for i in range(13)], [.016 + .005 * math.sin(i * 3.3) for i in range(13)], chk, 6)  # chalk line across the sill
    lamp('AREA', (-.6, -2.6, 2.9), 170, '#ffe2c4', 2.5, (.3, 2, 1)); lamp('AREA', (2.6, -.5, 2.6), 60, '#b8ccec', 1.2, (.3, 1.6, 1)); lamp('POINT', (1.9, 2.5, 1.4), 9, '#9fb6d8', .3)
    world('#0c1016', '#1a1c22', .3)
    camera((.1, -2.75, 1.45), (.05, 3, 1.28), 26)
    return dict(exp=.55, spots={'scrolls': (-1.9, 2.5, 1.0), 'star_charts': (-.02, 3.2, 2.1), 'lantern': (1.36, 2.9, 1.75), 'aldric_village': (.6, 1.2, 1.25), 'threshold': (2.3, 2.98, .05), 'exit:east': (2.05, 3.2, 1.0)}, layers={'lantern': (g.objs, [], None), 'gone': ([], old.objs + stf.objs, None)})

def whispering_woods():
    f = lambda x, y: .55 * fbm(x, y, .14) + .12 * fbm(x, y, .7) + .05 * abs(x) * (abs(x) > 1.5) + .02 * y
    terrain(f, mat('#1d2417', '#4f5230', scale=1.6, rough=.95, bump=.9, bdist=.12), (-18, 18), (-7, 40), .2)
    bark = mat('#4b5251', '#ccd2ca', scale=2.4, rough=.75, bump=.9, stretch=(3, 3, .7), top='#48662d', topmin=.62, bdist=.1); lv = leafy('#6f9558')
    T = [tree((0, 0, 0), R.uniform(9, 12), R.uniform(.38, .6), bark, lv, depth=3, seed=i, leafn=150, leafs=.2, first=.45) for i in range(4)]
    path = lambda x, y: abs(x - .5 * math.sin(y * .35))
    for i, (x, y) in enumerate([(-3.6, 1.5), (4.1, .8), (-6.2, 5), (6.6, 5.5), (-2.8, 9), (3.4, 10.5), (-8, 11), (8.6, 12), (-5, 16), (5.6, 17), (-1.9, 21), (2.6, 24), (-10, 20), (11, 21), (-7, 27), (7.5, 28), (-3.8, 33), (4, 36)]): copy(T[i % 4], (x, y, f(x, y)), (0, 0, R.uniform(0, 6)), R.uniform(.9, 1.25))
    for o in T: o.location = (0, -90, 0)
    gr = leafy('#6a8a40'); grass(f, gr, 30000, (-8, 8), (-4, 16), .2, lambda x, y: path(x, y) > .55 + .3 * fbm(x, y, 1))
    for _ in range(34):
        x, y = R.uniform(-7, 7), R.uniform(-3, 14)
        if path(x, y) > 1.2: fern((x, y, f(x, y)), gr, R.uniform(.4, .9))
    st = stone('#4a504c', '#959a8c', '#587a38', .9); rock(.75, (2.0, 1.0, f(2.0, 1.0) + .2), st); rock(.3, (1.6, -.3, f(1.6, -.3) + .05), st); rock(.5, (-2.2, -.8, f(-2.2, -.8) + .1), st)
    for _ in range(12):
        x = R.choice((-1, 1)) * R.uniform(1.1, 3); y = R.uniform(-1.5, 3); mushroom((x, y, f(x, y)), mat('#8a5a34', '#c98f5a', rough=.4, bump=.1), mat('#cfc2a4'), R.uniform(.1, .2))
    # carved runes glowing on the silver bark
    em = glow('#7fe8b8', 2.4); cx, cy = -2.93, .98
    for i, z in enumerate((1.25, 1.6, 1.95)):
        q = [((0, .12), (0, -.12)), ((0, .02), (.09, .1)), ((0, .02), (-.09, .1))] if i == 0 else [((math.cos(a) * .1, math.sin(a) * .1), (math.cos(a + 2.51) * .1, math.sin(a + 2.51) * .1)) for a in [k * TAU / 5 for k in range(5)]] if i == 1 else [((-.08, -.1), (.02, .02)), ((.05, .1), (.08, -.06))]
        for a, b in q: tube([(cx + a[0], cy - .0, z + a[1]), (cx + b[0], cy, z + b[1])], .011, em, 5)
    hx, hy = .95, .9; hz = f(hx, hy)
    with group() as g:
        hl = mat('#2b7f9a', '#8fe6f2', scale=6, rough=.4, bump=.2, emit='#58d8f0', power=1.6)
        for i in range(12):
            a = TAU * i / 12; l = .28 * R.uniform(.7, 1.1); c = curve_pts([(0, 0, 0), (math.cos(a) * l * .4, math.sin(a) * l * .4, l * .95), (math.cos(a) * l, math.sin(a) * l, l * .7)], 8)
            v = []; s = Vector((-math.sin(a), math.cos(a), 0))
            for k, q in enumerate(c): w = .05 * math.sin(math.pi * (k + .3) / 9); v += [q - s * w, q + s * w]
            mesh([Vector((hx, hy, hz)) + q for q in v], [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(8)], hl, True)
        lamp('POINT', (hx, hy - .15, hz + .4), 9, '#6fe4ff', .1)
    world('#4f8480', '#d8dfa8', .6); fog(.024, '#e2ecc0')
    sun((-50, 17, 0), 15, '#ffeec0', .02); lamp('AREA', (0, -6, 6), 330, '#cfe4e0', 6, (0, 3, 1))
    camera((0, -5.4, 1.5), (0, 6, 2.2), 27)
    return dict(exp=.8, spots={'silver_bark': (-3, 1, 1.6), 'whispers': (.2, 14, 4.2), 'healing_herb': (hx, hy, hz + .25), 'exit:south': (-.2, 9, 1), 'exit:east': (2.3, 4, 1.3)}, layers={'healing_herb': (g.objs, [], None)})

def ancient_shrine():
    f = lambda x, y: .25 * fbm(x, y, .2) + .05 * fbm(x, y, 1) + .12 * max(0, math.hypot(x, y - 4) - 5)
    terrain(f, mat('#1c2618', '#51602f', scale=1.8, rough=.95, bump=.9, bdist=.1), (-20, 20), (-7, 36), .2)
    st = stone('#4d5552', '#a6aca2', '#4f7034', 1.1, topmin=.7); em = glow('#6fe8b4', 2.2); lv = leafy('#456a46'); bark = mat('#2d2a22', '#6d6654', scale=3, bump=.9, stretch=(3, 3, .7), top='#3c5426')
    def rune(x, y, z, r, s=.16):
        with group() as g:
            for _ in range(4):
                p = [Vector((R.choice((-1, 0, 1)) * s * .5, 0, R.choice((-1, 0, 1)) * s)) for _ in range(2)]
                if p[0] != p[1]: tube(p, .013, em, 5)
        place(g.objs, (x, y, z), r)
    for i in range(9):
        a = math.radians(-32 + i * 30.5); x, y = 4.3 * math.cos(a), 4.6 + 4.3 * math.sin(a); h = R.uniform(2.6, 3.9); r = math.atan2(y - 4.6, x) - math.pi / 2
        o = box((1.0, .55, h), (0, 0, h / 2 - .3), st, bevel=.0); s = o.modifiers.new('s', 'SUBSURF'); s.subdivision_type = 'SIMPLE'; s.levels = s.render_levels = 5
        o = join([o])
        for v in o.data.vertices:
            k = (v.co.z + .3) / h; v.co.x *= 1 - .28 * k; v.co += Vector((noise.fractal(v.co * 1.3 + Vector((i * 9, 0, 0)), .9, 2, 5), noise.fractal(v.co * 1.3 + Vector((0, i * 9, 0)), .9, 2, 5), noise.noise(v.co + Vector((i, 0, 0))))) * .09
        o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.location = (x, y, f(x, y)); o.rotation_euler = (R.uniform(-.06, .06), R.uniform(-.08, .08), r)
        if 0 < i < 8:
            for k in range(3): rune(x - math.cos(a) * .36, y - math.sin(a) * .36, f(x, y) + .9 + k * .5, r)
    # altar with three rings
    ax, ay = 0, 2.6; az = f(0, 2.6)
    lathe([(1.7, 0), (1.7, .16), (1.45, .17), (1.45, .32), (1.2, .33), (1.2, .46)], st, (ax, ay, az - .05), 48, smooth=False); box((1.9, .9, .75), (ax, ay, az + .75), st, bevel=.06, rough=.03); box((2.2, 1.1, .16), (ax, ay, az + 1.2), st, bevel=.05, rough=.02)
    signs = [[((0, .12), (0, -.13)), ((0, -.02), (.1, -.13)), ((0, -.02), (-.1, -.13)), ((0, .12), (.05, .06))], [((math.cos(a) * .13, math.sin(a) * .13), (math.cos(a + 2.513) * .13, math.sin(a + 2.513) * .13)) for a in [math.pi / 2 + q * TAU / 5 for q in range(5)]], [((0, .14), (-.09, -.03)), ((-.09, -.03), (0, -.13)), ((0, -.13), (.09, -.03)), ((.09, -.03), (0, .14)), ((0, .04), (0, -.08))]]
    chain = lambda p: list(zip(p, p[1:]))
    closed = [chain([(.05 + math.cos(t) * .13, math.sin(t) * .13) for t in [1.1 + k * 4.1 / 9 for k in range(10)]] + [(.02 + math.cos(t) * .085, math.sin(t) * .1) for t in [4.6 - k * 3. / 7 for k in range(8)]]), [q for j in (-.06, .02, .1) for q in chain([(-.13 + k * .026, j - .02 + .022 * math.sin(k * 1.25)) for k in range(11)])], chain([(-.12, -.09), (-.12, .08), (-.05, 0), (0, .11), (.05, 0), (.12, .08), (.12, -.09), (-.12, -.09)])] # moon, river, crown: what the rings show until they are turned
    def dials(m, w, faces):
        for i in range(3):
            x = (i - 1) * .58; yy = ay - .5; z = az + .76
            tube([(x + math.cos(t) * .21, yy, z + math.sin(t) * .21) for t in [TAU * k / 32 for k in range(33)]], .028, gold(), 8)
            L_ = faces[i]
            for a, b in L_: tube([(x + a[0], yy - .02, z + a[1]), (x + b[0], yy - .02, z + b[1])], w, m, 6)
    with group() as off: dials(mat('#5d6a62', '#9fb0a2', rough=.4), .012, closed)
    with group() as on: dials(glow('#ffb84a', 3), .016, signs); lamp('AREA', (0, ay - .8, az + .8), 14, '#ffc470', .8, (0, ay, az + .8)); lamp('POINT', (0, ay, az + 1.7), 30, '#ffd48a', .3)
    with group() as sh: shard((0, ay, az + 1.85), .3, '#a9f5b5', 45)
    with group() as ky:
        kx = .85; kz = az + 1.0; yy = ay - .62
        for k in range(7): tube([(kx + math.cos(t) * .018, yy, kz + .26 - k * .035 + math.sin(t) * .024) for t in [TAU * q / 8 for q in range(9)]], .005, iron(), 5)
        tube([(kx + math.cos(t) * .055, yy, kz - .03 + math.sin(t) * .055) for t in [TAU * q / 16 for q in range(17)]], .014, gold(), 8); cyl(.014, .24, (kx, yy, kz - .2), gold()); box((.07, .02, .03), (kx + .04, yy, kz - .29), gold(), bevel=.003); box((.05, .02, .025), (kx + .03, yy, kz - .24), gold(), bevel=.003)
    T = [tree((0, 0, 0), 11, .55, bark, lv, depth=3, seed=20 + i, leafn=150, leafs=.2) for i in range(3)]
    for i, (x, y) in enumerate([(-7, 3), (7.2, 4), (-8, 9), (8.5, 10), (-4.5, 13), (4.8, 14), (0, 17), (-10, 15), (10, 17), (-2.5, 21), (3, 22)]): copy(T[i % 3], (x, y, f(x, y)), (0, 0, i * 2.1), R.uniform(.9, 1.2))
    for o in T: o.location = (0, -90, 0)
    gr = leafy('#557a38'); grass(f, gr, 26000, (-8, 8), (-4, 12), .17, lambda x, y: math.hypot(x, y - ay) > 1.8 and fbm(x, y, .8) > -.35)
    for _ in range(18):
        x, y = R.uniform(-7, 7), R.uniform(-2.5, 9)
        if math.hypot(x, y - 3) > 2.6: fern((x, y, f(x, y)), gr, R.uniform(.35, .7))
    world('#0f2233', '#6f9c96', .5); fog(.03, '#bfe0d6'); sun((-38, -14, 0), 5, '#cfe6ff', .02); lamp('AREA', (-3, -5, 5), 260, '#a9c8d8', 4, (0, 3, 1))
    camera((0, -3.6, 1.55), (0, 4, 1.6), 27)
    top = az
    return dict(exp=.85, spots={'standing_stones': (-2.9, 6.8, 2.3), 'altar_runes': (-.75, 2.1, top + 1.22), 'shrine_dials': (0, 2.0, top + .76), 'shard_2': (0, 2.6, top + 1.88), 'ancient_key': (.85, 2, top + .85), 'exit:north': (2.9, 7.4, 1.4)},
        layers={'awake': (on.objs, off.objs, None), 'shard_2': (sh.objs, [], None), 'ancient_key': (ky.objs, [], None)})

def kings_road():
    rd = lambda x, y: abs(x - .02 * y * y * .25 + .3)
    f = lambda x, y: (.35 * fbm(x, y, .12) + .07 * fbm(x, y, .8)) * min(1, max(.12, (rd(x, y) - 1.3) * .8)) + .10 * max(0, rd(x, y) - 1.9)
    terrain(f, mat('#2b2a1b', '#7a7142', scale=1.4, rough=.95, bump=.8, bdist=.1), (-26, 26), (-6, 60), .25)
    st = stone('#5b5850', '#b0a890', '#6a7040', 1.4, topmin=.82)
    for _ in range(900):
        y = R.uniform(-4.5, 30); c = .005 * y * y - .3; x = c + R.uniform(-1.7, 1.7)
        if R.random() < .9: box((R.uniform(.25, .5), R.uniform(.22, .42), .12), (x, y, f(x, y) - .02 + R.uniform(-.015, .02)), st, (R.uniform(-.05, .05), R.uniform(-.05, .05), R.uniform(-.25, .25)), .03, .02)
    # milestone
    mx, my = -1.75, 1.6; mz = f(mx, my)
    with group() as g:
        box((.72, .42, 1.55), (0, 0, .75), st, bevel=.07, rough=.02); cyl(.36, .42, (0, 0, 1.52), st, rot=(math.pi / 2, 0, 0)); d = mat('#2a2822'); box((.95, .6, .2), (0, 0, .06), st, bevel=.04)
        for i, w in enumerate((.34, .42, .26)): box((w, .02, .035), (0, -.215, 1.45 - i * .13), d, bevel=0)
        for s in (-1, 0, 1): box((.05, .02, .12), (s * .09, -.215, 1.68), d, (0, s * .3, 0), 0)
    place(g.objs, (mx, my, mz - .05), .2)
    with group() as hurt: P.fallen_knight((mx + .2, my - .42, mz + .02), .22)
    with group() as heal: P.fallen_knight((mx + .2, my - .42, mz + .02), .22, True)
    copy(g.objs[0], (3.4, 14, f(3.4, 14) + .7)); copy(g.objs[0], (-2.0, 20, f(-2, 20) + .7))
    # sign for the inn
    w = wood('#2d2116', '#80664a'); sx, sy = 2.35, 3.2; sz = f(sx, sy); tube([(sx, sy, sz - .2), (sx + .04, sy, sz + 2.5)], .07, w, 8, bark=.3)
    for z, r, t in ((2.2, .22, 1), (1.85, -.3, -1), (1.5, .5, 1)): box((1.05, .05, .24), (sx + t * .25, sy - .08, sz + z), w, (0, R.uniform(-.06, .06), r), .02, .01)
    gr = leafy('#a39a52'); grass(f, gr, 42000, (-10, 10), (-4, 18), .24, lambda x, y: rd(x, y) > 1.65 or R.random() < .05)
    bark = mat('#2c251c', '#6e6048', scale=3, bump=.9, stretch=(3, 3, .7)); lv = leafy('#a08238')
    T = [tree((0, 0, 0), 7.5, .3, bark, lv, depth=3, seed=40 + i, leafn=120, leafs=.17) for i in range(2)]
    for i, (x, y) in enumerate([(-6.2, 6), (6.8, 8), (-8, 14), (9, 15), (-5, 22), (7, 25), (-12, 24), (13, 27), (-7, 33)]): copy(T[i % 2], (x, y, f(x, y)), (0, 0, i * 1.7), R.uniform(.8, 1.25))
    for o in T: o.location = (0, -90, 0)
    for i in range(14): rock(R.uniform(.2, .5), (R.choice((-1, 1)) * R.uniform(2.6, 6), R.uniform(-1, 12), .1), st)
    # inn on the rise and mountains beyond
    cottage((3.6, 24, f(3.6, 24)), 4.2, 2.6, 2.0, .2, windows=(-1.5, -.8, .8, 1.5), door=0., light=7)
    pk = mat('#4e5a6c', '#8a96a6', scale=.25, rough=1, bump=.5, top='#dfe4ea', topmin=.7, bdist=.8)
    terrain(lambda x, y: -4 + 15 * max(0, 1 - abs(y - 92) / 26) * (.55 + .75 * abs(noise.fractal((x * .035, y * .03, 2), .8, 2.1, 7))) , pk, (-110, 110), (66, 120), 1.2)
    world('#2f5f94', '#f2c88e', .75, pow_=.36); fog(.0045, '#ecd8bc', (260, 130, 24), (0, 55, 11)); sun((-66, 0, -38), 6.5, '#ffd7a0', .03); lamp('AREA', (-2, -5, 4), 170, '#cfd8e6', 4, (-1, 2, .6))
    camera((.15, -3.9, 1.5), (-.1, 6, 1.35), 27)
    return dict(exp=.55, spots={'milestones': (mx + .02, my, mz + 1.6), 'knight_crest': (mx + .28, my - .7, mz + .42), 'wounded_knight': (mx + .22, my - .6, mz + .85), 'exit:north': (3.6, 24, 1.8), 'exit:east': (2.55, 3.1, sz + 1.75), 'exit:west': (-4.3, 9, 1.4), 'exit:south': (.6, -1.2, .1), 'exit:up': (-1, 60, 9)},
        base=hurt.objs, layers={'healed': (heal.objs, hurt.objs, None)})

def crossroads_inn():
    fl = wood('#24160c', '#6b482b', 2, 'y'); planks(9, 9, (0, 1, 0), fl, 20); pl = mat('#4f3f2c', '#8d7554', scale=2, rough=.95, bump=.6); st = stone('#3d3833', '#857a6c'); bm = wood('#170d07', '#4b301b', 2, 'x')
    box((9, .2, 3.6), (0, 4.2, 1.8), pl); wall_blocks(-4.3, 4.3, 0, 1.05, 4.05, st, .5, .26, .2); [box((.2, 9, 3.6), (s * 4.1, 1, 1.8), pl) for s in (-1, 1)]; box((9, 9, .1), (0, 1, 3.35), bm)
    for y in (-1.2, .8, 2.8): tube([(-4.4, y, 3.1), (4.4, y, 3.1)], .15, bm, 10, bark=.2)
    # bar
    bw = wood('#2a160a', '#80502b', 2, 'x'); box((4.2, .75, .1), (.55, 2.0, 1.1), bw, bevel=.03); planks(4, .12, (.55, 1.75, .55), bw, 9)
    p = [o for o in bpy.data.objects][-1]; bpy.data.objects.remove(p)
    for i in range(9): box((.43, .06, 1.02), (-1.2 + i * .44, 1.74, .53), wood('#2a160a', '#6d4424'), bevel=.012)
    tube([(-1.5, 1.6, .22), (2.6, 1.6, .22)], .03, gold(), 8)
    # shelves
    gl = [glass(c, 0, .1) for c in ('#5a8a4a', '#9a5a22', '#3f6f86', '#a53a2a', '#c9a04a')]
    for z in (1.5, 2.02, 2.54):
        box((3.6, .3, .06), (.75, 3.9, z), bw)
        for i in range(17):
            x = -.95 + i * .21; q = R.random()
            if q < .6: lathe([(.055, 0), (.06, .02), (.06, .17), (.022, .23), (.022, .31), (.028, .32)], R.choice(gl), (x, 3.88, z + .03), 16)
            elif q < .85: lathe([(.05, 0), (.065, .1), (.055, .17)], mat('#5c5148', '#a89a86', rough=.4, metal=.4), (x, 3.88, z + .03), 16)
    for i in range(2):
        with group() as g:
            lathe([(.27, -.42), (.35, -.15), (.36, 0), (.35, .15), (.27, .42)], wood('#3a2010', '#8a5a30'), seg=28); [lathe([(r, z - .03), (r, z + .03)], iron(), seg=28) for r, z in ((.345, -.2), (.345, .2), (.29, .38), (.29, -.38))]
        for o in place(g.objs, (0, 0, 0)): o.matrix_world = Matrix.Translation((2.95 + i * .55 - (.0), 3.45, .36)) @ Matrix.Rotation(math.pi / 2, 4, 'X') @ o.matrix_world
    for x in (-.9, .1, 2.0): lathe([(.055, 0), (.07, .03), (.065, .15), (.07, .16)], mat('#4a4038', '#a09078', rough=.35, metal=.7), (x, 1.95, 1.15), 20)
    P.standing(P.innkeeper, 'wary', (.75, 2.75, .06), -.08, ('#6d5a40', '#a08a68'), arms=((.17, -.42, 1.25), (-.17, -.42, 1.22)), hem=.36)
    lathe([(.05, 0), (.066, .03), (.06, .16), (.066, .17)], mat('#6b6156', '#c4b8a2', rough=.25, metal=.9), (.78, 2.26, 1.2), 24); ball(.06, (.86, 2.24, 1.3), cloth('#b8b0a0'), (1, .7, 1), 3, bumpy=.3)
    # hearth
    with group() as g:
        wall_blocks(-1, 1, 0, 3.3, .3, st, .4, .25, .5, lambda a, z: abs(a) < .55 and z < 1.05); arch_blocks(0, .1, .75, .55, st, .5, 9, .24); box((2.3, .7, .14), (0, .05, 1.6), bw, bevel=.03); box((1.2, .1, 1.3), (0, .52, .6), mat('#0a0807'), bevel=0)
        for i in range(5): tube([(-.4, .1 + R.uniform(-.1, .1), .1 + i * .05), (.4, .15 + R.uniform(-.1, .1), .12 + i * .05)], .06, mat('#0b0705', '#2c1a10', bump=1), 8, bark=.5)
        for i in range(26): t = R.random(); ball(.09 * (1.1 - t), (R.uniform(-.3, .3) * (1.1 - t), .1, .25 + t * .55), glow('#ff8a2a' if t > .35 else '#ffc45a', 9 * (1.2 - t)), (.7, .5, 2.1), 2)
        lamp('POINT', (0, -.25, .5), 130, '#ff8038', .2); candle((-.8, 0, 1.67), .2, 6); candle((.75, 0, 1.67), .14, 5)
    place(g.objs, (-3.3, 2.7, 0), 1.15)
    # notice board and poster
    nx = -1.55; box((1.25, .07, .95), (nx, 4.02, 1.85), wood('#3a2413', '#8a6238', 2, 'x')); [box((1.35, .09, .07), (nx, 4.0, 1.85 + s * .5), bm) for s in (-1, 1)]
    pa = [mat(c, d, scale=5, rough=.95, bump=.2) for c, d in (('#8f7d58', '#c4b186'), ('#7d7156', '#ada080'), ('#9a8a6a', '#d0c19a'))]
    for x, z, w, h in ((-.42, .22, .26, .34), (-.4, -.22, .3, .28), (.46, .24, .22, .3), (.44, -.2, .26, .36), (-.12, -.33, .22, .2)): box((w, .008, h), (nx + x, 3.975, 1.85 + z), R.choice(pa), (0, R.uniform(-.12, .12), 0), .002, .008); [box((w * .7, .003, .006), (nx + x, 3.968, 1.85 + z + h * .3 - k * .045), mat('#2a2118'), bevel=0) for k in range(4)]
    with group() as po:
        box((.36, .01, .5), (nx + .03, 3.955, 1.93), pa[2], (0, .03, 0), .002, .006); ik = mat('#1d1510', '#3a2a20')
        ball(.1, (nx + .03, 3.945, 1.93), ik, (.8, .06, 1.05), 4); lathe([(.13, 0), (.05, .1)], ik, (nx + .03, 3.945, 1.77), 20, scale=(1, .06, 1)); [ball(.012, (nx + .03 + s * .032, 3.937, 1.95), glow('#d8a050', 1.2), (1, .4, .6), 2) for s in (-1, 1)]; box((.27, .004, .045), (nx + .03, 3.944, 2.12), mat('#5a1410'), bevel=0); box((.2, .004, .02), (nx + .03, 3.944, 1.72), ik, bevel=0)
    # rope coil by the door
    dx = 3.35; box((1.15, .1, 2.15), (dx, 4.02, 1.07), wood('#1f1209', '#5d3c22')); [box((1.1, .03, .07), (dx, 3.95, z), iron()) for z in (.4, 1.75)]; ball(.045, (dx - .42, 3.93, 1.05), gold(), sub=3); [box((.12, .16, 2.3), (dx + s * .64, 4.0, 1.13), bm) for s in (-1, 1)]
    bpy.context.view_layer.update()
    with group() as rp:
        h = mat('#7a5e34', '#c8a868', scale=20, rough=.95, bump=.9, stretch=(1, 1, 1)); rx = 2.42
        for k in range(6): tube([(rx + math.sin(t) * (.17 + .012 * k), 3.86 - .02 * k, 1.75 - .02 * k + math.cos(t) * (.27 + .012 * k)) for t in [TAU * i / 36 for i in range(37)]], .02, h, 8)
        tube(curve_pts([(rx + .02, 3.75, 2.0), (rx + .09, 3.74, 1.7), (rx + .02, 3.74, 1.35)], 14), .02, h, 8); cyl(.02, .3, (rx, 3.95, 2.02), iron(), rot=(math.pi / 2, 0, 0))
    lantern((-.5, 1.2, 2.25), 1.1, True, 38, .3); lantern((2.0, 1.2, 2.25), 1.1, True, 38, .3)
    # table with stools in the foreground
    for x, y in ((-1.9, .5),): lathe([(.62, 0), (.62, .06)], bw, (x, y, .74), 40, smooth=False); lathe([(.1, 0), (.07, .7)], bw, (x, y, .04)); lathe([(.36, 0), (.1, .1)], bw, (x, y, .02)); candle((x, y, .8), .16, 8); [lathe([(.19, .42), (.19, .47)], bw, (x + a, y + b, 0), smooth=False) or [tube([(x + a + math.cos(t) * .16, y + b + math.sin(t) * .16, 0), (x + a, y + b, .43)], .02, bw, 6) for t in (0, 2, 4)] for a, b in ((.8, -.3), (-.75, .35))]
    lamp('AREA', (.6, -2.4, 2.9), 230, '#ffe0bf', 2.5, (.5, 3, 1.2)); lamp('AREA', (.8, 2.9, 3.0), 70, '#ffd9a8', 2.2, (.8, 3.9, 1.4)); world('#0b0806', '#15100c', .3)
    camera((.35, -2.6, 1.55), (.45, 4, 1.38), 25)
    with group() as mi: P.standing(P.mira, 'wary', (2.85, 1.6, .06), -.45, ('#5a5348', '#94897a'), arms=((.13, -.36, 1.1), (-.13, -.38, 1.12)), hem=.36)
    # everyone who has heard the truth, and five shards on the bar
    with group() as ga:
        P.standing(P.knight, 'calm', (-.72, 1.32, .06), .42, ('#1f242e', '#4a5361'), arms=((.16, -.38, 1.12), (-.16, -.38, 1.12)), hem=.29)
        sl = mat('#4c515a', '#9aa1ab', scale=7, rough=.42, bump=.25, metal=.35); r = .42; c, q = math.cos(r), math.sin(r); K = lambda x, y, z: (-.72 + x * c - y * q, 1.32 + x * q + y * c, .06 + z)
        ball(.25, K(0, -.03, 1.22), sl, (.98, .78, 1.0), 5); [ball(.125, K(k * .235, 0, 1.36), sl, (1.05, 1, .85), 5) for k in (-1, 1)]
        for k in range(3): tube([K(math.cos(t) * (.245 + k * .015), math.sin(t) * (.19 + k * .012), 1.0 - k * .07) for t in [TAU * j / 40 for j in range(41)]], .04, sl, 8)
        mesh([K(-.13, -.235, .9), K(.13, -.235, .9), K(.15, -.27, .42), K(0, -.28, .34), K(-.15, -.27, .42)], [(0, 1, 2, 3, 4)], cloth('#22406a', '#4a74a8'))
        P.standing(P.yarrow, 'kind', (1.95, 1.42, .06), -.36, ('#2c3b30', '#4d5f48'), arms=((.22, -.36, 1.1), (-.22, -.36, 1.1)), hem=.38)
        for i, c in enumerate(('#ffd27a', '#a9f5b5', '#bcd4ff', '#ff9a5a', '#7fe8ff')): shard((.12 + i * .26, 1.86, 1.24), .13, c, 5)
        lamp('POINT', (.65, 1.45, 1.6), 26, '#ffe6c0', .2)
    return dict(exp=.5, spots={'notice_board': (nx - .35, 4, 1.65), 'wanted_poster': (nx + .03, 3.95, 1.95), 'rope': (rx, 3.8, 1.72), 'innkeeper': (.75, 2.7, 1.7), 'mira': (2.8, 1.5, 1.5), 'exit:south': (dx, 3.95, 1.2)}, layers={'mira': (mi.objs, [], None), 'rope': (rp.objs, [], None), 'wanted_poster': (po.objs, [], None), 'gathered': (ga.objs, [], None)})

def dwarven_gate():
    cl = stone('#3e444a', '#8d9296', '#c9ced2', .35, 1.1, topmin=.8); st = stone('#4b5054', '#a3a49c', None, 1.8); ir = mat('#23272a', '#5a5550', scale=5, rough=.42, bump=.35, metal=.85); gd = mat('#6b4a1c', '#c2934a', scale=6, rough=.35, bump=.2, metal=1)
    f = lambda x, y: .12 * fbm(x, y, .4) + .3 * max(0, abs(x) - 3.4) + (.0 if y < 4 else 0)
    terrain(f, cl, (-14, 14), (-6, 8), .2)
    def cliff(x, z): return 6 + 1.6 * noise.fractal((x * .22, z * .22, 4), .8, 2.1, 7) + .22 * z - (1.4 if abs(x) > 5 else 0)
    v, fc = [], []; nx, nz = 150, 70
    for j in range(nz + 1):
        for i in range(nx + 1):
            x = -15 + 30 * i / nx; z = -1 + 15 * j / nz; k = max(abs(x) - 3.5, z - 7.3); y = cliff(x, z); y = max(y, 6.3) if k < 0 else y - .8
            v.append((x, y, z))
    for j in range(nz):
        for i in range(nx): fc.append((j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i))
    mesh(v, fc, cl, True)
    # stepped stone frame
    for k, (w, h, y) in enumerate(((3.5, 6.9, 5.2), (3.05, 6.4, 5.5), (2.65, 5.95, 5.8))):
        for s in (-1, 1): box((.55, 1, h), (s * w, y, h / 2), st, bevel=.05)
        box((w * 2 + .55, 1, .6), (0, y, h + .2), st, bevel=.05)
    for s in (-1, 1): # guardian statues
        with group() as g:
            box((1.3, 1.2, .8), (0, 0, .4), st, bevel=.05); lathe([(.55, .8), (.5, 1.6), (.62, 2.3), (.5, 2.7), (.25, 2.85)], st, seg=8, smooth=False); ball(.33, (0, -.05, 3.05), st, (1, 1, 1.1), 3); lathe([(.3, 2.05), (.34, 2.75), (.12, 2.95)], st, (0, -.28, 0), 7, smooth=False); lathe([(.4, 3.15), (.36, 3.35), (.05, 3.6)], st, seg=8, smooth=False)
            cyl(.06, 2.6, (.0, -.62, 2.0), st, seg=8); box((.8, .1, .5), (0, -.62, 3.2), st, bevel=.06)
            for q in (-1, 1): tube([(q * .55, 0, 2.45), (q * .62, -.35, 1.9), (q * .1, -.62, 2.0 + q * .15)], .15, st, 8)
        place(g.objs, (s * 4.35, 4.2, .1), s * -.2)
    em = glow('#4fb4ff', 2.6)
    def leaf(s, ang):
        with group() as g:
            box((2.35, .3, 5.6), (-s * 1.175, 0, 2.8), ir, bevel=.04)
            for z in (.35, 1.7, 3.9, 5.25): box((2.3, .4, .16), (-s * 1.175, 0, z), gd, bevel=.02)
            for i in range(5):
                for z in (.35, 1.7, 3.9, 5.25): ball(.05, (-s * (.25 + i * .46), -.2, z), gd, sub=2)
            for r in (.95, .72, .45): # nested diamonds
                q = [(0, r), (r * .8, 0), (0, -r), (-r * .8, 0), (0, r)]; tube([(-s * 1.175 + a, -.17, 2.8 + b) for a, b in q], .035, gd, 6)
            for z in (.75, 1.05, 4.3, 4.65, 4.95):
                for i in range(6):
                    x = -s * (.3 + i * .35); [tube([(x + R.choice((-.06, 0, .06)), -.17, z + a), (x + R.choice((-.06, 0, .06)), -.17, z + b)], .012, em, 5) for a, b in ((-.08, .08), (0, .08))]
        return place(g.objs, (s * 2.36, 5.95, 0), ang)
    with group() as shut:
        leaf(-1, 0); leaf(1, 0); lathe([(.42, 0), (.42, .12), (.34, .16)], gd, (0, 5.75, 2.05), 32, (math.pi / 2, 0, 0), False); ball(.09, (0, 5.56, 2.1), mat('#020202'), (1, .5, 1), 3); box((.07, .1, .22), (0, 5.57, 1.97), mat('#020202'), bevel=0)
    with group() as opn:
        leaf(-1, 1.12); leaf(1, -1.12); box((4.6, .1, 5.7), (0, 14, 2.85), mat('#040506'), bevel=0); [box((.3, 8, 6), (s * 2.5, 10, 3), cl) for s in (-1, 1)]; box((5, 8, .3), (0, 10, 5.9), cl); lantern((1.2, 8.4, 2.1), 1.2, True, 200, 2.6); lantern((-1.3, 11, 2.2), 1.2, True, 160, 2.6)
        [box((.3, .3, 5.2), (s * 1.8, y, 2.6), wood()) for s in (-1, 1) for y in (8, 11)]
    for i in range(6): box((6.2 - i * .1, .5, .16), (0, 2.6 + i * .5, .08 + i * .0), st, bevel=.03, rough=.02)
    for _ in range(40): x = R.choice((-1, 1)) * R.uniform(2.6, 8); rock(R.uniform(.15, .6), (x, R.uniform(-1.5, 5), f(x, 0)), cl, sub=3)
    pm, pn = wood('#1d1610', '#4b3b2b'), leafy('#2c4438'); [pine((x, y, f(x, y) - .1), h, pm, pn) for x, y, h in ((-5.6, 1.6, 6), (6, 1.2, 6.5), (-7.6, 3, 8), (7.8, 3, 7))]
    for i in range(9): box((1.2, .34, .18), (3.0 + i * .30, 2.4 + i * .1, .1 + i * .2), st, (0, 0, -.35), .03, .02)
    world('#33485e', '#aebfca', .65); fog(.018, '#cddbe6', (40, 40, 16), (0, 6, 7)); sun((52, 0, -38), 3.4, '#ffe2b8', .05); lamp('POINT', (0, 4.2, 4.6), 70, '#6fc4ff', .8)
    for s in (-1, 1): lamp('POINT', (s * 3.2, 3.0, 2.3), 45, '#ff9c4a', .12); lathe([(.05, 0), (.2, .22), (.24, .26)], ir, (s * 3.2, 3.2, 1.75)); cyl(.04, 1.8, (s * 3.2, 3.2, .9), ir); [ball(.1 * (1.1 - t), (s * 3.2 + R.uniform(-.08, .08), 3.2, 2.0 + t * .42), glow('#ffa040', 12 * (1.2 - t)), (.8, .8, 1.8), 2) for t in (.1, .3, .5, .7, .9)]
    camera((0, -4.9, 1.6), (0, 5, 2.75), 25)
    return dict(exp=.75, spots={'gate_runes': (-1.2, 5.6, 4.6), 'keyhole': (0, 5.6, 2.05), 'exit:up': (4.0, 2.9, 1.3), 'exit:east': (0, 6, 1.1), 'exit:west': (-2.7, .6, .5)}, base=shut.objs, layers={'opened': (opn.objs, shut.objs, None)})

def abandoned_mine():
    rk = stone('#23262a', '#6b665e', None, .9, 1.6); tb = wood('#1f140b', '#6b4c2e')
    v, f = [], []; seg, n = 72, 90
    for j in range(n + 1):
        y = -4 + 18 * j / n; cx = .25 * math.sin(y * .3)
        for i in range(seg):
            a = TAU * i / seg; r = 2.5 + .55 * noise.fractal((math.cos(a) * 1.3, math.sin(a) * 1.3, y * .5), .8, 2.1, 6); x, z = cx + math.cos(a) * r * 1.12, 1.45 + math.sin(a) * r * .95
            v.append((x, y, max(z, .02 + .06 * noise.noise((x * 2, y * 2, 0)))))
    for j in range(n):
        for i in range(seg): f.append((j * seg + i, (j + 1) * seg + i, (j + 1) * seg + (i + 1) % seg, j * seg + (i + 1) % seg))
    mesh(v, f, rk, True)
    for y in (-.6, 2.2, 5.2, 8.6): [tube([(s * 1.95, y, -.1), (s * 1.8, y + R.uniform(-.1, .1), 3.0)], .15, tb, 10, bark=.3) for s in (-1, 1)]; tube([(-2.3, y, 3.0), (2.3, y + .1, 3.05)], .16, tb, 10, bark=.3); [tube([(s * 1.85, y, 2.3), (s * 1.2, y, 3.0)], .08, tb, 8) for s in (-1, 1)]
    ir = mat('#2c1a12', '#7d5238', scale=7, rough=.55, bump=.4, metal=.7)
    for i in range(26): box((1.35, .17, .1), (-.35 + R.uniform(-.03, .03), -3 + i * .5, .07), tb, (0, 0, R.uniform(-.05, .05)), .02, .015)
    [box((.05, 14, .08), (-.35 + s * .42, 3.5, .16), ir, bevel=.01) for s in (-1, 1)]
    with group() as g: # cart
        t = .62; mesh([(-.4, -t, .35), (.4, -t, .35), (.4, t, .35), (-.4, t, .35), (-.55, -t - .15, 1.0), (.55, -t - .15, 1.0), (.55, t + .15, 1.0), (-.55, t + .15, 1.0)], [(0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], ir)
        [cyl(.17, .07, (sx * .42, sy * .38, .22), ir, rot=(0, math.pi / 2, 0)) for sx in (-1, 1) for sy in (-1, 1)]; [rock(R.uniform(.12, .24), (R.uniform(-.35, .35), R.uniform(-.5, .5), .95 + R.uniform(0, .15)), rk, sub=3) for _ in range(14)]; [ball(.05, (R.uniform(-.3, .3), R.uniform(-.5, .4), 1.16), gold(), sub=2, bumpy=.4) for _ in range(6)]
        tube([(-.55, -.77, 1), (.55, -.77, 1), (.55, .77, 1), (-.55, .77, 1), (-.55, -.77, 1)], .03, ir, 6)
    place(g.objs, (-.35, 4.0, .05), .02)
    with group() as rb:
        for _ in range(150): t = R.random(); rock(R.uniform(.18, .62) * (1.15 - t * .5), (R.uniform(-2.1, 2.1) * (1.05 - t * .3), 8.4 + R.uniform(-1.6, .4) * (1 - t), t * 3.0), rk, sub=3)
        [tube([(R.uniform(-1.6, 1.6), 7, R.uniform(0, .6)), (R.uniform(-1.6, 1.6), 8.2, R.uniform(1.2, 2.6))], .12, tb, 8, bark=.4) for _ in range(5)]
    with group() as clr:
        [rock(R.uniform(.2, .5), (R.choice((-1, 1)) * R.uniform(1.3, 2.1), R.uniform(6.8, 9), R.uniform(.05, .5)), rk, sub=3) for _ in range(34)]
        for i in range(30): a = R.uniform(0, math.pi); mesh([(q[0] * .12, q[1] * .12, q[2]) for q in ((1, 0, 0), (.3, .9, 0), (-.8, .6, 0), (-.8, -.6, 0), (.3, -.9, 0), (0, 0, R.uniform(.6, 1.3)))], [(0, 1, 5), (1, 2, 5), (2, 3, 5), (3, 4, 5), (4, 0, 5)], glass('#8fb8ff', 1.2, .1, trans=.3), loc=(math.cos(a) * 1.9, R.uniform(11, 13.4), .1 + math.sin(a) * 1.5)).rotation_euler = (R.uniform(-.8, .8), R.uniform(-.8, .8), 0)
        lamp('POINT', (0, 12, 1.4), 420, '#7fb0ff', .5)
    bn = mat('#7d6c50', '#d0c3a2', scale=6, rough=.7, bump=.3); ar = iron('#2a2d30', '#7a7468')
    def bones(x, y, r):
        with group() as g:
            ball(.12, (0, 0, .13), bn, (.9, 1.05, .95), 4); [ball(.03, (s * .042, -.105, .14), mat('#050403'), (1, .7, 1), 2) for s in (-1, 1)]; box((.1, .08, .05), (0, -.08, .03), bn, bevel=.02); lathe([(.135, 0), (.13, .06), (.08, .13), (.01, .15)], ar, (0, .02, .17), 18); [tube([(s * .12, 0, .22), (s * .22, -.02, .26), (s * .25, -.02, .36)], [.03, .024, .004], bn, 8) for s in (-1, 1)]
            [tube([(math.sin(t) * .19, .32 + k * .07, .1 + math.cos(t) * .16) for t in [-1.7 + 3.4 * q / 12 for q in range(13)]], .012, bn, 6) for k in range(6)]; ball(.22, (.03, .55, .1), ar, (1, 1.15, .75), 4); [tube([(a, .8, .05), (a + .1 * s, 1.15, .1), (a + .05, 1.5, .04)], .025, bn, 8) for s, a in ((-1, -.1), (1, .12))]; tube([(.2, .3, .15), (.42, .1, .05), (.5, -.12, .04)], .02, bn, 8)
        place(g.objs, (x, y, .03), r)
    bones(1.15, 1.5, .5); bones(1.55, 3.0, -.7)
    with group() as rl: # dragon seal
        lathe([(.13, 0), (.13, .025), (.1, .035), (.09, .025), (.001, .025)], gold(), (.85, 1.05, .16), 32, (.95, 0, .3)); shardlet = lathe([(.05, 0), (.03, .05), (.001, .07)], glow('#ffa845', 1.5), (.85, 1.03, .175), 6, (.95, 0, .3), False); lamp('POINT', (.8, .75, .45), 5, '#ffc06a', .1)
    with group() as pk:
        with group() as g: tube([(0, 0, 0), (0, 0, .95)], .027, wood('#4a2d16', '#a87a48'), 10, bark=.2); tube(curve_pts([(-.42, 0, .78), (-.2, 0, .92), (0, 0, .95), (.2, 0, .92), (.42, 0, .78)], 16), [.006 + .032 * math.sin(math.pi * k / 16) ** .6 for k in range(17)], iron('#3a3f44', '#a0a6aa'), 8)
        for o in g.objs: bpy.context.view_layer.update(); o.matrix_world = Matrix.Translation((-1.78, 1.45, 1.05)) @ Matrix.Rotation(.75, 4, 'Z') @ Matrix.Rotation(-.55, 4, 'Y') @ o.matrix_world
    lantern((-1.45, .35, 2.1), 1.1, True, 80, .75); lantern((1.35, 5.2, 2.15), 1.1, True, 95, .7)
    for _ in range(50): x = R.choice((-1, 1)) * R.uniform(.9, 2.1); rock(R.uniform(.04, .18), (x, R.uniform(-2.6, 7), .05), rk, sub=2)
    fog(.03, '#cdb594', (8, 22, 6), (0, 5, 2)); world('#05070a', '#0a0c10', .3); lamp('AREA', (0, -3.6, 2.3), 48, '#a9bfe0', 1.5, (0, 3, 1))
    camera((.1, -3.1, 1.5), (0, 5, 1.35), 24)
    return dict(exp=1.75, spots={'rubble': (.15, 7.4, 1.5), 'dwarf_skeletons': (1.15, 1.6, .35), 'dragon_relic': (.85, 1.03, .18), 'pickaxe': (-1.7, 1.45, 1.6), 'exit:east': (.0, 9, 1.0), 'exit:west': (-.35, -.9, .1)}, base=rb.objs, layers={'cleared': (clr.objs, rb.objs, None), 'pickaxe': (pk.objs, [], None), 'dragon_relic': (rl.objs, [], None)})

def crystal_cavern():
    rk = stone('#1b2028', '#59606e', None, .8, 1.4); f = lambda x, y: .18 * fbm(x, y, .5) + .16 * max(0, math.hypot(x, y - 5) - 3.6) ** 1.35
    terrain(f, rk, (-12, 12), (-6, 16), .16)
    v, fc = [], []; seg, n = 90, 40
    for j in range(n + 1):
        p = (j / n) * math.pi * .52
        for i in range(seg):
            a = TAU * i / seg; d = Vector((math.cos(a) * math.cos(p), math.sin(a) * math.cos(p), math.sin(p))); r = 9.5 + 2.2 * noise.fractal(d * 2.2, .8, 2.1, 7); v.append((d.x * r, 4.5 + d.y * r * 1.05, d.z * r * .72 - .5))
    for j in range(n):
        for i in range(seg): fc.append((j * seg + i, (j + 1) * seg + i, (j + 1) * seg + (i + 1) % seg, j * seg + (i + 1) % seg))
    mesh(v, fc, rk, True)
    cs = [glass(c, e, .05, 1.5, .75) for c, e in (('#3a1cff', .10), ('#0a5cff', .12), ('#7a1cff', .10), ('#08a0c8', .10), ('#b428e0', .08))]
    def crystal(h, r, m):
        k = 6; o = R.uniform(0, 1); v = [(math.cos(o + TAU * i / k) * r, math.sin(o + TAU * i / k) * r, 0) for i in range(k)] + [(math.cos(o + TAU * i / k) * r * .92, math.sin(o + TAU * i / k) * r * .92, h * R.uniform(.72, .84)) for i in range(k)] + [(r * .15, 0, h)]
        return mesh(v, [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)] + [(k + i, k + (i + 1) % k, 2 * k) for i in range(k)] + [tuple(range(k))[::-1]], m)
    def cluster(loc, s, n=9, up=(0, 0, 1)):
        m = R.choice(cs); q0 = Vector(up).to_track_quat('Z', 'Y')
        for i in range(n):
            t = R.uniform(.1, .75) if i else 0; a = R.uniform(0, TAU); o = crystal(s * R.uniform(.45, 1) * (1.25 if not i else 1), s * R.uniform(.07, .15), m if R.random() < .75 else R.choice(cs)); d = Vector((math.cos(a) * math.sin(t), math.sin(a) * math.sin(t), math.cos(t)))
            o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q0 @ d.to_track_quat('Z', 'Y'); o.location = Vector(loc) + q0 @ Vector((d.x, d.y, 0)) * s * .28
    for x, y, s in ((-3.3, 3.2, 2.1), (3.5, 3.6, 2.4), (-4.6, 6.6, 3.2), (4.8, 7.2, 3.4), (-2.3, 8.6, 2.2), (2.4, 9.2, 2.5), (-2.2, .6, .8), (2.4, .2, 1.0), (-6, 3.8, 2.6), (6.2, 4.4, 2.8), (0, 11.5, 3), (-1.4, 3.6, .6), (1.7, 4.0, .7)): cluster((x, y, f(x, y) - .15), s, 11)
    for x, y, z, s in ((-3, 6, 6.0, 1.6), (2.6, 5, 6.1, 1.9), (0, 9, 6.3, 2.2), (-5, 9, 5.2, 1.8), (5.2, 9, 5.3, 1.8)): cluster((x, y, z), s, 7, (0, 0, -1))
    lathe([(1.5, 0), (1.4, .18), (1.0, .22), (.9, .42), (.6, .5)], rk, (0, 5, f(0, 5) - .05), 9, smooth=False)
    beam = lamp('SPOT', (0, 5, 6.8), 2600, '#dff0ff', .05, (0, 5, 0), .2, .4)
    with group() as sh: shard((0, 5, 1.75), .36, '#bcd4ff', 120)
    w = water('#0a1a2e', .03, .12, 5); box((2.4, 5, .02), (.2, .6, f(0, .6) + .02), w, bevel=0)
    for x, y, z, c, e in ((-3.4, 4.6, 1.6, '#8a5cff', 260), (3.6, 5, 1.7, '#3f9cff', 280), (-1.8, 9.5, 1.5, '#4fd8e8', 220), (2.4, 10.5, 2, '#c07aff', 260), (0, 6, 5, '#6f8cff', 200)): lamp('POINT', (x, y, z), e, c, .5)
    fog(.022, '#b9c8ff', (24, 26, 14), (0, 5, 5)); world('#04060c', '#080c16', .3); lamp('AREA', (0, -4, 4), 60, '#9fb4e8', 3, (0, 4, 1))
    camera((0, -3.7, 1.6), (0, 5, 1.95), 25)
    return dict(exp=.35, spots={'crystals': (3.5, 3.6, 1.9), 'shard_3': (0, 5, 1.8), 'exit:west': (-1.6, -.4, .3)}, layers={'shard_3': (sh.objs, [], None)})

def dragons_pass():
    sn = '#e4eaf0'; rk = mat('#2a2f37', '#747b84', scale=.9, rough=.9, bump=1, top=sn, topmin=.66, bdist=.18, crack=.5); st = stone('#3e444c', '#8d9399', sn, 1.2, topmin=.8)
    cx = lambda y: 1.35 * math.sin(y * .28)
    def f(x, y):
        d = x - cx(y); base = .16 * y; r = noise.fractal((x * .3, y * .3, 1), .8, 2.1, 7)
        if d > 1.1: return base + (d - 1.1) * (1.9 + .8 * r) + .5 * r
        if d < -1.3: return base - (-1.3 - d) ** 1.25 * (1.9 + .5 * r) + .4 * r
        return base + .06 * r
    terrain(f, rk, (-11, 11), (-5, 19), .14)
    for i in range(26): y = -2.4 + i * .52; box((1.7 + R.uniform(-.2, .2), .5, .22), (cx(y) + .0, y, .16 * y + .02), st, (0, 0, -.3 * math.cos(y * .28)), .03, .03)
    # cavern mouth high on the right
    my, mz = 13.6, 3.6; mxx = 1.2
    for i in range(30): a = math.pi * (i / 29) * 1.16 - .25; rock(R.uniform(.7, 1.25), (mxx + math.cos(a) * 2.25, my + R.uniform(-.4, .4), mz - .7 + math.sin(a) * 2.35), rk, sub=4)
    for i in range(40): a = R.uniform(0, 2.0); rr = R.uniform(3, 6.5); rock(R.uniform(1.1, 2.2), (mxx + math.cos(a) * rr * 1.25, my + R.uniform(.4, 2.4), mz - .8 + math.sin(a) * rr), rk, sub=4)
    for i in range(46): t = R.random(); rock(R.uniform(1.0, 1.9), (mxx - 2.5 - R.uniform(0, 1.0 + 2.6 * t), my + R.uniform(-.3, 2.6), mz + .9 - t * 8), rk, sub=4)
    box((7, .2, 7), (mxx, my + 3.4, mz), mat('#080303'), bevel=0)
    with group() as hot:
        lamp('POINT', (mxx, my + 1.7, mz + .2), 2600, '#ff6a20', .8); lamp('POINT', (mxx, my - .8, mz + .6), 380, '#ff8a3a', .5); ball(1.5, (mxx, my + 3.1, mz), glow('#ff7a28', 2.2), (1.2, .1, 1))
    with group() as cool: lamp('POINT', (mxx, my + 1.7, mz + .2), 300, '#ff9a50', .8); lamp('POINT', (mxx, my - .8, mz + .8), 160, '#8fd8c0', .5)
    for x, y in ((-1.4, 2.4), (-1.5, 6.4)): # way markers
        px = cx(y) + x + .2; pz = .16 * y; tube([(px, y, pz - .5), (px + .06, y, pz + 1.7)], .05, wood(), 8, bark=.4); [mesh([(0, 0, 0), (0, 0, .2), (.5 + .1 * k, .1, .1 - .12 * k)], [(0, 1, 2)], cloth(c), loc=(px + .06, y, pz + 1.5 - k * .22)) for k, c in enumerate(('#8a2f22', '#b98a3a', '#2f5a6a'))]
    pk = mat('#3d4a60', '#8894a8', scale=.2, rough=1, bump=.6, top='#eef2f6', topmin=.6, bdist=1)
    terrain(lambda x, y: -34 + 58 * max(0, 1 - abs(y - 120) / 50) * (.25 + 1.05 * abs(noise.fractal((x * .018, y * .018, 6), .75, 2.1, 8))), pk, (-150, 150), (62, 165), 1.7)
    cloud = mat('#c9d4e2', '#ffffff', scale=.06, rough=1, bump=0); terrain(lambda x, y: -9 + 2.6 * noise.fractal((x * .06, y * .09, 1), .8, 2, 5), cloud, (-150, 120), (14, 150), 1.6)
    world('#1f4f94', '#ffc08a', .75, pow_=.3); fog(.0035, '#dfe6f2', (300, 170, 60), (0, 60, 10)); sun((-64, 0, 58), 6, '#ffcf9c', .02); lamp('AREA', (-3, -5, 6), 260, '#bcd0ee', 4, (0, 3, 1))
    camera((-.35, -4.6, 1.35), (.35, 8, 2.5), 26)
    return dict(exp=.35, spots={'cavern_mouth': (mxx + 1.6, my - 1, mz + 1.4), 'heat_shimmer': (mxx - .6, my - 1, mz - .4), 'exit:up': (mxx + .3, 9.5, 2.1), 'exit:down': (-.4, -.8, .2)}, base=hot.objs, layers={'cooled': (cool.objs, hot.objs, None)})

def dragons_lair():
    rk = stone('#1d1615', '#5f4a40', None, .7, 1.3); f = lambda x, y: .15 * fbm(x, y, .5) + .22 * max(0, math.hypot(x * .8, y - 5) - 6) ** 1.3
    terrain(f, rk, (-15, 15), (-6, 20), .2)
    v, fc = [], []; seg, n = 90, 40
    for j in range(n + 1):
        p = (j / n) * math.pi * .5
        for i in range(seg):
            a = TAU * i / seg; d = Vector((math.cos(a) * math.cos(p), math.sin(a) * math.cos(p), math.sin(p))); r = 13 + 3 * noise.fractal(d * 2.4, .8, 2.1, 7); v.append((d.x * r, 6 + d.y * r, d.z * r * .85 - .6))
    for j in range(n):
        for i in range(seg): fc.append((j * seg + i, (j + 1) * seg + i, (j + 1) * seg + (i + 1) % seg, j * seg + (i + 1) % seg))
    mesh(v, fc, rk, True)
    for i in range(26): a = R.uniform(-.2, math.pi + .2); r = R.uniform(6, 11); h = R.uniform(1.2, 4); lathe([(h * .16, 0), (h * .1, h * .4), (.02, h)], rk, (math.cos(a) * r, 6 + math.sin(a) * r, 11 if i % 2 else 0), 12, (math.pi if i % 2 else 0, 0, 0), wobble=.3)
    hoard = lambda x, y: f(x, y) + 1.05 * math.exp(-((x - .9) / 3.6) ** 2 - ((y - 5) / 2.2) ** 2) + .55 * math.exp(-((x + 3) / 1.3) ** 2 - ((y - 2.6) / 1) ** 2) + .4 * math.exp(-((x - 4) / 1.4) ** 2 - ((y - 2) / 1) ** 2) - .12
    gd = mat('#a8690c', '#f2b02e', scale=7, rough=.3, bump=.18, metal=.65, emit='#d98a18', power=.07); terrain(hoard, gd, (-6.5, 7.5), (0, 9), .12)
    v, fc = [], []
    for _ in range(15000):
        x, y = R.gauss(.4, 3), R.gauss(4, 1.9); z = hoard(x, y)
        if z - f(x, y) < -.07 or not 0 < y < 9: continue
        b = len(v); r = R.uniform(.045, .075); q = Euler((R.gauss(0, .5), R.gauss(0, .5), 0)).to_matrix()
        for h in (0, .014): v += [Vector((x, y, z + .02)) + q @ Vector((math.cos(TAU * k / 9) * r, math.sin(TAU * k / 9) * r, h)) for k in range(9)]
        fc += [tuple(b + 9 + k for k in range(9))] + [(b + k, b + (k + 1) % 9, b + 9 + (k + 1) % 9, b + 9 + k) for k in range(9)]
    mesh(v, fc, gd)
    for _ in range(46): x, y = R.gauss(.2, 3), R.uniform(1, 4.6); ball(R.uniform(.05, .1), (x, y, hoard(x, y) + .05), glass(R.choice(('#e0203a', '#20a860', '#2f6cf0', '#a040e0')), .25, .05, 1.7, .4), sub=1, smooth=False)
    br = mat('#4a2e14', '#a8743a', scale=5, rough=.35, bump=.3, metal=1)
    for x, y, s, a in ((-3.3, 2.4, .62, .5), (3.7, 2.0, .7, -.4), (-2.6, 3.6, .55, .2), (4.8, 3.4, .6, -.6)):
        with group() as g: lathe([(s, 0), (s * .96, .05), (s * .6, .12), (s * .25, .17), (s * .22, .26), (.01, .3)], br, seg=48); tube([(math.cos(t) * s * .97, math.sin(t) * s * .97, .02) for t in [TAU * k / 40 for k in range(41)]], .035, gd, 8); [ball(.03, (math.cos(TAU * k / 10) * s * .78, math.sin(TAU * k / 10) * s * .78, .11), gd, sub=2) for k in range(10)]
        bpy.context.view_layer.update()
        for o in g.objs: o.matrix_world = Matrix.Translation((x, y, hoard(x, y) + s * .55)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(1.15, 4, 'X') @ o.matrix_world
    for x, y in ((-1.7, 1.7), (2.6, 1.5), (5.4, 2.4)): lathe([(.02, 0), (.14, .02), (.03, .06), (.03, .2), (.13, .28), (.16, .45), (.14, .46)], gd, (x, y, hoard(x, y)), 24, (R.uniform(-.4, .4), R.uniform(-.4, .4), 0))
    st = mat('#4a5157', '#a4adb2', scale=4, rough=.3, bump=.15, metal=1)
    for x, y, a in ((-4.0, 3.0, .2), (4.5, 2.7, -.25), (3.0, 3.0, .1)): z = hoard(x, y); box((.07, .015, 1.2), (x, y, z + .5), st, (.1, a, .4), .004); box((.34, .05, .05), (x + math.sin(a) * .62, y - .06, z + 1.1), gd, (.1, a, .4), .01); cyl(.022, .26, (x + math.sin(a) * .74, y - .08, z + 1.24), wood(), rot=(.1, a, 0))
    bn = mat('#7d6c50', '#d8caa8', scale=6, rough=.7, bump=.3) # bones of old challengers
    for x, y, a in ((-2.1, .1, .4), (-2.6, .5, 2.)):
        with group() as g: ball(.14, (0, 0, .14), bn, (.9, 1.1, 1), 4); [ball(.036, (s * .05, -.125, .15), mat('#050403'), sub=2) for s in (-1, 1)]; [tube([(-.4 + i * .1, .35, .03), (-.2 + i * .14, .8, .06)], [.03, .024], bn, 8) for i in range(4)]; [tube([(.3 + math.sin(t) * .2, .4 + k * .09, .02 + math.cos(t) * .2) for t in [-1.5 + 3 * q / 10 for q in range(11)]], .014, bn, 6) for k in range(5)]
        place(g.objs, (x, y, f(x, y) + .02), a)
    P.dragon((.9, 6.0, .75), .0, 1.0)
    with group() as sh: shard((-1.05, 1.75, hoard(-1.05, 1.75) + .5), .34, '#ff9a5a', 60)
    for x, y in ((-5, 6), (6.4, 6.5)): lamp('POINT', (x, y, 1.6), 420, '#ff6420', .6)
    beam = lamp('SPOT', (-2.6, 5.5, 12), 9000, '#cfe0ff', .1, (.2, 5.2, 1), .32, .5); lamp('AREA', (-4.5, -2, 5.5), 1700, '#ffd9b0', 3, (-.6, 4, 2.6)); lamp('AREA', (5, -2, 5), 700, '#9fb4ff', 3, (2, 6, 2)); lamp('AREA', (-5, 8, 7), 900, '#ff8a4a', 2, (0, 6, 3)); lamp('POINT', (3.5, 9.5, 3), 500, '#ff5a1c', 1)
    fog(.0045, '#e8c0a0', (30, 28, 16), (0, 6, 6)); world('#080505', '#140b08', .3)
    camera((-.3, -4.1, 1.75), (.35, 5, 2.35), 24)
    return dict(exp=.8, spots={'pyraxis': (-1.0, 2.9, 3.85), 'treasure_hoard': (2.3, 3, 1.0), 'dragon_bones': (-2.1, .1, .25), 'shard_4': (-1.05, 1.75, hoard(-1.05, 1.75) + .55), 'exit:down': (1.2, -.6, .1)}, layers={'shard_4': (sh.objs, [], None)})

def marsh_path():
    cx = lambda y: .9 * math.sin(y * .33); f = lambda x, y: .1 * fbm(x, y, .7) - .13 + .32 * math.exp(-((x - cx(y)) / 1.0) ** 4) + (.28 * max(0, fbm(x + 9, y, .28)) if abs(x - cx(y)) > 1.6 else 0)
    terrain(f, mat('#15170f', '#474a2c', scale=2, rough=.55, bump=.9, bdist=.08), (-18, 18), (-6, 34), .16); box((60, 60, .02), (0, 20, 0), water('#07130f', .035, .22, 3.5), bevel=0)
    bk = mat('#4a4842', '#b0aa9a', scale=3, bump=.9, stretch=(3, 3, .7), rough=.8)
    T = [tree((0, 0, 0), R.uniform(6, 8), .28, bk, None, depth=4, twist=.6, seed=60 + i, spread=.7) for i in range(3)]
    for i, (x, y) in enumerate([(-3.3, 1.6), (3.5, 2.6), (-5, 6), (4.6, 7.6), (-2.7, 10), (6.8, 5), (3.3, 14), (-6.6, 13), (-4, 19), (6.5, 19), (1.8, 23), (-8.5, 7)]): copy(T[i % 3], (x, y, f(x, y) - .1), (R.uniform(-.1, .1), R.uniform(-.12, .12), i * 1.9), R.uniform(.85, 1.2))
    for o in T: o.location = (0, -90, 0)
    for i in range(17): y = -3 + i * .62; box((1.25, .3, .06), (cx(y) + R.uniform(-.06, .06), y, f(cx(y), y) + .05), wood('#2a2219', '#6f604b'), (R.uniform(-.06, .06), R.uniform(-.06, .06), -.3 * math.cos(y * .33) + R.uniform(-.12, .12)), .015, .012)
    gr = leafy('#7b7d46'); grass(f, gr, 26000, (-9, 9), (-4, 18), .5, lambda x, y: abs(x - cx(y)) > .95 and f(x, y) > -.03 and fbm(x, y, .9) > -.1, .012, .45)
    fg = mat('#1f7f78', '#7ff0d0', scale=6, rough=.4, bump=.1, emit='#1fd0b0', power=.55); sm = mat('#8fa89a', '#cfe0d0', emit='#4fd8c0', power=.3)
    for x, y in ((1.55, .2), (-1.7, .9), (2.9, 2.1), (-3.0, 1.2), (2.0, 5), (-2.4, 6)):
        for _ in range(9): px, py = x + R.gauss(0, .25), y + R.gauss(0, .2); mushroom((px, py, max(0, f(px, py)) - .02), fg, sm, R.uniform(.12, .3))
        lamp('POINT', (x, y - .1, .4), 10, '#4ff0d0', .2)
    with group() as ws:
        for x, y, z in ((-1.5, 4.2, 1.2), (1.8, 6.4, 1.55), (-2.8, 8, 1.9), (.7, 10, 1.4), (3.2, 4.0, 1.0), (-.6, 13, 1.7)): ball(.07, (x, y, z), glow('#a8f0ff', 14), sub=3); ball(.05, (x + .05, y, z + .14), glow('#6fdcff', 5), (.5, .5, 1.7), 3); lamp('POINT', (x, y, z), 26, '#7fe0ff', .1)
    with group() as lt:
        px, py = .95, 3.2; tube([(px, py, -.2), (px + .05, py, 2.0), (px - .1, py, 2.15), (px - .32, py, 2.12)], .045, bk, 8, bark=.4); lantern((px - .32, py, 1.45), 1.2, True, 95, .06)
        with group() as h: box((1.8, 1.6, 1.4), (0, 0, 2.2), wood('#241a12', '#5a4632')); [box((1.35, 2, .1), (s * .55, 0, 3.2), wood('#1a130d', '#4a3a28'), (0, s * .8, 0)) for s in (-1, 1)]; [tube([(x, y, -.3), (x, y, 1.6)], .07, bk, 6) for x in (-.8, .8) for y in (-.7, .7)]; box((.4, .05, .45), (0, -.82, 2.25), glow('#ffb050', 7), bevel=0)
        place(h.objs, (cx(19) - .1, 19, 0), .2)
    world('#122a30', '#7f9c8c', .5, pow_=.5); fog(.045, '#b4d0c4', (50, 50, 9), (0, 20, 4)); lamp('AREA', (-3, -5, 6), 190, '#a8c8d0', 5, (0, 4, .5)); sun((-62, 0, 20), 2.4, '#cfe8da', .1)
    camera((.0, -4.2, 1.5), (.1, 6, 1.35), 26)
    return dict(exp=1.05, spots={'wisps': (-1.5, 4.2, 1.2), 'dead_trees': (3.4, 2.6, 2.2), 'glowing_fungi': (1.55, .2, .25), 'exit:south': (.3, 9, .8), 'exit:north': (-.5, -1.3, .2)}, base=ws.objs, layers={'lit': (lt.objs, ws.objs, None)})

def witchs_cabin():
    wd = wood('#1f150d', '#6a4d32', 2, 'x'); bm = wood('#150d08', '#4a3322', 2, 'x'); planks(8, 8, (0, 1, 0), wood('#1c130b', '#5a4028', 2, 'y'), 22)
    for i in range(13): box((8, .1, .28), (0, 3.6, .14 + i * .28), wd, (0, 0, 0), .02, .008); [box((.1, 8, .28), (s * 3.5, 0, .14 + i * .28), wood('#1f150d', '#6a4d32', 2, 'y'), None, .02, .008) for s in (-1, 1)]
    for x in (-3.3, -1.1, 1.2, 3.3): tube([(x, 3.45, 0), (x + R.uniform(-.1, .1), 3.45, 3.6)], .1, bm, 8, bark=.3)
    for i in range(5): y = -1.4 + i * 1.15; [tube([(s * 3.6, y, 2.5), (0, y, 4.1)], .1, bm, 8, bark=.3) for s in (-1, 1)]; tube([(-3.2, y, 2.75), (3.2, y, 2.75)], .08, bm, 8, bark=.3)
    box((5.4, 8, .08), (-1.9, .6, 3.35), wd, (0, -.41, 0)); box((5.4, 8, .08), (1.9, .6, 3.35), wd, (0, .41, 0))
    # window onto the marsh and east door
    box((.95, .06, .95), (-.02, 3.53, 1.95), backdrop([(0, '#0e2a2a'), (.35, '#5a9a8c'), (.6, '#3f7480'), (1, '#1c3a52')], 1, 1.45, 2.45), bevel=0); [box(s, p, bm) for s, p in (((.05, .1, .95), (0, 3.48, 1.95)), ((.95, .1, .05), (0, 3.48, 1.95)), ((1.1, .14, .1), (0, 3.46, 1.45)), ((1.1, .14, .1), (0, 3.46, 2.45)), ((.1, .14, 1.1), (-.52, 3.46, 1.95)), ((.1, .14, 1.1), (.52, 3.46, 1.95)))]
    box((1.0, .1, 2.05), (2.55, 3.46, 1.02), wood('#2a1b10', '#7a5838')); [box((.95, .03, .08), (2.55, 3.4, z), iron()) for z in (.45, 1.65)]; ball(.045, (2.18, 3.38, 1.05), gold(), sub=3)
    # cauldron
    ir = iron('#0d0e10', '#3c3f42'); cxx, cyy = -.35, 1.75
    lathe([(.05, .2), (.4, .26), (.58, .5), (.6, .72), (.5, .9), (.56, .97), (.52, .98), (.46, .9), (.4, .86), (.001, .86)], mat('#4a2110', '#b06a3a', scale=4, rough=.35, bump=.4, metal=1), (cxx, cyy, 0), 48)
    lathe([(.46, .88), (.3, .885), (.001, .89)], mat('#3a1060', '#8a3fe0', scale=5, rough=.1, bump=.4, emit='#7a35ff', power=1.4), (cxx, cyy, 0), 40); [ball(R.uniform(.02, .06), (cxx + R.uniform(-.3, .3), cyy + R.uniform(-.3, .3), .89), glass('#b98aff', .8, .05), sub=3) for _ in range(16)]
    for t in (0, 2.1, 4.2): tube([(cxx + math.cos(t) * .4, cyy + math.sin(t) * .4, .35), (cxx + math.cos(t) * .5, cyy + math.sin(t) * .5, 0)], .04, ir, 8)
    for i in range(7): a = TAU * i / 7; tube([(cxx + math.cos(a) * .55, cyy + math.sin(a) * .55, .05), (cxx, cyy, .16)], .05, mat('#0c0806', '#2f2018'), 8, bark=.4)
    for i in range(24): t = R.random(); a = R.uniform(0, TAU); ball(.06 * (1.1 - t), (cxx + math.cos(a) * .36 * (1 - t * .5), cyy + math.sin(a) * .36, .08 + t * .26), glow('#ff9a34', 9 * (1.1 - t)), (.7, .7, 2), 2)
    lamp('POINT', (cxx, cyy - .55, .25), 45, '#ff8030', .15); lamp('POINT', (cxx, cyy, 1.25), 34, '#9a5cff', .2)
    P.standing(P.yarrow, 'wary', (.62, 2.1, .02), -.42, ('#2c3b30', '#4d5f48'), arms=((.22, -.42, 1.16), (-.3, -.46, 1.12)), hem=.38); tube([(.18, 1.82, 1.32), (-.18, 1.7, .86)], .018, wood('#5a3a20', '#9a7048'), 8)
    # shelves
    gl = [glass(c, .06, .1) for c in ('#7a9a3a', '#b0702a', '#3a8a8a', '#a83a5a', '#c9b04a')]
    for z in (1.15, 1.65, 2.15):
        box((1.55, .32, .05), (-2.05, 3.28, z), wd)
        for i in range(8):
            x = -2.7 + i * .185; q = R.random()
            if q < .6: h = R.uniform(.14, .27); lathe([(.06, 0), (.068, .02), (.068, h), (.045, h + .03), (.048, h + .05)], R.choice(gl), (x, 3.25, z + .03), 18); cyl(.045, .035, (x, 3.25, z + h + .09), wood('#8a6a44', '#c0a070'))
            elif q < .8: ball(.07, (x, 3.24, z + .1), mat('#a89a7a', '#e0d6b8', bump=.3), (.85, 1, .95), 3); [ball(.018, (x + s * .025, 3.18, z + .105), mat('#050403'), sub=1) for s in (-1, 1)]
            else: [box((.035, .2, R.uniform(.2, .28)), (x - .04 + k * .04, 3.25, z + .15), mat(c), bevel=.005) for k, c in enumerate(('#5a2320', '#2a4a3a', '#4a3a6a'))]
    # hanging herbs, charms and lights
    for i in range(12):
        x = -2.9 + i * .52; y = R.choice((-.25, .9, 2.05)) if abs(x) > .6 else 2.05
        with group() as g: leaf_cloud([(0, 0, -.22)], leafy(R.choice(('#5e7038', '#7a5a2c', '#4b6a50', '#8a4a5a'))), 70, .09, .06, 2.2); tube([(0, 0, 0), (0, 0, -.12)], .012, bm, 5)
        place(g.objs, (x, y, 2.7), 0)
    for x, y, z, h in ((1.35, 2.9, 1.0, .2), (1.55, 2.95, 1.0, .13), (-1.55, 3.2, 1.18, .12)): candle((x, y, z), h, 12)
    box((1.05, .5, .06), (1.5, 3.05, .96), wd); [box((.06, .06, .95), (1.5 + a, 3.05 + b, .47), wd) for a in (-.45, .45) for b in (-.18, .18)]; ball(.13, (1.75, 3.0, 1.12), glass('#a8d8e0', .1, .02), sub=5)
    with group() as cp:
        br = mat('#7a5220', '#d8a850', scale=8, rough=.25, bump=.15, metal=1); X, Y, Z = 1.18, 2.78, 1.0
        with group() as g: lathe([(.15, 0), (.16, .02), (.16, .055), (.14, .06), (.135, .04), (.001, .04)], br, seg=40); lathe([(.13, .043), (.001, .044)], mat('#d8cba8', '#efe6cc'), seg=40); mesh([(-.018, 0, .05), (0, .11, .05), (.018, 0, .05), (0, -.11, .05)], [(0, 1, 2), (0, 2, 3)], mat('#7a1a14', rough=.3)); lathe([(.16, 0), (.16, .02), (.03, .05), (.01, .06)], br, (0, .3, .13), 40, (1.25, 0, 0))
        for o in g.objs: bpy.context.view_layer.update(); o.matrix_world = Matrix.Translation((X, Y, Z + .06)) @ Matrix.Rotation(.75, 4, 'X') @ Matrix.Scale(1.25, 4) @ o.matrix_world
        lamp('POINT', (X, Y - .45, Z + .4), 4, '#ffe0a0', .1)
    with group() as sd:
        with group() as g:
            s = .52; lathe([(s, 0), (s * .97, .05), (s * .55, .13), (.13, .16), (.12, .24), (.01, .27)], mat('#3a464c', '#8a989c', scale=4, rough=.35, bump=.3, metal=1), seg=48); tube([(math.cos(t) * s * .97, math.sin(t) * s * .97, .02) for t in [TAU * k / 40 for k in range(41)]], .035, gold(), 8)
            for k in range(8): a = TAU * k / 8; tube([(math.cos(a) * .24, math.sin(a) * .24, .155), (math.cos(a) * .4, math.sin(a) * .4, .115)], .012, glow('#5fd8ff', 3), 5); tube([(math.cos(a) * .32, math.sin(a) * .32, .14), (math.cos(a + .25) * .4, math.sin(a + .25) * .4, .115)], .01, glow('#5fd8ff', 3), 5)
        for o in g.objs: bpy.context.view_layer.update(); o.matrix_world = Matrix.Translation((1.75, 2.35, .52)) @ Matrix.Rotation(-.25, 4, 'Z') @ Matrix.Rotation(1.3, 4, 'X') @ o.matrix_world
        lamp('POINT', (1.65, 1.8, .7), 5, '#7fd8ff', .1)
    lantern((-1.5, .9, 1.95), 1.0, True, 45, .7); lamp('AREA', (-.4, -2.6, 2.9), 150, '#ffdcb8', 2.2, (0, 2, 1)); lamp('AREA', (2.4, -1, 2.4), 60, '#7fd0c0', 1.5, (.4, 2, 1)); fog(.02, '#d8d0e8', (7, 7, 4), (0, .6, 1.9)); world('#070b0a', '#0c1412', .3)
    camera((.05, -2.7, 1.5), (0, 3, 1.35), 25)
    with group() as mi: P.standing(P.mira, 'wary', (-1.55, 2.15, .02), -.35, ('#5a5348', '#94897a'), arms=((.13, -.36, 1.1), (-.13, -.38, 1.12)), hem=.36)
    return dict(exp=.55, spots={'cauldron': (cxx, cyy - .4, .7), 'shelves': (-2.05, 3.1, 1.75), 'compass': (1.18, 2.75, 1.1), 'shield': (1.75, 2.2, .55), 'yarrow': (.62, 2, 1.65), 'mira': (-1.52, 2.05, 1.5), 'exit:east': (2.55, 3.4, 1.5), 'exit:north': (-1.9, .3, .1)}, layers={'mira': (mi.objs, [], None), 'compass': (cp.objs, [], None), 'shield': (sd.objs, [], None)})

def sunken_temple():
    st = stone('#4a564f', '#b0b8a2', '#4f7040', 1.0, topmin=.72); wt = water('#04201f', .03, .3, 2.6); fl = -1.0
    terrain(lambda x, y: fl - .25 + .1 * fbm(x, y, .8), mat('#121d18', '#43503c', scale=2, rough=.6, bump=.8), (-14, 14), (-7, 20), .25)
    with group() as wet: box((40, 40, .02), (0, 8, -.12), wt, bevel=0)
    with group() as dry:
        box((40, 40, .02), (0, 8, -.95), wt, bevel=0)
        for i in range(11): box((1.6, .62, .5), (R.uniform(-.06, .06), .5 + i * .6, -.3 + R.uniform(-.03, .03)), st, (0, 0, R.uniform(-.04, .04)), .05, .02)
        [box((.7, .65, 1.2), (s * .0, 1 + i * 1.7, -1.0), st) for i in range(4) for s in (1,)]
    # near ledge, island and pedestal
    box((9, 3.4, .9), (0, -2.2, -.42), st, bevel=.06, rough=.03); [box((R.uniform(.7, 1), R.uniform(.5, .8), .14), (-4 + i % 9 * .98, -3.2 + (i // 9) * .78, .05), st, (0, 0, R.uniform(-.04, .04)), .03, .02) for i in range(27)]
    lathe([(2.5, -1.2), (2.4, .0), (2.15, .02), (2.1, .2), (1.7, .22), (1.65, .4)], st, (0, 8.4, 0), 40, smooth=False, scale=(1.15, .8, 1)); lathe([(.5, 0), (.52, .12), (.36, .2), (.32, .8), (.46, .92), (.5, 1.0)], st, (0, 8.4, .4), 10, smooth=False)
    for i, (x, y, h, b) in enumerate(((-3.0, 1.9, 5, 0), (3.0, 1.9, 5, 0), (-3.4, 5.8, 5, 0), (3.4, 5.8, 3.2, 1), (-3.7, 10, 2.6, 1), (3.7, 10, 5, 0), (-1.9, 13, 5, 0), (1.9, 13, 5, 0), (6.4, 4, 2.2, 1), (-6.5, 6, 3, 1))): column((x, y, -1.1), h + 1.1, .42, st, bool(b))
    for x, y in ((-3.0, 1.9), (3.0, 1.9)): pass
    box((5.2, .9, .6), (0, 13, 5.55), st, bevel=.05, rough=.03); mesh([(-2.9, 12.6, 5.85), (2.9, 12.6, 5.85), (0, 12.6, 7.2), (-2.9, 13.4, 5.85), (2.9, 13.4, 5.85), (0, 13.4, 7.2)], [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], st)
    for x, y, z, a in ((-5.2, 3.4, -.3, .3), (5.0, 7.5, -.4, -.5)): cyl(.42, 2.6, (x, y, z), st, rot=(math.pi / 2, .15, a), seg=30)
    # carved slab: crowned king above the three water levels
    with group() as g:
        box((1.7, .35, 2.9), (0, 0, 1.3), st, bevel=.06, rough=.03); em = mat('#c9b27a', '#f0dca0', rough=.5, emit='#ffd98a', power=.7)
        tube([(-.3, -.19, 2.1), (-.3, -.19, 2.42), (-.15, -.19, 2.24), (0, -.19, 2.5), (.15, -.19, 2.24), (.3, -.19, 2.42), (.3, -.19, 2.1), (-.3, -.19, 2.1)], .022, em, 6); tube([(math.cos(t) * .22, -.19, 1.85 + math.sin(t) * .2) for t in [TAU * k / 24 for k in range(25)]], .016, em, 6)
        # three measures: the wave lies at the bottom, the sun stands at the top, and the reed between them has been broken away
        for X in (-.48, 0, .48): [tube([(X - .2, -.185, z), (X - (.13 if z in (.62, 1.42) else .16), -.185, z)], .009, em, 5) for z in (.62, .82, 1.02, 1.22, 1.42)]; tube([(X - .2, -.185, .62), (X - .2, -.185, 1.42)], .009, em, 5)
        [tube([(-.6 + k * .024, -.19, .73 - j * .08 + .03 * math.sin(k * .9)) for k in range(13)], .014, em, 5) for j in range(2)]
        tube([(.53 + math.cos(t) * .065, -.19, 1.32 + math.sin(t) * .065) for t in [TAU * k / 18 for k in range(19)]], .014, em, 5); [tube([(.53 + math.cos(t) * .09, -.19, 1.32 + math.sin(t) * .09), (.53 + math.cos(t) * .135, -.19, 1.32 + math.sin(t) * .135)], .011, em, 5) for t in [TAU * k / 8 for k in range(8)]]
        chip = mat('#1b211c', '#59645a', scale=9, rough=1, bump=1.4); [ball(r, (x, -.165, z), chip, (1, .12, .8), 2) for x, z, r in ((.05, 1.0, .15), (.0, .84, .12), (.1, 1.16, .12), (.12, .9, .1))]; [tube([(x, -.19, .62), (x + .01, -.19, .69)], .012, em, 5) for x in (-.02, .05, .12)]
    place(g.objs, (-1.75, .15, 0), .38)
    with group() as dr: # sluice switches in the right pillar's plinth
        with group() as g:
            box((1.05, .22, .62), (0, 0, .6), st, bevel=.04)
            for i in range(3): X = (i - 1) * .32; lathe([(.12, 0), (.12, .05), (.09, .08), (.001, .085)], gold(), (X, -.11, .62), 24, (math.pi / 2, 0, 0)); ball(.028, (X, -.21, .62), glow(('#4fc8ff', '#7fe07a', '#ffc85a')[i], 4), (1, .4, 1), 3)
        place(g.objs, (2.3, .75, 0), -.25)
    with group() as rope:
        h = mat('#7a5e34', '#c8a868', scale=20, rough=.95, bump=.9)
        for s in (-1, 1):
            a, b = Vector((s * .55, -.4, .15)), Vector((s * .55, 6.6, .3)); [tube(curve_pts([a + Vector((0, 0, z)), a.lerp(b, .5) + Vector((0, 0, z - .42)), b + Vector((0, 0, z))], 30), .03, h, 8) for z in (0, .85)]
            [tube([(s * .55, -.4, 0), (s * .55, -.4, 1.1)], .06, wood(), 8), tube([(s * .55, 6.6, 0), (s * .55, 6.6, 1.25)], .06, wood(), 8)]
            for k in range(1, 12): t = k / 12; z = .15 + .15 * t - .42 * 4 * t * (1 - t) * .95; tube([(s * .55, -.4 + 7 * t, z), (s * .55, -.4 + 7 * t, z + .85)], .012, h, 5)
        for k in range(26): t = (k + .5) / 26; box((1.15, .17, .035), (0, -.4 + 7 * t, .17 + .15 * t - .42 * 4 * t * (1 - t) * .95), wood('#3a2a1a', '#8a6a46'), (R.uniform(-.05, .05), R.uniform(-.05, .05), R.uniform(-.05, .05)), .01, .006)
        tube(curve_pts([(-.55, -.4, 1.0), (-1.8, .8, 1.2), (-2.6, 1.9, 1.35)], 10), .03, h, 8); tube(curve_pts([(.55, -.4, 1.0), (1.8, .8, 1.2), (2.6, 1.9, 1.35)], 10), .03, h, 8)
    with group() as sh: shard((0, 8.4, 2.0), .4, '#7fe8ff', 110)
    with group() as jn: X, Y, Z = .95, 7.55, .56; box((.44, .56, .1), (X, Y, Z), mat('#4a1f16', '#8a4a30', bump=.4), (.45, 0, .3), .02); box((.4, .52, .11), (X, Y, Z + .012), mat('#c9b88a', '#efe3bc'), (.45, 0, .3), .01); box((.42, .54, .03), (X, Y - .02, Z + .07), mat('#4a1f16', '#8a4a30', bump=.4), (.45, 0, .3), .012); ball(.05, (X, Y - .06, Z + .095), gold(), (1, 1, .4), 3); lamp('POINT', (X, Y - .4, Z + .5), 7, '#ffdf9a', .1)
    # vines and lilies
    lv = leafy('#4f7a45')
    for x, y, z in ((-3, 1.5, 4.9), (3, 1.5, 4.9), (-3.4, 5.4, 4.6), (0, 12.6, 5.3), (1.6, 12.6, 5.3), (-1.4, 12.6, 5.3)): [(tube(p, .012, lv, 5), leaf_cloud(p[::3], lv, 7, .12, .06, 1)) for p in [curve_pts([(x + d, y, z), (x + d + .1, y - .1, z - l * .5), (x + d - .05, y - .05, z - l)], 18) for d, l in ((-.3, R.uniform(1, 2.4)), (.1, R.uniform(1, 2.8)), (.35, R.uniform(.6, 2)))]]
    with group() as ll: [lathe([(R.uniform(.14, .3), 0), (.001, .01)], lv, (R.choice((-1, 1)) * R.uniform(1.1, 5), R.uniform(.2, 8), -.1), 14) for _ in range(40)]
    wet.objs += ll.objs
    T = tree((0, -90, 0), 9, .4, mat('#26302a', '#5a6a58', bump=.9), leafy('#3f6a50'), depth=3, seed=77, leafn=140, leafs=.2); [copy(T, (x, y, -1.2), (0, 0, x), 1.2) for x, y in ((-8.5, 9), (8.6, 10), (-6, 17), (6.2, 18), (0, 21), (-11, 15), (11, 16))]
    world('#1b4448', '#b4d0b0', .55, pow_=.5); fog(.026, '#cfe8d8', (40, 40, 16), (0, 12, 6)); sun((-44, 16, 0), 10, '#fff0c4', .02); lamp('AREA', (0, -5, 6), 300, '#b8e0dc', 5, (0, 3, .5))
    camera((0, -4.0, 1.75), (0, 6, 1.5), 25)
    return dict(exp=.75, spots={'chasm': (-1.0, 3.6, -.1), 'pillars': (3.0, 1.7, 2.6), 'temple_carvings': (-1.75, 0, 1.9), 'drain_mechanism': (2.3, .6, .62), 'shard_5': (0, 8.4, 2.05), 'journal': (.95, 7.5, .62), 'exit:west': (-2.6, -1.4, .2)}, base=wet.objs,
        layers={'roped': (rope.objs, [], None), 'drained': (dry.objs, wet.objs, None), 'drain_found': (dr.objs, [], None), 'shard_5': (sh.objs, [], None), 'journal': (jn.objs, [], None)})

def citadel(loc, s=1., lit='#b07aff'):
    m = mat('#0d0d14', '#34323f', scale=1.2, rough=.7, bump=.7, crack=1.5); em = glow(lit, 6)
    with group() as g:
        for x, y, r, h in ((0, 0, 1.5, 9), (-2.4, .4, 1.0, 6.2), (2.5, .3, 1.05, 6.8), (-4.4, 1, .8, 4.4), (4.5, 1, .8, 4.8), (-1.2, 1.5, .8, 11), (1.3, 1.7, .7, 10)):
            lathe([(r * 1.1, 0), (r * .92, h * .7), (r * 1.12, h * .74), (r * 1.12, h * .8), (r * .8, h * .8), (.03, h * 1.28)], m, (x, y, 0), 8, smooth=False)
            for k in range(3): box((.13, .06, .4), (x + R.uniform(-.3, .3) * r, y - r * .98, h * (.3 + .17 * k)), em, bevel=0)
        box((11, 1, 3), (0, .6, 1.5), m); [box((.4, 1.1, .5), (-5.2 + i * .8, .6, 3.2), m) for i in range(14)]
    return place(g.objs, loc, 0, s)

def shadow_vale():
    cx = lambda y: 1.3 * math.sin(y * .22 + .3); f = lambda x, y: .16 * fbm(x, y, .4) + .13 * max(0, abs(x - cx(y)) - 2.6) ** 1.35 + .012 * y
    terrain(f, mat('#1a1820', '#4e4a58', scale=1.6, rough=.95, bump=.9, top='#5f5d70', topmin=.9, bdist=.1), (-22, 22), (-6, 50), .22); st = stone('#3a3a46', '#9a98a4', '#4a5248', 1.3, topmin=.84); em = glow('#a98cff', 1.6)
    def stele(x, y, h, r, w=.8):
        with group() as g:
            lathe([(w * .5, 0), (w * .5, h * .78), (w * .42, h * .9), (w * .2, h)], st, seg=4, rot=(0, 0, math.pi / 4), smooth=False, scale=(1.25, .5, 1)); box((w * 1.5, .7, .22), (0, 0, .1), st, bevel=.04)
            for k in range(6): box((w * R.uniform(.3, .62), .02, .035), (0, -w * .5 * .5 * .72 - .012, h * (.72 - k * .075)), mat('#17161c'), bevel=0)
            tube([(-.13, -w * .19, h * .2), (.1, -w * .19, h * .2)], .012, em, 5); tube([(.03, -w * .19, h * .24), (.12, -w * .19, h * .2), (.03, -w * .19, h * .16)], .012, em, 5)
        place(g.objs, (x, y, f(x, y) - .06), r); bpy.context.view_layer.update()
        for o in g.objs: o.matrix_world = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(R.uniform(-.07, .07), 4, 'Y') @ Matrix.Translation((-x, -y, 0)) @ o.matrix_world
    stele(-1.75, 1.3, 2.3, .3, 1.0); stele(2.5, 2.4, 2.0, -.35, .95)
    for i in range(24): y = 4.2 + i * 1.05; s = 1 if i % 2 else -1; stele(cx(y) + s * R.uniform(1.6, 3.2), y, R.uniform(1.2, 2.3), -s * .3, R.uniform(.6, .9))
    for i in range(24): y = -3 + i * .8; box((R.uniform(.7, 1.1), .5, .1), (cx(y) + R.uniform(-.25, .25), y, f(cx(y), y) + .01), st, (0, 0, R.uniform(-.4, .4)), .03, .03)
    cy_, lf = mat('#1a1712', '#4a4238'), leafy('#26342f')
    def cypress(x, y, h): # tall flame-shaped trees
        v, fc = [], []
        for _ in range(2600): t = R.random() ** .8; r = h * .085 * math.sin(math.pi * min(1, .12 + t * .88)) ** .7 * R.uniform(.5, 1); a = R.uniform(0, TAU); p = Vector((math.cos(a) * r, math.sin(a) * r, h * (.08 + .92 * t))); s = R.uniform(.07, .16); q = Euler((R.uniform(-.5, .5), R.uniform(-.5, .5), a)).to_matrix(); b = len(v); v += [p + q @ Vector((0, -s * .4, 0)), p + q @ Vector((0, s * .4, 0)), p + q @ Vector((.02, 0, s * 2))]; fc.append((b, b + 1, b + 2))
        mesh(v, fc, lf, loc=(x, y, f(x, y))); tube([(x, y, f(x, y) - .1), (x, y, f(x, y) + h * .5)], .08, cy_, 6)
    for x, y, h in ((-4.2, 3.2, 6), (4.9, 4, 6.5), (-5.6, 7.5, 7), (6, 8.5, 7), (-6.4, 13, 8), (6.8, 14.5, 8), (-7, 20, 8), (8, 22, 9)): cypress(x, y, h)
    citadel((.4, 47, f(.4, 47) - .5), 1.55); ck = mat('#15141c', '#3f3b4c', scale=.4, rough=1, bump=.6, bdist=.5); terrain(lambda x, y: -6 + 17 * max(0, 1 - abs(y - 74) / 24) * (.35 + .9 * abs(noise.fractal((x * .04, y * .03, 9), .8, 2.1, 7))) * (.45 + min(1, abs(x) / 24)), ck, (-90, 90), (50, 98), 1.1)
    with group() as ch: # charted: lights waken along the road
        for i in range(9): y = 1.6 + i * 2.4; x = cx(y) + (.85 if i % 2 else -.85); ball(.022, (x, y, f(x, y) + .3), glow('#ffc060', 9), (1, 1, 1.9), sub=3); lamp('POINT', (x, y, f(x, y) + .4), 16, '#ffc46a', .08)
    world('#0d0b1e', '#8a5a86', .55, pow_=.42); fog(.011, '#b0a8c8', (90, 80, 14), (0, 32, 5)); sun((-72, 0, 14), 3.6, '#e0a8c8', .05); lamp('AREA', (-3, -5, 5), 190, '#a8b0e0', 4, (0, 3, 1)); lamp('POINT', (.4, 41, 10), 9000, '#8a4cff', 3)
    camera((0, -4.4, 1.55), (.2, 8, 2.15), 27)
    return dict(exp=1.0, spots={'memorial_stones': (-1.75, 1.1, 1.6), 'dark_sky': (3.0, 40, 17), 'exit:south': (.5, 16, 1.5), 'exit:down': (.5, -1.3, .1)}, layers={'charted': (ch.objs, [], None)})

def gargoyle(loc, rot, s=1.):
    m = stone('#24232c', '#74727e', None, 2.2)
    with group() as g:
        ball(.42, (0, 0, .5), m, (.9, 1, 1.15), 4, .1); ball(.27, (0, -.42, .98), m, (1, 1.2, .9), 4, .08); ball(.14, (0, -.7, .9), m, (1, 1.2, .7), 3); [tube(curve_pts([(q * .15, -.35, 1.15), (q * .28, -.25, 1.4), (q * .22, -.45, 1.62)], 8), [.06 * (1 - k / 9) + .005 for k in range(9)], m, 8) for q in (-1, 1)]
        for q in (-1, 1): tube(curve_pts([(q * .3, -.2, .75), (q * .4, -.55, .5), (q * .25, -.62, .08)], 8), [.13, .13, .12, .11, .1, .1, .1, .12, .13], m, 10); ball(.24, (q * .36, .05, .22), m, (.8, 1.4, .9), 4)
        for q in (-1, 1):
            a = [Vector((q * .2, .2, .9)), Vector((q * .7, .35, 1.9)), Vector((q * 1.25, .45, 1.55)), Vector((q * 1.15, .45, .95)), Vector((q * .8, .4, .6)), Vector((q * .35, .3, .4))]; w = mesh(a, [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 5)], m); k = w.modifiers.new('s', 'SOLIDIFY'); k.thickness = .06; [tube([a[1], p], .035, m, 6) for p in a[2:5]]; tube([a[0], a[1]], .06, m, 6)
    return place(g.objs, loc, rot, s)

def citadel_gate():
    st = stone('#1f1f28', '#6d6b78', None, 1.0, 1.8); ir = mat('#08080a', '#34343a', scale=5, rough=.35, bump=.3, metal=.9); em = glow('#b06aff', 3)
    f = lambda x, y: .06 * fbm(x, y, .6) + .1 * max(0, abs(x) - 4); terrain(f, mat('#15141a', '#45424f', scale=2, rough=.9, bump=.8), (-16, 16), (-6, 9), .2)
    for i in range(80): box((R.uniform(.8, 1.1), R.uniform(.55, .75), .12), (-2.6 + (i % 6) * 1.04, -4 + (i // 6) * .74, .03), st, (R.uniform(-.02, .02), R.uniform(-.02, .02), R.uniform(-.04, .04)), .03, .02)
    skip = lambda a, z: abs(a) < 2.35 and z < 3.6 + math.sqrt(max(0, 2.35 ** 2 - a * a))
    wall_blocks(-9, 9, 0, 9.4, 6.2, st, 1.1, .52, .8, skip, jitter=.05); arch_blocks(0, 5.9, 3.6, 2.3, st, 1.1, 17, .6); [wall_blocks(s * 2.6 - .33, s * 2.6 + .33, 0, 3.6, 5.9, st, .66, .5, 1.1) for s in (-1, 1)]
    for s in (-1, 1):
        lathe([(1.35, 0), (1.3, .6), (1.12, .7), (1.05, 7.6), (1.35, 8.1), (1.35, 8.9), (1.1, 8.9), (.04, 13)], st, (s * 4.7, 5.2, 0), 10, smooth=False); [box((.2, .1, .7), (s * 4.7, 4.13, z), em, bevel=0) for z in (3.4, 5.6)]
        box((1.5, 1.5, 2.2), (s * 3.15, 3.1, 1.1), st, bevel=.05, rough=.02); box((1.8, 1.8, .25), (s * 3.15, 3.1, 2.3), st, bevel=.05); gargoyle((s * 3.15, 3.1, 2.42), -s * .55, 1.25)
        lathe([(.05, 0), (.26, .28), (.3, .32)], ir, (s * 1.95, 4.6, 1.6)); tube([(s * 1.95, 4.6, 0), (s * 1.95, 4.6, 1.6)], .045, ir, 8); [ball(.13 * (1.1 - t), (s * 1.95 + R.uniform(-.08, .08), 4.6, 1.95 + t * .5), glow('#8a40ff', 3 * (1.2 - t)), (.8, .8, 1.8), 2) for t in (.1, .3, .5, .7, .9)]; lamp('POINT', (s * 1.95, 4.3, 2.3), 120, '#a870ff', .15)
    [box((.7, 1.2, .8), (-8.4 + i * 1.4, 6.2, 9.7), st, bevel=.05) for i in range(13)]
    def leaf(s, ang):
        with group() as g:
            for i in range(9):
                x = -s * (.12 + i * .265); h = 3.6 + math.sqrt(max(0, 2.3 ** 2 - (2.3 - abs(x)) ** 2)) - .15; tube([(x, 0, .1), (x, 0, h)], .035, ir, 8); lathe([(.05, 0), (.07, .1), (.004, .34)], ir, (x, 0, h - .05), 6, smooth=False)
                for z in (1.0, 2.9): tube([(x + math.cos(t) * .11, 0, z + math.sin(t) * .11) for t in [TAU * k / 12 for k in range(13)]], .016, ir, 5)
            [box((2.3, .09, .12), (-s * 1.15, 0, z), ir, bevel=.01) for z in (.3, 1.55, 3.4)]
            for a, b in (((0, .42), (0, -.42)), ((0, .42), (-.24, -.02)), ((0, .42), (.24, -.02)), ((-.24, -.02), (.24, -.02))): tube([(-s * 1.15 + a[0], -.08, 2.45 + a[1]), (-s * 1.15 + b[0], -.08, 2.45 + b[1])], .035, ir, 6)
        return place(g.objs, (s * 2.33, 5.75, 0), ang)
    with group() as shut:
        leaf(-1, 0); leaf(1, 0)
    with group() as wd: # the ward: a woven veil of light
        w = glow('#a98cff', 2.4); [tube([(math.cos(t) * r, 5.45, 2.7 + math.sin(t) * r) for t in [TAU * k / 60 for k in range(61)]], .014, w, 5) for r in (1.75, 1.6, .8)]
        q = [(math.cos(math.pi / 2 + TAU * k * 3 / 7) * 1.6, math.sin(math.pi / 2 + TAU * k * 3 / 7) * 1.6) for k in range(8)]; tube([(a, 5.45, 2.7 + b) for a, b in q], .014, w, 5); [tube([(a[0], 5.4, 2.7 + a[1]), (b[0], 5.4, 2.7 + b[1])], .03, glow('#d8b8ff', 5), 6) for a, b in (((0, .55), (0, -.55)), ((0, .55), (-.32, 0)), ((0, .55), (.32, 0)), ((-.32, 0), (.32, 0)))]; lamp('POINT', (0, 4.7, 2.7), 170, '#a080ff', .8)
    with group() as opn:
        leaf(-1, 1.2); leaf(1, -1.2)
        for y in (9, 12, 15): [candle((s * 1.7, y, 1.3), .2, 60, 2) for s in (-1, 1)]
        lamp('POINT', (0, 10, 3), 300, '#ffb070', .5)
    box((12, .3, 12), (0, 18, 5), st, bevel=0); [box((.3, 12, 8), (s * 2.7, 12.4, 4), st) for s in (-1, 1)]; box((6, 12, .1), (0, 12.4, .02), st)
    citadel((0, 24, 3), 1.4); world('#0a0a1a', '#5a4474', .6, pow_=.6); fog(.018, '#a898c8', (40, 40, 22), (0, 12, 10)); sun((-58, 0, 24), 2.6, '#c8b0f0', .06); lamp('AREA', (-3, -4.5, 6), 1000, '#ffe8d0', 3.5, (0, 5, 2.5)); moon((-9.5, 60, 31), 3.1, '#e8d8f4', 2.2)
    camera((0, -4.9, 1.55), (0, 5, 3.1), 24)
    return dict(exp=.95, spots={'gargoyles': (-3.15, 2.6, 3.7), 'gate_iron': (1.3, 5.7, 1.4), 'citadel_ward': (0, 5.4, 2.75), 'exit:south': (0, 5.7, .7), 'exit:north': (0, -1.2, .1)}, base=shut.objs + wd.objs, layers={'open': (opn.objs, shut.objs + wd.objs, None)})

RUNE = (((0, .5), (0, -.5)), ((0, .5), (-.3, -.03)), ((0, .5), (.3, -.03)), ((-.3, -.03), (.3, -.03)))
def banner(x, y, z, w, h, rot=0.):
    c = mat('#2a0a12', '#7a1f2c', scale=5, rough=.95, bump=.4); v, fc = [], []; nx, nz = 24, 40
    for j in range(nz + 1):
        for i in range(nx + 1):
            u = i / nx - .5; t = j / nz; hh = h * (1 - .12 * abs(math.sin(u * 19 + x)) * (1 if abs(u) < .5 else 0) - .1 * (1 - abs(u) * 2)); v.append((u * w, .07 * math.sin(u * 14 + t * 1.6 + x) * t, -t * hh))
    for j in range(nz):
        for i in range(nx): fc.append((j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i))
    with group() as g:
        b = mesh(v, fc, c, True); k = b.modifiers.new('s', 'SOLIDIFY'); k.thickness = .015; gd = mat('#a87a30', '#f0c870', scale=6, rough=.35, bump=.1, metal=.7, emit='#ffc860', power=.15); s = w * .85
        for a, q in RUNE: tube([(a[0] * s, -.11, -h * .42 + a[1] * s), (q[0] * s, -.11, -h * .42 + q[1] * s)], .035 * w, gd, 6)
        tube([(-w * .6, 0, .02), (w * .6, 0, .02)], .035, gd, 8); [ball(.06, (q * w * .6, 0, .02), gd, sub=3) for q in (-1, 1)]
    return place(g.objs, (x, y, z), rot)

def great_hall():
    st = stone('#24232b', '#7c7884', None, .9, 1.8); mb = mat('#121116', '#3f3b48', scale=1.6, rough=.16, bump=.05, coat=.4)
    for i in range(130): box((1.18, 1.18, .1), (-6 + (i % 11) * 1.2, -4 + (i // 11) * 1.2, -.05), mb if (i % 11 + i // 11) % 2 else mat('#2a2730', '#5a5464', scale=1.6, rough=.2, bump=.05, coat=.3), None, .012)
    for s in (-1, 1):
        for i in range(5):
            y = .6 + i * 2.7; column((s * 3.3, y, 0), 5.2, .36, st); arch_blocks(s * 3.3, y + 1.35, 5.5, 1.0, st, .01, 3, .01).hide_render = True
            if i < 4: banner(s * 3.2, y + 1.35, 5.0, 1.05, 2.7, s * -1.05)
        wall_blocks(-3, 13, 0, 7.6, s * 5.2, st, 1.2, .6, .5, lambda a, z: 2.2 < z < 6 and abs((a - .6) % 2.7 - 1.35) < .5, 'y')
        for i in range(5): box((.05, 1.0, 3.8), (s * 5.5, .6 + 1.35 + (i - .0) * 2.7, 4.1), glow('#6f8ad0', 1.3), bevel=0)
    skip = lambda a, z: abs(a) < 1.15 and z < 2.6 + math.sqrt(max(0, 1.15 ** 2 - a * a)); wall_blocks(-5.4, 5.4, 0, 8, 13.2, st, 1.1, .55, .7, skip); arch_blocks(0, 12.9, 2.6, 1.15, st, .9, 13, .4); box((4, .2, 5), (0, 15, 2.4), glow('#7a3cc8', 1.1), bevel=0); banner(-2.6, 12.75, 6.2, 1.5, 3.9); banner(2.6, 12.75, 6.2, 1.5, 3.9)
    for i in range(6): arch_blocks(0, .6 + i * 2.7, 5.6, 3.1, st, .5, 19, .4)
    box((11, 18, .3), (0, 5, 9.4), st, bevel=0)
    # the feast that never happened
    wd = wood('#1d100a', '#5a3622', 1.6, 'y'); box((1.75, 7.2, .1), (0, 5.4, .86), wd, bevel=.02); [box((.14, .14, .82), (q * .7, y, .41), wd) for q in (-1, 1) for y in (2.1, 5.4, 8.7)]; run = cloth('#33101a', '#5f2230'); box((.62, 7.3, .012), (0, 5.4, .92), run, bevel=.003); box((.62, .02, .36), (0, 1.76, .74), run, bevel=.004)
    sv = mat('#5a5c64', '#c4c6cc', scale=6, rough=.25, bump=.12, metal=1); gb = glass('#c8d4e8', .02, .04)
    for i in range(7):
        y = 2.2 + i * 1.05
        for q in (-1, 1):
            lathe([(.05, 0), (.13, .006), (.17, .025)], sv, (q * .58, y, .915), 32); lathe([(.045, 0), (.01, .02), (.01, .1), (.05, .15), (.055, .24)], gb, (q * .42, y + .2, .915), 20); box((.012, .2, .006), (q * .58, y - .22, .918), sv, bevel=0)
            with group() as g: box((.46, .46, .06), (0, 0, .48), wd); box((.46, .06, 1.35), (0, .22, .72), wd); [box((.05, .05, .48), (a * .19, b * .19, .24), wd) for a in (-1, 1) for b in (-1, 1)]; [lathe([(.03, 0), (.045, .06), (.005, .16)], wd, (a * .2, .22, 1.39), 8) for a in (-1, 1)]
            place(g.objs, (q * (1.22 + R.uniform(-.05, .12)), y, 0), q * -math.pi / 2 + R.uniform(-.15, .15))
        if i % 2 == 0:
            lathe([(.12, 0), (.05, .04), (.03, .3), (.05, .34)], sv, (0, y, .92), 20); [tube(curve_pts([(0, y, 1.16), (q * .14, y, 1.14), (q * .2, y, 1.26)], 8), .012, sv, 6) for q in (-1, 1)]; candle((0, y, 1.26), .16, 9); [candle((q * .2, y, 1.26), .13, 5) for q in (-1, 1)]
    for y in (3.2, 8.4): # chandeliers with webs
        ir = iron('#141418', '#4a4a50'); tube([(math.cos(t) * .85, y + math.sin(t) * .85, 4.3) for t in [TAU * k / 40 for k in range(41)]], .035, ir, 8); [tube([(math.cos(t) * .85, y + math.sin(t) * .85, 4.3), (0, y, 5.5)], .012, ir, 5) for t in [TAU * k / 6 for k in range(6)]]; tube([(0, y, 5.5), (0, y, 9)], .02, ir, 6); [candle((math.cos(t) * .85, y + math.sin(t) * .85, 4.33), .15, 9) for t in [TAU * k / 8 for k in range(8)]]
        wb = mat('#6a6872', rough=1, bump=0, alpha=.35); [tube(curve_pts([(math.cos(t) * .85, y + math.sin(t) * .85, 4.3), (math.cos(t + .4) * .7, y + math.sin(t + .4) * .7, 3.95 + R.uniform(-.1, .1)), (math.cos(t + .8) * .85, y + math.sin(t + .8) * .85, 4.3)], 12), .004, wb, 4) for t in [TAU * k / 9 for k in range(9)]]
    for s in (-1, 1): [lamp('SPOT', (s * 5.3, 1.95 + i * 2.7, 6), 700, '#8aa4f0', .1, (s * .4, 1.2 + i * 2.7, 0), .5, .6) for i in range(4)]
    fog(.024, '#c0b8d8', (11, 19, 10), (0, 5, 4.6)); world('#06060c', '#0c0a14', .3); lamp('AREA', (0, -3.4, 4), 200, '#ffd8b0', 3, (0, 5, 1.5)); lamp('AREA', (0, 11, 4), 160, '#a060ff', 2, (0, 13, 2))
    camera((0, -3.9, 1.75), (0, 6, 2.2), 24)
    return dict(exp=.65, spots={'banners': (-2.6, 12.6, 4.7), 'feast_table': (0, 2.6, 1.0), 'exit:south': (0, 12.8, 2.2), 'exit:north': (-1.7, -1.1, .1)})

def crown(loc, s=1., whole=False):
    ir = mat('#1a1612', '#5a4c3a', scale=6, rough=.3, bump=.25, metal=1)
    with group() as g:
        lathe([(.5, 0), (.53, .03), (.53, .13), (.5, .16), (.47, .13), (.47, .03), (.5, 0)], ir, seg=60)
        for i in range(5):
            a = -math.pi / 2 + TAU * i / 5; c, q = math.cos(a), math.sin(a)
            for d in (-.2, .2): tube([(math.cos(a + d) * .5, math.sin(a + d) * .5, .13), (c * .52, q * .52, .42), (c * .53, q * .53, .52)], [.035, .026, .01], ir, 8)
            tube([(math.cos(a + .2) * .5, math.sin(a + .2) * .5, .13), (math.cos(a + TAU / 10) * .5, math.sin(a + TAU / 10) * .5, .26), (math.cos(a + TAU / 5 - .2) * .5, math.sin(a + TAU / 5 - .2) * .5, .13)], .022, ir, 8)
            if whole: o = shard((c * .53, q * .53, .3), .17, ('#ffd27a', '#a9f5b5', '#bcd4ff', '#ff9a5a', '#7fe8ff')[i], 4)[0]
            else: tube([(c * .53 + math.cos(t) * .045 * -q, q * .53 + math.cos(t) * .045 * c, .25 + math.sin(t) * .08) for t in [TAU * k / 12 for k in range(13)]], .01, ir, 5)
    return place(g.objs, loc, 0, s)

def throne_room():
    st = stone('#1d1b24', '#68626f', None, .9, 1.8); ob = mat('#050408', '#1f1a2a', scale=1.8, rough=.14, bump=.25, coat=.7); gl = mat('#030208', '#140f20', scale=2, rough=.1, bump=.05, coat=.6)
    box((16, 18, .1), (0, 4, -.05), gl, bevel=0); em = glow('#8a4cff', 2.6)
    for r in (2.2, 2.35, 3.2): tube([(math.cos(t) * r, 3.2 + math.sin(t) * r, .012) for t in [TAU * k / 72 for k in range(73)]], .014, em, 4)
    for i in range(5): lathe([(3.4 - i * .32, 0), (3.4 - i * .32, .17)], ob, (0, 6.9, i * .17), 8, (0, 0, math.pi / 8), False, scale=(1, .85, 1))
    # throne: a fan of obsidian blades
    ty, tz = 7.3, .85
    box((1.5, 1.1, .6), (0, ty, tz + .3), ob, bevel=.05); box((1.2, .95, .1), (0, ty - .05, tz + .64), cloth('#2e0c1c', '#5a1a34'), bevel=.04); [box((.24, 1.1, .7), (s * .78, ty - .02, tz + .75), ob, (0, 0, 0), .05) for s in (-1, 1)]; [ball(.15, (s * .78, ty - .55, tz + 1.12), ob, sub=4) for s in (-1, 1)]
    for i in range(11):
        k = (i - 5) / 5; h = 3.5 - 1.7 * abs(k) ** 1.3; w = .17
        o = mesh([(-w, -.1, 0), (w, -.1, 0), (w, .12, 0), (-w, .12, 0), (-w * .8, -.06, h * .8), (w * .8, -.06, h * .8), (w * .8, .08, h * .8), (-w * .8, .08, h * .8), (0, 0, h)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8)], ob, loc=(k * .72, ty + .5 + abs(k) * .1, tz + .5)); o.rotation_euler = (-.06, k * .42, 0)
    [tube([(a[0] * .62, ty + .36, tz + 2.1 + a[1] * .75), (b[0] * .62, ty + .36, tz + 2.1 + b[1] * .75)], .022, em, 6) for a, b in RUNE]
    # great window behind
    skip = lambda a, z: abs(a) < 2.0 and 2 < z < 6 + math.sqrt(max(0, 4 - a * a)); wall_blocks(-6.4, 6.4, 0, 9.6, 10.6, st, 1.1, .55, .7, skip); arch_blocks(0, 10.3, 6, 2, st, .9, 17, .4); box((5, .1, 9), (0, 11.4, 5), backdrop([(0, '#6a3a6a'), (.3, '#8a4a78'), (.6, '#3a2a70'), (1, '#120e34')], .9, 1.8, 8.2), bevel=0); ir = iron('#08080a', '#2a2a30'); [tube([(x, 10.7, 2), (x, 10.7, 6 + math.sqrt(max(.01, 4 - x * x)))], .04, ir, 6) for x in (-1.2, -.4, .4, 1.2)]; [tube([(-2, 10.7, z), (2, 10.7, z)], .035, ir, 6) for z in (3.2, 4.6, 6)]; ball(.85, (.95, 11.3, 6.1), glow('#e8d0ff', 2.6), (1, .05, 1), 4)
    for s in (-1, 1):
        [column((s * 4.0, y, 0), 6.6, .42, st) for y in (1.4, 4.4, 7.6)]; wall_blocks(-3, 11, 0, 9.6, s * 6.2, st, 1.2, .6, .5, None, 'y'); banner(s * 4.6, 9.9, 7.4, 1.35, 4.2)
        for y in (2.6, 5.4): lathe([(.05, 0), (.3, .3), (.34, .35)], ir, (s * 2.95, y, 1.3)); [tube([(s * 2.95 + math.cos(t) * .22, y + math.sin(t) * .22, 0), (s * 2.95, y, 1.32)], .03, ir, 6) for t in (0, 2.1, 4.2)]; [ball(.15 * (1.1 - t), (s * 2.95 + R.uniform(-.1, .1), y, 1.65 + t * .55), glow('#8a40ff', 3 * (1.2 - t)), (.8, .8, 1.8), 2) for t in (.1, .3, .5, .7, .9)]; lamp('POINT', (s * 2.9, y - .2, 2.1), 170, '#9a60ff', .15)
    # pedestal and frame
    lathe([(.62, 0), (.62, .12), (.4, .2), (.33, .85), (.5, 1.0), (.55, 1.08), (.55, 1.14)], ob, (0, 3.2, 0), 8, smooth=False); lamp('SPOT', (0, 2.6, 8.4), 1500, '#e0d0ff', .1, (0, 3.2, 1), .24, .5)
    with group() as emp: crown((0, 3.2, 1.2), .9)
    with group() as ful: crown((0, 3.2, 1.2), .9, True); [tube(curve_pts([(math.cos(t) * .2, 3.2 + math.sin(t) * .2, 1.4), (math.cos(t + 1) * .42, 3.2 + math.sin(t + 1) * .42, 2.0), (math.cos(t + 2.2) * .22, 3.2 + math.sin(t + 2.2) * .22, 2.9 + .5 * math.sin(t * 3))], 16), [.03 * (1 - k / 17) + .002 for k in range(17)], glow('#9a48ff', 1.6), 6) for t in [TAU * k / 9 for k in range(9)]]; lamp('POINT', (0, 2.7, 1.9), 190, '#c890ff', .3); lamp('POINT', (0, 3.2, 2.6), 150, '#ff9ad0', .3)
    with group() as ald: P.standing(P.aldric, 'cold', (1.35, 3.5, 0), -.42, arms=((.36, -.4, 1.1), (-.34, -.46, 1.28))); tube([(1.8, 3.1, 0), (1.72, 3.16, 1.0), (1.7, 3.2, 1.95)], [.022, .026, .035], wood('#3a2614', '#8a6238'), 8, bark=.6)
    # sword on its stand beside the dais
    box((.75, .4, .3), (-1.6, 4.0, .15), ob, bevel=.04); [tube([(-1.6 + s * .16, 4.0, .3), (-1.6 + s * .16, 4.0, 1.45)], .025, ir, 6) for s in (-1, 1)]; tube([(-1.78, 4.0, 1.45), (-1.42, 4.0, 1.45)], .03, ir, 6)
    with group() as sw:
        bl = mat('#16161c', '#6a6c7a', scale=5, rough=.16, bump=.08, metal=1); X, Y = -1.6, 3.92
        mesh([(X - .06, Y, 1.42), (X, Y - .02, 1.42), (X + .06, Y, 1.42), (X, Y + .02, 1.42), (X - .045, Y, .55), (X, Y - .015, .55), (X + .045, Y, .55), (X, Y + .015, .55), (X, Y, .33)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8)], bl)
        tube(curve_pts([(X - .27, Y, 1.52), (X, Y, 1.44), (X + .27, Y, 1.52)], 10), .028, gold(), 8); cyl(.024, .3, (X, Y, 1.6), cloth('#2a0f14', '#4a1c24')); ball(.05, (X, Y, 1.79), mat('#050308', '#3a1a5a', rough=.05, bump=0, coat=1, emit='#7a30ff', power=.8), sub=4); tube([(X, Y - .03, 1.35), (X, Y - .025, .8)], .007, glow('#9a60ff', 4), 5); lamp('POINT', (X - .2, Y - .7, 1.5), 16, '#d8c8ff', .1)
    fog(.009, '#b8a8d8', (13, 17, 11), (0, 4, 5)); world('#05040c', '#0c0816', .3); lamp('AREA', (-2.5, -3, 5), 520, '#ffe6c8', 3, (0, 5, 1.5)); lamp('AREA', (4, 8, 7), 500, '#ffb070', 1.5, (0, 5, 1))
    camera((0, -3.4, 1.65), (0, 6, 2.35), 25)
    # Aldric in the chalk circle, and a Crown that nobody wants
    with group() as cir:
        crown((0, 3.2, 1.2), .9, True); lamp('POINT', (0, 2.7, 1.9), 60, '#ffe0c0', .3)
        P.standing(P.aldric, 'kind', (1.5, 3.1, 0), -.5, arms=((.2, -.34, 1.0), (-.2, -.34, 1.0))); ch = glow('#f2ead8', 1.1)
        for r, w in ((.80, .009), (.62, .006)): tube([(1.5 + math.cos(t) * r * (1 + .012 * math.sin(t * 7)), 3.1 + math.sin(t) * r * (1 + .012 * math.sin(t * 5)), .012) for t in [TAU * k / 80 for k in range(80)] + [0]], w, ch, 4)
        for i in range(9):
            t = TAU * i / 9; X, Y = 1.5 + math.cos(t) * .71, 3.1 + math.sin(t) * .71
            [tube([(X + a, Y + b, .012), (X + c, Y + d, .012)], .005, ch, 4) for a, b, c, d in ((-.05, -.05, .05, .05), (-.05, .05, .02, -.05))[:1 + i % 2]]
        tube([(.55, 1.75, .04), (2.3, 1.95, .04)], .03, wood('#3a2614', '#8a6238'), 8, bark=.6); lamp('POINT', (1.2, 1.9, 1.5), 45, '#ffe2c4', .4)
    return dict(exp=.7, spots={'throne': (.0, 6.6, 3.2), 'crown_frame': (0, 3, 1.35), 'sword': (-1.6, 3.9, 1.3), 'aldric_throne': (1.35, 3.4, 1.55), 'exit:north': (0, -.6, .1)}, base=emp.objs, layers={'assembled': (ful.objs + ald.objs, emp.objs, None), 'sword': (sw.objs, [], None), 'circled': (cir.objs, emp.objs, None)})

def cover():
    d = shadow_vale.__globals__; f = lambda x, y: .2 * fbm(x, y, .3) + .015 * y
    terrain(f, mat('#121019', '#3f3947', scale=1.5, rough=.9, bump=.9), (-24, 24), (-6, 50), .25)
    st = stone('#23222b', '#726e7c', None, 1.1); lathe([(1.5, -.4), (1.4, .2), (1.1, .26), (1.05, .5), (.8, .56), (.8, .7)], st, (1.0, 2.0, f(1, 2) - .1), 9, smooth=False, wobble=.05)
    z = f(1, 2) + .62
    with group() as g: crown((0, 0, 0), 1.0, False)
    bpy.context.view_layer.update()
    for o in g.objs: o.matrix_world = Matrix.Translation((1.0, 2.0, z)) @ Matrix.Rotation(.18, 4, 'X') @ Matrix.Rotation(-.14, 4, 'Y') @ Matrix.Scale(1.35, 4) @ o.matrix_world
    for i, (x, y, q, s, c) in enumerate(((.0, 1.9, 1.75, .26, '#ffd27a'), (.55, 2.4, 2.45, .24, '#a9f5b5'), (1.15, 1.9, 2.85, .27, '#bcd4ff'), (1.75, 2.3, 2.4, .24, '#ff9a5a'), (2.1, 1.8, 1.7, .25, '#7fe8ff'))): o, l = shard((x, y, z + q - .55), s, c, 45); o.rotation_euler = (i * .5, i * .7 - 1, i)
    citadel((-1.0, 40, 0), 1.7, '#ffb060'); tr = [tree((x, y, f(x, y)), h, .35, mat('#0a090c', '#26222c', bump=.9, stretch=(3, 3, .7)), None, depth=4, seed=i + 90, twist=.5) for i, (x, y, h) in enumerate(((-5.2, 3.5, 8), (5.8, 4.5, 9), (-7.5, 11, 9), (8, 13, 10)))]
    ck = mat('#17151f', '#3f3a4c', scale=.4, rough=1, bump=.6, bdist=.5); terrain(lambda x, y: -6 + 17 * max(0, 1 - abs(y - 74) / 24) * (.35 + .9 * abs(noise.fractal((x * .04, y * .03, 9), .8, 2.1, 7))) * (.4 + min(1, abs(x) / 24)), ck, (-90, 90), (50, 98), 1.1)
    for _ in range(26): x, y = R.uniform(-6, 7), R.uniform(-1.5, 9); rock(R.uniform(.08, .4), (x, y, f(x, y)), st, sub=3)
    world('#141432', '#e09068', .55, pow_=.3); fog(.007, '#c8b0c8', (90, 80, 14), (0, 32, 5)); sun((-76, 0, 16), 5, '#ffa878', .04); lamp('AREA', (-3, -4.5, 4), 170, '#a8b4e8', 3, (1, 2, 1)); lamp('AREA', (4.5, 4.5, 3.5), 260, '#ff9a5c', 1.5, (1, 2, 1.3)); moon((-11, 90, 38), 3.4, '#ffe6cc', 2)
    camera((.4, -3.4, 1.5), (.25, 6, 2.2), 28)
    return dict(exp=.6, spots={})

PLACES = {'elders_hut': (-2.75, -.05), 'ruined_village': (-1.3, -.35), 'kings_road': (-.35, 1.2), 'crossroads_inn': (.35, 2.55), 'whispering_woods': (-2.2, 1.75), 'ancient_shrine': (-3.75, 1.3),
    'dwarven_gate': (1.5, 1.35), 'abandoned_mine': (2.8, .95), 'crystal_cavern': (4.15, 1.3), 'dragons_pass': (2.25, 2.5), 'dragons_lair': (3.65, 2.85), 'marsh_path': (-1.75, -1.65), 'witchs_cabin': (-3.0, -2.55), 'sunken_temple': (-1.1, -2.95),
    'shadow_vale': (.95, -.35), 'citadel_gate': (2.1, -1.2), 'great_hall': (3.2, -1.9), 'throne_room': (4.25, -2.6)}
ROADS = [('elders_hut', 'ruined_village'), ('ruined_village', 'kings_road'), ('ruined_village', 'marsh_path'), ('kings_road', 'crossroads_inn'), ('kings_road', 'whispering_woods'), ('kings_road', 'dwarven_gate'), ('whispering_woods', 'ancient_shrine'), ('dwarven_gate', 'abandoned_mine'), ('abandoned_mine', 'crystal_cavern'), ('dwarven_gate', 'dragons_pass'), ('dragons_pass', 'dragons_lair'), ('marsh_path', 'witchs_cabin'), ('witchs_cabin', 'sunken_temple'), ('kings_road', 'shadow_vale'), ('shadow_vale', 'citadel_gate'), ('citadel_gate', 'great_hall'), ('great_hall', 'throne_room')]

def realm_map():
    """The realm as a carved island on dark water, seen from above."""
    g2 = lambda x, y, a, b, r: math.exp(-((x - a) ** 2 + (y - b) ** 2) / r ** 2); P_ = PLACES
    near = lambda x, y: min(math.hypot(x - a, y - b) for a, b in P_.values())
    def f(x, y):
        e = math.hypot(x / 5.6, y / 4.25) + .09 * fbm(x, y, .7); land = .32 * (1 - max(0, min(1, (e - .82) / .2))) - .2 * max(0, min(1, (e - .9) / .2))
        mt = g2(x, y, 3.3, 2.5, 1.9) + .6 * g2(x, y, 4.6, 1.3, 1.1); m = 1.75 * mt * (.25 + abs(noise.fractal((x * .9, y * .9, 3), .8, 2.1, 7))) * max(.18, min(1, (near(x, y) - .1) / .55)) * (1 - max(0, min(1, (e - .85) / .15)))
        dk = .55 * g2(x, y, 3.3, -1.9, 1.5) * (.3 + abs(noise.fractal((x * 1.3, y * 1.3, 8), .8, 2.1, 6))); ms = -.30 * g2(x, y, -2.0, -2.35, 1.1) * (.8 + .5 * noise.noise((x * 2.2, y * 2.2, 5)))
        return land + m + dk + ms + .05 * fbm(x, y, 1.3) * max(0, 1 - e)
    m, t, N, L = __import__('kit')._new('map'); p = N['Principled BSDF']; at = N.new('ShaderNodeVertexColor'); at.layer_name = 'c'; n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 5; n.inputs['Detail'].default_value = 8; tc = N.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'], n.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .5; mr.inputs['To Max'].default_value = 1.5; L.new(n.outputs[0], mr.inputs[0]); hs = N.new('ShaderNodeHueSaturation'); L.new(at.outputs[0], hs.inputs['Color']); L.new(mr.outputs[0], hs.inputs['Value']); L.new(hs.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .9; bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .6; bu.inputs['Distance'].default_value = .03; L.new(n.outputs[0], bu.inputs['Height']); L.new(bu.outputs[0], p.inputs['Normal'])
    o = terrain(f, m, (-6.6, 6.6), (-5.4, 5.4), .045); vc = o.data.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
    mix = lambda a, b, k: tuple(a[i] * (1 - k) + b[i] * k for i in range(3)) + (1,)
    for v in o.data.vertices:
        x, y, z = v.co; c = col('#6f7a3c'); c = mix(c, col('#3f5c30'), min(1, 1.3 * g2(x, y, -3, 1.6, 1.6))); c = mix(c, col('#4b4038'), min(1, 1.2 * g2(x, y, -1.9, -.2, 1.0))); c = mix(c, col('#39452c'), min(1, 1.4 * g2(x, y, -2, -2.5, 1.5))); c = mix(c, col('#4a4256'), min(1, 1.5 * g2(x, y, 3, -1.8, 1.9))); c = mix(c, col('#5d5a58'), min(1, 1.6 * g2(x, y, 3.3, 2.2, 1.8))); c = mix(c, col('#dfe6ee'), ss(.85, 1.15, z) if y > 0 else 0); c = mix(c, col('#b9a273'), ss(.12, .02, z) if g2(x, y, -2, -2.5, 1.5) < .2 else 0); vc.data[v.index].color = c
    box((60, 60, .02), (0, 0, 0), water('#0a2a38', .08, .35, 5), bevel=0)
    rd = mat('#a08a5e', '#d9c594', scale=8, rough=1, bump=.3)
    for a, b in ROADS:
        A, B = Vector(P_[a]), Vector(P_[b]); d = (B - A); nrm = Vector((-d.y, d.x)); k = R.uniform(-.12, .12)
        for i in range(int(d.length / .16) + 1):
            t = (i + .5) / (int(d.length / .16) + 1); q = A.lerp(B, t) + nrm * k * math.sin(math.pi * t); ball(.034, (q.x, q.y, max(.03, f(q.x, q.y)) + .012), rd, (1.2, 1.2, .35), 2)
    pm = wood('#1d1610', '#4b3b2b'); tr = [pine((0, 0, -50 - i), .5, pm, leafy(c)) for i, c in enumerate(('#3f6a34', '#55803a', '#2f5538'))]; dd = tree((0, 0, -60), .55, .02, mat('#5a5248', '#8a8274'), None, depth=2, seed=4, roots=False)
    for _ in range(620):
        x, y = R.gauss(-3, 1.15), R.gauss(1.75, .85)
        if near(x, y) > .3 and f(x, y) > .12: copy(R.choice(tr), (x, y, f(x, y) - .01), (0, 0, R.uniform(0, 6)), R.uniform(.6, 1.15))
    for _ in range(210):
        x, y = R.uniform(-5, 5), R.uniform(-3.8, 3.8)
        if near(x, y) > .3 and .14 < f(x, y) < .5 and g2(x, y, 3, -1.8, 1.9) < .3 and g2(x, y, -2, -2.5, 1.4) < .3: copy(R.choice(tr), (x, y, f(x, y) - .01), (0, 0, R.uniform(0, 6)), R.uniform(.45, .8))
    for _ in range(70):
        x, y = R.gauss(-2, .95), R.gauss(-2.4, .8)
        if near(x, y) > .28: copy(dd, (x, y, max(0, f(x, y)) - .01), (0, 0, R.uniform(0, 6)), R.uniform(.6, 1.1))
    for _ in range(46):
        x, y = R.gauss(1.3, .55), R.gauss(-.5, .45)
        if near(x, y) > .25: lathe([(.012, 0), (.035, .05), (.028, .2), (.002, .36)], mat('#1b2a26', '#33463e'), (x, y, f(x, y)), 7)
    wl, rf, lt = mat('#8f7d62', '#c9b692'), mat('#4a2a1c', '#8a4a30'), glow('#ffb860', 6)
    def hut(x, y, s=1., r=0., roof=rf):
        z = f(x, y)
        with group() as g: box((.24, .18, .15), (0, 0, .07), wl, bevel=.004); [box((.28, .16, .02), (0, q * .055, .19), roof, (q * -.75, 0, 0), .003) for q in (-1, 1)]; box((.04, .01, .05), (.04, -.092, .08), lt, bevel=0)
        place(g.objs, (x, y, max(.02, z)), r, s)
    hut(-2.75, .08, 1.0, .3); hut(.35, 2.72, 1.5, -.2); hut(.02, 2.75, .8, .4); hut(-3.0, -2.38, 1.0, .3, mat('#2c3a2c', '#4a5a3c'))
    ch = mat('#120e0c', '#3a2e26', bump=.8)
    for i in range(9): x, y = -1.3 + R.gauss(0, .3), -.35 + R.gauss(0, .24); box((.2, .14, R.uniform(.05, .13)), (x, y, f(x, y) + .03), ch, (0, 0, R.uniform(0, 3)), .004); tube([(x, y, f(x, y)), (x + .05, y, f(x, y) + .25)], .012, ch, 5)
    [ball(.012, (-1.3 + R.gauss(0, .25), -.35 + R.gauss(0, .2), f(-1.3, -.35) + .05), glow('#ff6a20', 14), sub=1) for _ in range(16)]
    st = mat('#7d847c', '#c0c6b8', bump=.5)
    for i in range(8): a = TAU * i / 8; x, y = -3.75 + math.cos(a) * .24, 1.42 + math.sin(a) * .2; box((.06, .04, .2), (x, y, f(x, y) + .09), st, (0, 0, a), .006)
    ball(.035, (-3.75, 1.42, f(-3.75, 1.42) + .12), glow('#8affb0', 9), sub=2)
    for x, y in ((1.36, 1.52), (1.64, 1.52)): box((.09, .09, .34), (x, y, f(1.5, 1.4) + .15), st, bevel=.006)
    box((.4, .1, .07), (1.5, 1.52, f(1.5, 1.4) + .35), st, bevel=.006); box((.2, .03, .28), (1.5, 1.53, f(1.5, 1.4) + .13), iron(), bevel=.002)
    for i in range(3): box((.2 - i * .02, .03, .03), (2.8, 1.12, f(2.8, .95) + .2), pm); [box((.03, .03, .2), (2.8 + q * .09, 1.12, f(2.8, .95) + .1), pm) for q in (-1, 1)]
    [mesh([(.03, 0, 0), (-.015, .026, 0), (-.015, -.026, 0), (0, 0, R.uniform(.14, .3))], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], glass(c, .5, .05, trans=.4), loc=(4.15 + R.gauss(0, .12), 1.42 + R.gauss(0, .07), f(4.15, 1.4))) for c in ('#5a3cff', '#2a8cff', '#b45cff') * 4]
    lamp('POINT', (3.65, 2.95, f(3.65, 2.85) + .2), 3, '#ff6a20', .05); ball(.07, (3.65, 3.0, f(3.65, 2.85) + .06), glow('#ff7a28', 6), sub=3)
    for i in range(6): x, y = -1.1 + (i % 3 - 1) * .16, -2.85 + (i // 3) * .2; cyl(.026, R.uniform(.12, .3), (x, y, .12), st, seg=10)
    for i in range(12): x, y = 1.0 + R.uniform(-.45, .5), -.35 + R.uniform(-.3, .3); box((.035, .02, .08), (x, y, f(x, y) + .03), st, (0, 0, .2), .004)
    citadel((3.75, -1.85, f(3.7, -2) - .05), .125, '#c08aff'); lamp('POINT', (3.75, -2.6, 1.2), 14, '#9a5cff', .2)
    [box((.1, .1, .34), (2.1 + q * .16, -1.05, f(2.1, -1.1) + .14), mat('#24222e', '#4e4a5c'), bevel=.006) for q in (-1, 1)]
    world('#0c1a26', '#3a5668', .55); sun((38, -34, 0), 4.6, '#ffe2b4', .04); lamp('AREA', (-5, -4, 7), 150, '#8fb4e0', 5, (0, 0, 0))
    camera((0, -7.6, 11.6), (0, -.12, 0), 46)
    return dict(exp=.95, size=(1400, 1120), spots={k: (x, y, max(.02, f(x, y)) + .04) for k, (x, y) in P_.items()})

ORDER = ['ruined_village', 'elders_hut', 'whispering_woods', 'ancient_shrine', 'kings_road', 'crossroads_inn', 'dwarven_gate', 'abandoned_mine', 'crystal_cavern', 'dragons_pass', 'dragons_lair', 'marsh_path', 'witchs_cabin', 'sunken_temple', 'shadow_vale', 'citadel_gate', 'great_hall', 'throne_room', 'cover', 'realm_map']
