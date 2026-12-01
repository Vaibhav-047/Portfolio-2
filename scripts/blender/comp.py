"""Turns linear renders into graded layers: fog by distance, moon glow, bloom, film curve, straight alpha.
blender -b --factory-startup -P comp.py -- <folder with exr files>"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
import OpenImageIO as oiio
from fx import *
D = sys.argv[-1]
LIGHT = os.environ.get('LIGHT', 'night')
u, v = grid()
moon_r = np.hypot(u - MOON[0], (v - MOON[1]) * 9 / 16)
rng = np.random.default_rng(1)

def read(name):
    i = oiio.ImageInput.open(f'{D}/{name}.exr')
    ch, k = {}, 0
    while i.seek_subimage(k, 0):
        px = np.asarray(i.read_image(k, 0, 0, i.spec().nchannels, 'float'))
        for c, n in enumerate(i.spec().channelnames):
            ch['.'.join(n.split('.')[-2:])] = px[..., c]
        k += 1
    rgba = np.stack([ch['Combined.' + c] for c in 'RGBA'], -1)
    z = ch.get('Depth.Z', ch.get('Depth.V'))
    if rgba.shape[0] != H:  # preview renders
        k = H // rgba.shape[0]
        rgba, z = rgba.repeat(k, 0).repeat(k, 1), z.repeat(k, 0).repeat(k, 1)
    return rgba, z

def layer(name, near, density, fog, exposure=1., height=None, glow=.5, sat=1.):
    """Linear colour, un-premultiplied, with fog that thickens with distance and towards the valley floor."""
    c, z = read(name)
    a = np.clip(c[..., 3], 0, 1)
    rgb = c[..., :3] / np.maximum(a, 1e-4)[..., None] * exposure * (EX if name != 'fore' and name != 'sit' else 1)
    # antialiased edges carry the background depth; take the nearest solid one instead
    zb = np.where(z > 5e4, np.inf, z)
    for _ in range(3):
        p = np.pad(zb, 1, mode='edge')
        m = np.min([p[1 + j:H + 1 + j, 1 + i:W + 1 + i] for j in (-1, 0, 1) for i in (-1, 0, 1)], 0)
        zb = np.where(np.isinf(zb), m, zb)
    z = np.where(np.isinf(zb), near, zb)
    f = 1 - np.exp(-np.maximum(z - near, 0) * density)
    if height:
        lo, hi, k = height
        n = N.fbm(u * 5, v * 11, 5)
        f = 1 - (1 - f) * (1 - k * smooth(hi, lo, v + (n - .5) * .10))
    f = np.clip(f, 0, 1)[..., None]
    fc = np.array(fog) * (.55 + GLOW * glow * np.exp(-moon_r / .22) * 2.2 + .5 * smooth(.2, .8, u))[..., None]
    rgb = rgb * (1 - f) + fc * f
    bright = np.clip(rgb - .8, 0, 4) * a[..., None]
    rgb += blur(bright, 7) * .55 + blur(bright, 34) * .5
    return rgb, a

def out(name, rgb, a, grain=.0015):
    save(f'{D}/hero-{LIGHT}-{name}.png', film(rgb + rng.normal(0, grain, rgb.shape)), a)

def stack(parts):
    """Merge several straight-alpha parts, far to near."""
    rgb, a = parts[0]
    for c, b in parts[1:]:
        o = b + a * (1 - b)
        rgb = (c * b[..., None] + rgb * (a * (1 - b))[..., None]) / np.maximum(o, 1e-4)[..., None]
        a = o
    return rgb, a

N = Noise(44)
FOG = {'night': (.060, .098, .180), 'dawn': (.80, .60, .52), 'dusk': (.62, .20, .085), 'snow': (.20, .25, .33)}[LIGHT]
GLOW = {'night': 1, 'dawn': .5, 'dusk': .9, 'snow': .35}[LIGHT]
EX = {'night': 1, 'dawn': .62, 'dusk': .7, 'snow': .6}[LIGHT]
MIST = np.array({'night': (.15, .215, .34), 'dawn': (.95, .74, .64), 'dusk': (.66, .24, .11), 'snow': (.32, .38, .46)}[LIGHT])
def has(n): return os.path.exists(f'{D}/{n}.exr')
far = [layer(n, 0, d, FOG, e, h) for n, d, e, h in [('far0', 1 / 15000, 7, (.62, .42, .96)), ('far1', 1 / 9000, 6, (.68, .50, .96)), ('far2', 1 / 6500, 4.5, (.76, .57, .97))] if has(n)]
if far:
    out('far', *stack(far))
if has('castle'):
    rgb, a = layer('castle', 150, 1 / 1500, FOG, 2.6, (.80, .62, .95), .4)
    a = a * (1 - smooth(.66, .72, v) * smooth(.50, .44, u))
    # a sheet of mist rises in front of the crag, thick in the valley and torn along its top
    wx, wy = N.fbm(u * 4, v * 9, 4) - .5, N.fbm(u * 4 + 9, v * 9, 4) - .5
    n = N.fbm(u * 4.5 + wx * 1.6, v * 13 + wy * 2.2 + 3, 8, .55)
    m = smooth(.62, .76, v + (n - .5) * .22) * smooth(.22, .42, u) * (.45 + .55 * smooth(.32, .66, n))
    lit = MIST * (.55 + 1.1 * np.exp(-moon_r / .30) + .35 * n)[..., None]
    out('castle', *stack([(rgb, a), (lit, np.clip(m, 0, 1) * .92)]))
if has('mid'):
    rgb, a = layer('mid', 60, 1 / 620, FOG, 1.3, (1.12, .80, .30), .3)
    n = N.fbm(u * 6 + 4, v * 18, 7, .55)
    m = smooth(.74, .83, v + (n - .5) * .10) * smooth(1.0, .88, v + (n - .5) * .06) * smooth(.36, .5, u) * smooth(.44, .66, n) * .42
    out('mid', *stack([(rgb, a), (MIST * .68 * (.8 + .5 * n)[..., None], m * a)]))
for n in ('fore', 'sit'):
    if has(n):
        out(n, *layer(n, 1e6, 0, FOG, 1.1, None, 0), grain=.001)
# preview
img = load(f'{D}/sky.png')[..., :3]
for n in ('far', 'castle', 'mid', 'fore'):
    p = f'{D}/hero-{LIGHT}-{n}.png'
    if os.path.exists(p):
        c = load(p)
        img = img * (1 - c[..., 3:]) + c[..., :3] * c[..., 3:]
save(f'{D}/preview.png', img)
