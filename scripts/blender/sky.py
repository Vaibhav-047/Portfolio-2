"""Night sky: stars, a cratered moon and moonlit cloud. blender -b --factory-startup -P sky.py -- out.png"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from fx import *
import os
LIGHT = os.environ.get('LIGHT', 'night')
rng = np.random.default_rng(4)
u, v = grid()
x, y = u * W, v * H
mx, my, mr = MOON[0] * W, MOON[1] * H, MOON[2] * W * .93
r = np.hypot(x - mx, y - my)

# base gradient, darker towards the top and the left
sky = np.array([.0035, .0065, .016]) + smooth(0, .75, v)[..., None] * np.array([.013, .024, .05])
sky *= (.45 + .55 * smooth(-.1, .75, u))[..., None]
if LIGHT != 'night':
    k = smooth(0, .72, v)[..., None]
    top, mid, low = {'dawn': ((.10, .17, .33), (.62, .44, .42), (1.0, .74, .52)), 'dusk': ((.035, .035, .10), (.34, .085, .075), (1.25, .40, .10)), 'snow': ((.045, .065, .105), (.12, .155, .22), (.26, .31, .39))}[LIGHT]
    sky = (np.array(top) * (1 - k) + np.array(mid) * k) * (1 - k ** 2.2) + np.array(low) * k ** 2.2
    sky *= (.6 + .4 * smooth(-.1, .75, u))[..., None]
# stars: many faint, few bright, slight colour
n = 2600
sx, sy = rng.random(n) * W, rng.random(n) ** 1.2 * H * .62
mag = rng.random(n) ** 14 * .55 + .01
tint = np.array([1, 1, 1]) + rng.normal(0, .12, (n, 1)) * np.array([1, 0, -1])
stars = np.zeros((H, W, 3))
for i in range(n):
    s = .5 + mag[i] * .9
    a, b = int(sx[i]), int(sy[i])
    ys, xs = slice(max(0, b - 5), b + 6), slice(max(0, a - 5), a + 6)
    stars[ys, xs] += mag[i] * tint[i] * np.exp(-((x[ys, xs] - sx[i]) ** 2 + (y[ys, xs] - sy[i]) ** 2) / (2 * s * s))[..., None]

# moon: height from craters, albedo from maria and rays
px, py = (x - mx) / mr, (y - my) / mr
rr = np.clip(px ** 2 + py ** 2, 0, 1)
pz = np.sqrt(1 - rr)
N1, N2 = Noise(11), Noise(12)
lon, lat = np.arctan2(px, pz + 1e-3), np.arcsin(np.clip(py, -1, 1))
qx, qy = lon * 2.2 + 9, lat * 2.2 + 5
warp = N2.fbm(qx * 1.3, qy * 1.3, 4) - .5
maria = np.zeros_like(px)
for cx, cy, s, k in [(-.38, -.42, .36, 1), (.12, -.4, .26, .95), (.36, -.14, .25, .9), (.6, -.28, .16, .9), (-.58, -.02, .34, .85), (-.32, .34, .27, .75), (.52, .16, .17, .7), (-.1, -.72, .16, .4)]:
    maria = np.maximum(maria, k * smooth(1.25, .62, np.hypot(lon * .78 - cx, lat * .78 - cy) / s + warp * 1.5))
alb = .86 + .16 * (N1.fbm(qx * 5, qy * 5, 6, .62) - .5) * 1.6
alb = alb * (1 - .62 * maria * (.75 + .5 * N1.fbm(qx * 3, qy * 3, 5)))
hgt = np.zeros_like(px)
cr = np.random.default_rng(8)
for i in range(1500):
    cx, cy = cr.uniform(-1.4, 1.4), cr.uniform(-1.3, 1.3)
    s = .006 + .04 * cr.random() ** 7
    d = np.hypot(lon - cx, lat - cy) / s
    m = d < 2.2
    hgt[m] += s * np.where(d[m] < 1, d[m] ** 3 * .9 - .75, .25 * np.exp(-((d[m] - 1) / .35) ** 2))
for cx, cy, s in [(-.12, .86, .05), (-.36, -.08, .03), (-.66, -.14, .02), (.3, .62, .022)]:
    d, ang = np.hypot(lon - cx, lat - cy), np.arctan2(lat - cy, lon - cx)
    rays = N2.fbm(ang * 6 + 20, d * 1.2 + 3, 4, .6)
    alb += .42 * np.exp(-d / (s * 8)) * smooth(.42, .72, rays) + .2 * smooth(s * 1.6, s * .4, d)
gy, gx = np.gradient(hgt)
shade = 1 + np.clip((-gx * .7 - gy * .7) * mr * .22, -.14, .14)
limb = .72 + .28 * pz ** .55
moon = (alb * shade * limb)[..., None] * np.array([1.0, .985, .94])
disc = smooth(mr + .9, mr - .9, r) * (0 if os.environ.get('NOMOON') else 1)

# cloud: perspective-mapped fbm, lit through its thickness from the moon
cv = v
persp = 1 / (1.02 - cv * .9)
cxs, cys = (u - .6) * persp * 2.2 + 30, persp * 2.4 + 8
A, B = Noise(21), Noise(22)
wx, wy = A.fbm(cxs * 1.1, cys * 1.4, 4) - .5, B.fbm(cxs * 1.1 + 7, cys * 1.4, 4) - .5
def dens(dx=0., dy=0.):
    f = A.fbm(cxs * 1.5 + wx * 1.4 + dx, cys * 2.3 + wy * 1.2 + dy, 8, .54)
    return smooth(.5, .74, f)
D = dens()
dx, dy = (mx - x) / W, (my - y) / H
L = np.hypot(dx, dy) + 1e-4
od = 0
for k in range(1, 7):
    od = od + dens(dx / L * .05 * k, dy / L * .06 * k)
thin = np.exp(-od * .55)
glow = np.exp(-r / (mr * 1.15)) * 1.1 + np.exp(-r / (mr * 3.6)) * .34 + .03
HALO = {'night': (.46, .6, .85), 'dawn': (1.6, 1.15, .75), 'dusk': (2.2, .85, .25), 'snow': (.55, .65, .8)}[LIGHT]
CLOUD = {'night': (.42, .54, .74), 'dawn': (1.5, 1.0, .85), 'dusk': (1.5, .42, .18), 'snow': (.42, .5, .6)}[LIGHT]
AMB = {'night': 0, 'dawn': .34, 'dusk': .10, 'snow': .30}[LIGHT]
halo = np.exp(-np.maximum(0, r - mr) / (mr * .45)) * .34 + np.exp(-np.maximum(0, r - mr) / (mr * 2.0)) * .13 + np.exp(-r / (W * .33)) * .06
keep = smooth(0.05, .13, r / W) * .8 + .2 * smooth(my, my + mr, y)  # thinner cloud right over the disc
cover = D * (.3 + .7 * keep) * smooth(.8, .55, v)
cloud_c = np.array(CLOUD) * (AMB * (.5 + .5 * thin) + glow * (.22 + .95 * thin))[..., None]
edge = np.clip(D * (1 - D) * 4, 0, 1)
cloud_c += np.array({'night': (.75, .82, .95), 'dawn': (1.6, 1.25, .95), 'dusk': (2.2, .8, .3), 'snow': (.5, .56, .65)}[LIGHT]) * (edge * np.exp(-r / (mr * 1.7)) * .5)[..., None]
img = sky + {'night': 1, 'dawn': 0, 'dusk': .25, 'snow': 0}[LIGHT] * stars * smooth(.12, .5, r / W)[..., None] * (1 - D[..., None])
img += np.array(HALO) * halo[..., None]
img = img * (1 - disc[..., None]) + {'night': moon, 'dawn': moon * [1.7, 1.45, 1.15], 'dusk': moon * [3.0, 1.5, .55] if not os.environ.get('SUN') else np.ones_like(moon) * [5, 2.6, .9], 'snow': moon * .62 + .2}[LIGHT] * disc[..., None]
img = img * (1 - cover[..., None] * .86) + cloud_c * cover[..., None] * .86
img += blur(np.clip(img - .6, 0, None), 22) * .35
img += rng.normal(0, .0012, img.shape)
save(sys.argv[-1], film(img))
