// Paints every stand-in image: builds a layered SVG, rebuilds it from brush strokes, exports WebP.
// Run: npm run art [-- name ...]
import sharp from "sharp"
import { mkdirSync } from "node:fs"
import { RIVER, TRESTLE } from '../src/data/heroGeometry.ts'

const W = 1600, H = 900
const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') }
const n = (v) => Math.round(v * 10) / 10

// ---------- vector vocabulary ----------
let uid = 0
const grad = (stops, v = true) => { const id = 'g' + uid++; return { id, def: `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>` } }
const glow = (x, y, r, c, a = 0.9) => { const id = 'r' + uid++; return `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset=".35" stop-color="${c}" stop-opacity="${a * 0.4}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>` }
const rect = (x, y, w, h, f, o = 1) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f}" opacity="${o}"/>`
const poly = (p, f, o = 1) => `<polygon points="${p.map(([x, y]) => n(x) + ',' + n(y)).join(' ')}" fill="${f}" opacity="${o}"/>`
const line = (x1, y1, x2, y2, c, w = 3, o = 1) => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`
const path = (d, f, extra = '') => `<path d="${d}" fill="${f}" ${extra}/>`
const ell = (x, y, rx, ry, f, o = 1) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}" opacity="${o}"/>`
const gr = (stops, draw) => { const g = grad(stops); return g.def + draw(`url(#${g.id})`) }

const sky = (c) => gr([[0, c[0]], [0.3, c[1]], [0.52, c[2]], [0.7, c[3]]], (f) => rect(0, 0, W, H, f))

