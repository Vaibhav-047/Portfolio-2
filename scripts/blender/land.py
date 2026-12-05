"""Landscape layers as linear EXR (colour + alpha + depth): far | castle | mid.
blender -b --factory-startup -P land.py -- <layer> <out.exr> [percent] [samples]"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix
from fx import Noise, smooth
from stage import *

def terrain(name, xs, ys, height, mat):
    gx, gy = np.meshgrid(xs, ys)
    z = height(gx, gy)
    nx, ny = len(xs), len(ys)
    verts = np.stack([gx, gy, z], -1).reshape(-1, 3)
    i = np.arange(nx * ny).reshape(ny, nx)
    f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts.tolist(), [], f.tolist())
    me.shade_smooth()
    me.materials.append(mat)
    return link(bpy.data.objects.new(name, me)), z

# ---------- conifers ----------
def conifer(seed, h=18.):
    r = random.Random(seed)
    bm = bmesh.new()
    def tri(a, b, c, m):
        f = bm.faces.new([bm.verts.new(p) for p in (a, b, c)])
        f.material_index = m
    n = 7
    for k in range(6):
        z0, z1 = h * k / 6, h * (k + 1) / 6
        r0, r1 = .028 * h * (1 - z0 / h) + .02, .028 * h * (1 - z1 / h) + .02
        for j in range(n):
            a, b = j / n * 6.283, (j + 1) / n * 6.283
            p = [Vector((math.cos(t) * q, math.sin(t) * q, z)) for t, q, z in ((a, r0, z0), (b, r0, z0), (b, r1, z1), (a, r1, z1))]
            tri(p[0], p[1], p[2], 1); tri(p[0], p[2], p[3], 1)
    z, lean = h * r.uniform(.1, .18), r.uniform(0, 6.28)
    while z < h * .985:
        t = z / h
        reach = h * .2 * (1 - t) ** .78 * (1 + .25 * math.sin(lean + z)) + .12
        for b in range(r.randint(4, 6)):
            a = r.uniform(0, 6.283)
            L = reach * r.uniform(.55, 1.12)
            d = Vector((math.cos(a), math.sin(a), 0))
            s = Vector((-d.y, d.x, 0))
            droop = .28 + .4 * (1 - t) + r.uniform(-.1, .1)
            segs = max(4, int(L * 5))
            for q in range(segs):
                u = (q + .6) / segs
                c = d * (L * u) + Vector((0, 0, z - droop * L * u * u + .06 * L * u))
                w = L * .42 * (1 - u * .75) * r.uniform(.7, 1.25)
                for side in (-1, 1):
                    tip = c + d * w * .75 + s * side * w + Vector((0, 0, -w * r.uniform(.15, .55)))
                    tri(c - d * .12, c + d * L / segs * .9, tip, 0)
        z += h * .0135 * (1.25 - t * .55) * r.uniform(.8, 1.2)
    tri(Vector((-.1, 0, h * .95)), Vector((.1, 0, h * .95)), Vector((0, 0, h * 1.03)), 0)
    me = bpy.data.meshes.new('conifer')
    bm.to_mesh(me); bm.free()
    me.materials.append(needles); me.materials.append(bark)
    return me

def scatter(pts, meshes, rnd, size=(.6, 1.2)):
    """One object per tree, sharing meshes."""
    for x, y, z in pts:
        o = link(bpy.data.objects.new('tree', rnd.choice(meshes)))
        k = rnd.uniform(*size)
        o.matrix_world = Matrix.Translation((x, y, z - .3)) @ Matrix.Rotation(rnd.uniform(0, 6.28), 4, 'Z') @ Matrix.Rotation(rnd.gauss(0, .025), 4, 'X') @ Matrix.Diagonal((k * rnd.uniform(.85, 1.1), k, k * rnd.uniform(.9, 1.15), 1))

# ---------- building parts ----------
def add(name, verts, faces, mat, smooth_=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    if smooth_:
        me.shade_smooth()
    me.materials.append(mat)
    return link(bpy.data.objects.new(name, me))

def box(cx, cy, cz, sx, sy, sz, mat, taper=0.):
    v = [(cx + a * sx / 2 * (1 - taper * (c > 0)), cy + b * sy / 2 * (1 - taper * (c > 0)), cz + c * sz / 2) for c in (-1, 1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    o = add('box', v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat)
    return o

def hip_roof(cx, cy, z, ex, ey, tx, ty, h, mat, lift=.12, n=48, m=16):
    """Concave hipped roof from eave half-sizes (ex, ey) up to (tx, ty); corners sweep upwards."""
    ring = []
    def side(x0, y0, x1, y1, k):
        for i in range(k):
            ring.append((x0 + (x1 - x0) * i / k, y0 + (y1 - y0) * i / k))
    side(-1, -1, 1, -1, n); side(1, -1, 1, 1, n); side(1, 1, -1, 1, n); side(-1, 1, -1, -1, n)
    N = len(ring)
    verts, faces = [], []
    for j in range(m + 1):
        t = j / m
        rise = t ** 1.55 * h
        for x, y in ring:
            corner = (abs(x) * abs(y)) ** 5
            px, py = cx + x * (ex + (tx - ex) * t), cy + y * (ey + (ty - ey) * t)
            verts.append((px, py, z + rise + corner * lift * h * (1 - t) ** 2 * 2.2))
    for j in range(m):
        for i in range(N):
            a, b = j * N + i, j * N + (i + 1) % N
            faces.append((a, b, b + N, a + N))
    o = add('roof', verts, faces, mat, True)
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = -.35; s.offset = 1
    # corner ridges
    for sx in (-1, 1):
        for sy in (-1, 1):
            cu = bpy.data.curves.new('r', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = h * .035 + .06
            sp = cu.splines.new('POLY'); sp.points.add(m)
            for j in range(m + 1):
                t = j / m
                sp.points[j].co = (cx + sx * (ex + (tx - ex) * t), cy + sy * (ey + (ty - ey) * t), z + t ** 1.55 * h + lift * h * (1 - t) ** 2 * 2.2 + .12, 1)
            cu.materials.append(mat)
            link(bpy.data.objects.new('r', cu))
    return o

def window(x, y, z, w, h, lit, axis='y'):
    s = (w, .12, h) if axis == 'y' else (.12, w, h)
    box(x, y, z, *s, glow_win if lit else dark_win)
    k = max(2, int(w / .45))
    for i in range(k + 1):
        o = (i / k - .5) * w
        if axis == 'y': box(x + o, y - .1, z, .07, .1, h + .1, timber)
        else: box(x, y + o, z, .1, .07, h + .1, timber)
    (box(x, y - .1, z, w, .1, .07, timber) if axis == 'y' else box(x, y, z, .1, w, .07, timber))

def castle(cx, cy, z):
    rnd = random.Random(3)
    # battered stone base
    n, verts, faces, hb = 24, [], [], 13.
    ring = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for j in range(n + 1):
        t = j / n
        k = 1 + .42 * (1 - t) ** 1.9
        for a, b in ring: verts.append((cx + a * 13.2 * k, cy + b * 11 * k, z - hb + t * hb))
    for j in range(n):
        for i in range(4):
            a, b = j * 4 + i, j * 4 + (i + 1) % 4
            faces.append((a, b, b + 4, a + 4))
    faces.append((n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 3))
    add('stone', verts, faces, stone)
    tiers = [(11.6, 9.6, 5.6), (9.5, 7.8, 5.0), (7.5, 6.1, 4.5), (5.6, 4.6, 4.2), (4.0, 3.3, 3.6)]
    for i, (hx, hy, hh) in enumerate(tiers):
        box(cx, cy, z + hh / 2, hx * 2, hy * 2, hh, plaster)
        box(cx, cy, z + hh * .2, hx * 2 + .2, hy * 2 + .2, hh * .4, boards)
        for k in range(int(hx * 2 / 1.15) + 1):  # frame posts
            box(cx - hx + k * (hx * 2 / int(hx * 2 / 1.15)), cy - hy - .03, z + hh / 2, .16, .2, hh, timber)
        wins = max(3, int(hx * .8))
        for k in range(wins):
            window(cx + ((k + .5) / wins - .5) * hx * 1.8, cy - hy - .1, z + hh * .62, 1.0, hh * .26, rnd.random() < .55)
        for k in range(max(2, wins - 2)):
            for sx in (-1, 1):
                window(cx + sx * (hx + .1), cy + ((k + .5) / max(2, wins - 2) - .5) * hy * 1.8, z + hh * .62, 1.0, hh * .26, rnd.random() < .4, 'x')
        z += hh
        top = i == len(tiers) - 1
        nx, ny = (tiers[i + 1][:2] if not top else (2.9, .05))
        rh = hx * .3 if not top else 4.0
        for k in range(int(hx * 2.6)):  # rafters under the eaves
            box(cx - hx * 1.22 + k * hx * 2.44 / int(hx * 2.6), cy - hy * 1.12, z - .2, .16, hy * .34, .2, timber)
        hip_roof(cx, cy, z, hx * 1.27, hy * 1.27 + .2, nx * .99, ny * .99, rh, tiles)
        if i in (1, 3):  # dormer gables
            g, gw = cy - hy * 1.16, hx * .5
            v, f, m = [], [], 14
            for yy in (g, g + hy * .9):
                for q in range(m + 1):
                    s = q / m * 2 - 1
                    v.append((cx + s * gw, yy, z + rh * .28 + (1 - abs(s)) ** 1.45 * gw * .66))
            f = [(q, q + 1, q + m + 2, q + m + 1) for q in range(m)]
            o = add('gable', v, f, tiles, True); sd = o.modifiers.new('s', 'SOLIDIFY'); sd.thickness = .35
            add('gablewall', [(cx - gw * .8, g + .5, z + rh * .25), (cx + gw * .8, g + .5, z + rh * .25), (cx, g + .5, z + rh * .25 + gw * .5)], [(0, 1, 2)], plaster)
        z += rh * (.86 if not top else 1)
    box(cx, cy, z + .1, 6.6, .7, .7, tiles)
    for sx in (-1, 1):  # roof-end fish ornaments, as simple upswept fins
        add('fin', [(cx + sx * 3.2, cy, z + .3), (cx + sx * 3.9, cy, z + 1.2), (cx + sx * 3.4, cy, z + 2.5), (cx + sx * 3.0, cy, z + 1.3)], [(0, 1, 2, 3)], gold)

def house(x, y, z, w, rot, rnd):
    d, h = w * .7, 2.7
    before = set(bpy.data.objects)
    box(0, 0, h / 2, w, d, h, boards)
    for i in range(int(w / 1.3)):
        window((i + .5) / int(w / 1.3) * w - w / 2, -d / 2 - .08, 1.5, 1.0, 1.1, rnd.random() < .55)
    hip_roof(0, 0, h - .1, w * .62, d * .72, w * .36, .05, w * .3, tiles, lift=.06, n=20, m=8)
    m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, 'Z')
    for o in set(bpy.data.objects) - before:
        o.matrix_world = m @ o.matrix_world

# ---------- materials ----------
needles = mat('needles', base=(.012, .022, .015), rough=.75, noise=(6, .5), trans=.12, snow=.62)
bark = mat('bark', base=(.008, .006, .005), rough=1, noise=(9, .6), bump=.6)
rock = mat('rock', base=(.06, .065, .075), rough=.85, noise=(.02, .7), bump=1.)
soil = mat('soil', base=(.003, .0045, .003), rough=1, noise=(.2, .6))
stone = mat('stone', base=(.16, .165, .18), rough=.8, noise=(.8, .55), bump=.8, voronoi=(.9, .09))
plaster = mat('plaster', base=(.62, .62, .64), rough=.8, noise=(.5, .35), streak=True)
boards = mat('boards', base=(.028, .022, .02), rough=.7, noise=(1.5, .6), wave=(2.2, .5))
timber = mat('timber', base=(.02, .015, .012), rough=.6)
tiles = mat('tiles', base=(.045, .05, .06), rough=.36, noise=(.6, .5), wave=(3.4, 1.))
gold = mat('gold', base=(.75, .5, .17), rough=.35, metal=1)
glow_win = mat('lit', emit=((1, .47, .15), {'night': 2.4, 'snow': 2.2, 'dusk': 2.0, 'dawn': .9}[LIGHT]))
dark_win = mat('unlit', base=(.01, .012, .016), rough=.25)

for m in (needles, bark, soil, rock): m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .05

if __name__ == '__main__':
    layer, out = argv[0], argv[1]
    setup(out, percent=int(argv[2]) if len(argv) > 2 else 100, samples=int(argv[3]) if len(argv) > 3 else 160)
    R, M, Q = Noise(31), Noise(32), Noise(33)
    rnd = random.Random(5)
    if layer.startswith('far'):
        # three ranges; each is its own file so fog can sit between them
        k = int(layer[3:] or 0)
        d0, d1, base, amp, f, off = [(5200, 9000, -420, 1750, 1 / 2300, 3), (2600, 4300, -300, 720, 1 / 1150, 11), (1250, 2100, -190, 300, 1 / 560, 23)][k]
        xs, ys = np.linspace(-d1 * .62, d1 * .62, 1500), np.linspace(d0, d1, 700)
        def H(x, y):
            t = (y - d0) / (d1 - d0)
            wx, wy = (M.fbm(x * f * 1.4, y * f * 1.4, 4) - .5) * .7, (M.fbm(x * f * 1.4 + 9, y * f * 1.4, 4) - .5) * .7
            r = R.fbm(x * f + off + wx, y * f + off + wy, 9, .5, ridge=True)
            env = np.sin(np.clip(t, 0, 1) * np.pi) ** .8
            side = .62 + .22 * np.minimum(1, abs(x / (d1 * .5) - .12)) ** 1.2
            return base + amp * env * r ** 1.25 * side * 1.25
        terrain('far', xs, ys, H, rock)
    if layer == 'castle':
        c = at(.6, .615, 265)
        def H(x, y):
            dx, dy = (x - c.x) / 62, (y - c.y) / 50
            r = np.sqrt(dx ** 2 + dy ** 2) * (1 + .3 * (M.fbm(x / 34, y / 34, 4) - .5))
            top = smooth(1.35, .3, r)
            return c.z - 14 - 60 * (1 - top) + (R.fbm(x / 26 + 5, y / 26, 7, .55, ridge=True) - .4) * 13 * smooth(.28, .6, r)
        xs, ys = np.linspace(c.x - 110, c.x + 110, 520), np.linspace(c.y - 80, c.y + 80, 380)
        _, z = terrain('crag', xs, ys, H, rock)
        castle(c.x, c.y, c.z)
        trees = [conifer(s, 10) for s in range(4)]
        pts = []
        while len(pts) < 420:
            x, y = rnd.uniform(xs[0], xs[-1]), rnd.uniform(ys[0], c.y + 20)
            if abs(x - c.x) < 21 and abs(y - c.y) < 18: continue
            pts.append((x, y, float(H(np.array(x), np.array(y)))))
        scatter(pts, trees, rnd, (.5, 1.1))
        # low outer wall on the crag's lip
        for i in range(9):
            x = c.x - 24 + i * 6
            box(x, c.y - 19.5, c.z - 12.6, 6.05, 1, 3.4, plaster); hip_roof(x, c.y - 19.5, c.z - 10.9, 3.1, 1.2, 3.1, .05, .9, tiles, lift=0, n=6, m=4)
    if layer == 'mid':
        def H(x, y):
            left = smooth(-6, -100, x - (y - 70) * .12)
            right = smooth(60, 150, x) * 18
            return -34 + left * (46 + y * .06) + right + (R.fbm(x / 40, y / 40, 5) - .5) * 9 + smooth(150, 70, y) * -6
        xs, ys = np.linspace(-160, 170, 420), np.linspace(62, 230, 260)
        terrain('slope', xs, ys, H, soil)
        trees = [conifer(s + 20, 15) for s in range(6)]
        pts, houses = [], []
        for u, d, w in [(.405, 118, 9), (.455, 108, 8), (.5, 126, 11), (.545, 112, 8), (.43, 146, 8), (.575, 142, 10), (.505, 160, 9)]:
            x = (2 * u - 1) * TX * d
            z = float(H(np.array(x), np.array(float(d))))
            house(x, d, z, w, rnd.uniform(-.4, .4), rnd); houses.append((x, d))
            L = bpy.data.lights.new('l', 'POINT'); L.energy, L.color, L.shadow_soft_size = 900, (1, .5, .18), .6
            lo = link(bpy.data.objects.new('l', L)); lo.location = (x + 1, d - w * .6, z + 2.2)
        while len(pts) < 2600:
            x, y = rnd.uniform(-150, 160), rnd.uniform(64, 225)
            if any(abs(x - a) < 8 and -13 < y - b < 8 for a, b in houses): continue
            if M.fbm(np.array(x / 30), np.array(y / 30), 3) < .42: continue
            z = float(H(np.array(x), np.array(y)))
            # keep the centre of the valley open so the mist and castle read
            if -20 < x < 60 and rnd.random() < .72: continue
            pts.append((x, y, z))
        scatter(pts, trees, rnd, (.55, 1.25))
    render()
