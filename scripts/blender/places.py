"""Every place, project scene and the finale. blender -b --factory-startup -P places.py -- <scene> <out.exr> [percent] [samples] [variant]"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix, noise
from fx import Noise, smooth
from stage import *
import land
from land import add, box, hip_roof, window, conifer, scatter, terrain, castle, house, tiles, timber, boards, plaster, stone, rock, needles, bark, glow_win, dark_win, gold, soil
name, out = argv[0], argv[1]
VAR = argv[4] if len(argv) > 4 else ''
rnd = random.Random(7)
R, M = Noise(51), Noise(52)
EYE = 1.7
def fr(x, y, z=0., o=4): return noise.fractal(Vector((x, y, z)), .9, 2, o)
def me(nm, v, f, m, s=True):
    x = bpy.data.meshes.new(nm); x.from_pydata([tuple(p) for p in v], [], f)
    if s: x.shade_smooth()
    x.materials.append(m); return x
def put(x, mw=Matrix()):
    o = link(bpy.data.objects.new('o', x)); o.matrix_world = mw; return o
def T(x, y, z): return Matrix.Translation((x, y, z))
def Rz(a): return Matrix.Rotation(a, 4, 'Z')
def S(x, y=None, z=None): return Matrix.Diagonal((x, x if y is None else y, x if z is None else z, 1))
def lathe(prof, m, n=32, jag=0.):
    v, f = [], []
    for k, (z, q) in enumerate(prof):
        for i in range(n):
            a = i / n * 6.28318; w = q * (1 + jag * fr(math.cos(a) * 2, math.sin(a) * 2, z * 2))
            v.append((math.cos(a) * w, math.sin(a) * w, z))
    for k in range(len(prof) - 1):
        for i in range(n):
            a, b = k * n + i, k * n + (i + 1) % n
            f.append((a, b, b + n, a + n))
    f += [tuple(range(n))[::-1], tuple(range((len(prof) - 1) * n, len(prof) * n))]
    return me('lathe', v, f, m)
def bev(sx, sy, sz, m, b=.02, rough=0., seed=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    if rough:
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3, use_grid_fill=True)
        for v in bm.verts: v.co += Vector((fr(v.co.x * 3 + seed, v.co.y * 3, v.co.z * 3), fr(v.co.y * 3, v.co.z * 3 + seed, v.co.x * 3), fr(v.co.z * 3, v.co.x * 3, v.co.y * 3 + seed))) * rough
    else:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=2, affect='EDGES')
    x = bpy.data.meshes.new('b'); bm.to_mesh(x); bm.free(); x.materials.append(m)
    if rough: x.shade_smooth()
    return x
def boulder(seed, m, sub=4, amp=.45):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts:
        n = fr(v.co.x * 1.1 + seed, v.co.y * 1.1, v.co.z * 1.1, 5); v.co *= 1 + amp * n
        v.co.z *= .72
    x = bpy.data.meshes.new('rock'); bm.to_mesh(x); bm.free(); x.materials.append(m); x.shade_smooth(); return x
def lamp(p, energy, color=(1, .5, .18), size=.12):
    l = bpy.data.lights.new('l', 'POINT'); l.energy, l.color, l.shadow_soft_size = energy, color, size
    o = link(bpy.data.objects.new('l', l)); o.location = p; return o
def area(p, target, size, energy, color):
    a = bpy.data.lights.new('a', 'AREA'); a.size, a.energy, a.color = size, energy, color
    o = link(bpy.data.objects.new('a', a)); o.location = p; o.rotation_euler = (Vector(target) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
def spot(p, target, energy, color, angle=1.):
    a = bpy.data.lights.new('s', 'SPOT'); a.energy, a.color, a.spot_size, a.spot_blend, a.shadow_soft_size = energy, color, angle, .8, .3
    o = link(bpy.data.objects.new('s', a)); o.location = p; o.rotation_euler = (Vector(target) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
def tuft(seed, m, h=.35, n=26, spread=.16):
    q = random.Random(seed); v, f = [], []
    for _ in range(n):
        a, d = q.uniform(0, 6.28), q.uniform(0, spread); x, y = math.cos(a) * d, math.sin(a) * d
        k, w, b = h * q.uniform(.5, 1.2), h * .022, q.uniform(.1, .6) * h
        s = Vector((-math.sin(a), math.cos(a), 0)); dr = Vector((math.cos(a), math.sin(a), 0)); i = len(v)
        for t in (0, .5, 1):
            c = Vector((x, y, k * t * (1 - .15 * t))) + dr * b * t * t
            v += [c - s * w * (1 - t * .9), c + s * w * (1 - t * .9)]
        f += [(i, i + 1, i + 3, i + 2), (i + 2, i + 3, i + 5, i + 4)]
    return me('tuft', v, f, m)
moss = mat('moss', base=(.02, .032, .012), rough=1, noise=(1.2, .7), bump=1, dist=.06, snow=.35)
grass = mat('grass', base=(.03, .05, .016), rough=.8, snow=.95)
wood = mat('wood', base=(.075, .045, .026), rough=.55, noise=(7, .55), bump=.5, dist=.006)
dark = mat('darkwood', base=(.022, .015, .011), rough=.5, noise=(3, .5), bump=.4, dist=.01)
cutstone = mat('cutstone', base=(.13, .13, .14), rough=.85, noise=(5, .5), bump=.8, dist=.02, snow=.45)
paper_lit = mat('paper', emit=((1, .60, .26), 1.5))
flame = mat('flame', emit=((1, .30, .05), 8.))
steel = mat('steel', base=(.62, .65, .70), rough=.16, metal=1)
iron = mat('iron', base=(.07, .07, .075), rough=.42, metal=1, noise=(9, .5), bump=.5, dist=.01)
clothred = mat('banner', base=(.16, .022, .016), rough=.9, noise=(60, .3), bump=.4, dist=.003, snow=0)
cream = mat('cream', base=(.62, .55, .42), rough=.85, noise=(3, .2), snow=0)
straw = mat('straw', base=(.32, .23, .10), rough=.9, noise=(30, .5), bump=.8, dist=.01, snow=.6)
water = mat('water', base=(.006, .012, .018), rough=.07, noise=None, snow=0)

def hall(x, y, z, w, d, h, rot=0., bays=7, lit=.6, roofh=2.6):
    """Open-fronted timber hall on a stone-footed deck: posts, paper screens, veranda, deep eaves."""
    before = set(bpy.data.objects)
    put(bev(w * 1.16, d * 1.3, .16, wood), T(0, -d * .08, .62))
    for i in range(bays + 3):
        for yy in (-d * .68, d * .5):
            put(boulder(i, cutstone, 2), T((i / (bays + 2) - .5) * w * 1.1, yy, .1) @ S(.24)); put(bev(.2, .2, .6, dark), T((i / (bays + 2) - .5) * w * 1.1, yy, .32))
    for i in range(int(w * 1.16 / .22)): put(bev(.205, d * .34, .05, wood, .008), T(-w * .58 + .11 + i * .22, -d * .62, .72 + rnd.gauss(0, .004)) @ Rz(rnd.gauss(0, .004)))
    box(0, d * .1, .7 + h / 2, w * .98, d * .75, h, plaster)
    for i in range(bays + 1):
        px = (i / bays - .5) * w
        put(bev(.22, .22, h + .1, dark), T(px, -d * .30, .7 + h / 2))
        put(bev(.16, .16, h, dark), T(px * 1.1, -d * .70, .7 + h / 2))
    for i in range(bays):
        cx, bw = ((i + .5) / bays - .5) * w, w / bays - .22
        if rnd.random() < .8:
            box(cx, -d * .295, .7 + h * .46, bw, .05, h * .84, paper_lit if rnd.random() < lit else cream)
            for k in range(5): put(bev(.028, .05, h * .84, dark, .004), T(cx + (k / 4 - .5) * bw, -d * .325, .7 + h * .46))
            for k in range(8): put(bev(bw, .05, .024, dark, .004), T(cx, -d * .325, .7 + h * .04 + k * h * .84 / 7))
        else: box(cx, -d * .29, .7 + h * .46, bw, .04, h * .84, dark)
    put(bev(w * 1.08, .2, .26, dark), T(0, -d * .30, .7 + h)); put(bev(w * 1.16, .16, .2, dark), T(0, -d * .70, .7 + h * .98))
    for i in range(int(w * 2.2)): put(bev(.09, d * .95, .11, dark, .01), T(-w * .66 + i * w * 1.32 / int(w * 2.2), -d * .48, .86 + h) @ Matrix.Rotation(.10, 4, 'X'))
    hip_roof(0, 0, .96 + h, w * .74, d * 1.02, w * .42, .08, roofh, tiles, lift=.10, n=60, m=26)
    put(bev(w * .88, .34, .36, tiles, .06), T(0, 0, .96 + h + roofh + .1))
    # pan-tile ribs running down the front slope
    for i in range(int(w * 1.48 / .42)):
        u = -1 + 2 * (i + .5) / int(w * 1.48 / .42)
        cu = bpy.data.curves.new('rib', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .055; sp = cu.splines.new('POLY'); sp.points.add(13)
        for j in range(14):
            t = j / 13; px = u * w * .74
            lim = w * (.74 + (.42 - .74) * t)
            if abs(px) > lim: t = max(0, (w * .74 - abs(px)) / (w * .32))
            tt = min(j / 13, t) if abs(px) > w * .42 else j / 13
            sp.points[j].co = (px, -(d * 1.02 + (.08 - d * 1.02) * tt), .96 + h + tt ** 1.55 * roofh + .05 + (abs(u)) ** 5 * .10 * roofh * (1 - tt) ** 2 * 2.2, 1)
        cu.materials.append(tiles); link(bpy.data.objects.new('rib', cu))
    m = T(x, y, z) @ Rz(rot)
    for o in set(bpy.data.objects) - before: o.matrix_world = m @ o.matrix_world
def stone_lantern(x, y, z, k=1., energy=0.):
    m = T(x, y, z) @ Rz(rnd.uniform(0, 6)) @ S(k)
    put(lathe([(0, .30), (.10, .30), (.14, .22), (.16, .12), (.75, .10), (.78, .17), (.86, .26), (.92, .26)], cutstone, 24, .05), m)
    for a in range(6): put(bev(.06, .06, .30, cutstone), m @ Rz(a * 1.047) @ T(.2, 0, 1.06))
    put(lathe([(1.20, .28), (1.22, .42), (1.30, .30), (1.42, .10), (1.46, .07), (1.52, .09), (1.60, .0)], cutstone, 24, .04), m)
    if energy:
        put(lathe([(.95, .10), (1.18, .10)], paper_lit, 12), m); lamp(m @ Vector((0, 0, 1.06)), energy)
def ground(H, x0, x1, y0, y1, m, nx=360, ny=360): return terrain('g', np.linspace(x0, x1, nx), np.geomspace(y0, y1, ny) if y0 > 0 else np.linspace(y0, y1, ny), H, m)
def trees(n, box_, H, k=(.6, 1.3), avoid=lambda x, y: False, h=16, seed=0, kinds=5):
    ms = [conifer(seed + i, h) for i in range(kinds)]; pts = []
    while len(pts) < n:
        x, y = rnd.uniform(*box_[:2]), rnd.uniform(*box_[2:])
        if avoid(x, y): continue
        pts.append((x, y, float(H(np.array(x), np.array(y)))))
    scatter(pts, ms, rnd, k)
def grassland(n, box_, H, h=.35, avoid=lambda x, y: False):
    ts = [tuft(i, grass, h) for i in range(8)]
    for _ in range(n):
        x, y = rnd.uniform(*box_[:2]), box_[2] + (box_[3] - box_[2]) * rnd.random() ** 1.6
        if not avoid(x, y): put(rnd.choice(ts), T(x, y, float(H(np.array(x), np.array(y)))) @ Rz(rnd.uniform(0, 6.28)) @ S(rnd.uniform(.5, 1.3)))
def flag(x, y, z, h, w, seed, m=clothred):
    put(lathe([(0, .05), (h, .04)], dark, 10), T(x, y, z)); put(bev(w, .04, .04, dark, .008), T(x + w / 2, y, z + h * .97))
    v, f, a, b = [], [], 60, 24; L = h * .62
    for i in range(a + 1):
        for j in range(b + 1):
            s, t = i / a, j / b
            wave = .22 * t * math.sin(s * 7 + t * 4 + seed) + .07 * math.sin(s * 19 + t * 9 + seed) * t
            tear = .25 * max(0, s - .72) * fr(t * 6 + seed, s * 3)
            v.append((x + .06 + t * w * (1 + .1 * math.sin(s * 5 + seed)) + wave * .4, y + wave * 1.1, z + h * .95 - s * L * (1 + tear) + t * .12 * math.sin(s * 3 + seed)))
    for i in range(a):
        for j in range(b):
            q = i * (b + 1) + j; f.append((q, q + 1, q + b + 2, q + b + 1))
    put(me('flag', v, f, m))
def watchtower(x, y, z, h=13., w=2.6, lit=False):
    before = set(bpy.data.objects)
    for sx in (-1, 1):
        for sy in (-1, 1):
            a, b = Vector((sx * w, sy * w, -1.5)), Vector((sx * w * .56, sy * w * .56, h))
            d = b - a; put(bev(.34, .34, d.length, dark, .03), Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    lv = [0, .25, .5, .75, 1]
    for k in range(4):
        z0, z1 = h * lv[k], h * lv[k + 1]; w0, w1 = w * (1 - .44 * (z0 + 1.5) / (h + 1.5)), w * (1 - .44 * (z1 + 1.5) / (h + 1.5))
        for q in range(4):
            m = Rz(q * math.pi / 2)
            for p0, p1 in (((-w0, -w0, z0), (w1, -w1, z1)), ((w0, -w0, z0), (-w1, -w1, z1)), ((-w1, -w1, z1), (w1, -w1, z1))):
                p0, p1 = m @ Vector(p0), m @ Vector(p1); d = p1 - p0
                put(bev(.16, .12, d.length, dark, .015), Matrix.Translation((p0 + p1) / 2 + Vector((rnd.gauss(0, .02), 0, 0))) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    put(bev(w * 1.9, w * 1.9, .25, dark), T(0, 0, h))
    for i in range(14):
        for q in range(4): put(bev(.1, .06, .9 + rnd.uniform(-.06, .06), dark, .01), Rz(q * math.pi / 2) @ T((i / 13 - .5) * w * 1.8, -w * .9, h + .5))
    for q in range(4): put(bev(w * 1.85, .09, .12, dark), Rz(q * math.pi / 2) @ T(0, -w * .9, h + .92))
    for sx in (-1, 1):
        for sy in (-1, 1): put(bev(.2, .2, 3., dark), T(sx * w * .75, sy * w * .75, h + 1.5))
    hip_roof(0, 0, h + 2.9, w * 1.35, w * 1.35, .06, .06, 2.4, tiles, lift=.14, n=30, m=18)
    put(lathe([(h + .2, .5), (h + .5, .28), (h + .9, .62), (h + 1.2, .68)], iron, 20), T(0, 0, 0))
    if lit:
        for i in range(26):
            a, q = rnd.uniform(0, 6.28), rnd.random() ** .6 * .5; hh = rnd.uniform(.5, 1.5) * (1 - q)
            put(lathe([(0, .02), (hh * .25, .13), (hh * .6, .07), (hh, .0)], flame, 10, .4), T(math.cos(a) * q, math.sin(a) * q, h + 1.1) @ Rz(a) @ Matrix.Rotation(rnd.gauss(.08, .1), 4, 'Y'))
        lamp((0, 0, h + 2.1), 5200, (1, .48, .14), .5)
    m = T(x, y, z)
    for o in set(bpy.data.objects) - before: o.matrix_world = m @ o.matrix_world
def katana(m, hot=0., L=.95):
    v, f, n = [], [], 60
    for i in range(n + 1):
        s = i / n; c = -.075 * (4 * s * (1 - s)) + .075; w = .021 * (1 - .2 * s) * (1 if s < .955 else max(.02, (1 - s) / .045))
        x = s * L
        v += [(x, 0, c + w), (x, -.0045, c + w * .25), (x, 0, c - w), (x, .0045, c + w * .25)]
    for i in range(n):
        for j in range(4):
            a, b = i * 4 + j, i * 4 + (j + 1) % 4; f.append((a, a + 4, b + 4, b))
    put(me('blade', v, f, hot or steel, False), m)
    put(lathe([(-.006, .040), (.006, .040)], gold, 30), m @ T(-.01, 0, .075) @ Matrix.Rotation(math.pi / 2, 4, 'Y') @ S(1))
    put(lathe([(0, .018), (.06, .02), (.12, .017), (.2, .02), (.26, .02)], dark, 16), m @ T(-.02, 0, .075) @ Matrix.Rotation(-math.pi / 2, 4, 'Y'))
def view(h=EYE, pitch=0.):
    c = scene.camera; c.location = (0, 0, h); c.rotation_euler = (math.pi / 2 + math.radians(pitch), 0, 0)
def focus(d, f=2.):
    c = scene.camera.data; c.dof.use_dof, c.dof.focus_distance, c.dof.aperture_fstop = True, d, f
def kill_sun(world=.02):
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT' and o.data.type == 'SUN': bpy.data.objects.remove(o)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = world
def light(world, color, d=None, energy=0., sun=(1, .9, .8), soft=.05):
    b = scene.world.node_tree.nodes['Background'].inputs; b[0].default_value, b[1].default_value = (*color, 1), world
    if d:
        l = bpy.data.lights.new('k', 'SUN'); l.energy, l.color, l.angle = energy, sun, soft
        link(bpy.data.objects.new('k', l)).rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
def far_range(d0, d1, base, amp, f, off, side=.22, m=rock):
    xs, ys = np.linspace(-d1 * .62, d1 * .62, 1100), np.linspace(d0, d1, 460)
    def H(x, y):
        t = (y - d0) / (d1 - d0); wx, wy = (M.fbm(x * f * 1.4, y * f * 1.4, 4) - .5) * .7, (M.fbm(x * f * 1.4 + 9, y * f * 1.4, 4) - .5) * .7
        return base + amp * np.sin(np.clip(t, 0, 1) * np.pi) ** .8 * R.fbm(x * f + off + wx, y * f + off + wy, 8, .5, ridge=True) ** 1.25 * (.62 + side * np.minimum(1, abs(x / (d1 * .5) - .12)) ** 1.2) * 1.25
    terrain('far', xs, ys, H, m)

setup(out, percent=int(argv[2]) if len(argv) > 2 else 100, samples=int(argv[3]) if len(argv) > 3 else 160, moon=2.6, fill=.05)

def dojo():
    view(1.9, 2); focus(20, 3.2); light(.85, (.72, .78, .92), (.75, .25, -.42), 2.4, (1, .80, .58))
    def H(x, y): return (R.fbm(x / 9, y / 9, 5) - .5) * .9 + smooth(16, 45, y) * 2.2 + smooth(5, 16, abs(x - 3)) * .7 - .1
    ground(H, -45, 45, 2.2, 90, moss)
    hall(7.6, 25, float(H(np.array(7.6), np.array(25.))) - .25, 9.5, 5, 2.7, math.radians(-9), 8, .5, 2.5)
    clear = lambda x, y: (abs(x - 7.6) < 8.5 and 14 < y < 31) or abs(x - y * .16) < 2.2
    trees(150, (-46, 46, 36, 88), H, (1.0, 1.6), clear, 15, 60)
    for x, y, q in [(-5.6, 9.5, .42), (-8.4, 14, .55), (-2.2, 19, .42), (-13, 18, .6), (14.8, 13.5, .5), (-6.5, 25, .5), (1.2, 29, .45), (17, 19, .55)]:
        put(lathe([(-1, q * 1.9), (.3, q * 1.35), (1.2, q * 1.08), (5, q), (22, q * .72)], bark, 40, .16), T(x, y, float(H(np.array(x), np.array(y)))) @ Rz(rnd.uniform(0, 6)))
    for i in range(16):
        y = 3.4 + i * 1.0; x = y * .16 + rnd.gauss(0, .12)
        put(boulder(i, cutstone, 3, .18), T(x, y, float(H(np.array(x), np.array(y))) + .02) @ Rz(rnd.uniform(0, 6)) @ S(.46, .36, .10))
    for i, (x, y) in enumerate([(-1.6, 9.2), (-.2, 11.6), (-3.1, 12.6)]):
        z = float(H(np.array(x), np.array(y)))
        put(lathe([(-.3, .12), (1.75, .115), (1.78, .10)], wood, 24, .03), T(x, y, z) @ Matrix.Rotation(rnd.gauss(0, .03), 4, 'X'))
        for k in range(7): put(lathe([(.95 + k * .05, .128), (.99 + k * .05, .135), (.995 + k * .05, .126)], straw, 24, .03), T(x, y, z))
    stone_lantern(3.4, 13.4, float(H(np.array(3.4), np.array(13.4))), 1., 8)
    grassland(5200, (-16, 16, 2.6, 24), H, .30, lambda x, y: abs(x - y * .16) < .6 or (abs(x - 7.4) < 6 and y > 14))
    for i in range(40):
        x, y = rnd.uniform(-14, 14), rnd.uniform(5, 26)
        if not clear(x, y): put(boulder(i + 30, rock, 3), T(x, y, float(H(np.array(x), np.array(y)))) @ Rz(i) @ S(rnd.uniform(.15, .5)))

def forge():
    view(1.55, 1); kill_sun(.05); focus(7.4, 2.6)
    brick = mat('brick', base=(.12, .06, .042), rough=.9, noise=(7, .6), bump=.8, dist=.02)
    soot = mat('soot', base=(.022, .019, .017), rough=.95, noise=(2, .6), bump=.6, dist=.03)
    dirt = mat('dirt', base=(.045, .034, .026), rough=.95, noise=(1.6, .5), bump=1, dist=.05)
    k = .35 if VAR == 'off' else 1.
    ground(lambda x, y: (R.fbm(x * .9, y * .9, 6) - .5) * .12, -7, 7, 1.2, 10.5, dirt)
    for i in range(44): put(bev(.30, .06, 4.6, boards, .012), T(-6.5 + i * .302, 10 + rnd.gauss(0, .01), 2.2))
    for sx in (-1, 1):
        for i in range(32): put(bev(.06, .30, 4.6, boards, .012), T(sx * 5.6, .8 + i * .302, 2.2))
    for y in (3.2, 6.2, 9.2): put(bev(11.6, .30, .36, dark, .04), T(0, y, 3.75)); [put(bev(.32, .32, 4.2, dark, .04), T(sx * 5.2, y, 2)) for sx in (-1, 1)]
    box(0, 5, 4.5, 12, 12, .1, boards)
    for x in (-3, 0, 3): put(bev(.24, 10, .28, dark, .03), T(x, 5.5, 4.05))
    # hearth: coursed brick with an arched mouth
    cx, cy, hw, hh = 1.0, 8.2, 1.15, .95
    for r_ in range(22):
        for c_ in range(17):
            x = cx - 2.2 + c_ * .275 + (r_ % 2) * .137; z = .08 + r_ * .135
            dx, dz = x - cx, z - .42
            inside = abs(dx) < hw and z > .36 and (z < .42 or (dx / hw) ** 2 + (dz / hh) ** 2 < 1)
            if inside or (z > 2.0 and abs(dx) > 2.2 - (z - 2.0) * 1.5): continue
            put(bev(.262, .5, .122, brick if rnd.random() > .25 or abs(dx) > 1.4 else soot, .012), T(x + rnd.gauss(0, .006), cy + rnd.gauss(0, .012), z) @ Rz(rnd.gauss(0, .012)))
    for i in range(19):  # arch stones
        a = math.pi * i / 18; put(bev(.16, .58, .24, brick, .015), T(cx + math.cos(a) * (hw + .08), cy - .06, .42 + math.sin(a) * (hh + .1)) @ Matrix.Rotation(-(a - math.pi / 2), 4, 'Y'))
    put(bev(4.6, 1.0, .34, cutstone, .04), T(cx, cy - .25, .17)); box(cx, cy + 1.2, 1., 3.2, .1, 2.2, soot)
    for sx in (-1, 1): box(cx + sx * 1.4, cy + .7, 1., .1, 1.2, 2.2, soot)
    coals = [mat('coal%d' % i, base=(.02, .012, .01), rough=.9) if i == 0 else mat('coal%d' % i, emit=(c, s * k)) for i, (c, s) in enumerate([((0, 0, 0), 0), ((1, .10, .01), 4), ((1, .22, .03), 14), ((1, .42, .10), 34)])]
    bs = [[boulder(i + 10 * j, coals[j], 2, .5) for i in range(3)] for j in range(4)]
    for i in range(420):
        x, y = rnd.gauss(0, .42), rnd.uniform(-.1, .7); z = .40 + .22 * math.exp(-x * x * 4) * rnd.random()
        heat = math.exp(-x * x * 3.2) * rnd.random(); j = 3 if heat > .62 else 2 if heat > .34 else 1 if heat > .12 else 0
        put(rnd.choice(bs[j]), T(cx + x, cy + y, z) @ Rz(i) @ S(rnd.uniform(.04, .09)))
    # flame volume
    vm = bpy.data.materials.new('fire'); vm.use_nodes = True; t = vm.node_tree; t.nodes.remove(t.nodes['Principled BSDF']); N, L = t.nodes.new, t.links.new
    tc, mp, nz, sub, mul, rp, em = N('ShaderNodeTexCoord'), N('ShaderNodeMapping'), N('ShaderNodeTexNoise'), N('ShaderNodeMath'), N('ShaderNodeMath'), N('ShaderNodeValToRGB'), N('ShaderNodeEmission')
    mp.inputs['Scale'].default_value = (2.6, 2.6, 1.0); nz.inputs['Detail'].default_value = 6; nz.inputs['Distortion'].default_value = 1.2
    L(tc.outputs['Object'], mp.inputs[0]); L(mp.outputs[0], nz.inputs['Vector'])
    sx_, ln, ad = N('ShaderNodeSeparateXYZ'), N('ShaderNodeVectorMath'), N('ShaderNodeMath')
    L(tc.outputs['Object'], sx_.inputs[0]); m2 = N('ShaderNodeVectorMath'); m2.operation = 'MULTIPLY'; m2.inputs[1].default_value = (1.5, 2., .85); L(tc.outputs['Object'], m2.inputs[0]); ln.operation = 'LENGTH'; L(m2.outputs[0], ln.inputs[0])
    sub.operation = 'SUBTRACT'; L(nz.outputs['Fac'], sub.inputs[0]); mm = N('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = .62; L(ln.outputs['Value'], mm.inputs[0]); L(mm.outputs[0], sub.inputs[1])
    rp.color_ramp.elements[0].position, rp.color_ramp.elements[0].color = .12, (0, 0, 0, 1); rp.color_ramp.elements[1].position, rp.color_ramp.elements[1].color = .46, (1, .62, .22, 1)
    e = rp.color_ramp.elements.new(.24); e.color = (.9, .16, .02, 1)
    L(sub.outputs[0], rp.inputs[0]); L(rp.outputs[0], em.inputs[0]); em.inputs[1].default_value = 16 * k; L(em.outputs[0], t.nodes['Material Output'].inputs['Volume'])
    put(lathe([(-.5, .9), (.3, .85), (1.3, .5)], vm, 24), T(cx, cy + .25, .75))
    lamp((cx, cy - .15, 1.0), 260 * k, (1, .36, .08), .35); lamp((cx, cy - 1.1, .7), 120 * k, (1, .40, .10), .5); lamp((cx - .2, cy + .4, .8), 160 * k, (1, .42, .1), .2)
    # anvil on a stump with a hot blade, hammer, tongs, bucket
    put(lathe([(0, .42), (.5, .38), (.52, .36)], wood, 36, .08), T(-1.35, 5.4, 0))
    for sx, sy, sz, z in [(.34, .26, .12, .58), (.22, .18, .16, .72), (.62, .24, .16, .88)]: put(bev(sx, sy, sz, iron, .03), T(-1.35, 5.4, z) @ Rz(.2))
    hotm = mat('hot', emit=((1, .25, .04), 9.)); katana(T(-1.85, 5.30, .885) @ Rz(.16) @ Matrix.Rotation(math.pi / 2, 4, 'X'), hotm, .95); lamp((-1.4, 5.2, 1.12), 5, (1, .35, .08), .1)
    put(bev(.14, .24, .12, iron, .02), T(-.72, 5.05, .07) @ Rz(.6)); put(lathe([(0, .018), (.7, .02)], wood, 10), T(-.72, 5.05, .07) @ Matrix.Rotation(math.pi / 2, 4, 'X') @ Rz(.4))
    put(lathe([(0, .26), (.5, .31), (.5, .28), (.42, .27)], wood, 28, .02), T(-2.5, 6.2, 0)); put(lathe([(.41, .0), (.42, .27)], water, 28), T(-2.5, 6.2, 0))
    # sword rack on the wall and tools
    for z in (1.0, 1.3, 1.6, 1.9, 2.2): katana(T(3.35, 8.9, z) @ Matrix.Rotation(-.0, 4, 'Y') @ S(1.25))
    for x in (3.5, 4.35): put(bev(.10, .16, 1.7, dark, .02), T(x, 9.05, 1.6))
    for i, x in enumerate((-3.9, -3.5, -3.1, -2.7, -2.25)):
        put(lathe([(0, .016), (.75 + .1 * (i % 3), .02)], wood, 10), T(x, 9.8, 1.45)); put(bev(.22 - .03 * (i % 2), .10, .11, iron, .02), T(x, 9.75, 1.5 + (i % 3) * .03))
    put(bev(2.2, .06, .10, dark), T(-3.1, 9.85, 2.35))
    for i in range(5): put(boulder(i, coals[0], 2), T(2.9 + rnd.gauss(0, .3), 6.6 + rnd.gauss(0, .3), .1) @ S(.16))
    put(lathe([(-.28, .10), (-.26, .20), (0, .26), (.26, .20), (.28, .10)], paper_lit, 28), T(-2.9, 6.6, 2.55) @ S(.72)); lamp((-2.9, 6.4, 2.5), 34, (1, .55, .2), .2); put(lathe([(0, .006), (1.0, .006)], iron, 8), T(-2.9, 6.6, 2.74))
    area((-3.5, 1., 3.4), (-1.8, 8, 1.2), 2, 170, (.45, .58, 1)); area((2.6, 5.5, 3.2), (3.7, 9.5, 1.6), 1.2, 170, (.6, .72, 1)); area((1.2, 5.6, .9), (-1.4, 5.4, .8), .8, 70 * k, (1, .42, .12)); area((.2, 6.4, 1.2), (3.6, 9.4, 1.6), 1., 60 * k, (1, .45, .15)); area((0, 2, 3.6), (0, 10, 3.2), 3, 40, (.5, .55, .9))

def archive():
    view(1.65, 1); kill_sun(.16); focus(9, 2.8); scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.75, .62, .48, 1)
    box(0, 25.5, 3, 12, .1, 7, boards)
    for yy in (4, 10, 16, 22): area((0, yy, 5.0), (0, yy + 1, 0), 2.4, 95, (1, .72, .44))
    floor = mat('floor', base=(.06, .033, .018), rough=.28, noise=(1.2, .5), bump=.15, dist=.01)
    for i in range(30): put(bev(.262, 30, .05, floor, .006), T(-3.9 + i * .266, 15, rnd.gauss(0, .003)))
    cols = [mat('sc%d' % i, base=c, rough=.75, noise=(14, .25)) for i, c in enumerate([(.55, .46, .30), (.48, .37, .22), (.62, .55, .42), (.36, .25, .13), (.10, .18, .19), (.30, .07, .045)])]
    caps = [gold, dark, mat('bone', base=(.6, .55, .45), rough=.5)]
    sc = [(lathe([(-.30, .0), (-.30, .052), (.30, .052), (.30, .0)], c, 16, .03), c) for c in cols]
    rod = [lathe([(-.36, .0), (-.36, .022), (-.35, .03), (-.30, .016), (.30, .016), (.35, .03), (.36, .022), (.36, .0)], c, 12) for c in caps]
    for sx in (-1, 1):
        for y in range(3, 25, 2):
            put(bev(.75, .10, 4.9, dark, .015), T(sx * 3.0, y, 2.45))
            for l in range(11):
                z = .25 + l * .42
                if y < 23: put(bev(.75, 1.9, .05, wood, .008), T(sx * 3.0, y + 1, z))
                if y >= 23: continue
                q = y + .14
                while q < y + 1.86:
                    r_ = rnd.random()
                    if r_ < .10: q += rnd.uniform(.15, .5); continue
                    for layer in range(rnd.choice((1, 2, 2, 3))):
                        k = rnd.uniform(.85, 1.12); m = T(sx * (2.92 + rnd.gauss(0, .035)), q + (layer % 2) * .05, z + .08 + layer * .09) @ Matrix.Rotation(math.pi / 2, 4, 'Y') @ Rz(rnd.gauss(0, .02)) @ S(k)
                        c = rnd.choices(sc, (5, 5, 4, 3, 1, 1))[0]; put(c[0], m); put(rnd.choice(rod), m)
                    q += .125
            put(bev(.95, .25, .2, dark, .02), T(sx * 3.0, y, 4.95))
    for y in range(2, 26, 3): put(bev(8, .26, .34, dark, .03), T(0, y, 5.35)); [put(bev(.2, 3.1, .2, dark, .02), T(x, y + 1.5, 5.6)) for x in (-2, 0, 2)]
    for i in range(30): put(bev(.28, 26, .04, boards, .006), T(-4.2 + i * .29, 13, 5.78))
    # paper window wall
    win = mat('win', emit=((1, .74, .44), 1.9)); box(0, 25.2, 2.5, 5.2, .05, 4.8, win)
    for i in range(9): put(bev(.06 if i % 4 else .14, .10, 4.8, dark, .006), T(-2.6 + i * .65, 25.1, 2.5))
    for i in range(10): put(bev(5.2, .10, .05 if i % 3 else .12, dark, .006), T(0, 25.1, .15 + i * .52))
    area((0, 24.8, 2.6), (0, 10, 1.2), 4.6, 620, (1, .74, .46))
    ink = bpy.data.materials.new('inkwash'); ink.use_nodes = True; t = ink.node_tree; N, L = t.nodes.new, t.links.new; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .85
    tc, sp, nz, ad, rp = N('ShaderNodeTexCoord'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeTexNoise'), N('ShaderNodeMath'), N('ShaderNodeValToRGB')
    nz.inputs['Scale'].default_value = 2.4; nz.inputs['Detail'].default_value = 8; ad.operation = 'ADD'
    L(tc.outputs['Generated'], nz.inputs['Vector']); L(tc.outputs['Generated'], sp.inputs[0]); mu = N('ShaderNodeMath'); mu.operation, mu.inputs[1].default_value = 'MULTIPLY_ADD', .55; mu.inputs[2].default_value = -.38; L(sp.outputs[2], mu.inputs[0]); L(mu.outputs[0], ad.inputs[0]); L(nz.outputs['Fac'], ad.inputs[1]); L(ad.outputs[0], rp.inputs[0])
    rp.color_ramp.elements[0].position, rp.color_ramp.elements[0].color = .14, (.5, .42, .3, 1); rp.color_ramp.elements[1].position, rp.color_ramp.elements[1].color = .62, (.62, .54, .40, 1)
    for p, c in ((.30, (.06, .06, .065, 1)), (.36, (.30, .28, .25, 1)), (.44, (.58, .5, .37, 1))): rp.color_ramp.elements.new(p).color = c
    L(rp.outputs[0], b.inputs['Base Color'])
    for x, y, z, w, h in [(-1.75, 8, 3.6, .75, 2.1), (1.75, 8, 3.6, .75, 2.1), (-1.6, 14, 3.5, .8, 2.3), (1.6, 14, 3.5, .8, 2.3), (-1.5, 20, 3.5, .8, 2.3), (1.5, 20, 3.5, .8, 2.3)]:
        v, f = [], []
        for i in range(25):
            for j in range(7): v.append((x + (j / 6 - .5) * w, y + .03 * math.sin(i * .4 + x) * (i / 24), z + h / 2 - i / 24 * h))
        for i in range(24):
            for j in range(6): q = i * 7 + j; f.append((q, q + 1, q + 8, q + 7))
        put(me('hang', v, f, ink)); teal = cols[4]
        box(x, y - .012, z + h / 2 - .14, w * 1.14, .012, .28, teal); box(x, y - .012 + .02, z - h / 2 + .14, w * 1.14, .012, .28, teal); put(lathe([(-w * .66, .03), (w * .66, .03)], dark, 14), T(x, y, z - h / 2) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
        put(lathe([(0, .006), (5.2 - z - h / 2, .006)], dark, 6), T(x, y, z + h / 2))
    put(bev(1.5, .7, .07, wood, .015), T(.9, 6.6, .48)); [put(bev(.09, .09, .45, dark), T(.9 + a * .65, 6.6 + b_ * .27, .22)) for a in (-1, 1) for b_ in (-1, 1)]
    for i in range(6): c = rnd.choice(sc); put(c[0], T(.5 + i * .13, 6.55 + rnd.gauss(0, .05), .57) @ Matrix.Rotation(math.pi / 2, 4, 'X') @ Rz(rnd.gauss(0, .2)) @ S(.8))
    put(lathe([(.52, .12), (.54, .12), (.56, .03), (.75, .03)], iron, 20), T(1.45, 6.65, 0)); put(lathe([(.76, .11), (1.05, .13)], paper_lit, 20), T(1.45, 6.65, 0)); lamp((1.45, 6.6, .92), 22)
    for y in (4.5, 11, 17): 
        for sx in (-1, 1): put(lathe([(-.2, .08), (0, .15), (.2, .08)], paper_lit, 18), T(sx * 2.35, y, 3.4)); lamp((sx * 2.3, y, 3.4), 10)

def battlement():
    view(1.9, 1); focus(11, 2.8); light(.42, (.62, .42, .48), (-.75, .3, -.3), 1.6, (1, .50, .22))
    def H(x, y): return -1.2 - smooth(16, 34, y) * 26 + (R.fbm(x / 10, y / 10, 5) - .5) * 1.2
    ground(H, -60, 60, 2., 120, soil)
    st = [bev(1, 1, 1, stoneb, 0, .13, i) for i in range(8)]
    def course(x0, x1, y, z0, height, gap=lambda x, z: False):
        z = z0; k = 0
        while z < z0 + height:
            h = rnd.uniform(.46, .66); x = x0 + rnd.uniform(0, .4)
            while x < x1:
                w = rnd.uniform(.6, 1.15)
                if not gap(x, z): put(rnd.choice(st), T(x + w / 2, y + rnd.gauss(0, .06), z + h / 2) @ Rz(rnd.gauss(0, .05)) @ S(w * 1.0, rnd.uniform(.8, 1.1), h * 1.04))
                x += w
            z += h * .97; k += 1
    top = lambda x: 1.35 + 1.0 * fr(x * .22, 3, 1) + (.9 if x > 4.5 else 0) - 2.6 * math.exp(-((x - 1.2) / 2.2) ** 2)
    course(-16, 18, 13, -1.6, 5, lambda x, z: z > top(x))
    for i in range(90):  # rubble
        x = 1.2 + rnd.gauss(0, 4); y = rnd.uniform(6, 12.4); put(rnd.choice(st), T(x, y, float(H(np.array(x), np.array(y))) + .1) @ Rz(rnd.uniform(0, 6)) @ Matrix.Rotation(rnd.gauss(0, .5), 4, 'X') @ S(rnd.uniform(.15, .7)))
    for x, y, z, h, w, s in [(-5.9, 12.4, .6, 5.2, 1.2, 1), (4.5, 12.2, 1.6, 5.2, 1.3, 4), (2.9, 13.6, .4, 4.0, 1.0, 7)]: flag(x, y, z - 1.2, h, w, s)
    for i in range(9):  # broken palisade
        x = -11 + i * .42 + rnd.gauss(0, .05); put(lathe([(0, .13), (rnd.uniform(1.0, 2.2), .12), (2.4 if i % 3 else 1.6, .02)], dark, 12, .1), T(x, 8.6 + rnd.gauss(0, .1), -1.3) @ Matrix.Rotation(rnd.gauss(0, .08), 4, 'Y'))
    for s, x, y in ((3, -8.5, 7.2), (5, 4.6, 7.0)): put(lathe([(0, .02), (3.0, .02)], dark, 8), T(x, y, -1.2) @ Matrix.Rotation(.35 * (1 if x < 0 else -1), 4, 'Y')); put(bev(.06, .02, .3, steel, .006), T(x, y, -1.2) @ Matrix.Rotation(.35 * (1 if x < 0 else -1), 4, 'Y') @ T(0, 0, 3.1))
    grassland(2600, (-15, 15, 2.8, 12), H, .42)
    before = set(bpy.data.objects); c = at(.30, .53, 200); castle(c.x, c.y, c.z + 1.9)
    xs, ys = np.linspace(c.x - 110, c.x + 110, 300), np.linspace(c.y - 80, c.y + 90, 240)
    def C(x, y): q = np.sqrt(((x - c.x) / 60) ** 2 + ((y - c.y) / 50) ** 2) * (1 + .3 * (M.fbm(x / 34, y / 34, 4) - .5)); return c.z + 1.9 - 14 - 70 * (1 - smooth(1.35, .3, q)) + (R.fbm(x / 26, y / 26, 7, .55, ridge=True) - .4) * 13 * smooth(.28, .6, q)
    terrain('crag', xs, ys, C, rock); trees(260, (c.x - 80, c.x + 80, c.y - 70, c.y - 22), C, (.5, 1.1), lambda x, y: False, 10, 5)
    far_range(1250, 2300, -190, 330, 1 / 560, 23); far_range(3200, 5200, -320, 900, 1 / 1300, 11)
    area((-6, 4, 4), (0, 11, 0), 4, 120, (.6, .5, 1))
stoneb = mat('wallstone', base=(.10, .092, .088), rough=.9, noise=(4, .5), bump=1, dist=.05)

def temple():
    view(2.0, 2); focus(18, 4); light(.30, (.36, .48, .78), (.5, .55, -.5), .9, (.65, .78, 1), .2)
    snowm = mat('snowg', base=(.80, .85, .92), rough=.75, noise=(1.5, .06), bump=.7, dist=.05, snow=0)
    steps = [(math.sin(i * .5) * .25 + (i % 2 - .5) * .28 + (4 + i * .55) * .10, 4 + i * .55) for i in range(36)]
    def H(x, y):
        z = (R.fbm(x / 8, y / 8, 5) - .5) * .9 + smooth(20, 50, y) * 4 + (M.fbm(x * 1.2, y * 1.2, 5) - .5) * .10
        for a, b in steps: z = z - .10 * np.exp(-(((x - a) / .13) ** 2 + ((y - b) / .22) ** 2))
        return z
    ground(H, -40, 44, 2.2, 90, snowm, 900, 700)
    hz = float(H(np.array(5.), np.array(30.))); hall(6.2, 31, hz, 13, 6.5, 3.2, math.radians(-4), 9, .75, 3.6)
    for k in range(5): put(bev(3.2, .5, .2, cutstone, .03), T(5.0, 24.9 + k * .34, hz - .02 + k * .16))
    clear = lambda x, y: abs(x - 6) < 13 and 10 < y < 39
    trees(170, (-46, 50, 38, 90), H, (.9, 1.5), clear, 15, 80)
    for x, y, k, e in [(-1.3, 8.4, 1.0, 55), (2.9, 9.0, 1.05, 60), (-.6, 12.6, 1., 60), (3.8, 13.4, 1., 60), (.6, 17, 1., 60), (7.2, 16.5, 1., 60), (-5.5, 15, 1.1, 60), (11.6, 14.5, 1.1, 60)]: stone_lantern(x, y, float(H(np.array(x), np.array(y))), k, e)
    for i in range(5): lamp((6.2 + (i - 2) * 2.2, 27.2, hz + 1.8), 60)
    bx, by = 17.5, 27; bz = float(H(np.array(bx), np.array(by)))  # bell house
    for sx in (-1, 1):
        for sy in (-1, 1): put(bev(.28, .28, 3.6, dark), T(bx + sx * 1.5, by + sy * 1.5, bz + 1.8))
    put(bev(3.6, .24, .26, dark), T(bx, by, bz + 3.1)); hip_roof(bx, by, bz + 3.6, 2.6, 2.6, .5, .06, 1.6, tiles, lift=.14, n=30, m=16); put(lathe([(0, .62), (.06, .64), (.2, .58), (1.1, .5), (1.35, .3), (1.42, .0)], iron, 36), T(bx, by, bz + 1.6))
    for i in range(30): x, y = rnd.uniform(-14, 16), rnd.uniform(5, 22); clear(x, y) or put(boulder(i, rock, 3), T(x, y, float(H(np.array(x), np.array(y)))) @ S(rnd.uniform(.2, .6)))

def tower():
    view(0, 3); focus(44, 8); light(*{'': (.22, (.42, .5, .62), (.8, .4, -.35), .5, (.6, .7, .85), .4), 'flash': (.45, (.6, .7, .9)), 'clear': (.10, (.30, .42, .75), (.6, .5, -.6), .7, (.65, .78, 1), .1)}[VAR])
    c = at(.66, .70, 44)
    def H(x, y):
        q = np.sqrt(((x - c.x) / 13) ** 2 + ((y - c.y) / 12) ** 2) * (1 + .5 * (M.fbm(x / 9, y / 9, 5) - .5))
        return c.z - 22 * smooth(.35, 1.5, q) - .4 + (R.fbm(x / 7, y / 7, 8, .55, ridge=True) - .45) * 5 * smooth(.25, .6, q)
    ground(H, c.x - 60, c.x + 60, 20, 80, rock, 700, 500)
    watchtower(c.x, c.y, c.z, 13, 2.7, VAR == 'clear')
    wet = rock.node_tree.nodes['Principled BSDF']; wet.inputs['Specular IOR Level'].default_value = .6
    for i in range(7): trees(1, (c.x - 16, c.x + 16, c.y - 4, c.y + 6), H, (.3, .55), lambda x, y: abs(x - c.x) < 4.5, 12, 90 + i, 1)
    for i in range(24): x, y = c.x + rnd.gauss(0, 8), c.y - rnd.uniform(3, 12); put(boulder(i, rock, 4), T(x, y, float(H(np.array(x), np.array(y)))) @ Rz(i) @ S(rnd.uniform(.4, 1.6)))
    for i in range(22): x = c.x - 2.2 - i * .45; y = c.y - 2.5 - .25 * i; put(bev(.5, .9, .14, cutstone, .03), T(x, y, float(H(np.array(x), np.array(y))) + .12) @ Rz(.5))
    far_range(700, 1500, -260, 330, 1 / 420, 31); far_range(2300, 4300, -400, 820, 1 / 1200, 17)
    if VAR == 'flash':
        s = bpy.data.lights.new('f', 'SUN'); s.energy, s.color, s.angle = 5, (.78, .86, 1), .02; o = link(bpy.data.objects.new('f', s)); o.rotation_euler = Vector((.8, .45, -.5)).to_track_quat('-Z', 'Y').to_euler()

def waterfall():
    view(2.2, 6); focus(24, 4); light(1.5, (.70, .78, .86), (-.45, .6, -.6), 3.2, (1, .86, .66))
    def H(x, y):
        wall = smooth(4.5, 12, abs(x - 2 - (y - 20) * .03)) * (16 + 6 * R.fbm(x / 9, y / 9, 4)) + smooth(33, 37, y) * 17
        return -.8 + wall + (R.fbm(x / 5, y / 5, 8, .55, ridge=True) - .45) * 3.4 * smooth(3, 8, abs(x - 2)) + (M.fbm(x / 1.2, y / 1.2, 5) - .5) * .5
    ground(H, -44, 46, 2.2, 70, rock, 800, 700)
    wm = bpy.data.materials.new('falls'); wm.use_nodes = True; t = wm.node_tree; N, L = t.nodes.new, t.links.new; b = t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.85, .92, 1, 1); b.inputs['Roughness'].default_value = .5
    tc, mp, nz, rp = N('ShaderNodeTexCoord'), N('ShaderNodeMapping'), N('ShaderNodeTexNoise'), N('ShaderNodeValToRGB'); mp.inputs['Scale'].default_value = (2.4, 1, .10); nz.inputs['Detail'].default_value = 9; nz.inputs['Scale'].default_value = 2
    L(tc.outputs['Object'], mp.inputs[0]); L(mp.outputs[0], nz.inputs['Vector']); rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = .42, .62; L(nz.outputs['Fac'], rp.inputs[0]); L(rp.outputs[0], b.inputs['Alpha'])
    v, f = [], []
    for layer in range(4):
        base = len(v)
        for i in range(81):
            for j in range(31):
                s, q = i / 80, j / 30; w = 3.0 + .8 * s + .3 * fr(s * 5, layer)
                v.append((2.6 + (q - .5) * w + .15 * fr(q * 4, s * 3, layer), 33.6 - .9 * math.sqrt(s) - layer * .22 - .25 * fr(q * 6, s * 8, layer), 15.6 - s * 16))
        for i in range(80):
            for j in range(30): q = base + i * 31 + j; f.append((q, q + 1, q + 32, q + 31))
    put(me('falls', v, f, wm))
    wv, wf, n = [], [], 220
    for i in range(n):
        for j in range(n): x, y = -10 + 24 * j / (n - 1), 2 + 32 * i / (n - 1); wv.append((x, y, -.42 + .05 * fr(x * 1.4, y * 1.0, 0, 5) + .10 * math.exp(-((y - 31) / 4) ** 2) * fr(x * 2, y * 2, 3)))
    for i in range(n - 1):
        for j in range(n - 1): q = i * n + j; wf.append((q, q + 1, q + n + 1, q + n))
    put(me('pool', wv, wf, water))
    for i in range(70): x, y = 2 + rnd.gauss(0, 4.5), rnd.uniform(4, 31); put(boulder(i, rock, 4), T(x, y, -.5) @ Rz(i) @ S(rnd.uniform(.25, 1.3)))
    trees(130, (-40, 42, 14, 66), H, (.5, 1.1), lambda x, y: abs(x - 2) < 8 and y < 40, 13, 33)
    grassland(1400, (-12, 14, 3, 20), H, .5, lambda x, y: abs(x - 2) < 4.5)
    area((-5, 10, 14), (2, 30, 4), 5, 900, (1, .86, .7))

def bamboo():
    view(1.6, 5); focus(12, 3.2); light(1.1, (.75, .85, .7), (.55, .35, -.7), 3., (1, .90, .66))
    def H(x, y): return (R.fbm(x / 7, y / 7, 5) - .5) * .7 + smooth(2, 12, abs(x - 1.2 - y * .06)) * 1.2
    ground(H, -30, 32, 2, 70, moss)
    bm_ = [mat('bam%d' % i, base=c, rough=.38, noise=(3, .3)) for i, c in enumerate([(.10, .17, .04), (.14, .19, .05), (.07, .13, .035)])]
    lf = mat('bleaf', base=(.09, .17, .03), rough=.5)
    def stalk(seed, m):
        q = random.Random(seed); prof, z, r0 = [], 0, .055
        while z < 13: L_ = .34 + .10 * min(1, z / 3); rr = r0 * (1 - z / 17); prof += [(z, rr * 1.10), (z + .02, rr), (z + L_ - .03, rr * .98), (z + L_, rr * 1.10)]; z += L_
        return lathe(prof, m, 14)
    def spray(seed):
        q = random.Random(seed); v, f = [], []
        for _ in range(90):
            p = Vector((q.gauss(0, .55), q.gauss(0, .55), q.gauss(0, .4))); a = q.uniform(0, 6.28); d = Vector((math.cos(a), math.sin(a), q.uniform(-.9, -.1))).normalized(); s = d.cross(Vector((0, 0, 1))).normalized() * .016; L_ = q.uniform(.14, .28); i = len(v)
            v += [p, p + d * L_ * .4 + s, p + d * L_, p + d * L_ * .4 - s]; f.append((i, i + 1, i + 2, i + 3))
        return me('spray', v, f, lf, False)
    st, sp = [stalk(i, bm_[i % 3]) for i in range(6)], [spray(i) for i in range(8)]
    for _ in range(620):
        x, y = rnd.uniform(-22, 24), 3.5 + rnd.random() ** .8 * 46
        if abs(x - 1.2 - y * .06) < 1.5: continue
        m = T(x, y, float(H(np.array(x), np.array(y))) - .1) @ Rz(rnd.uniform(0, 6)) @ Matrix.Rotation(rnd.gauss(0, .04), 4, 'X') @ S(rnd.uniform(.8, 1.35)); put(rnd.choice(st), m)
        for _ in range(7): put(rnd.choice(sp), m @ T(rnd.gauss(0, .3), rnd.gauss(0, .3), rnd.uniform(4.5, 12.5)) @ Rz(rnd.uniform(0, 6)))
    for i in range(26): y = 3 + i * .95; x = 1.2 + y * .06 + rnd.gauss(0, .15); put(boulder(i, cutstone, 3, .18), T(x, y, float(H(np.array(x), np.array(y))) + .02) @ Rz(i) @ S(.5, .38, .10))
    stone_lantern(3.4, 10.5, float(H(np.array(3.4), np.array(10.5))), 1., 10); grassland(2400, (-14, 15, 2.6, 22), H, .26, lambda x, y: abs(x - 1.2 - y * .06) < .7)

def harbor():
    view(3.2, 0); focus(22, 4); light(.34, (.28, .40, .75))
    wv, wf, n = [], [], 420
    for i in range(n):
        for j in range(n): y = 3 + 200 * (i / (n - 1)) ** 2.2; x = (j / (n - 1) - .5) * (14 + y * 1.5); wv.append((x, y, .035 * fr(x * .8, y * .55, 0, 5) + .03 * math.sin(y * 1.2 + fr(x * .2, y * .2) * 4)))
    for i in range(n - 1):
        for j in range(n - 1): q = i * n + j; wf.append((q, q + 1, q + n + 1, q + n))
    put(me('sea', wv, wf, water))
    def boat(x, y, rot, L_=6., mast=True, e=30):
        v, f, a, b = [], [], 30, 14
        for i in range(a + 1):
            s = i / a * 2 - 1; w = 1.0 * (1 - abs(s) ** 2.6) ** .6 + .02; sh = .55 + .75 * abs(s) ** 3
            for j in range(b + 1): q = j / b * math.pi; v.append((s * L_ / 2, math.cos(q) * w * (.75 + .25 * math.sin(q) * 0 + .25 * abs(math.cos(q))), sh - math.sin(q) * (sh + .30)))
        for i in range(a):
            for j in range(b): q = i * (b + 1) + j; f.append((q, q + 1, q + b + 2, q + b + 1))
        m = T(x, y, .05) @ Rz(rot); o = put(me('hull', v, f, wood), m); o.modifiers.new('s', 'SOLIDIFY').thickness = .07
        for k in (-.5, 0, .5): put(bev(.12, 1.7, .06, dark), m @ T(k * L_ * .6, 0, .42))
        if mast:
            put(lathe([(0, .09), (5.5, .06)], dark, 12), m @ T(.2, 0, .1)); put(lathe([(-1.8, .06), (1.8, .06)], cream, 12, .4), m @ T(.2, 0, 3.6) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
            put(lathe([(0, .004), (6, .004)], dark, 5), m @ T(.2, 0, 5.5) @ Matrix.Rotation(2.55, 4, 'Y'))
        put(lathe([(-.16, .06), (0, .13), (.16, .06)], paper_lit, 16), m @ T(-L_ * .40, 0, 1.75)); put(lathe([(0, .025), (1.6, .02)], dark, 8), m @ T(-L_ * .42, 0, .4)); lamp(m @ Vector((-L_ * .40, 0, 1.75)), e)
    boat(1.2, 13.5, .5, 6.5); boat(6.8, 20, -.35, 7); boat(-3.2, 24, .2, 6.5); boat(11.5, 30, .7, 8); boat(-9, 34, -.5, 7); boat(2.5, 44, .1, 8); boat(-16, 52, .4, 8)
    for i in range(22): put(bev(.32, 3.0, .08, wood, .012), T(6.2 + i * .34, 11.2, .75 + rnd.gauss(0, .012)) @ Rz(rnd.gauss(0, .02)))
    for i in range(8):
        for yy in (9.9, 12.5): put(lathe([(-1, .13), (rnd.uniform(1.0, 1.7), .12)], dark, 14, .06), T(6.2 + i * 1.0, yy, 0))
    put(lathe([(0, .05), (2.6, .05)], dark, 10), T(6.6, 12.4, .7)); put(lathe([(-.2, .08), (0, .16), (.2, .08)], paper_lit, 18), T(6.6, 12.2, 3.0)); lamp((6.6, 12.1, 3.0), 60)
    def H(x, y): return -1.5 + smooth(60, 78, y + 6 * np.sin(x * .05) + abs(x) * -.12) * (3 + 18 * smooth(70, 130, y)) + (R.fbm(x / 16, y / 16, 6) - .5) * 4 * smooth(62, 80, y)
    ground(H, -120, 120, 50, 170, soil, 500, 300)
    for i in range(34): x = -62 + i * 3.9 + rnd.gauss(0, .6); y = 70 + abs(x) * .12 - 6 * math.sin(x * .05) + rnd.uniform(0, 14); house(x, y, float(H(np.array(x), np.array(y))) + .1, rnd.uniform(4.5, 7.5), rnd.gauss(0, .3), rnd); lamp((x, y - 4.5, 3), 120)
    trees(420, (-110, 110, 88, 160), H, (.5, 1.0), lambda x, y: False, 14, 12)
    far_range(700, 1500, -120, 300, 1 / 420, 8); far_range(2300, 4300, -300, 800, 1 / 1200, 41)

def beacon():
    view(0, 2); focus(44, 8); light(.16, (.45, .36, .5))
    far_range(1100, 1900, -190, 420, 1 / 520, 3); far_range(2300, 3700, -300, 900, 1 / 980, 14); far_range(4800, 8200, -420, 1900, 1 / 2300, 27)
    c = at(.72, .80, 40)
    def H(x, y): q = np.sqrt(((x - c.x - 6) / 22) ** 2 + ((y - c.y) / 14) ** 2) * (1 + .5 * (M.fbm(x / 9, y / 9, 5) - .5)); return c.z - 26 * smooth(.3, 1.6, q) + (R.fbm(x / 7, y / 7, 8, .55, ridge=True) - .45) * 4 * smooth(.2, .6, q)
    ground(H, c.x - 60, c.x + 70, 20, 80, rock, 600, 420); watchtower(c.x, c.y, c.z - .2, 9, 2.2, True)
    trees(70, (c.x - 40, c.x + 50, 28, 60), H, (.3, .7), lambda x, y: abs(x - c.x) < 5 and abs(y - c.y) < 6, 14, 4)
    for u_, v_, d in [(.56, .615, 900), (.44, .585, 1500), (.335, .545, 2200), (.24, .50, 3000), (.15, .47, 4200)]:
        p = at(u_, v_ - .035, d * .9); k = d / 900
        put(lathe([(0, .0), (1.5 * k, 2.6 * k), (5 * k, 1.4 * k), (8 * k, 0)], mat('bf', emit=((1, .40, .10), 26)), 10, .4), Matrix.Translation(p)); lamp(p + Vector((0, -8 * k, 8 * k)), 260000 * k * k, (1, .45, .14), 3 * k)

def final():
    view(0, 0)
    far_range(1250, 2300, -190, 300, 1 / 560, 5); far_range(2600, 4300, -300, 640, 1 / 1150, 9); far_range(5200, 9000, -420, 1500, 1 / 2300, 33)
    def H(x, y): return -16 + smooth(30, 95, abs(x)) * 20 + (R.fbm(x / 20, y / 20, 5) - .5) * 6
    ground(H, -120, 120, 50, 150, soil); trees(900, (-115, 115, 52, 145), H, (.5, 1.1), lambda x, y: abs(x) < 26 and rnd.random() < .6, 14, 44)

def map():
    cam = scene.camera; cam.location = (0, -10.4, 12.2); cam.rotation_euler = (math.radians(41), 0, 0); kill_sun(.10)
    cam.data.dof.use_dof, cam.data.dof.focus_distance, cam.data.dof.aperture_fstop = True, 15.2, 1.2
    def H(x, y):
        q = np.sqrt(((x - .9) / 3.6) ** 2 + ((y - 2.0) / 3.0) ** 2) * (1 + .45 * (M.fbm(x * .7 + 5, y * .7 + 5, 5) - .5))
        h = 2.25 * smooth(1.25, .12, q) ** 1.35 + (R.fbm(x * .42 + 9, y * .42 + 9, 8, .52, ridge=True) ** 1.4) * (1.0 + 1.3 * smooth(1, 6, y)) * smooth(-5, 1, y)
        for a, b in river: h = h * (1 - .9 * np.exp(-(((x - a) / .24) ** 2 + ((y - b) / .34) ** 2)))
        return h - .35 * smooth(-1.5, -5, y)
    river = [(.1 + math.sin(t * .9) * .7 - t * .40, -.5 - t * .62) for t in np.linspace(0, 8, 46)]
    relief = mat('relief', base=(.26, .245, .19), rough=.85, noise=(1.6, .35), bump=.6, dist=.05)
    t = relief.node_tree; b = t.nodes['Principled BSDF']; N, L = t.nodes.new, t.links.new  # painted by height: pine valley, bare rock, pale summit
    g, sp, rp, nz, ad, mr = N('ShaderNodeNewGeometry'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeValToRGB'), N('ShaderNodeTexNoise'), N('ShaderNodeMath'), N('ShaderNodeMapRange')
    nz.inputs['Scale'].default_value = 1.8; nz.inputs['Detail'].default_value = 9; L(g.outputs['Position'], sp.inputs[0]); mr.inputs['From Max'].default_value = 3.6; L(sp.outputs[2], mr.inputs['Value']); mu = N('ShaderNodeMath'); mu.operation, mu.inputs[1].default_value = 'MULTIPLY_ADD', .34; mu.inputs[2].default_value = -.17
    L(nz.outputs['Fac'], mu.inputs[0]); L(mr.outputs[0], ad.inputs[0]); L(mu.outputs[0], ad.inputs[1]); L(ad.outputs[0], rp.inputs[0]); L(rp.outputs[0], b.inputs['Base Color'])
    e = rp.color_ramp.elements; e[0].color, e[1].color = (.020, .034, .024, 1), (.60, .58, .54, 1)
    for p, c in ((.16, (.034, .046, .030, 1)), (.36, (.11, .09, .062, 1)), (.62, (.24, .215, .18, 1))): e.new(p).color = c
    terrain('relief', np.linspace(-9.6, 9.6, 1100), np.linspace(-5.2, 8.6, 800), H, relief)
    put(bev(20, 14.6, 1.0, dark, .12), T(0, 1.7, -1.05)); put(bev(60, 60, .3, wood), T(0, 0, -1.8))
    wv, wf = [], []
    for i, (a, c) in enumerate(river): wv += [(a - .13, c, float(H(np.array(a), np.array(c))) + .05), (a + .13, c, float(H(np.array(a), np.array(c))) + .05)]
    for i in range(len(river) - 1): wf.append((i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2))
    put(me('river', wv, wf, mat('rv', base=(.10, .20, .28), rough=.08)))
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); mw = cam.matrix_world
    def hit(px, py):
        d = (mw.to_3x3() @ Vector(((px / 50 - 1) * TX, (1 - py / 50) * TZ, -1))).normalized(); ok, loc, *_ = scene.ray_cast(dg, mw.translation, d); return loc
    SPOTS = [(17.9, 78.5), (41.7, 66.5), (24.2, 47.5), (57.5, 43.5), (80, 61.5), (84.2, 18.5), (53.5, 15)]
    P_ = {q: hit(*q).copy() for q in SPOTS}  # before anything else can block the rays
    def tiny(px, py, k, fn):
        before = set(bpy.data.objects); fn(); m = Matrix.Translation(P_[px, py]) @ S(k)
        for o in set(bpy.data.objects) - before: o.matrix_world = m @ o.matrix_world
    for px, py, k in [(17.9, 78.5, .085), (41.7, 66.5, .075), (24.2, 47.5, .085), (80, 61.5, .085)]: tiny(px, py, k, lambda: hall(0, 0, -.4, 8, 5, 2.6, 0, 5, .9, 2.6))
    tiny(57.5, 43.5, .12, lambda: [put(rnd.choice([bev(1, 1, 1, stoneb, 0, .13, i) for i in range(2)]), T((i % 9 - 4) * .9, 0, (i // 9) * .8) @ S(.95, .9, .85)) for i in range(22)])
    tiny(84.2, 18.5, .075, lambda: watchtower(0, 0, 0, 9, 2.2)); tiny(53.5, 15, .030, lambda: castle(0, 0, 11))
    for q in SPOTS: lamp(P_[q] + Vector((0, -.45, .42)), 5, (1, .55, .2), .06)
    ms = [conifer(i + 3, 10) for i in range(4)]; pts = []
    while len(pts) < 2600:
        x, y = rnd.uniform(-9.2, 9.2), rnd.uniform(-5, 7.6)
        if M.fbm(np.array(x * .5 + 3), np.array(y * .5), 4) < .47: continue
        z = float(H(np.array(x), np.array(y)))
        if z < 1.5: pts.append((x, y, z + .29))
    scatter(pts, ms, rnd, (.026, .05))
    area((-8, -4, 7), (0, 1, 0), 3, 2000, (1, .66, .36)); area((2, -7, 10), (2, 1, 0), 5, 560, (1, .78, .56)); area((8, 8, 7), (0, 1, .5), 4, 800, (.45, .6, 1)); lamp((-8.9, -4.6, 2.2), 160, (1, .55, .2), .15)

def duel():
    view(1.5, 4)
    far_range(1250, 2300, -170, 300, 1 / 560, 19); far_range(3200, 5200, -300, 820, 1 / 1300, 27)
    def H(x, y): return (R.fbm(x / 14, y / 14, 5) - .5) * 1.2 + smooth(30, 80, y) * 2 - smooth(80, 160, y) * 30
    ground(H, -120, 120, 2.2, 170, soil); grassland(9000, (-46, 46, 3, 60), H, .9)
    trees(500, (-110, 110, 78, 150), H, (.5, 1.0), lambda x, y: abs(x) < 24 and rnd.random() < .8, 14, 61)

globals()[name]()
render()