function ridgePts(y, amp, seed, x0 = 0, x1 = W, step = 14) {
  const r = rng(seed), ph = Array.from({ length: 6 }, () => r() * 6.28), out = []
  for (let x = x0; x <= x1 + step; x += step) {
    let v = 0
    for (let i = 0; i < 6; i++) v += Math.sin(x * 0.0024 * 1.9 ** i + ph[i]) / 1.7 ** i
    out.push([x, y + v * amp * 0.5])
  }
  return out
}
const ridge = (y, amp, seed, top, bot, bottom = H) => {
  const p = ridgePts(y, amp, seed)
  return gr([[0, top], [1, bot]], (f) => poly([...p, [W + 20, bottom], [-20, bottom]], f))
}
// Flat-topped butte: lit face, shadow face, strata.
function mesa(cx, w, top, base, lit, dark, seed) {
  const r = rng(seed), h = base - top, l = cx - w / 2, rr = cx + w / 2
  const edge = [[l - h * 0.5, base], [l - h * 0.22, top + h * 0.6], [l - 4, top + h * 0.52], [l + 4, top + h * 0.06], [l + w * 0.18, top - 4], [l + w * 0.5, top + r() * 8], [rr - w * 0.1, top - 3], [rr, top + h * 0.1], [rr + 6, top + h * 0.5], [rr + h * 0.24, top + h * 0.62], [rr + h * 0.55, base]]
  const split = l + w * (0.52 + r() * 0.12)
  let s = gr([[0, lit], [1, mix(lit, dark, 0.45)]], (f) => poly(edge, f))
  s += poly([[l - h * 0.5, base], [l - h * 0.22, top + h * 0.6], [l - 4, top + h * 0.52], [l + 4, top + h * 0.06], [l + w * 0.18, top - 4], [split, top + 4], [split - 12, top + h * 0.5], [split + 20, base]], dark, 0.62)
  for (let i = 0; i < 4; i++) { const y = top + h * (0.14 + i * 0.1); s += line(l + 6, y, rr - 2, y + r() * 6 - 3, dark, 3 + r() * 4, 0.28) }
  for (let i = 0; i < w / 18; i++) { const x = l + r() * w; s += line(x, top + 8 + r() * 10, x + r() * 6 - 3, top + h * (0.35 + r() * 0.2), dark, 2 + r() * 3, 0.3) }
  return s
}
function clouds(seed, c, count, y0, y1, o = 0.55) {
  const r = rng(seed); let s = ''
  for (let i = 0; i < count; i++) {
    const x = r() * W, y = y0 + r() * (y1 - y0), w = 120 + r() * 260, t = (y - y0) / (y1 - y0)
    for (let k = 0; k < 9; k++) s += ell(x + (r() - 0.5) * w * 1.6, y + (r() - 0.5) * 22 * (1.2 - t), w * (0.16 + r() * 0.28), (12 - 6 * t) * (0.6 + r()), k % 3 ? c : mix(c, '#ffffff', 0.35), o * (0.4 + r() * 0.6))
  }
  return s
}
function scrub(seed, count, y0, y1, c1, c2, x0 = 0, x1 = W) {
  const r = rng(seed); let s = ''
  for (let i = 0; i < count; i++) {
    const t = r() ** 0.7, y = y0 + t * (y1 - y0), x = x0 + r() * (x1 - x0), k = 4 + t * 24
    s += ell(x, y + k * 0.2, k * 1.7, k * 0.3, c2, 0.35) + ell(x, y, k * (0.8 + r() * 0.5), k * (0.4 + r() * 0.25), r() > 0.5 ? c1 : mix(c1, c2, 0.4), 0.8)
  }
  return s
}
function pine(x, y, h, c) { let s = line(x, y, x, y - h * 0.4, '#2a1d15', h * 0.05); for (let i = 0; i < 4; i++) { const w = h * (0.27 - i * 0.05), b = y - h * (0.12 + i * 0.2); s += poly([[x - w, b], [x, b - h * 0.36], [x + w, b]], i % 2 ? c : mix(c, '#1C1512', 0.2)) } return s }
function leafTree(x, y, h, c, dark, seed) {
  const r = rng(seed); let s = line(x, y, x + h * 0.03, y - h * 0.5, '#33241B', h * 0.06) + line(x, y - h * 0.35, x - h * 0.16, y - h * 0.6, '#33241B', h * 0.03) + line(x, y - h * 0.38, x + h * 0.18, y - h * 0.62, '#33241B', h * 0.03)
  for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = r() ** 0.5; const ex = x + Math.cos(a) * d * h * 0.34, ey = y - h * 0.68 + Math.sin(a) * d * h * 0.27; s += ell(ex, ey, h * 0.1, h * 0.075, ey > y - h * 0.62 ? dark : i % 3 ? c : mix(c, '#F1E4C8', 0.25), 0.9) }
  return s
}
// Gabled building with one lit and one shaded face.
function house(x, y, w, h, o = {}) {
  const { wall = '#8a6244', shade = '#4c3426', roof = '#5a3528', lit = '#F1B95C', windows = 2, door = true, side = 0.45 } = o
  const rh = h * 0.55, sw = w * side
  let s = poly([[x + w, y], [x + w + sw, y - h * 0.06], [x + w + sw, y - h], [x + w, y - h]], shade)
  s += poly([[x, y], [x, y - h], [x + w / 2, y - h - rh], [x + w, y - h], [x + w, y]], wall)
  s += poly([[x + w / 2, y - h - rh], [x + w / 2 + sw, y - h - rh], [x + w + sw + w * 0.06, y - h + h * 0.06], [x + w + w * 0.05, y - h + h * 0.06]], roof)
  s += `<polyline points="${x - w * 0.06},${y - h + h * 0.06} ${x + w / 2},${y - h - rh} ${x + w * 1.05},${y - h + h * 0.06}" fill="none" stroke="${mix(roof, '#1C1512', 0.35)}" stroke-width="${Math.max(2, w * 0.05)}"/>`
  for (let i = 1; i < 6; i++) s += line(x + 2, y - (h * i) / 6, x + w - 2, y - (h * i) / 6, shade, Math.max(1, h * 0.012), 0.45)
  if (door) s += rect(x + w * 0.42, y - h * 0.52, w * 0.18, h * 0.52, mix(shade, '#1C1512', 0.5))
  if (windows > 0) s += rect(x + w * 0.14, y - h * 0.66, w * 0.16, h * 0.28, lit)
  if (windows > 1) s += rect(x + w * 0.72, y - h * 0.66, w * 0.16, h * 0.28, lit)
  return s
}
function falseFront(x, y, w, h, wall, o = {}) {
  const { lit = '#F1B95C', dark = '#2a1d15', sign = true } = o
  let s = rect(x, y - h, w, h, wall) + rect(x - 5, y - h - 9, w + 10, 14, mix(wall, dark, 0.45))
  for (let i = 1; i < 9; i++) s += line(x, y - (h * i) / 9, x + w, y - (h * i) / 9, dark, 1.4, 0.22)
  if (sign) s += rect(x + w * 0.16, y - h * 0.86, w * 0.68, h * 0.12, mix(wall, '#F1E4C8', 0.5), 0.8)
  for (const k of [0.16, 0.42, 0.68]) s += rect(x + w * k, y - h * 0.66, w * 0.15, h * 0.17, lit)
  s += poly([[x - 12, y - h * 0.37], [x + w + 12, y - h * 0.37], [x + w + 22, y - h * 0.29], [x - 22, y - h * 0.29]], mix(wall, dark, 0.6))
  for (const k of [0, 0.33, 0.66, 1]) s += line(x - 6 + (w + 12) * k, y - h * 0.3, x - 6 + (w + 12) * k, y, dark, 5)
  s += rect(x + w * 0.4, y - h * 0.26, w * 0.2, h * 0.26, dark) + rect(x + w * 0.1, y - h * 0.22, w * 0.2, h * 0.13, lit, 0.85) + rect(x + w * 0.7, y - h * 0.22, w * 0.2, h * 0.13, lit, 0.85)
  return s + rect(x - 22, y - 3, w + 44, 9, mix(wall, dark, 0.7))
}
// Horse and rider, facing right, feet at (x,y).
const rider = (x, y, k, c = '#1C1512', flip = 1) => `<g transform="translate(${x} ${y}) scale(${k * flip} ${k})" fill="${c}" stroke="${c}" stroke-linecap="round" stroke-linejoin="round"><path d="M-24,-27 C-18,-34 10,-33 18,-31 C22,-40 27,-47 32,-49 L34,-53 L36,-48 L45,-41 L43,-36 L35,-38 C31,-31 28,-24 22,-19 C10,-15 -14,-15 -22,-19 C-27,-21 -27,-25 -24,-27 Z" stroke-width="1"/><g fill="none" stroke-width="4"><path d="M-20,-20 L-23,-10 L-20,0"/><path d="M-13,-18 L-13,-9 L-10,0"/><path d="M15,-19 L14,-9 L16,0"/><path d="M21,-20 L27,-12 L25,-4"/><path d="M-24,-26 C-32,-24 -31,-13 -30,-8" stroke-width="3.5"/></g><path d="M-8,-31 L-5,-51 C-4,-57 6,-57 7,-51 L8,-32 Z"/><path d="M2,-32 L9,-22 L8,-13" fill="none" stroke-width="5"/><path d="M5,-49 L15,-38 L22,-37" fill="none" stroke-width="4"/><circle cx="1" cy="-61" r="5"/><path d="M-12,-63 Q1,-67 14,-63 L12,-61 Q1,-63 -10,-61 Z"/><path d="M-5,-65 L-4,-72 Q1,-74 6,-72 L7,-65 Z"/></g>`
function trestle(x1, x2, deck, ground, c, w = 1) {
  let s = rect(x1, deck, x2 - x1, 6 * w, c)
  const gap = w > 1 ? 78 : 34
  for (let x = x1 + 14; x < x2; x += gap) {
    const b = ground(x)
    if (b < deck + 12) continue
    s += line(x, deck, x - 8, b, c, 3 * w) + line(x + 8, deck, x + 16, b, c, 3 * w)
    for (let y = deck + 24; y < b; y += 26 * w * w) s += line(x - 8, y, x + 16, y, c, 2 * w)
    if (x + gap < x2) s += line(x, deck + 6, x + gap, Math.min(b, deck + 36), c, 1.6 * w)
  }
  return s
}
const fence = (x0, x1, y, h, c, slope = 0) => { let s = ''; for (let x = x0; x <= x1; x += h * 1.4) s += line(x, y + (x - x0) * slope, x, y - h + (x - x0) * slope, c, h * 0.12); for (const k of [0.8, 0.45]) s += line(x0 - 10, y - h * k, x1 + 10, y - h * k + (x1 - x0) * slope, c, h * 0.08); return s }
const starField = (seed, count, maxY) => { const r = rng(seed); let s = ''; for (let i = 0; i < count; i++) s += ell(r() * W, r() * maxY, 0.8 + r() * 1.2, 0.8 + r() * 1.2, '#F1E4C8', 0.3 + r() * 0.6); return s }
const sun = (x, y, r, c, g) => glow(x, y, r * 7, g, 0.75) + ell(x, y, r, r, c)

