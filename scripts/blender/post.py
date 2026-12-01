"""Grades one scene: sky behind, fog by distance, mist, light shafts, bloom, film curve. Also writes the depth map.
blender -b --factory-startup -P post.py -- <scene> <folder> [variant]"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from fx import *
from fx import blur
a = sys.argv[sys.argv.index('--') + 1:]
name, D, var = a[0], a[1], a[2] if len(a) > 2 else ''
sys.argv = ['x', D]
import OpenImageIO as oiio
u, v = grid()
N = Noise(44)
moon = np.hypot(u - MOON[0], (v - MOON[1]) * 9 / 16)
rng = np.random.default_rng(1)
def read(n):
    i = oiio.ImageInput.open(f'{D}/{n}.exr'); ch, k = {}, 0
    while i.seek_subimage(k, 0):
        px = np.asarray(i.read_image(k, 0, 0, i.spec().nchannels, 'float'))
        for c, nm in enumerate(i.spec().channelnames): ch['.'.join(nm.split('.')[-2:])] = px[..., c]
        k += 1
    c, z = np.stack([ch['Combined.' + x] for x in 'RGBA'], -1), ch.get('Depth.Z', ch.get('Depth.V'))
    if c.shape[0] != H: k = H // c.shape[0]; c, z = c.repeat(k, 0).repeat(k, 1), z.repeat(k, 0).repeat(k, 1)
    return c, z
# fog: near, density, colour; mist: top, bottom, strength; rays: x, y, strength, colour; gain
P = {
    'dojo': dict(gain=.80, fog=(12, 1 / 88, (.92, .74, .54)), mist=(.54, .74, .30), rays=(.30, .10, .9, (1, .86, .66))),
    'forge': dict(gain=1.15, fog=(5, 1 / 160, (.10, .045, .02)), smoke=(.60, .30, .20, (.12, .07, .05))),
    'archive': dict(gain=.85, fog=(6, 1 / 120, (.55, .38, .20)), rays=(.5, .30, .75, (1, .76, .45))),
    'battlement': dict(gain=.9, fog=(60, 1 / 1500, (.75, .26, .10)), mist=(.50, 1.2, .6), smoke=(.70, .40, .55, (.10, .045, .04))),
    'temple': dict(gain=1.25, fog=(16, 1 / 120, (.075, .105, .18)), mist=(.44, .60, .30)),
    'tower': dict(gain=1.2, fog=(60, 1 / 1500, (.10, .13, .18)), mist=(.58, 1.2, .95)),
    'waterfall': dict(gain=.80, fog=(16, 1 / 110, (.62, .68, .70)), mist=(.62, .78, .5), rays=(.28, -.05, .7, (1, .9, .76))),
    'bamboo': dict(gain=.55, fog=(10, 1 / 40, (.62, .68, .46)), rays=(.30, -.05, .8, (1, .95, .72))),
    'harbor': dict(gain=1.3, fog=(50, 1 / 420, (.06, .095, .17)), mist=(.44, .54, .6)),
    'beacon': dict(gain=1., fog=(200, 1 / 4600, (.26, .10, .075)), mist=(.50, 1.2, .8)),
    'final': dict(gain=1.6, fog=(45, 1 / 520, (.06, .10, .19)), mist=(.60, .98, .9)),
    'duel': dict(gain=1.5, fog=(24, 1 / 300, (.065, .105, .20)), mist=(.58, 1.0, .8)),
    'map': dict(gain=1.35, fog=(1e6, 0, (0, 0, 0))),
}[name]
if name == 'tower' and var == 'clear': P = {**P, 'gain': 1.1, 'fog': (60, 1 / 2600, (.055, .085, .155))}
if name == 'tower' and var == 'flash': P = {**P, 'gain': 1.1, 'fog': (60, 1 / 1500, (.30, .37, .48))}
stem = name + (f'-{var}' if var else '')
c, z = read(stem)
al = np.clip(c[..., 3], 0, 1)
zb = np.where(z > 5e4, np.inf, z)
for _ in range(3):
    p = np.pad(zb, 1, mode='edge'); m = np.min([p[1 + j:H + 1 + j, 1 + i:W + 1 + i] for j in (-1, 0, 1) for i in (-1, 0, 1)], 0); zb = np.where(np.isinf(zb), m, zb)
rgb = c[..., :3] / np.maximum(al, 1e-4)[..., None] * P['gain']
near, dens, fc = P['fog']; fc = np.array(fc)
f = 1 - np.exp(-np.maximum(np.where(np.isinf(zb), near, zb) - near, 0) * dens)
glow = .72 + (np.exp(-moon / .26) * .9 if MOON[2] > .02 and name not in ('forge', 'archive') else np.full_like(u, .28))
rgb = rgb * (1 - f[..., None]) + fc * glow[..., None] * f[..., None] if np.ndim(glow) else rgb * (1 - f[..., None]) + fc * f[..., None]
sky = f'{D}/{stem}-sky.png' if os.path.exists(f'{D}/{stem}-sky.png') else f'{D}/{name}-sky.png'
if os.path.exists(sky):
    s = load(sky)[..., :3]; s = np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)
    s = s * .9 / np.maximum(1.12 - s, .18)  # roughly undo the film curve
    if name == 'tower' and var != 'clear':
        n = N.fbm(u * 5 + N.fbm(u * 3, v * 6, 4), v * 9, 8, .56); s = np.array([.05, .065, .09]) * (.45 + 1.5 * smooth(.35, .7, n))[..., None] * (3.4 if var == 'flash' else 1)
    low = smooth(.52, .66, v)[..., None] if 'mist' in P else 0  # below the horizon the sky is haze, not light
    s = s * (1 - low) + fc * 1.2 * glow[..., None] * low
    rgb = rgb * al[..., None] + s * (1 - al[..., None])
if 'mist' in P:
    t, b, k = P['mist']; wx = N.fbm(u * 4, v * 9, 4) - .5
    n = N.fbm(u * 4.5 + wx * 1.6, v * 12 + wx * 2, 8, .55)
    back = smooth(near * .7, near * 2.2, np.where(np.isinf(zb), 1e6, zb))
    m = smooth(t, (t + b) / 2, v + (n - .5) * .16) * smooth(b + .10, b, v + (n - .5) * .05) * (.4 + .6 * smooth(.34, .66, n)) * k * back
    rgb = rgb * (1 - m[..., None]) + fc * 1.5 * (.6 + .7 * n)[..., None] * (glow[..., None] if np.ndim(glow) else 1) * m[..., None]
if 'smoke' in P:
    x, w, k, col = P['smoke']; wx = N.fbm(u * 3 + 4, v * 3, 5) - .5
    n = N.fbm((u + wx * .22) * 5, (v + wx * .1) * 3.2 + 9, 8, .56); m = smooth(.46, .74, n) * np.exp(-((u - x - (1 - v) * .10) / w) ** 2) * smooth(.95, .35, v) * k
    rgb = rgb * (1 - m[..., None]) + np.array(col) * (.6 + 1.2 * n)[..., None] * m[..., None]
if 'rays' in P:  # radial blur of the bright, unblocked parts
    x, y, k, col = P['rays']; src = blur(np.clip(rgb.mean(-1), 0, 1.6) ** 1.3, 3)[::2, ::2]; h, w = src.shape; yy, xx = np.mgrid[0:h, 0:w]; acc = np.zeros_like(src)
    for i in range(70):
        s = 1 - i / 70 * .62; px, py = x * w + (xx - x * w) * s, y * h + (yy - y * h) * s
        acc += src[np.clip(py, 0, h - 1).astype(int), np.clip(px, 0, w - 1).astype(int)] * .968 ** i
    acc = blur(acc / 22, 2).repeat(2, 0).repeat(2, 1); ang = N.fbm(np.arctan2(v - y, u - x) * 7 + 9, u * 0 + 3, 5)
    rgb = rgb + np.array(col) * (np.clip(acc - .25, 0, 2) * (.35 + 1.3 * smooth(.4, .66, ang)) * k * .34)[..., None]
bright = np.clip(rgb - .8, 0, 4); rgb = rgb + blur(bright, 8) * .5 + blur(bright, 40) * .45
img = film(rgb + rng.normal(0, .0016, rgb.shape)); img *= (1 - .22 * smooth(.45, 1.0, np.hypot((u - .55) * 1.1, v - .5)))[..., None]
save(f'{D}/{stem}-out.png', img)
if not var:
    d = np.where(np.isinf(zb), 1e5, zb); q = 1 / d; lo, hi = np.percentile(q, 1), np.percentile(q, 98); q = np.clip((q - lo) / (hi - lo), 0, 1) ** .6
    p = blur(np.max([np.roll(np.roll(q, i, 0), j, 1) for i in (-3, 0, 3) for j in (-3, 0, 3)], 0), 4); save(f'{D}/{name}-d.png', np.repeat(p[..., None], 3, -1))
