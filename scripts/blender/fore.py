"""Foreground: tiled ridge, cloaked figure (sculpted drapery) and maple branch.
blender -b --factory-startup -P fore.py -- fore <out.exr> [percent] [samples]"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh
from mathutils import Vector, Matrix, noise
from stage import *
setup(argv[1], percent=int(argv[2]) if len(argv) > 2 else 100, samples=int(argv[3]) if len(argv) > 3 else 256, moon=3.4, fill=.07)
rnd = random.Random(2)
SIT = argv[0] == 'sit'
FIG = argv[0] == 'fig'  # close-up of the figure only, for tuning
FEET = at(.795, .80, 10.8)
PITCH = math.radians(30)

def mesh(name, verts, faces, m, smooth_=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    if smooth_: me.shade_smooth()
    me.materials.append(m)
    return me
def obj(me, mw=Matrix()):
    o = link(bpy.data.objects.new(me.name, me)); o.matrix_world = mw
    return o

# ---------- materials ----------
tile = mat('tile', base=(.034, .04, .05), rough=.34, noise=(14, .5), bump=.5, dist=.012)
moss = mat('moss', base=(.016, .026, .012), rough=.95, noise=(60, .6), bump=1, dist=.01)
cloth = mat('cloth', base=(.010, .012, .020), rough=.86, noise=(160, .35), bump=.5, dist=.0015, snow=.97)
cloth2 = mat('cloth2', base=(.016, .017, .024), rough=.9, noise=(200, .35), bump=.5, dist=.0015, snow=.9)
wrap = mat('wrap', base=(.014, .014, .016), rough=.95, noise=(150, .4), bump=.5, dist=.002)
red = mat('red', base=(.60, .075, .035), rough=.8, noise=(220, .25), bump=.5, dist=.0012, snow=0)
lacq = mat('lacq', base=(.008, .006, .007), rough=.18)
cord = mat('cord', base=(.035, .04, .06), rough=.8, noise=(300, .4), bump=.5, dist=.002)
brass = mat('brass', base=(.65, .42, .14), rough=.32, metal=1)
bark = mat('bark', base=(.022, .016, .013), rough=.85, noise=(40, .6), bump=1, dist=.01)
for m in (cloth, cloth2, red):
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Sheen Weight'].default_value = .6; b.inputs['Sheen Roughness'].default_value = .4
    b.inputs['Sheen Tint'].default_value = (*((1, .3, .2) if m is red else (.5, .62, .85)), 1)
# thin leaves pass moonlight
def leaf_mat(name, c):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree
    out = t.nodes['Material Output']; t.nodes.remove(t.nodes['Principled BSDF'])
    d, tr, g, a, f = (t.nodes.new(n) for n in ('ShaderNodeBsdfDiffuse', 'ShaderNodeBsdfTranslucent', 'ShaderNodeBsdfGlossy', 'ShaderNodeMixShader', 'ShaderNodeMixShader'))
    d.inputs[0].default_value = (*c, 1); tr.inputs[0].default_value = (*[min(1, x * 1.7) for x in c], 1); g.inputs['Roughness'].default_value = .4
    a.inputs[0].default_value = .5; f.inputs[0].default_value = .06
    L = t.links.new
    L(d.outputs[0], a.inputs[1]); L(tr.outputs[0], a.inputs[2]); L(a.outputs[0], f.inputs[1]); L(g.outputs[0], f.inputs[2]); L(f.outputs[0], out.inputs[0])
    return m
leaves = [leaf_mat('l%d' % i, c) for i, c in enumerate(([(.42, .035, .02), (.55, .07, .025), (.3, .02, .018), (.62, .15, .03)] if not SNOW else [(.34, .05, .035), (.75, .78, .82), (.8, .83, .88), (.26, .04, .03)]))]

# ---------- roof ----------
P, STEP, RAD = .27, .27, .072
def cover():
    v, f, n, k = [], [], 12, 5
    for shell, (dr) in enumerate((0, -.016)):
        for j in range(k + 1):
            y = -.34 * j / k
            r = RAD * (1 - .1 * (1 - j / k)) + dr + (.007 if j >= k - 1 else 0)
            for i in range(n + 1):
                a = math.pi * i / n
                v.append((math.cos(a) * r, y, math.sin(a) * r))
    q = (n + 1) * (k + 1)
    for j in range(k):
        for i in range(n):
            a = j * (n + 1) + i
            f.append((a, a + n + 1, a + n + 2, a + 1)); f.append((q + a, q + a + 1, q + a + n + 2, q + a + n + 1))
    for i in range(n):  # visible front lip
        a = k * (n + 1) + i
        f.append((a, q + a, q + a + 1, a + 1))
    return mesh('cover', v, f, tile)
def pan():
    v, f, n, k = [], [], 10, 3
    for dz in (0, -.02):
        for j in range(k + 1):
            for i in range(n + 1):
                s = i / n * 2 - 1
                v.append((s * P * .56, -.34 * j / k, (s * s - 1) * .045 + dz + .02 * (1 - 0)))
    q = (n + 1) * (k + 1)
    for j in range(k):
        for i in range(n):
            a = j * (n + 1) + i
            f.append((a, a + n + 1, a + n + 2, a + 1))
    for i in range(n):
        a = k * (n + 1) + i
        f.append((a, q + a, q + a + 1, a + 1))
    return mesh('pan', v, f, tile)
COV, PAN = cover(), pan()
XL, YR, ZR = FEET.x - 2.35, FEET.y, FEET.z - .40  # ridge end, ridge line, where the tiles meet the ridge stack
moss_me = mesh('moss', *(lambda bm: ([v.co for v in bm.verts], [tuple(x.index for x in f.verts) for f in bm.faces]))((lambda b: (bmesh.ops.create_icosphere(b, subdivisions=2, radius=.05), b.verts.ensure_lookup_table(), [setattr(v, 'co', v.co * (1 + .5 * noise.noise(v.co * 40))) for v in b.verts], b.verts.index_update(), b)[-1])(bmesh.new())), moss)
def slope(basis, keep, columns, rows):
    """basis maps (across, down, up) to the world; tiles run down the slope."""
    for c in range(*columns) if not FIG else ():
        for r in range(rows):
            x, s = c * P, r * STEP
            if not keep(x, s): continue
            for me, dx, dz in ((PAN, 0, 0), (COV, P / 2, .035)):
                if not keep(x + dx, s): continue
                tilt = math.radians(3.2) + rnd.gauss(0, .006)
                m = basis @ Matrix.Translation((x + dx + rnd.gauss(0, .003), -s + rnd.gauss(0, .005), dz + .022 + rnd.gauss(0, .002))) @ Matrix.Rotation(rnd.gauss(0, .010), 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X')
                obj(me, m)
            if rnd.random() < .16:
                o = obj(moss_me, basis @ Matrix.Translation((x + rnd.choice((P * .2, P * .8)), -s - rnd.uniform(.0, .3), .03)) @ Matrix.Diagonal((rnd.uniform(.4, 1.1), rnd.uniform(.4, 1.6), .45, 1)))
front = Matrix.Translation((0, YR, ZR)) @ Matrix.Rotation(PITCH, 4, 'X')
cp = math.cos(PITCH)
slope(front, lambda x, s: x > XL - s * cp - .02, (int((XL - 3.2) / P), int(7.4 / P)), 9)
left = Matrix.Translation((XL, YR, ZR)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z') @ Matrix.Rotation(PITCH, 4, 'X')
slope(left, lambda x, s: -s * cp - .02 < x < s * cp + .02 or False, (-12, 12), 9)
# deck under the tiles so nothing shows through
obj(mesh('deck', [(XL, YR, ZR - .05), (8, YR, ZR - .05), (8, YR - 4 * cp, ZR - .05 - 4 * math.sin(PITCH)), (XL - 4 * cp, YR - 4 * cp, ZR - .05 - 4 * math.sin(PITCH)), (XL - 4 * cp, YR + 4 * cp, ZR - .05 - 4 * math.sin(PITCH))], [(0, 1, 2, 3), (0, 3, 4)], tile, False))

def bevelbox(sx, sy, sz, m, b=.012):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=2, affect='EDGES')
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.materials.append(m)
    return me
def ridge(frame, length, k=1.):
    """Stacked flat tiles with round caps. Local x runs along the ridge, z is up, top at z = .40 k."""
    n = int(length / .3)
    for lay, (w, z) in enumerate([(.36, .03), (.32, .085), (.29, .14), (.26, .195), (.235, .25)]):
        me = bevelbox(.295, w * k, .046 * k, tile, .008)
        for i in range(n):
            obj(me, frame @ Matrix.Translation((i * .3 + (lay % 2) * .15 + rnd.gauss(0, .003), rnd.gauss(0, .004), z * k)) @ Matrix.Rotation(rnd.gauss(0, .008), 4, 'Z') @ Matrix.Rotation(rnd.gauss(0, .006), 4, 'Y'))
    for i in range(int(length / .28)):
        obj(COV, frame @ Matrix.Translation((i * .28 + rnd.gauss(0, .003), 0, .275 * k)) @ Matrix.Rotation(math.pi / 2 + rnd.gauss(0, .01), 4, 'Z') @ Matrix.Rotation(rnd.gauss(0, .01), 4, 'X') @ Matrix.Diagonal((1.45 * k, 1, 1.5 * k, 1)))
def ornament(frame, k=1.):
    """Ridge-end tile: a shield with a boss and two curls, standing on the ridge end and facing local -x."""
    prof = [(-.26, -.12), (-.30, .10), (-.36, .26), (-.27, .30), (-.22, .42), (-.10, .50), (0, .60), (.10, .50), (.22, .42), (.27, .30), (.36, .26), (.30, .10), (.26, -.12)]
    bm = bmesh.new()
    a = bm.faces.new([bm.verts.new((0, y * k, z * k)) for y, z in prof])
    e = bmesh.ops.extrude_face_region(bm, geom=[a])
    bmesh.ops.translate(bm, vec=(.13 * k, 0, 0), verts=[g for g in e['geom'] if isinstance(g, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.022 * k, segments=3, affect='EDGES')
    me = bpy.data.meshes.new('oni'); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.materials.append(tile)
    obj(me, frame)
    for y, z, R_, r_ in [(0, .18, .11, .035), (-.2, .22, .06, .025), (.2, .22, .06, .025), (-.16, .02, .05, .022), (.16, .02, .05, .022)]:
        bpy.ops.mesh.primitive_torus_add(major_radius=R_ * k, minor_radius=r_ * k)
        o = bpy.context.object; o.data.materials.append(tile); o.data.shade_smooth()
        o.matrix_world = frame @ Matrix.Translation((-.005, y * k, z * k)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.07 * k); o = bpy.context.object; o.data.materials.append(tile); o.data.shade_smooth()
    o.matrix_world = frame @ Matrix.Translation((-.01, 0, .18 * k))
R0 = Matrix.Translation((XL - .05, YR, ZR))
ridge(R0, 9)
ornament(R0 @ Matrix.Translation((-.16, -.06, .05)) @ Matrix.Rotation(math.radians(52), 4, 'Z'), .9)
hip = Vector((-cp, -cp, -math.sin(PITCH))).normalized()
hx = Matrix((hip, Vector((1, -1, 0)).normalized(), hip.cross(Vector((1, -1, 0)).normalized()))).transposed().to_4x4()
if hx.col[2].z < 0: hx = hx @ Matrix.Diagonal((1, -1, -1, 1))
ridge(Matrix.Translation((XL - .05, YR - .05, ZR + .03)) @ hx @ Matrix.Translation((.1, 0, -.04)), 4.6, .8)

# ---------- figure (faces away, +Y); local origin between the feet ----------
G = Matrix.Translation(FEET - Vector((0, 0, .60 if SIT else 0))) @ Matrix.Rotation(math.radians(8), 4, 'Z')
def lathe(rings, n=40, m=cloth, cap=True):
    v, f = [], []
    for x, y, z, rx, ry in rings:
        for i in range(n):
            a = i / n * 6.28318
            v.append((x + math.cos(a) * rx, y + math.sin(a) * ry, z))
    for j in range(len(rings) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            f.append((a, b, b + n, a + n))
    if cap: f += [tuple(range(n))[::-1], tuple(range((len(rings) - 1) * n, len(rings) * n))]
    return mesh('lathe', v, f, m)
if not SIT:
  for s in (-1, 1):
      # wrapped shin and foot
      sh = [(s * .10, .02 + .015 * s, .46 - i * .0115, .058 - .020 * (i / 34) + .009 * math.sin(i / 34 * 3.1) + (.0035 if i % 4 < 2 else 0), .064 - .022 * (i / 34) + .010 * math.sin(i / 34 * 3.1) + (.0035 if i % 4 < 2 else 0)) for i in range(35)]
      obj(lathe(sh, 26, wrap), G)
      ft = [(s * .10, -.055 + .02 * s, .0, .03, .03), (s * .10, -.05 + .02 * s, .035, .05, .045), (s * .10, .03 + .02 * s, .05, .052, .12), (s * .10, .02 + .02 * s, .085, .046, .075), (s * .10, .02, .12, .042, .05)]
      obj(lathe(ft, 24, wrap), G)
      obj(bevelbox(.105, .27, .018, wrap), G @ Matrix.Translation((s * .10, .04 + .02 * s, .006)))
      for zz in (.11, .3, .44):  # binding cords
          obj(lathe([(s * .10, .02, zz, .05, .055), (s * .10, .02, zz + .012, .052, .057)], 24, cord, False), G)


# cloak, shoulder cape and hood: sculpted drapery, round folds with pinched valleys, leaning with the wind
def table(tab, t):
    for (a, *p), (b, *q) in zip(tab, tab[1:]):
        if t <= b:
            k = (t - a) / (b - a); k = k * k * (3 - 2 * k)
            return [x + (y - x) * k for x, y in zip(p, q)]
    return tab[-1][1:]
def fold(x, sharp=.62):
    return abs(math.sin(x)) ** sharp - .62
def fr(x, y, z=0., o=4): return noise.fractal(Vector((x, y, z)), .9, 2, o)
def drape(tab, top, drop, m, folds, amp, wind, seed, nu=420, nv=150, thick=.009, hem=.05):
    v, f = [], []
    for j in range(nv + 1):
        t = j / nv
        rx, ry = table(tab, t)
        for i in range(nu):
            a = i / nu * 6.28318
            ca, sa = math.cos(a), math.sin(a)
            n1 = fr(ca * 1.2 + seed, sa * 1.2, t * 1.6)
            ph = a * folds / 2 + 1.1 * math.sin(a * 2 + seed) + n1 * 1.5 + .35 * math.sin(t * 5 + a * 3)
            g = amp * max(0, t - .07) ** 1.15 * (.75 + .5 * fr(ca * .8, sa * .8, seed + 3))
            d = g * fold(ph) + g * .34 * fold(ph * 2.1 + seed + t * 1.4, .8) * min(1, t * 2)
            d += .004 * fr(ca * 4 + seed, sa * 4, t * 3, 4)
            right = max(0, math.cos(a + .25))
            z = top - t * (drop + hem * fr(ca * 2.2, sa * 2.2, seed + 8) + hem * .5 * math.sin(a * 5 + seed)) + wind * .55 * t ** 3 * right ** 2
            x = ca * (rx + d) + wind * t ** 2.1 * (.55 + .95 * right + .12 * math.sin(t * 7 - a * 2 + seed))
            y = sa * (ry + d) - wind * .18 * t ** 2 * right * math.sin(t * 5 + seed)
            v.append((x, y, z))
    for j in range(nv):
        for i in range(nu):
            a, b = j * nu + i, j * nu + (i + 1) % nu
            f.append((a, a + nu, b + nu, b))
    o = obj(mesh('drape', v, f, m), G)
    sd = o.modifiers.new('s', 'SOLIDIFY'); sd.thickness = thick
    return o
if SIT:  # knees wide, cloak pooled on the ridge
    drape([(0, .10, .09), (.07, .19, .13), (.16, .245, .16), (.42, .26, .19), (.66, .30, .24), (.84, .44, .32), (1, .52, .36)], 1.47, .84, cloth, 13, .10, .10, 2., hem=.02)
else:
    drape([(0, .10, .09), (.05, .19, .13), (.11, .245, .16), (.3, .262, .185), (.5, .27, .20), (.75, .31, .23), (1, .37, .28)], 1.47, 1.24, cloth, 15, .085, .34, 2.)
drape([(0, .11, .10), (.14, .21, .15), (.32, .268, .185), (.65, .30, .222), (1, .325, .245)], 1.50, .46, cloth2, 13, .05, .07, 5., nv=90, hem=.06)
v, f, nu, nv = [], [], 220, 150
HT = [(0, .215, .165), (.12, .165, .14), (.26, .126, .128), (.45, .121, .138), (.62, .120, .146), (.74, .110, .138), (.84, .090, .118), (.91, .066, .090), (.96, .042, .060), (.985, .024, .035), (1, .001, .001)]
for j in range(nv + 1):
    t = 1 - (1 - j / nv) ** 1.5  # finer rings towards the crown
    rx, ry = table(HT, t)
    for i in range(nu):
        a = i / nu * 6.28318
        ca, sa = math.cos(a), math.sin(a)
        back = max(0, -sa)
        n1 = fr(ca * 1.5, sa * 1.5, t * 3 + 2)
        low = max(0, 1 - t / .5)
        d = .022 * low * fold(a * 3.5 + n1 * 2 + t * 5, .75) + .002 * low * math.sin(t * 22 + 2.2 * math.sin(a * 1.5 + .6) + n1 * 4)
        d += .005 * n1 - .004 * math.exp(-((a - 4.712) / .035) ** 2) * min(1, t * 2)
        # soft peak that falls slightly back
        v.append((ca * (rx + d), sa * (ry + d) + .012 - .055 * t ** 3, 1.40 + .405 * t - .02 * t ** 6 + .012 * back * math.sin(t * 3)))
for j in range(nv):
    for i in range(nu):
        a, b = j * nu + i, j * nu + (i + 1) % nu
        f.append((a, b, b + nu, a + nu))
obj(mesh('hood', v, f, cloth2), G)
# scarf: irregular wraps and two wind-blown tails
def wrapmesh(z0, R_, tub, tilt, ph):
    v, f, n, k = [], [], 160, 48
    for i in range(n):
        a = i / n * 6.28318
        rr = R_ * (1 + .05 * math.sin(a * 3 + ph))
        for q in range(k):
            b = q / k * 6.28318
            th = tub * (1 + .10 * math.sin(a * 2 + ph * 2) + .16 * math.sin(b * 4 + a * 1.5 + ph) + .07 * math.sin(b * 9 - a * 2))
            v.append((math.cos(a) * (rr + math.cos(b) * th * .62), math.sin(a) * (rr * 1.04 + math.cos(b) * th * .62), z0 + math.sin(b) * th * 1.15 + tilt * math.cos(a + ph) + .006 * math.sin(a * 4 + ph)))
    for i in range(n):
        for q in range(k):
            a, b = i * k + q, ((i + 1) % n) * k + q
            f.append((a, b, ((i + 1) % n) * k + (q + 1) % k, i * k + (q + 1) % k))
    return mesh('wrap', v, f, red)
for z0, R_, tub, tilt, ph in [(1.465, .128, .038, .012, .3), (1.505, .118, .036, -.014, 1.9), (1.54, .112, .030, .010, 3.4)]:
    obj(wrapmesh(z0, R_, tub, tilt, ph), G)
def tail(length, width, y, z, seed, lift):
    """A ribbon in the wind: travelling waves that grow towards the tip, a twist, and a frayed, folded end."""
    v, f, a, b = [], [], 260, 30
    for i in range(a + 1):
        s = i / a
        e = s ** 1.15
        cx = .06 + length * (s - .06 * math.sin(s * 8 + seed) * s)
        cz = z - .16 * math.sin(min(1, s * 2.2) * 1.57) * (1 - s * .5) + lift * e + .075 * e * math.sin(s * 10.5 + seed)
        cy = y + .085 * e * math.sin(s * 8.5 + seed * 1.7)
        tw = .55 * math.sin(s * 5.2 + seed) * s + .25 * math.sin(s * 13 + seed)
        w = width * (.34 + .66 * min(1, s * 3)) * (1 - .22 * s)
        for q in range(b + 1):
            h = (q / b - .5) * w
            rip = .014 * (1 - .3 * s) * math.sin(q / b * 15 + s * 3 + seed) + .010 * fr(s * 9 + seed, q / b * 2, 1.)
            jag = .03 * fr(q / b * 5, seed, 2.) * max(0, s - .9) * 10
            v.append((cx + jag + .03 * math.sin(q / b * 3), cy + h * math.sin(tw) + rip * math.cos(tw), cz + h * math.cos(tw) - rip * math.sin(tw)))
    for i in range(a):
        for q in range(b):
            k = i * (b + 1) + q
            f.append((k, k + b + 1, k + b + 2, k + 1))
    o = obj(mesh('tail', v, f, red), G)
    o.modifiers.new('s', 'SOLIDIFY').thickness = .004
tail(1.02, .19, -.16, 1.50, 1.0, .20)
tail(.74, .16, -.13, 1.46, 3.1, -.06)
# sheathed sword across the back
def tube(pts, radii, m, flat=.62, n=20):
    v, f = [], []
    for k, (p, r) in enumerate(zip(pts, radii)):
        d = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]).normalized()
        s = d.cross(Vector((0, 1, 0))).normalized(); t = s.cross(d)
        for i in range(n):
            a = i / n * 6.28318
            v.append(p + s * math.cos(a) * r + t * math.sin(a) * r * flat)
    for k in range(len(pts) - 1):
        for i in range(n):
            a, b = k * n + i, k * n + (i + 1) % n
            f.append((a, b, b + n, a + n))
    f += [tuple(range(n))[::-1], tuple(range((len(pts) - 1) * n, len(pts) * n))]
    return mesh('tube', v, f, m)
A, B_ = Vector((-.43, -.325, .72)), Vector((.235, -.30, 1.47))
def sw(t):
    p = A.lerp(B_, t); d = (B_ - A).normalized(); s = d.cross(Vector((0, 1, 0)))
    return p + s * (-.05 * (1 - (2 * t - 1) ** 2))
obj(tube([sw(i / 40) for i in range(41)], [.021 + .002 * (i in (0, 1, 2)) for i in range(41)], lacq), G)
for t in (.03, .62, .70, .97): obj(tube([sw(t - .012), sw(t + .012)], [.0245, .0245], brass if t in (.03, .97) else cord), G)
d = (sw(1) - sw(.95)).normalized()
obj(tube([sw(1) + d * .004, sw(1) + d * .012], [.042, .042], brass, 1.0, 36), G)
h0 = sw(1) + d * .014
hp = [h0 + d * (.25 * i / 60) for i in range(61)]
obj(tube(hp, [.0175 + .0028 * abs(math.sin(i * .5)) for i in range(61)], cord, .74), G)
obj(tube([hp[-1], hp[-1] + d * .014], [.021, .017], brass, .74), G)
obj(tube([Vector((.2, -.30, 1.43)), Vector((.10, -.285, 1.33)), Vector((-.02, -.29, 1.20)), Vector((-.15, -.30, 1.06)), Vector((-.22, -.31, .96))], [.016] * 5, cord, .35), G)

# ---------- maple ----------
rnd.seed(21)  # the same branch whether the figure stands or sits
def leaf():
    """Seven pointed lobes, gently cupped, drawn as a fan around the stalk."""
    v, f = [(0, 0, 0)], []
    lobes = [(-2.25, .42), (-1.45, .72), (-.72, .92), (0, 1.0), (.72, .92), (1.45, .72), (2.25, .42)]
    ring = []
    for k, (a, r) in enumerate(lobes):
        ring.append((a, r))
        ring.insert(-1, (a - .17, r * .52)); ring.append((a + .17, r * .52))
        if k < 6: ring.append(((a + lobes[k + 1][0]) / 2, .27))
    for a, r in ring: v.append((math.sin(a) * r, math.cos(a) * r, -.22 * r * r + .06 * math.sin(a * 5)))
    f = [(0, i, i + 1) for i in range(1, len(ring))]
    return [mesh('leaf%d' % i, v, f, m, False) for i, m in enumerate(leaves)]
LV = leaf()
def branch(p, d, length, rad, depth):
    pts, q = [p], p.copy()
    k = max(5, int(length / .05))
    for i in range(k):
        d = (d + Vector((rnd.gauss(0, .09), rnd.gauss(0, .07), rnd.gauss(0, .09) - .012))).normalized()
        q = q + d * length / k
        pts.append(q.copy())
    obj(tube(pts, [rad * (1 - .72 * i / k) for i in range(k + 1)], bark, 1, 10))
    if depth == 0 or rad < .006:
        for p_ in pts[1:]:
            for _ in range(rnd.choice((1, 2, 2, 3))):
                s = rnd.uniform(.034, .062)
                lp = p_ + Vector((rnd.gauss(0, .035), rnd.gauss(0, .06), rnd.gauss(-.03, .035)))
                # hang mostly downwards, turned to show a face
                m = Matrix.Translation(lp) @ Matrix.Rotation(rnd.gauss(0, .7), 4, 'Z') @ Matrix.Rotation(math.pi / 2 + rnd.gauss(0, .55), 4, 'X') @ Matrix.Rotation(math.pi + rnd.gauss(0, .9), 4, 'Z') @ Matrix.Diagonal((s, s, s, 1))
                obj(rnd.choice(LV), m)
    if depth:
        for i in range(2, k, max(1, k // (6 if depth > 1 else 5))):
            side = rnd.choice((-1, 1))
            nd = (d + Vector((rnd.uniform(-.2, .5) * -1, rnd.gauss(0, .5), side * rnd.uniform(.5, 1.0)))).normalized()
            branch(pts[i], nd, length * rnd.uniform(.38, .6), rad * .55, depth - 1)
if not FIG:
  branch(at(1.05, .015, 5.2), Vector((-1, .05, -.14)), 1.15, .026, 2)
  branch(at(1.06, -.07, 5.0), Vector((-1, .1, -.06)), 1.25, .022, 2)
  branch(at(1.04, .12, 5.4), Vector((-.8, 0, -.45)), .55, .016, 1)

cam = scene.camera.data
cam.dof.use_dof, cam.dof.focus_distance, cam.dof.aperture_fstop = True, FEET.y - .2, 1.8
# warm bounce from the valley lamps, and a cool rim from the moon side
def area(loc, target, size, energy, color):
    a = bpy.data.lights.new('a', 'AREA'); a.size, a.energy, a.color = size, energy, color
    o = link(bpy.data.objects.new('a', a)); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
chest = FEET + Vector((0, 0, 1.2))
area(chest + Vector((-2.6, 2.6, 2.2)), chest, 1.2, 560 * LT['rimk'], LT['rim'])
area(chest + Vector((3.2, 1.6, .6)), chest, 1.0, 150 * LT['rimk'], LT['rim'])
area(chest + Vector((-3.0, -3.5, -2.2)), chest, 2.2, 22, LT['warm'])
area(FEET + Vector((-5, -1.0, 5.5)), FEET + Vector((0, -.6, -.5)), 3, 150, LT['rim'])
if FIG:
    r = scene.render; r.use_border = r.use_crop_to_border = True
    r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = .70, .95, .17, .52
render()