// ---------- scenes: { base (gets painted), detail (fine brush on top) } ----------
const HERO = {
  dawn: { sky: ['#5f7d95', '#93a5aa', '#dfb79a', '#f3d6ae'], far: '#93808a', mesaL: '#c58a76', mesaD: '#73606d', mid: '#8d7468', plain: ['#b08d6c', '#7a7a58'], near: ['#4a4636', '#1f1b16'], left: ['#4f4a4c', '#221c1a'], river: ['#f0d3b2', '#7f9ba6'], cloud: '#f0c8ad', dark: '#2d2422', sun: [1180, 372, 30, '#fff0d2', '#f7c58f'], lit: '#f3c272', wall: '#8b6a52' },
  golden: { sky: ['#4f7180', '#8f9f92', '#e2ac5f', '#f2c676'], far: '#a97858', mesaL: '#d08045', mesaD: '#7a4632', mid: '#a2653c', plain: ['#c78c48', '#80743f'], near: ['#54401f', '#22170f'], left: ['#5a3c28', '#211611'], river: ['#f6d894', '#6f93a0'], cloud: '#f3cf94', dark: '#2a1b14', sun: [1180, 300, 36, '#fff2c8', '#f5b552'], lit: '#f6c66c', wall: '#99643e' },
  night: { sky: ['#0d1420', '#16233a', '#2a3f58', '#47607a'], far: '#293a50', mesaL: '#3c4d64', mesaD: '#1a2536', mid: '#24303f', plain: ['#303f47', '#1f2a2b'], near: ['#161c1e', '#0b0e10'], left: ['#182230', '#0a0e13'], river: ['#8fa9bd', '#31506b'], cloud: '#3c5068', dark: '#0b1016', sun: [1200, 170, 26, '#f1ead2', '#a9c0d4'], lit: '#f6b54e', wall: '#2c3138' },
}
function hero(k) {
  const p = HERO[k]
  let b = sky(p.sky)
  if (k === 'night') b += starField(4, 260, 400)
  b += sun(...p.sun) + clouds(7, p.cloud, 11, 90, 330, k === 'night' ? 0.28 : 0.5)
  b += ridge(392, 22, 11, p.far, mix(p.far, p.plain[0], 0.4))
  b += mesa(760, 150, 318, 420, mix(p.mesaL, p.far, 0.45), mix(p.mesaD, p.far, 0.4), 2) + mesa(1010, 90, 340, 420, mix(p.mesaL, p.far, 0.5), mix(p.mesaD, p.far, 0.4), 3) + mesa(1260, 120, 330, 420, mix(p.mesaL, p.far, 0.4), mix(p.mesaD, p.far, 0.4), 5)
  b += gr([[0, p.plain[0]], [0.5, mix(p.plain[0], p.plain[1], 0.6)], [1, p.plain[1]]], (f) => poly([[-10, 440], [500, 448], [1000, 470], [W + 10, 452], [W + 10, H], [-10, H]], f))
  b += ridge(452, 8, 31, p.mid, p.plain[0], 500)
  b += scrub(21, 150, 490, 640, mix(p.plain[1], p.near[0], 0.35), p.near[0], 500, W)
  // canyon walls framing the valley
  b += mesa(690, 330, 372, 560, p.mesaL, p.mesaD, 13)
  b += mesa(1590, 330, 372, 580, p.mesaL, p.mesaD, 17)
  b += gr([[0, p.river[0]], [0.45, mix(p.river[0], p.river[1], 0.5)], [1, p.river[1]]], (f) => path(RIVER, f, `stroke="${mix(p.plain[1], p.near[0], 0.5)}" stroke-width="10" stroke-opacity=".5"`))
  b += gr([[0, p.mid], [1, mix(p.near[0], p.mid, 0.4)]], (f) => poly([[1290, 628], [1360, 604], [1500, 596], [W + 10, 590], [W + 10, 720], [1180, 690]], f))
  // left wall in shadow: the calm third that carries the text
  b += gr([[0, p.left[0]], [1, p.left[1]]], (f) => poly([[-10, 300], [70, 292], [170, 304], [226, 330], [240, 430], [330, 452], [352, 540], [470, 580], [560, 660], [700, 740], [780, 910], [-10, 910]], f))
  for (let i = 0; i < 7; i++) b += line(0, 340 + i * 60, 180 + i * 62, 360 + i * 66, mix(p.left[0], p.mesaL, 0.35), 6, 0.35)
  b += scrub(41, 60, 620, 900, mix(p.near[0], p.plain[1], 0.3), p.near[1], 250, 760)
  b += gr([[0, p.near[0]], [0.6, p.near[1]]], (f) => poly([[1190, 910], [1250, 830], [1340, 766], [1400, 742], [1470, 738], [1530, 722], [W + 10, 700], [W + 10, 910]], f))
  b += scrub(51, 40, 770, 900, mix(p.near[0], p.plain[1], 0.25), p.near[1], 1260, W)
  let d = trestle(TRESTLE.x1, TRESTLE.x2, TRESTLE.deck, (x) => { const t = (x - 1185) / 255; return 486 - 60 * t * t }, mix(p.dark, p.mid, 0.2))
  const hs = { wall: p.wall, shade: mix(p.wall, p.dark, 0.55), roof: mix(p.wall, p.dark, 0.7), lit: p.lit }
  d += house(1300, 616, 36, 26, hs) + house(1352, 608, 28, 34, hs) + house(1404, 604, 44, 28, hs) + house(1474, 600, 30, 24, hs) + house(1440, 622, 34, 26, hs) + house(1370, 630, 34, 24, hs) + house(1520, 610, 38, 28, hs)
  d += poly([[1486, 576], [1492, 540], [1498, 576]], p.dark) + rect(1488, 560, 9, 30, mix(p.wall, p.dark, 0.5)) + rect(1336, 566, 8, 26, p.dark) + rect(1420, 556, 8, 26, p.dark)
  d += rider(1416, 744, 0.95, mix(p.dark, '#000000', 0.25))
  return { base: b, detail: d }
}

