"""Transparent sprites of the two swordsmen and the runner, all built from one body.
blender -b --factory-startup -P fighter.py -- <hero|foe> <pose> <out.exr> [samples]"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from mathutils import Vector, Matrix, noise
from stage import *
who, pose, out = argv[:3]
setup(out, percent=100, samples=int(argv[3]) if len(argv) > 3 else 96, moon=0, fill=.05)
scene.render.resolution_x = scene.render.resolution_y = 720
cam = scene.camera.data; cam.type, cam.ortho_scale = 'ORTHO', 3.6
scene.camera.location = (0, -12, 1.35)
V = Vector
def fr(x, y, z=0., o=4): return noise.fractal(V((x, y, z)), .9, 2, o)
def me(nm, v, f, m):
    x = bpy.data.meshes.new(nm); x.from_pydata([tuple(p) for p in v], [], f); x.shade_smooth(); x.materials.append(m); return x
def put(x, mw=Matrix(), thick=0):
    o = link(bpy.data.objects.new('o', x)); o.matrix_world = mw
    if thick: o.modifiers.new('s', 'SOLIDIFY').thickness = thick
    return o
def cm(n, c, k=160, sheen=(.5, .62, .85)):
    m = mat(n, base=c, rough=.88, noise=(k, .35), bump=.5, dist=.0015); b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Sheen Weight'].default_value, b.inputs['Sheen Tint'].default_value = .6, (*sheen, 1); return m
foe = who == 'foe'
coat = cm('coat', (.030, .012, .012) if foe else (.012, .014, .024)); pants = cm('pants', (.018, .016, .016) if foe else (.016, .017, .026))
under = cm('under', (.09, .085, .08)); red = cm('red', (.60, .075, .035), 220, (1, .3, .2)); skin = mat('skin', base=(.012, .010, .009), rough=.8)
straw = mat('straw', base=(.20, .145, .065), rough=.85, noise=(46, .5), bump=.8, dist=.006); lacq = mat('lacq', base=(.008, .006, .007), rough=.16)
cord = mat('cord', base=(.04, .045, .07), rough=.8, noise=(300, .4), bump=.5, dist=.002); brass = mat('brass', base=(.65, .42, .14), rough=.3, metal=1); steel = mat('steel', base=(.72, .76, .82), rough=.10, metal=1)
def ring_tube(pts, radii, m, n=28, fold=0., folds=7, seed=0., flat=1.):
    """Cloth or limb along a path, with folds that deepen towards the end."""
    v, f = [], []
    for k, (p, r) in enumerate(zip(pts, radii)):
        d = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]).normalized()
        s = d.cross(V((0, 1, 0))); s = (s if s.length > .05 else V((1, 0, 0))).normalized(); t = s.cross(d); q = k / (len(pts) - 1)
        for i in range(n):
            a = i / n * 6.28318
            w = r * (1 + fold * (.25 + q) * (abs(math.sin(a * folds / 2 + 1.4 * math.sin(q * 4 + seed) + fr(math.cos(a), math.sin(a), q * 2 + seed) * 1.6)) ** .7 - .6)) + .010 * fr(math.cos(a) * 2 + seed, math.sin(a) * 2, q * 5)
            v.append(p + s * math.cos(a) * w + t * math.sin(a) * w * flat)
    for k in range(len(pts) - 1):
        for i in range(n):
            a, b = k * n + i, k * n + (i + 1) % n; f.append((a, b, b + n, a + n))
    f += [tuple(range(n))[::-1], tuple(range((len(pts) - 1) * n, len(pts) * n))]
    return put(me('tube', v, f, m))
def bez(a, b, c, n=30): return [a * (1 - t) ** 2 + b * 2 * t * (1 - t) + c * t * t for t in [i / n for i in range(n + 1)]]
def lin(a, b, n=20): return [a.lerp(b, i / n) for i in range(n + 1)]
# hip height, torso lean, feet (front x, z / back x, z), hands (x, z) or None, blade angle, cloak blow, yaw
POSES = {
    'guard': (.90, .10, (.34, 0), (-.34, 0), (.40, 1.06), 42, .5), 'attack': (.78, .40, (.62, 0), (-.55, 0), (.78, 1.12), 4, 1.), 'deflect': (.88, .06, (.32, 0), (-.36, 0), (.36, 1.30), 74, .6),
    'idle': (.90, .06, (.30, 0), (-.32, 0), (.40, 1.0), 24, .3), 'windup': (.88, -.04, (.34, 0), (-.34, 0), (.06, 1.80), 128, .4), 'strike': (.78, .42, (.64, 0), (-.52, 0), (.80, 1.02), -12, 1.), 'recover': (.82, .34, (.52, 0), (-.46, 0), (.62, .74), -36, .6), 'stagger': (.82, -.26, (.22, 0), (-.52, 0), (.10, 1.18), 62, -.6),
    'stand': (.92, .02, (.14, 0), (-.14, 0), None, 0, .4), 'jump': (.95, .25, (.34, .38), (-.30, .12), None, 0, .9), 'grapple': (1.0, -.10, (.10, .30), (-.25, .05), (.22, 2.25), None, 1.1), 'leap': (1.05, .55, (.52, .46), (-.62, .42), None, 0, 1.5),
}
for i in range(8):
    a = i / 8 * 6.28318; POSES[f'run{i}'] = (.88 + .05 * abs(math.sin(a)), .46, (.52 * math.cos(a), max(0, .40 * math.sin(a))), (-.52 * math.cos(a), max(0, -.40 * math.sin(a))), None, 0, 1.1)
hipz, lean, F, B_, hands, blade, blow = POSES[pose]
hip = V((0, 0, hipz)); up = V((math.sin(lean), 0, math.cos(lean))); fw = V((math.cos(lean), 0, -math.sin(lean)))
chest, neck, head = hip + up * .40, hip + up * .58, hip + up * .72 + fw * .05
def knee(foot):
    a, m = hip, (hip + foot) / 2; L = (foot - a).length; k = math.sqrt(max(.003, .47 ** 2 - (L / 2) ** 2)); d = (foot - a).normalized(); return m + V((-d.z, 0, d.x)) * -abs(k) if (V((-d.z, 0, d.x)) * -1).x > 0 else m + V((-d.z, 0, d.x)) * abs(k)
for (x, z), y in ((F, -.11), (B_, .11)):
    ft = V((x, y, z + .07)); h_ = hip + V((0, y * .9, 0)); kn = knee(ft); kn.y = y
    ring_tube(bez(h_ + V((0, 0, .06)), kn + (kn - (h_ + ft) / 2) * .8, ft + V((0, 0, .20)), 34), [.15 + .035 * math.sin(i / 34 * 3.1) - .01 * i / 34 for i in range(35)], pants, 60, .42, 9, x * 3 + y)
    ring_tube(lin(ft + V((0, 0, .26)), ft + V((0, 0, -.01)), 16), [.056 + (.004 if i % 4 < 2 else 0) for i in range(17)], under, 22)
    tip = .10 if z < .05 else .04
    ring_tube([ft + V((-.07, 0, -.03)), ft + V((-.03, 0, -.02)), ft + V((.06, 0, -.035)), ft + V((.15, 0, -.05 - (.06 if z > .05 else 0)))], [.04, .052, .048, .03], under, 20, flat=.9)
def torso_pts(n): return [hip + up * (-.10 + .72 * i / n) for i in range(n + 1)]
ring_tube(torso_pts(40), [(.17 + .055 * math.sin(min(1, i / 30) * 1.5)) * (1 if i < 33 else 1 - (i - 33) / 9) for i in range(41)], coat, 70, .10, 11, 2., 1.15)
ring_tube([hip + up * .02, hip + up * .06, hip + up * .10, hip + up * .13], [.188, .196, .196, .186], under if foe else cord, 50, .05, 5, 1., 1.15)
# coat skirts or cloak, streaming back
def panel(top, length, width, m, seed, dx, drop, n=90, b=36, y0=0.):
    v, f = [], []
    for i in range(n + 1):
        s = i / n; e = s ** 1.25
        for j in range(b + 1):
            h = j / b - .5; w = width * (.55 + .6 * s)
            fo = .075 * s * (abs(math.sin(h * 15 + seed + 1.2 * math.sin(s * 4 + seed))) ** .7 - .5)
            v.append(top + V((-dx * e * length + .07 * math.sin(s * 6 + h * 3 + seed) * e * abs(dx), y0 + h * w + fo * .6, -drop * length * (s - .25 * e * min(1, abs(dx))) + .04 * math.sin(s * 8 + seed + h * 5) * e)) + V((fo, 0, 0)) + V((0, 0, .03 * fr(h * 5, s * 3, seed) * s)))
    for i in range(n):
        for j in range(b): q = i * (b + 1) + j; f.append((q, q + 1, q + b + 2, q + b + 1))
    put(me('panel', v, f, m), thick=.008)
if foe:
    panel(hip + up * .05 + V((-.10, 0, 0)), .80, .52, coat, 1., blow * .55, .95); panel(hip + up * .05 + V((.08, 0, 0)), .62, .40, coat, 3., blow * .3, .95)
else: panel(neck + V((-.08, 0, -.02)), 1.12, .50, coat, 1., blow * .62, .86); panel(neck + V((-.02, 0, .02)), .5, .52, pants, 4., blow * .45, .75)
# arms
sh = neck - up * .08
def arm(y, hand, bend):
    s = sh + V((0, y, 0)); e = (s + hand) / 2 + bend
    ring_tube(bez(s, e + (e - (s + hand) / 2) * .6, hand, 30), [.085 + .055 * (i / 30) ** 2 * (1 if i < 25 else max(.35, (30 - i) / 5)) for i in range(31)], coat, 44, .30, 7, y * 9)
    ring_tube(lin(hand - (hand - e).normalized() * .10, hand, 8), [.040] * 9, under, 16)
    put(me('hand', *(lambda n: ([hand + V((math.cos(i / 10 * 6.283) * math.sin(j / 7 * 3.1416) * .050, math.sin(i / 10 * 6.283) * math.sin(j / 7 * 3.1416) * .045, math.cos(j / 7 * 3.1416) * .048)) for j in range(8) for i in range(10)], [(j * 10 + i, j * 10 + (i + 1) % 10, (j + 1) * 10 + (i + 1) % 10, (j + 1) * 10 + i) for j in range(7) for i in range(10)]))(0), skin))
def katana(p, ang, sheathed=False):
    d = V((math.cos(ang), 0, math.sin(ang))); nrm = V((-d.z, 0, d.x)); L = .92
    def c(s): return p + d * (.12 + s * L) + nrm * (-.06 * 4 * s * (1 - s))
    if sheathed:
        ring_tube([c(i / 30) for i in range(31)], [.022] * 31, lacq, 16, flat=.6)
    else:
        v, f = [], []
        for i in range(61):
            s = i / 60; w = .019 * (1 - .2 * s) * (1 if s < .95 else max(.03, (1 - s) / .05)); q = c(s); v += [q + nrm * w, q + V((0, -.005, 0)) + nrm * w * .2, q - nrm * w, q + V((0, .005, 0)) + nrm * w * .2]
        for i in range(60):
            for j in range(4): a, b = i * 4 + j, i * 4 + (j + 1) % 4; f.append((a, a + 4, b + 4, b))
        x = me('blade', v, f, steel); x.shade_flat(); put(x)
    ring_tube([p + d * .095, p + d * .11], [.042, .042], brass, 30); ring_tube([p + d * (.09 - .30 * i / 30) for i in range(31)], [.0175 + .0025 * abs(math.sin(i * .9)) for i in range(31)], cord, 16, flat=.75)
if hands:
    H = V((hands[0], 0, hands[1]))
    if blade is None: arm(-.18, H + V((0, -.02, 0)), V((.08, 0, 0))); arm(.18, hip + V((-.28, .12, .20)), V((-.10, 0, -.05)))
    else:
        a = math.radians(blade); d = V((math.cos(a), 0, math.sin(a))); arm(-.19, H + V((0, -.02, 0)), V((.02, -.12, -.16))); arm(.19, H - d * .16 + V((0, .02, 0)), V((.0, .10, -.16))); katana(H, a)
    ang = math.radians(200 if not foe else 205); katana(hip + V((.02, -.20, .06)), ang, True) if blade is None else ring_tube([hip + V((-.02 - .85 * i / 20, -.20, .08 - .30 * i / 20 + .05 * math.sin(i / 20 * 3.1))) for i in range(21)], [.022] * 21, lacq, 14, flat=.6)
else:
    k = 1 if pose.startswith('run') or pose in ('leap', 'jump') else 0
    arm(-.19, hip + V((-.42 * k + .02, -.24, .10 + .12 * k)), V((-.14 * k - .02, -.05, -.04))); arm(.19, hip + V((-.38 * k + .05, .24, .04 + .16 * k)), V((-.12 * k, .05, -.04)))
    katana(hip + V((.16, -.20, .10)), math.radians(194), True)
# head
if foe:
    ring_tube([head - up * .13, head - up * .06, head + up * .02, head + up * .10], [.07, .098, .10, .07], skin, 30)
    v, f, n = [], [], 90; ax = (up + fw * .18).normalized(); s = ax.cross(V((0, 1, 0))).normalized(); t = s.cross(ax)
    for k in range(16):
        q = k / 15; r = .38 * q ** .92
        for i in range(n): a = i / n * 6.28318; v.append(head + ax * (.235 - .24 * q ** 1.15 + .006 * fr(a * 3, q * 6)) + (s * math.cos(a) + t * math.sin(a)) * r * (1 + .015 * math.sin(a * 17)))
    for k in range(15):
        for i in range(n): a, b = k * n + i, k * n + (i + 1) % n; f.append((a, b, b + n, a + n))
    put(me('hat', v, f, straw), thick=.012); ring_tube(bez(head + up * .05 + V((.08, -.06, 0)), head - up * .2 + fw * .08, head - up * .16, 14), [.006] * 15, cord, 8)
else:
    ring_tube([head + up * (-.20 + .40 * i / 24) - fw * (.02 + .07 * (i / 24) ** 3) for i in range(25)], [.155 * (1 - .28 * math.sin(i / 24 * 2.2)) if i < 8 else .128 * math.sqrt(max(.004, 1 - ((i - 8) / 16.2) ** 3.2)) for i in range(25)], coat, 60, .05, 7, 3., 1.02)
    ring_tube([head + fw * .085 + up * (-.07 + .15 * i / 8) for i in range(9)], [.06 * math.sin(.3 + i / 8 * 2.5) for i in range(9)], skin, 24)
    for z, r, w in ((-.02, .122, .040), (.03, .114, .036), (.07, .106, .030)):
        c = neck + up * z; pts = [c + (fw * math.cos(i / 60 * 6.283) + V((0, 1, 0)) * math.sin(i / 60 * 6.283)) * r + up * .012 * math.sin(i / 60 * 12 + z * 40) for i in range(61)]; ring_tube(pts, [w * (1 + .14 * math.sin(i * .4 + z * 50)) for i in range(61)], red, 20, .10, 5, z * 30)
    def tail(L, w, seed, lift):
        v, f, a, b = [], [], 180, 24; k = .75 + .25 * min(1, abs(blow))
        for i in range(a + 1):
            s = i / a; e = s ** 1.15; p = neck + V((-.08 - L * k * s * (1 if blow > 0 else .8), -.03 + .07 * e * math.sin(s * 8 + seed), .02 - .10 * math.sin(min(1, s * 2.2) * 1.57) + lift * e + .07 * e * math.sin(s * 10 + seed))); tw = .5 * math.sin(s * 5 + seed) * s; ww = w * (.35 + .65 * min(1, s * 3))
            for q in range(b + 1): h = (q / b - .5) * ww; rp = .013 * math.sin(q / b * 15 + s * 3 + seed); v.append(p + V((-.03 * fr(q / b * 5, seed) * max(0, s - .9) * 10, h * math.sin(tw) + rp, h * math.cos(tw))))
        for i in range(a):
            for q in range(b): z = i * (b + 1) + q; f.append((z, z + b + 1, z + b + 2, z + 1))
        put(me('tail', v, f, red), thick=.004)
    tail(.95, .17, 1., .10); tail(.68, .14, 3.1, -.10)
def area(p, size, e, c, tgt=(0, 0, 1.1)):
    a = bpy.data.lights.new('a', 'AREA'); a.size, a.energy, a.color = size, e, c; o = link(bpy.data.objects.new('a', a)); o.location = p; o.rotation_euler = (V(tgt) - V(p)).to_track_quat('-Z', 'Y').to_euler()
area((.4, 5, 3.6), 3.4, 900, (.72, .85, 1)); area((-4, 2.4, 2.6), 1.6, 330, (.66, .8, 1)); area((4, 2.2, 2.4), 1.6, 330, (.66, .8, 1)); area((1.5, -6, 3.5), 3, 130, (.45, .6, 1)); area((0, -3, -.6), 2, 26, (.6, .7, 1))
for o in list(bpy.data.objects):
    if o.type == 'LIGHT' and o.data.type == 'SUN': bpy.data.objects.remove(o)
render()
