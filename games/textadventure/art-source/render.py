"""Renders the game's pictures.   python render.py scene <name>...  |  python render.py portrait [name]...  |  python render.py index
Needs: pip install bpy numpy pillow. A scene is drawn once in its opening state; each change of state (an item taken,
a gate opened) becomes a small transparent patch holding only the pixels that differ."""
import sys, os, json, time
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
OUT = os.path.join(HERE, '..', 'art'); TMP = os.environ.get('RENDER_TMP', '/tmp/crown'); os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
W, H = 1600, 900
FIGURES = ('mira', 'aldric', 'gone')
SAMPLES = int(os.environ.get('SAMPLES', 26))

def cut(name, k):
    """Turns a rendered state into a transparent patch. People are cut out closely, so that one figure's patch never covers another."""
    import numpy as np
    from PIL import Image, ImageFilter
    arr = lambda i: np.asarray(i).astype(float); soft = lambda i: arr(i.filter(ImageFilter.GaussianBlur(2)))
    p = Image.open(f'{TMP}/{name}-{k}.png').convert('RGB'); X, Y = json.load(open(f'{TMP}/{name}-{k}.box'))
    b = Image.open(f'{TMP}/{name}.png').convert('RGB').crop((X, Y, X + p.width, Y + p.height)); d = np.abs(soft(p) - soft(b)).max(2)
    m = Image.fromarray((np.clip((d - 3) / 6, 0, 1) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(4))
    if k in FIGURES:
        core = Image.fromarray(((d > 26) * 255).astype('uint8')).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9))
        near = core.resize((p.width // 4, p.height // 4)).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(4)).resize(p.size)
        m = Image.fromarray((arr(m) * arr(near) / 255).astype('uint8')); box = m.point(lambda v: 255 if v > 3 else 0).getbbox()
        p, m = p.crop(box), m.crop(box); X += box[0]; Y += box[1]
    p.putalpha(m); p.save(f'{OUT}/{name}-{k}.webp', quality=84, method=6)
    return [round(v, 5) for v in (X / W, Y / H, p.width / W, p.height / H)]

def scene(name):
    import kit, scenes, numpy as np
    from PIL import Image, ImageFilter
    t0 = time.time(); kit.reset(5); d = getattr(scenes, name)(); layers = d.get('layers', {})
    img = lambda p: Image.open(p).convert('RGB'); arr = lambda i: np.asarray(i).astype(float)
    def state(on):
        for k, (show, hide, _) in layers.items():
            for o in show: o.hide_render = True
        for o in d.get('base', []): o.hide_render = False
        for k, (show, hide, _) in layers.items():
            if k != on:
                for o in hide: o.hide_render = False
        if on:
            for o in layers[on][0]: o.hide_render = False
            for o in layers[on][1]: o.hide_render = True
    only = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else list(layers)  # with KEEP=1, ONLY=a,b redraws just those patches
    w, h = d.get('size', (W, H)); state(None); kit.setup(w, h, SAMPLES, d['exp']); kit.bpy.context.view_layer.update(); base = f'{TMP}/{name}.png'
    if not (os.environ.get('KEEP') and os.path.exists(base)): kit.render(base)  # KEEP=1 redraws only the patches
    img(base).save(f'{OUT}/{name}.webp', quality=84, method=6)
    meta = {'spots': {k: kit.spot2d(v) for k, v in d['spots'].items()}, 'patches': {}}
    if layers:
        kit.setup(400, 225, 24, d['exp']); lo = f'{TMP}/{name}-lo.png'; kit.render(lo); a = arr(img(lo).filter(ImageFilter.GaussianBlur(1.5)))
    for k in only:
        state(k); kit.setup(400, 225, 24, d['exp']); lk = f'{TMP}/{name}-{k}-lo.png'; kit.render(lk)
        df = np.abs(arr(img(lk).filter(ImageFilter.GaussianBlur(1.5))) - a).max(2) > 7
        ys, xs = np.where(df); x0, x1 = max(0, xs.min() - 6), min(400, xs.max() + 7); y0, y1 = max(0, ys.min() - 6), min(225, ys.max() + 7)
        kit.setup(W, H, max(8, SAMPLES // 2), d['exp']); pk = f'{TMP}/{name}-{k}.png'; kit.render(pk, (x0 / 400, y0 / 225, x1 / 400, y1 / 225))
        json.dump([int(x0) * 4, int(y0) * 4], open(f'{TMP}/{name}-{k}.box', 'w')); meta['patches'][k] = cut(name, k)
    if len(only) < len(layers): meta['patches'] = {**json.load(open(f'{TMP}/{name}.json'))['patches'], **meta['patches']}
    json.dump(meta, open(f'{TMP}/{name}.json', 'w')); print(name, round(time.time() - t0), flush=True)

def portrait(name):
    import people
    from PIL import Image
    p = f'{TMP}/face-{name}.png'; people.portrait(name, p, 640, 760, SAMPLES * 2); Image.open(p).convert('RGB').save(f'{OUT}/face-{name}.webp', quality=86, method=6); print(name, flush=True)

def index():
    import scenes
    old = open(f'{OUT}/index.mjs').read() if os.path.exists(f'{OUT}/index.mjs') else ''
    out = json.loads(old[old.index('{'):old.rindex('}') + 1]) if old else {}
    for n in scenes.ORDER:
        if os.path.exists(f'{TMP}/{n}.json'): out[n] = json.load(open(f'{TMP}/{n}.json'))
    open(f'{OUT}/index.mjs', 'w').write('// Written by art-source/render.py. Positions are fractions of the picture.\nexport default ' + json.dumps(out, indent=1) + ';\n')

if __name__ == '__main__':
    what, names = sys.argv[1], sys.argv[2:]
    if what == 'index': index()
    elif what == 'portrait':
        import people
        for n in names or people.PORTRAITS: portrait(n)
    else:
        import scenes
        for n in names or scenes.ORDER: scene(n)