const GOLD = ['#567681', '#9aa48d', '#e6b468', '#f4d092'], DUSK = ['#2f3f54', '#6b6f84', '#c57f5c', '#eeb06a'], COOL = ['#4c6a80', '#86a0ab', '#c9cdb9', '#e9dcb8'], SAGE = ['#6f8d93', '#a6b7a2', '#dcd3a2', '#efe0b4'], STORM = ['#394754', '#66767d', '#a99d86', '#d6b98a']
const ground = (y, a, b) => gr([[0, a], [1, b]], (f) => rect(0, y, W, H - y, f))
const S = {
  ranch() {
    let b = sky(GOLD) + sun(340, 300, 34, '#fff3cf', '#f3b95c') + clouds(3, '#f4d9a6', 9, 70, 280)
    b += ridge(380, 60, 8, '#8b8a7c', '#a9936c') + ridge(440, 36, 19, '#7d7a52', '#a0884d') + ground(500, '#c19a4e', '#5f5a2e') + ridge(520, 14, 23, '#b08f47', '#675f30')
    b += path('M640,900 C700,760 980,700 1010,640 L1050,640 C1060,710 900,780 900,900 Z', '#d9b678')
    b += leafTree(1390, 650, 420, '#b99a3c', '#6b6229', 5) + scrub(6, 120, 560, 890, '#8f8a42', '#4d4a22')
    b += ell(1040, 646, 260, 22, '#4b3d20', 0.5) + house(860, 640, 210, 130, { wall: '#9a6a43', shade: '#553523', roof: '#6b3d2b', side: 0.9 }) + rect(1200, 440, 34, 110, '#6f5a4c')
    b += poly([[846, 572], [1076, 572], [1098, 598], [824, 598]], '#4a2c20')
    return { base: b, detail: [836, 900, 990, 1086].map((x) => line(x, 598, x, 646, '#3a241a', 7)).join('') + fence(60, 760, 720, 60, '#4a3323', 0.02) + fence(1120, 1600, 742, 60, '#4a3323', 0.02) }
  },
  forge() {
    let b = rect(0, 0, W, H, '#2a1a13')
    const r = rng(9)
    for (let x = 0; x < W; x += 84) b += rect(x, 0, 80, 640, mix('#4a2f20', '#2d1c14', r()), 1)
    b += gr([[0, '#5a3b27'], [1, '#21150f']], (f) => rect(0, 640, W, 260, f)) + rect(0, 70, W, 44, '#22150f') + rect(0, 250, W, 18, '#2b1a11')
    for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) b += rect(960 + x * 62 + (y % 2) * -30, 180 + y * 62, 56, 56, mix('#7a4f3a', '#4b2e22', r()))
    b += path('M1070,676 L1070,470 C1070,350 1390,350 1390,470 L1390,676 Z', '#1a0e0a') + path('M1100,676 L1100,490 C1110,390 1350,390 1360,490 L1360,676 Z', '#b5481f')
    b += glow(1230, 610, 640, '#f08a32', 0.75)
    for (let i = 0; i < 40; i++) b += ell(1110 + r() * 240, 660 - r() * 40, 18, 10, r() > 0.5 ? '#ffd27a' : '#e8732a')
    b += path('M1150,650 C1150,540 1200,560 1210,470 C1250,540 1270,520 1280,580 C1300,560 1310,620 1310,650 Z', '#ffb84d') + path('M1190,650 C1190,600 1220,600 1225,540 C1255,590 1270,600 1270,650 Z', '#ffe9ac')
    b += glow(300, 250, 260, '#f2a94c', 0.5) + rect(640, 690, 150, 150, '#4b3122') + path('M560,600 L840,600 L860,628 L790,650 L770,690 L660,690 L640,650 C590,648 540,630 520,606 Z', '#56504d') + rect(560, 600, 280, 9, '#d99058')
    let d = ''
    const hang = (x, l, f) => line(x, 258, x, 258 + l, '#150d09', 8) + f(x, 258 + l)
    d += hang(180, 160, (x, y) => rect(x - 36, y, 72, 34, '#1b1512')) + hang(270, 190, (x, y) => path(`M${x - 10},${y} l-22,70 l10,4 l22,-60 l22,60 l10,-4 l-22,-70 Z`, '#1b1512')) + hang(370, 140, (x, y) => path(`M${x - 34},${y} a34,38 0 1 0 68,0 l-14,0 a20,24 0 1 1 -40,0 Z`, '#1b1512')) + hang(470, 200, (x, y) => rect(x - 22, y, 44, 48, '#1b1512')) + hang(580, 130, (x, y) => poly([[x - 12, y], [x + 12, y], [x + 34, y + 60], [x - 34, y + 60]], '#1b1512'))
    d += hang(300 + 380, 110, (x, y) => ell(x, y + 24, 22, 28, '#1b1512') + ell(x, y + 26, 12, 16, '#f6c163'))
    return { base: b, detail: d }
  },
  depot() {
    let b = sky(COOL) + sun(1060, 372, 26, '#fff4d8', '#f0cf98') + clouds(13, '#e7e2cd', 12, 60, 300)
    b += ridge(390, 40, 28, '#7f8f96', '#9c9a84') + mesa(1330, 170, 330, 450, '#b08a70', '#6d6468', 4) + ground(450, '#b3a479', '#665f45') + ridge(462, 10, 5, '#9d9468', '#837b55')
    b += poly([[1020, 452], [1050, 452], [1500, 900], [620, 900]], '#7d7058')
    for (let i = 0; i < 22; i++) { const t = (i / 22) ** 2.2, y = 456 + t * 450; b += line(1022 - t * 300, y, 1048 + t * 360, y, '#3d2c20', 2 + t * 26) }
    b += line(1030, 452, 760, 900, '#d5d2c4', 8) + line(1042, 452, 1290, 900, '#d5d2c4', 8)
    b += poly([[0, 660], [520, 560], [760, 560], [560, 900], [0, 900]], '#7a5a40') + house(90, 640, 340, 190, { wall: '#a9794f', shade: '#5d3f2c', roof: '#4f5b62', side: 0.5 }) + poly([[40, 470], [640, 452], [700, 490], [20, 520]], '#3f4950')
    b += scrub(16, 70, 520, 890, '#8c8a56', '#544f33', 1240, W)
    let d = [70, 240, 420, 580, 660].map((x, i) => line(x, 506 - i * 4, x, 668 - i * 24, '#2d1f17', 10)).join('')
    d += line(1360, 620, 1380, 430, '#2d1f17', 9) + line(1490, 620, 1470, 430, '#2d1f17', 9) + line(1364, 580, 1486, 500, '#2d1f17', 5) + line(1486, 580, 1364, 500, '#2d1f17', 5) + rect(1350, 320, 150, 116, '#5a4030') + poly([[1338, 322], [1425, 268], [1512, 322]], '#33312f') + [345, 375, 405].map((y) => line(1350, y, 1500, y, '#2d1f17', 4)).join('')
    d += ell(1036, 412, 24, 25, '#26211f') + ell(1036, 412, 11, 11, '#f7d48a') + rect(1024, 366, 22, 34, '#26211f') + rect(1012, 434, 48, 20, '#26211f') + [0, 1, 2, 3, 4].map((i) => ell(1050 + i * 26, 350 - i * 22, 18 + i * 8, 13 + i * 5, '#efe7d2', 0.6 - i * 0.08)).join('')
    return { base: b, detail: d }
  },
  town() {
    let b = sky(['#5d6f74', '#b19673', '#e79d58', '#f6c880']) + sun(800, 392, 40, '#fff1c4', '#f4a548') + clouds(18, '#f2c890', 10, 60, 300)
    b += mesa(800, 260, 350, 470, '#b06a44', '#6f3f33', 6) + ridge(440, 20, 3, '#8d5c44', '#a87348') + ground(470, '#cf9a5c', '#7d5433')
    b += poly([[740, 480], [860, 480], [1250, 900], [350, 900]], '#dbaa6b')
    let d = ''
    const L = [[660, 520, 70, 110, '#7d5640'], [560, 560, 110, 170, '#8f5a3c'], [400, 620, 160, 250, '#6f7a68'], [180, 700, 230, 350, '#9a5c40'], [-120, 800, 320, 500, '#6b4a38']]
    for (const [x, y, w, h, c] of L) b += falseFront(x, y, w, h, c)
    const R = [[880, 520, 70, 105, '#8a6a4c'], [950, 560, 110, 180, '#6c7f86'], [1060, 620, 160, 240, '#a06843'], [1210, 700, 230, 360, '#7b5b43'], [1420, 800, 320, 490, '#8a5540']]
    for (const [x, y, w, h, c] of R) b += falseFront(x, y, w, h, c)
    b += poly([[860, 480], [1100, 640], [1400, 900], [1000, 900]], '#7a4a2c', 0.4)
    d += rider(800, 566, 0.9, '#2b1810') + line(700, 720, 716, 720, '#5c3a24', 4) + line(850, 800, 880, 806, '#5c3a24', 5)
    return { base: b, detail: d }
  },
  school() {
    let b = sky(SAGE) + sun(1240, 240, 34, '#fffbe0', '#f0e2a2') + clouds(23, '#f5efd5', 12, 60, 320)
    b += ridge(420, 50, 17, '#8da39a', '#9fae85') + ridge(490, 40, 29, '#768f6c', '#8fa166') + ground(560, '#9cab66', '#4c5f38') + path('M-10,640 C400,520 900,500 1610,620 L1610,910 L-10,910 Z', '#8ea25e')
    b += path('M700,900 C760,780 920,720 900,640 L950,640 C990,730 900,800 1000,900 Z', '#d8c38c') + scrub(26, 160, 600, 890, '#6f8a4b', '#46592f')
    b += leafTree(470, 660, 400, '#c58a3c', '#8a5a2b', 8) + leafTree(1340, 680, 330, '#a5a544', '#5f7136', 9) + pine(1500, 640, 220, '#4a654e') + pine(1560, 650, 180, '#3f5a46') + pine(140, 640, 240, '#4a654e')
    b += ell(960, 646, 260, 18, '#3f4f2c', 0.6) + house(780, 640, 200, 150, { wall: '#efe6cf', shade: '#a59c85', roof: '#7c4a3a', lit: '#5f7a80', side: 1 }) + rect(846, 350, 62, 100, '#efe6cf') + poly([[836, 352], [877, 280], [918, 352]], '#7c4a3a')
    return { base: b, detail: rect(860, 372, 34, 46, '#44352a') + path('M864,410 q13,-38 26,0 Z', '#D9973B') + fence(60, 700, 750, 48, '#e6dcc0', 0.01) + fence(1060, 1600, 760, 48, '#e6dcc0', 0.01) }
  },
  telegraph() {
    let b = sky(DUSK) + sun(420, 452, 34, '#ffe9b8', '#f0965a') + clouds(33, '#d99a7a', 14, 80, 380)
    b += ridge(460, 44, 39, '#6f6b7c', '#8f6f68') + ridge(520, 36, 49, '#54536a', '#6b5557') + path('M-10,760 C300,720 700,640 1150,500 C1300,460 1450,470 1610,520 L1610,910 L-10,910 Z', '#4b3f40') + path('M-10,820 C400,760 900,730 1610,640 L1610,910 L-10,910 Z', '#2b2221') + scrub(36, 110, 700, 890, '#5a4a42', '#241b19')
    const P = [[90, 790, 420], [390, 742, 300], [620, 686, 220], [800, 632, 165], [940, 582, 125], [1050, 542, 95], [1136, 512, 72]]
    let d = '', tops = []
    for (const [x, y, h] of P) { const w = h * 0.16; d += line(x, y, x + h * 0.015, y - h, '#1b1413', h * 0.035) + line(x - w, y - h * 0.9, x + w, y - h * 0.88, '#1b1413', h * 0.022) + line(x - w * 0.8, y - h * 0.78, x + w * 0.8, y - h * 0.76, '#1b1413', h * 0.02); tops.push([x, y - h * 0.9, w]) }
    for (let i = 0; i < tops.length - 1; i++) for (const s of [-1, 1]) { const [a, c, w] = tops[i], [e, f, v] = tops[i + 1]; d += `<path d="M${a + w * s},${c} Q${(a + e) / 2},${(c + f) / 2 + (e - a) * 0.12} ${e + v * s},${f}" fill="none" stroke="#1b1413" stroke-width="2"/>` }
    d += house(1230, 500, 90, 62, { wall: '#5b4337', shade: '#2d211e', roof: '#33262a', lit: '#f7bd62' })
    return { base: b, detail: d }
  },
  farewell() {
    let b = sky(['#26344a', '#5d5f78', '#c9724c', '#f5b25e']) + sun(820, 520, 62, '#fff0bd', '#f79a45') + clouds(63, '#d88a66', 16, 100, 430)
    b += ridge(520, 26, 61, '#8a5a56', '#7f4c40') + mesa(420, 180, 410, 560, '#6f464a', '#4a3440', 8) + mesa(1230, 240, 396, 560, '#744746', '#4a3440', 9) + ground(552, '#a8623c', '#1f1613') + ridge(562, 10, 4, '#7d4a36', '#33211a')
    b += path('M806,556 C790,620 900,650 820,720 C740,790 640,820 620,910 L1040,910 C1000,820 960,770 960,710 C950,650 850,620 826,556 Z', '#d08a50', 'opacity=".8"') + scrub(66, 150, 580, 900, '#4a2f22', '#1c1310')
    return { base: b, detail: rider(862, 690, 1.5, '#17100d', -1) + poly([[820, 692], [905, 692], [960, 800], [830, 800]], '#1c1310', 0.4) }
  },
  bridge() {
    let b = sky(COOL) + clouds(73, '#e6e0cc', 10, 60, 280) + ridge(360, 60, 71, '#8b98a0', '#9a968a') + gr([[0, '#8d7f74'], [1, '#3f4a50']], (f) => rect(0, 420, W, 480, f))
    b += gr([[0, '#a9cbd0'], [1, '#3e6573']], (f) => poly([[700, 640], [900, 640], [1100, 910], [480, 910]], f))
    b += gr([[0, '#b5714a'], [1, '#4b2f25']], (f) => poly([[-10, 380], [430, 390], [470, 470], [560, 640], [600, 910], [-10, 910]], f)) + gr([[0, '#a9683f'], [1, '#402820']], (f) => poly([[W + 10, 370], [1170, 388], [1120, 480], [1040, 640], [1000, 910], [W + 10, 910]], f))
    for (let i = 0; i < 6; i++) b += line(0, 470 + i * 70, 440 + i * 26, 480 + i * 72, '#5b3728', 9, 0.4) + line(1600, 460 + i * 70, 1150 - i * 26, 480 + i * 72, '#5b3728', 9, 0.4)
    return { base: b + scrub(76, 50, 400, 470, '#7d8259', '#47492f', 0, 400), detail: trestle(400, 1210, 384, (x) => 860 - ((x - 805) / 405) ** 2 * 440, '#2b1d16', 1.6) }
  },
  windmill() {
    let b = sky(GOLD) + sun(1220, 420, 40, '#fff3c8', '#f2ad52') + clouds(83, '#f3d49c', 9, 60, 320) + ridge(440, 26, 81, '#9a8460', '#b6924f') + ground(490, '#cda14f', '#6b5227')
    const r = rng(8)
    for (let i = 0; i < 240; i++) { const y = 500 + r() ** 1.4 * 400, x = r() * W; b += line(x, y, x + r() * 30 - 8, y - (y - 480) * 0.18, r() > 0.5 ? '#e2bb69' : '#8d6c30', 2 + (y - 500) / 120, 0.6) }
    let d = line(980, 700, 1040, 300, '#33221a', 9) + line(1110, 700, 1050, 300, '#33221a', 9) + [380, 460, 540, 620].map((y) => { const t = (y - 300) / 400; return line(1040 - 60 * t, y, 1050 + 60 * t, y, '#33221a', 6) + line(1040 - 60 * t, y, 1050 + 60 * t + 12, y + 80 > 700 ? 700 : y + 80, '#33221a', 4) }).join('')
    for (let a = 0; a < 18; a++) { const t = (a / 18) * 6.283; d += poly([[1045 + Math.cos(t) * 22, 290 + Math.sin(t) * 22], [1045 + Math.cos(t - 0.1) * 112, 290 + Math.sin(t - 0.1) * 112], [1045 + Math.cos(t + 0.12) * 112, 290 + Math.sin(t + 0.12) * 112]], '#4d3424') }
    return { base: b + house(560, 660, 150, 120, { wall: '#8e4f38', shade: '#4d2b22', roof: '#3c3735', side: 1 }), detail: d + poly([[1060, 284], [1200, 262], [1200, 318], [1060, 296]], '#8e4f38') + ell(1045, 290, 14, 14, '#2a1a13') }
  },
  mine() {
    let b = sky(['#0f1826', '#1d2e45', '#35506a', '#6c8ca3']) + starField(94, 200, 420) + sun(360, 150, 24, '#f3ecd6', '#9fb6ca') + ridge(380, 90, 91, '#2b3d52', '#263241') + ridge(470, 70, 92, '#26313d', '#1c232b') + path('M560,910 C640,620 720,330 1000,260 C1280,210 1500,330 1610,360 L1610,910 Z', '#3a342f') + ground(700, '#2d2a27', '#151312')
    const r = rng(9); for (let i = 0; i < 70; i++) b += ell(700 + r() * 900, 360 + r() * 360, 20 + r() * 50, 10 + r() * 20, mix('#4a433b', '#241f1c', r()), 0.5)
    b += glow(1080, 640, 420, '#f0a245', 0.8) + path('M960,760 L980,540 L1180,540 L1200,760 Z', '#120c09') + glow(1080, 680, 150, '#ffcb70', 0.9)
    let d = line(960, 770, 978, 530, '#5b3c27', 26) + line(1200, 770, 1182, 530, '#5b3c27', 26) + line(950, 530, 1210, 530, '#6b472e', 30) + line(1050, 770, 820, 900, '#8d8578', 7) + line(1110, 770, 1080, 900, '#8d8578', 7)
    for (let i = 0; i < 6; i++) d += line(1030 - i * 36, 780 + i * 22, 1118 - i * 4, 780 + i * 22, '#3a281d', 8)
    return { base: b, detail: d + ell(1216, 590, 12, 16, '#ffe0a0') + rect(1204, 570, 24, 6, '#2b1d16') + line(1216, 540, 1216, 570, '#2b1d16', 3) }
  },
  ferry() {
    let b = sky(STORM) + clouds(103, '#8d939a', 16, 40, 320, 0.6) + glow(900, 420, 520, '#f1cf98', 0.6) + ridge(410, 50, 101, '#6b7478', '#7b7a6c') + ridge(440, 20, 102, '#5a6459', '#6b6b54') + gr([[0, '#d9c39a'], [0.4, '#8fa2a2'], [1, '#3b525c']], (f) => rect(0, 480, W, 420, f))
    const r = rng(10); for (let i = 0; i < 160; i++) { const t = r(), y = 490 + t * 400, x = r() * W; b += line(x, y, x + 20 + t * 120, y, r() > 0.5 ? '#e7d6b0' : '#4a636b', 2 + t * 5, 0.4) }
    for (let i = 0; i < 9; i++) b += pine(40 + i * 46 + r() * 20, 500 + r() * 20, 150 + r() * 80, '#3d5148')
    b += path('M-10,560 C200,540 360,560 470,600 C360,620 200,640 -10,700 Z', '#5b5a40')
    return { base: b, detail: line(0, 470, 1600, 430, '#241a15', 4) + poly([[780, 650], [1180, 650], [1150, 692], [810, 692]], '#4f3526') + line(780, 650, 1180, 650, '#8a6344', 10) + [800, 900, 1000, 1160].map((x) => line(x, 650, x, 604, '#33231a', 7)).join('') + line(800, 606, 1160, 606, '#33231a', 5) + line(850, 606, 860, 450, '#33231a', 4) + rider(980, 648, 1.15, '#1d1512') }
  },
  map() {
    const r = rng(55)
    let b = gr([[0, '#e9d7ae'], [0.6, '#dcc392'], [1, '#c9a972']], (f) => rect(0, 0, W, H, f)) + glow(800, 420, 800, '#f3e6c4', 0.8)
    for (let i = 0; i < 26; i++) b += ell(r() * W, r() * H, 40 + r() * 160, 20 + r() * 80, r() > 0.5 ? '#b9945c' : '#ead9b2', 0.16)
    b += path('M0,0 H760 C720,170 520,180 420,120 C280,60 120,160 0,140 Z', '#a9b08a', 'opacity=".55"') + path('M1050,0 H1600 V330 C1400,380 1180,260 1050,0 Z', '#8fa0a0', 'opacity=".5"') + path('M900,900 C980,720 1200,620 1600,640 V900 Z', '#9faf86', 'opacity=".6"') + path('M0,900 V700 C200,640 420,700 560,900 Z', '#c98e5c', 'opacity=".45"') + path('M1000,400 C1100,250 1380,320 1400,430 C1300,520 1080,500 1000,400 Z', '#cf9560', 'opacity=".5"')
    let d = ''
    const riv = 'M742,-10 C700,110 820,190 790,290 C750,400 560,400 520,500 C470,620 640,700 600,910'
    b += `<path d="${riv}" fill="none" stroke="#6C8CA3" stroke-width="30" opacity=".8"/><path d="${riv}" fill="none" stroke="#a9c0c8" stroke-width="9" opacity=".7"/>`
    const peak = (x, y, h) => poly([[x - h * 0.7, y], [x, y - h], [x + h * 0.75, y]], '#b98e62') + poly([[x, y - h], [x + h * 0.75, y], [x + h * 0.1, y]], '#6d4c38') + [0, 1, 2, 3].map((i) => line(x + h * (0.1 + i * 0.12), y - h * (0.8 - i * 0.2), x + h * (0.2 + i * 0.14), y - 4, '#3b281d', 2, 0.6)).join('') + poly([[x - h * 0.16, y - h * 0.77], [x, y - h], [x + h * 0.16, y - h * 0.77], [x + h * 0.03, y - h * 0.7]], '#f3e8cd')
    for (const [x, y, h] of [[120, 250, 90], [220, 220, 120], [330, 260, 80], [90, 360, 60], [980, 180, 70], [1080, 140, 100], [1250, 250, 60], [1520, 260, 110], [1440, 320, 70], [880, 130, 80]]) d += peak(x, y, h)
    const tr = (x, y, k) => line(x, y, x, y - k * 0.5, '#4a3524', 2) + ell(x, y - k * 0.8, k * 0.36, k * 0.46, '#6f8560') + ell(x + k * 0.08, y - k * 0.75, k * 0.22, k * 0.36, '#516648')
    for (let i = 0; i < 60; i++) { const x = 980 + r() * 580, y = 770 + r() * 110; d += tr(x, y, 26 + r() * 12) }
    for (let i = 0; i < 24; i++) d += tr(430 + r() * 250, 40 + r() * 90, 24 + r() * 10)
    for (let i = 0; i < 24; i++) { const x = 60 + r() * 360, y = 760 + r() * 110; d += path(`M${x},${y} q8,-22 16,0 M${x + 14},${y} q8,-16 14,0`, 'none', 'stroke="#7a5638" stroke-width="2.4"') }
    const rail = 'M-10,640 C200,620 420,560 560,540 C760,540 840,560 900,570 C1140,600 1320,500 1610,470'
    d += `<path d="${rail}" fill="none" stroke="#33241B" stroke-width="4"/><path d="${rail}" fill="none" stroke="#33241B" stroke-width="16" stroke-dasharray="3 14"/>`
    // little landmarks, at 4/3 of the app's 1200×675 map units
    const at = (x, y) => [(x * 4) / 3, (y * 4) / 3], small = { wall: '#b5764c', shade: '#5c3b29', roof: '#6b3d2b', lit: '#f3d08a' }
    const [hx, hy] = at(235, 455), [fx, fy] = at(430, 235), [dx, dy] = at(640, 420), [bx, by] = at(860, 250), [sx, sy] = at(905, 520), [tx, ty] = at(1060, 130)
    d += house(hx - 30, hy + 20, 46, 32, small) + house(fx - 28, fy + 20, 50, 34, { ...small, wall: '#7d5a4a' }) + rect(fx + 14, fy - 46, 10, 34, '#4a3026') + house(dx - 44, dy - 2, 60, 30, { ...small, wall: '#8d8f86', roof: '#4f5b62' }) + [-60, -18, 26].map((o, i) => falseFront(bx + o, by + 20, 36, 46 + i * 8, ['#b5764c', '#8d8f86', '#a0603f'][i], { sign: false })).join('') + house(sx - 26, sy + 16, 44, 32, { ...small, wall: '#f0e6cd', roof: '#7c4a3a' }) + rect(sx - 10, sy - 60, 12, 32, '#f0e6cd') + line(tx, ty + 24, tx, ty - 50, '#33241B', 5) + line(tx - 24, ty - 38, tx + 24, ty - 38, '#33241B', 4) + line(tx - 18, ty - 24, tx + 18, ty - 24, '#33241B', 4)
    // compass rose and border
    const [cx, cy] = [1480, 560]
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, l = i % 2 ? 34 : 64; d += poly([[cx + Math.cos(a) * l, cy + Math.sin(a) * l], [cx + Math.cos(a + 0.5) * 12, cy + Math.sin(a + 0.5) * 12], [cx, cy], [cx + Math.cos(a - 0.5) * 12, cy + Math.sin(a - 0.5) * 12]], i % 2 ? '#B5583A' : '#33241B') }
    d += `<circle cx="${cx}" cy="${cy}" r="46" fill="none" stroke="#33241B" stroke-width="2"/><rect x="18" y="18" width="1564" height="864" fill="none" stroke="#33241B" stroke-width="5"/><rect x="30" y="30" width="1540" height="840" fill="none" stroke="#33241B" stroke-width="1.5"/>`
    for (let i = 1; i < 16; i++) d += line(i * 100, 18, i * 100, 30, '#33241B', 2) + line(i * 100, 870, i * 100, 882, '#33241B', 2)
    return { base: b, detail: d }
  },
}

// ---------- the brush ----------
async function paint({ base, detail }, seed) {
  const svg = (s) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`)
  const src = await sharp(svg(base)).removeAlpha().png().toBuffer()
  const r = rng(seed)
  let canvas = src
  for (const R of [16, 8, 4]) {
    const { data: ref, info } = await sharp(src).blur(R * 0.6).raw().toBuffer({ resolveWithObject: true })
    const cur = await sharp(canvas).raw().toBuffer(), ch = info.channels
    const lum = (x, y) => { x = Math.max(0, Math.min(W - 1, x | 0)); y = Math.max(0, Math.min(H - 1, y | 0)); const i = (y * W + x) * ch; return ref[i] * 0.3 + ref[i + 1] * 0.59 + ref[i + 2] * 0.11 }
    const at = (b, x, y) => { x = Math.max(0, Math.min(W - 1, x | 0)); y = Math.max(0, Math.min(H - 1, y | 0)); const i = (y * W + x) * ch; return [b[i], b[i + 1], b[i + 2]] }
    const strokes = []
    for (let gy = 0; gy < H; gy += R) for (let gx = 0; gx < W; gx += R) {
      let x = gx + (r() - 0.5) * R, y = gy + (r() - 0.5) * R
      const c = at(ref, x, y)
      if (R < 16) { const q = at(cur, x, y), e = Math.abs(c[0] - q[0]) + Math.abs(c[1] - q[1]) + Math.abs(c[2] - q[2]); if (e < (R === 8 ? 14 : 22) && r() > 0.12) continue }
      const j = (r() - 0.5) * 16, col = `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v + j)))).join()})`
      let d = `M${n(x)},${n(y)}`, pdx = 1, pdy = 0
      for (let i = 0; i < 5; i++) {
        const gxv = lum(x + R, y) - lum(x - R, y), gyv = lum(x, y + R) - lum(x, y - R), m = Math.hypot(gxv, gyv)
        let dx = m > 5 ? -gyv / m : pdx, dy = m > 5 ? gxv / m : pdy
        if (dx * pdx + dy * pdy < 0) { dx = -dx; dy = -dy }
        dx = dx * 0.6 + pdx * 0.4; dy = dy * 0.6 + pdy * 0.4
        x += dx * R; y += dy * R; pdx = dx; pdy = dy
        const q = at(ref, x, y)
        if (Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) + Math.abs(q[2] - c[2]) > 46) break
        d += `L${n(x)},${n(y)}`
      }
      strokes.push([r(), `<path d="${d}" stroke="${col}"/>`])
    }
    strokes.sort((a, b) => a[0] - b[0])
    // chunked: librsvg refuses documents above its element limit
    for (let i = 0; i < strokes.length; i += 20000)
      canvas = await sharp(canvas).composite([{ input: svg(`<g fill="none" stroke-width="${R * 1.25}" stroke-linecap="round" stroke-linejoin="round" opacity=".9">${strokes.slice(i, i + 20000).map((s) => s[1]).join('')}</g>`) }]).png().toBuffer()
  }
  const noise = Buffer.alloc(W * H * 4)
  for (let i = 0; i < W * H; i++) { const v = r() > 0.5 ? 255 : 0; noise[i * 4] = noise[i * 4 + 1] = noise[i * 4 + 2] = v; noise[i * 4 + 3] = r() * 12 }
  return sharp(canvas).composite([{ input: svg(detail) }, { input: noise, raw: { width: W, height: H, channels: 4 } }]).png().toBuffer()
}

mkdirSync('public/art', { recursive: true })
const jobs = { 'hero-dawn': () => hero('dawn'), 'hero-golden': () => hero('golden'), 'hero-night': () => hero('night'), ...S }
const only = process.argv.slice(2)
await Promise.all(Object.entries(jobs).filter(([k]) => !only.length || only.includes(k)).map(async ([name, fn], i) => {
  const img = await paint(fn(), 100 + i)
  await sharp(img).webp({ quality: 74, effort: 6 }).toFile(`public/art/${name}-1600.webp`)
  await sharp(img).resize(800).webp({ quality: 70, effort: 6 }).toFile(`public/art/${name}-800.webp`)
  if (name === 'hero-golden') await sharp(img).resize(1200, 630).png({ palette: true, quality: 80 }).toFile('public/og.png')
}))
if (!only.length) {
  const g = Buffer.alloc(160 * 160 * 4), r = rng(1)
  for (let i = 0; i < 25600; i++) { const v = r() > 0.5 ? 255 : 0; g[i * 4] = g[i * 4 + 1] = g[i * 4 + 2] = v; g[i * 4 + 3] = r() * 14 }
  await sharp(g, { raw: { width: 160, height: 160, channels: 4 } }).webp({ quality: 60 }).toFile('public/art/grain.webp')
}
