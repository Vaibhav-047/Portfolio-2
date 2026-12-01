// Paints every Kagehara stand-in: layered SVG washes rebuilt from brush strokes, exported to WebP at 1600w and 800w.
// Run: npm run art [-- name ...]
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

const W = 1600, H = 900
const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') }
const n = (v) => Math.round(v * 10) / 10
let uid = 0
const grad = (stops, draw, v = true) => { const id = 'g' + uid++; return `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>` + draw(`url(#${id})`) }
const glow = (x, y, r, c, a = 0.9) => { const id = 'r' + uid++; return `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset=".35" stop-color="${c}" stop-opacity="${a * 0.4}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>` }
const rect = (x, y, w, h, f, o = 1) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f}" opacity="${o}"/>`
const poly = (p, f, o = 1) => `<polygon points="${p.map(([x, y]) => n(x) + ',' + n(y)).join(' ')}" fill="${f}" opacity="${o}"/>`
const line = (x1, y1, x2, y2, c, w = 3, o = 1) => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${c}" stroke-width="${n(w)}" stroke-linecap="round" opacity="${o}"/>`
const path = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`
const curve = (d, c, w, o = 1) => path(d, 'none', `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"`)
const ell = (x, y, rx, ry, f, o = 1) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}" opacity="${o}"/>`
const sky = (c) => grad(c.map((k, i) => [i / (c.length - 1) * 0.85, k]), (f) => rect(0, 0, W, H, f))

// Sumi-e mountain: ink-dark along the crest, dissolving to mist at its foot.
function ridge(y, amp, seed, top, foot, depth = 260, peaks = 5, fade = 0) {
  const r = rng(seed), P = Array.from({ length: peaks }, (_, i) => [(i + r() * 0.8) * (W / peaks), 0.4 + r() * 0.6, 120 + r() * 170]), ph = r() * 9
  const pts = []
  for (let x = -20; x <= W + 20; x += 10) { let h = 0; for (const [px, k, w] of P) h = Math.max(h, k * Math.max(0, 1 - Math.abs(x - px) / w) ** 1.25); pts.push([x, y - h * amp + Math.sin(x * 0.03 + ph) * amp * 0.035 + (r() - 0.5) * amp * 0.06]) }
  let s = grad([[0, top], [1, foot, fade]], (f) => poly([...pts, [W + 20, y + depth], [-20, y + depth]], f))
  for (let i = 0; i < 70; i++) { const p = pts[(r() * pts.length) | 0], l = 30 + r() * amp * 0.5; s += line(p[0], p[1] + 4, p[0] + (r() - 0.5) * 40, p[1] + l, mix(top, '#05070d', 0.4), 2 + r() * 5, 0.22) }
  return s
}
const peaks = (seed, y, amp, count) => { const r = rng(seed); return Array.from({ length: count }, (_, i) => { const x = (i + r() * 0.8) * (W / count), k = 0.4 + r() * 0.6; r(); return [x, y - k * amp] }) }
function mist(seed, y, c, o, count = 9) { const r = rng(seed); let s = ''; for (let i = 0; i < count; i++) { const x = r() * W, w = 200 + r() * 420; for (let k = 0; k < 4; k++) s += ell(x + (r() - 0.5) * w, y + (r() - 0.5) * 50, w * (0.3 + r() * 0.3), 8 + r() * 16, c, o * (0.4 + r() * 0.5)) } return s }
function clouds(seed, c, count, y0, y1, o) { const r = rng(seed); let s = ''; for (let i = 0; i < count; i++) { const x = r() * W, y = y0 + r() * (y1 - y0), w = 120 + r() * 260; for (let k = 0; k < 8; k++) s += ell(x + (r() - 0.5) * w * 1.6, y + (r() - 0.5) * 20, w * (0.15 + r() * 0.25), 6 + r() * 9, c, o * (0.4 + r() * 0.6)) } return s }
const stars = (seed, count, maxY) => { const r = rng(seed); let s = ''; for (let i = 0; i < count; i++) { const k = 0.7 + r() ** 3 * 1.8; s += ell(r() * W, r() * maxY, k, k, '#DCE8F5', 0.3 + r() * 0.7) } return s }
function cedar(x, y, h, c, seed = 1) { const r = rng(seed + (x | 0)); let s = line(x, y, x, y - h, mix(c, '#05070d', 0.3), h * 0.025); for (let i = 0; i < 15; i++) { const t = i / 15, w = h * 0.15 * (1 - t) + h * 0.015, b = y - h * 0.1 - t * h * 0.9; s += poly([[x - w * (0.8 + r() * 0.4), b + h * 0.02], [x, b - h * 0.085], [x + w * (0.8 + r() * 0.4), b + h * 0.02], [x, b - h * 0.005]], i % 2 ? c : mix(c, '#05070d', 0.25)) } return s }
// Japanese pine: leaning trunk, flat cloud-like pads.
function pine(x, y, h, c, trunk, seed, lean = 0.25) { const r = rng(seed); let s = curve(`M${x},${y} C${x + h * lean},${y - h * 0.3} ${x - h * lean * 0.6},${y - h * 0.55} ${x + h * lean * 0.5},${y - h * 0.95}`, trunk, h * 0.05); for (let i = 0; i < 7; i++) { const t = 0.35 + i * 0.1, px = x + (i % 2 ? 1 : -1) * h * (0.3 - t * 0.16) + h * lean * 0.3 * Math.sin(t * 5), py = y - h * t; s += curve(`M${x + h * lean * 0.15},${py + h * 0.06} L${px},${py}`, trunk, h * 0.018); for (let k = 0; k < 9; k++) s += ell(px + (r() - 0.5) * h * 0.3, py + (r() - 0.5) * h * 0.05, h * (0.05 + r() * 0.05), h * (0.022 + r() * 0.02), k < 3 ? mix(c, '#A9B8C4', 0.16) : c) } return s }
function mapleLeaves(cx, cy, w, h, count, cols, seed) { const r = rng(seed); let s = ''; for (let i = 0; i < count; i++) { const a = r() * 6.28, d = r() ** 0.6, x = cx + Math.cos(a) * d * w, y = cy + Math.sin(a) * d * h, k = 4 + r() * 8, t = r() * 6.28, c = cols[(r() * cols.length) | 0]; let p = []; for (let j = 0; j < 10; j++) { const q = t + (j / 10) * 6.283, R = j % 2 ? k * 0.45 : k; p.push([x + Math.cos(q) * R, y + Math.sin(q) * R]) } s += poly(p, c, 0.95) } return s }
const maple = (x, y, h, cols, trunk, seed) => curve(`M${x},${y} C${x - h * 0.1},${y - h * 0.3} ${x + h * 0.08},${y - h * 0.4} ${x},${y - h * 0.62} M${x},${y - h * 0.4} L${x - h * 0.25},${y - h * 0.65} M${x + h * 0.02},${y - h * 0.45} L${x + h * 0.26},${y - h * 0.7}`, trunk, h * 0.045) + mapleLeaves(x, y - h * 0.72, h * 0.45, h * 0.28, 340, cols, seed)
// Curved-eave roof centred on cx with its eaves at y.
const roof = (cx, y, w, h, c, hi, snow) => path(`M${n(cx - w * 0.62)},${n(y - h * 0.14)} Q${n(cx - w * 0.42)},${n(y - h * 0.2)} ${n(cx - w * 0.28)},${n(y - h)} L${n(cx + w * 0.28)},${n(y - h)} Q${n(cx + w * 0.42)},${n(y - h * 0.2)} ${n(cx + w * 0.62)},${n(y - h * 0.14)} Q${n(cx + w * 0.4)},${n(y + h * 0.08)} ${n(cx)},${n(y + h * 0.06)} Q${n(cx - w * 0.4)},${n(y + h * 0.08)} ${n(cx - w * 0.62)},${n(y - h * 0.14)}Z`, snow ? mix(c, snow, 0.75) : c) + Array.from({ length: 9 }, (_, i) => { const t = (i + 1) / 10 - 0.5; return line(cx + w * 0.56 * t, y - h * 0.96, cx + w * 1.05 * t, y - h * 0.05, hi, Math.max(1, w * 0.006), 0.35) }).join('') + line(cx - w * 0.29, y - h, cx + w * 0.29, y - h, hi, Math.max(2, h * 0.09), 0.9)
function castle(cx, base, w, p, tiers = 4) {
  let s = poly([[cx - w * 0.72, base + w * 0.34], [cx - w * 0.52, base], [cx + w * 0.52, base], [cx + w * 0.72, base + w * 0.34]], p.stone)
  const r = rng(5)
  for (let i = 0; i < 46; i++) { const y = base + r() * w * 0.32; s += rect(cx - w * 0.55 + r() * w * 1.08, y, w * 0.06, w * 0.03, mix(p.stone, r() > 0.5 ? '#000000' : p.roofHi, 0.2), 0.5) }
  let y = base, tw = w
  for (let t = 0; t < tiers; t++) {
    const h = tw * (t === 0 ? 0.24 : 0.2)
    s += rect(cx - tw * 0.46, y - h, tw * 0.92, h, p.wall) + rect(cx - tw * 0.46, y - h * 0.42, tw * 0.92, h * 0.42, p.wood)
    const wins = 6 - t
    for (let i = 0; i < wins; i++) s += rect(cx - tw * 0.38 + (i * tw * 0.76) / wins + tw * 0.02, y - h * 0.84, tw * 0.06, h * 0.3, (i * 7 + t * 3) % 4 ? p.lit : p.wood)
    s += roof(cx, y - h + 2, tw * 1.12, tw * 0.17, p.roof, p.roofHi, p.snow)
    if (t === 1) s += poly([[cx - tw * 0.2, y - h - tw * 0.03], [cx, y - h - tw * 0.2], [cx + tw * 0.2, y - h - tw * 0.03]], p.roof) + poly([[cx - tw * 0.1, y - h - tw * 0.03], [cx, y - h - tw * 0.12], [cx + tw * 0.1, y - h - tw * 0.03]], p.wall)
    y -= h + tw * 0.13; tw *= 0.76
  }
  return s + path(`M${cx - tw * 0.3},${y} q-6,-18 8,-26 M${cx + tw * 0.3},${y} q6,-18 -8,-26`, 'none', `stroke="${p.gold}" stroke-width="5"`)
}
const lantern = (x, y, k, c, hot) => glow(x, y, k * 5, hot, 0.5) + rect(x - k * 0.35, y - k * 1.1, k * 0.7, k * 0.2, '#14161f') + ell(x, y, k * 0.75, k, c) + [-0.5, 0, 0.5].map((t) => curve(`M${x - k * 0.7},${y + k * t} Q${x},${y + k * t + k * 0.14} ${x + k * 0.7},${y + k * t}`, mix(c, '#1a0f0a', 0.4), k * 0.05, 0.7)).join('') + rect(x - k * 0.35, y + k * 0.9, k * 0.7, k * 0.2, '#14161f')
// Cloaked figure from behind, feet at (x,y). Both arms are under the cloak; the scarf is bent by the shader.
const figure = (x, y, k, c, scarf, sit = false) => `<g transform="translate(${x} ${y}) scale(${k})">` + (sit
  ? path('M-46,0 C-48,-24 -30,-60 -12,-72 L14,-72 C32,-60 50,-24 48,0 Z', c) + path('M-14,-70 C-18,-94 -10,-104 1,-104 C12,-104 20,-94 16,-70 Z', c) + line(-34, -2, -58, -60, c, 5) + path('M-18,-72 Q1,-62 20,-72 L24,-59 Q1,-50 -22,-59 Z', scarf) + path('M16,-67 C42,-76 62,-56 98,-66 C74,-48 46,-48 18,-56 Z', scarf)
  : path('M-30,0 C-34,-50 -30,-96 -16,-118 L18,-118 C32,-96 38,-50 34,0 L22,-8 L14,2 L2,-8 L-10,2 L-18,-7 Z', c) + path('M-16,-114 C-21,-140 -12,-154 1,-154 C15,-154 23,-140 18,-114 Z', c) + line(-34, -70, 34, -120, c, 6) + line(34, -120, 44, -128, mix(c, '#D8B15A', 0.5), 6) + path('M-19,-116 Q0,-106 20,-116 L23,-102 Q0,-93 -22,-102 Z', scarf) + path('M16,-110 C48,-122 70,-96 116,-112 C88,-88 52,-86 18,-98 Z', scarf)) + '</g>'

const HERO = {
  dawn: { sky: ['#33476b', '#6f7f9c', '#cfa99b', '#f0cfae', '#f2e3cc'], moon: '#fff3df', halo: '#ffd9b0', far: ['#6b7f99', '#536a86', '#3f5672'], foot: '#e9d6c4', pine: '#22403B', dark: '#141c2e', mist: '#f6e6d2', leaf: ['#c7664d', '#b8503c'], castle: { wall: '#d8cdbd', wood: '#3a3f4f', roof: '#2c3a52', roofHi: '#6a7d97', stone: '#5b6476', lit: '#f5d79a', gold: '#D8B15A' }, scarf: '#E2583E' },
  dusk: { sky: ['#18233F', '#4b3658', '#a64a4a', '#e2793f', '#f3b765'], moon: '#fff0c9', halo: '#ff9d4d', far: ['#5d3b55', '#452f4d', '#2f2642'], foot: '#e88a52', pine: '#1f2f38', dark: '#0d1020', mist: '#f0a068', leaf: ['#E2583E', '#f07a3f', '#b83b2c'], castle: { wall: '#c98f74', wood: '#2a2032', roof: '#1c1a2e', roofHi: '#6a4258', stone: '#42304a', lit: '#ffd07a', gold: '#D8B15A' }, scarf: '#E2583E' },
  night: { sky: ['#070b18', '#0B1020', '#18233F', '#2a3d62', '#4a6183'], moon: '#f3f6fb', halo: '#a9c4e6', far: ['#2b3e60', '#1f2f4d', '#16223b'], foot: '#5d7697', pine: '#142a30', dark: '#060912', mist: '#8aa2bf', leaf: ['#a8402f', '#7e2f27'], castle: { wall: '#64748f', wood: '#111829', roof: '#0c1322', roofHi: '#3f5578', stone: '#1d2a44', lit: '#f2c25f', gold: '#D8B15A' }, scarf: '#E2583E' },
  snow: { sky: ['#101728', '#1d2a44', '#3a4c68', '#6f829b', '#a9b8c4'], moon: '#eef3f8', halo: '#c6d6e6', far: ['#6b7f99', '#4f637f', '#384b67'], foot: '#b9c8d6', pine: '#3b5560', dark: '#0b111d', mist: '#cfdbe6', leaf: ['#dfe8f0', '#b9c8d6'], castle: { wall: '#95a5b8', wood: '#1d2738', roof: '#2a384f', roofHi: '#8ea2b8', stone: '#4a5b74', lit: '#f5c868', gold: '#D8B15A', snow: '#eef3f8' }, scarf: '#E2583E' },
}
export const MOON = [1150, 232, 112]
function heroLayers(k) {
  const p = HERO[k], L = {}
  L.sky = sky(p.sky) + (k === 'night' || k === 'snow' ? stars(3, k === 'night' ? 340 : 60, 460) : '') + glow(...MOON.slice(0, 2), 520, p.halo, 0.55) + ell(MOON[0], MOON[1], MOON[2], MOON[2], p.moon) + ell(MOON[0] - 34, MOON[1] - 20, 34, 24, mix(p.moon, p.halo, 0.45), 0.5) + ell(MOON[0] + 36, MOON[1] + 34, 26, 20, mix(p.moon, p.halo, 0.45), 0.45) + ell(MOON[0] + 18, MOON[1] - 52, 20, 12, mix(p.moon, p.halo, 0.4), 0.4) + clouds(9, mix(p.sky[3], p.mist, 0.4), 10, 120, 420, 0.22)
  L.far = ridge(470, 190, 12, p.far[0], p.foot, 240, 6) + mist(4, 540, p.mist, 0.3) + ridge(570, 170, 27, p.far[1], p.foot, 230, 5) + mist(5, 640, p.mist, 0.34) + ridge(660, 120, 41, p.far[2], p.foot, 240, 6, 0.5)
  L.castle = grad([[0, mix(p.far[2], p.dark, 0.35)], [1, p.foot, 0]], (f) => path('M640,860 C690,740 760,690 800,640 C830,600 850,590 880,584 L1060,584 C1100,600 1110,650 1160,690 C1230,750 1260,800 1300,860 Z', f)) + castle(968, 560, 240, p.castle) + cedar(838, 640, 120, p.pine, 3) + cedar(816, 668, 100, p.pine, 4) + cedar(1106, 650, 130, p.pine, 5) + cedar(1136, 690, 96, p.pine, 6) + mist(14, 720, p.mist, 0.36, 8)
  let mid = grad([[0, mix(p.pine, p.dark, 0.45)], [0.5, p.dark], [1, p.dark]], (f) => path('M-10,300 C40,330 80,420 150,470 C230,530 330,560 420,640 C520,720 700,760 860,780 C1100,800 1400,780 1610,760 L1610,910 L-10,910 Z', f))
  const r = rng(77)
  for (let i = 0; i < 15; i++) { const x = -30 + i * 44, y = 360 + i * 30 + r() * 30; mid += cedar(x, y + 130, 270 - i * 9 + r() * 60, mix(p.pine, p.dark, 0.62 - i * 0.012), i) }
  for (let i = 0; i < 9; i++) { const x = 700 + i * 110 + r() * 40, y = 800 + r() * 40; mid += cedar(x, y, 100 + r() * 90, mix(p.pine, p.dark, 0.35), i + 40) }
  for (const [x, y, w] of [[640, 800, 110], [780, 830, 140], [930, 812, 120], [1080, 840, 150], [1440, 806, 120]]) mid += rect(x - w * 0.42, y - 8, w * 0.84, 44, mix(p.castle.wood, p.dark, 0.4)) + rect(x - w * 0.2, y + 2, w * 0.12, 18, p.castle.lit) + rect(x + w * 0.1, y + 2, w * 0.12, 18, p.castle.lit) + roof(x, y, w, w * 0.32, mix(p.castle.roof, p.dark, 0.3), p.castle.roofHi, p.castle.snow)
  L.mid = mid
  const fore = (sit) => {
    const rf = p.castle.snow ? mix(p.dark, p.castle.snow, 0.5) : mix(p.castle.roof, p.dark, 0.55)
    let f = path('M820,910 C960,800 1080,720 1150,676 L1400,672 C1470,724 1560,800 1620,840 L1620,910 Z', rf)
    for (let i = 0; i < 17; i++) { const t = i / 16; f += line(1156 + t * 240, 678, 840 + t * 800, 910, mix(rf, p.castle.roofHi, 0.5), 6, 0.4) }
    for (let j = 1; j < 5; j++) f += curve(`M${1150 - j * 66},${676 + j * 46} Q1280,${700 + j * 50} ${1400 + j * 44},${674 + j * 40}`, p.dark, 5, 0.45)
    f += line(1140, 674, 1412, 670, p.dark, 22) + ell(1140, 672, 18, 24, p.dark) + ell(1414, 668, 18, 24, p.dark) + (p.castle.snow ? line(1136, 662, 1414, 658, p.castle.snow, 9) : line(1146, 664, 1404, 660, p.castle.roofHi, 3, 0.6))
    f += figure(1272, 664, sit ? 1.1 : 1.12, mix(p.dark, '#000000', 0.2), p.scarf, sit)
    f += curve('M1620,40 C1540,70 1500,60 1430,110 C1400,130 1380,128 1340,160 M1500,74 C1480,120 1470,140 1440,170 M1560,62 C1540,130 1550,150 1520,200', p.dark, 13)
    return f + mapleLeaves(1440, 130, 130, 62, 150, p.leaf, 8) + mapleLeaves(1540, 110, 110, 110, 190, p.leaf, 9) + mapleLeaves(1350, 162, 50, 26, 40, p.leaf, 10)
  }
  L.fore = fore(false); L.sit = fore(true)
  return L
}

const inkGround = (y, a, b) => grad([[0, a], [1, b]], (f) => rect(0, y, W, H - y, f))
const post = (x, y, h, c) => rect(x - 11, y - h, 22, h, c) + rect(x - 11, y - h, 8, h, mix(c, '#A9B8C4', 0.2), 0.6) + rect(x - 13, y - h * 0.7, 26, 14, '#d9c9a4') + rect(x - 13, y - h * 0.5, 26, 14, '#d9c9a4')
function hall(x, y, w, h, o) { let s = rect(x, y - h, w, h, o.wall); const k = 8; for (let i = 0; i < k; i++) { s += rect(x + (i * w) / k + 5, y - h * 0.82, w / k - 10, h * 0.7, i % 3 === 1 ? o.lit : o.paper); for (let j = 1; j < 4; j++) s += line(x + (i * w) / k + 5, y - h * 0.82 + (j * h * 0.7) / 4, x + ((i + 1) * w) / k - 5, y - h * 0.82 + (j * h * 0.7) / 4, o.wood, 2, 0.6) + line(x + (i * w) / k + 5 + (j * (w / k - 10)) / 4, y - h * 0.82, x + (i * w) / k + 5 + (j * (w / k - 10)) / 4, y - h * 0.12, o.wood, 2, 0.6) } for (let i = 0; i <= k; i++) s += rect(x + (i * w) / k - 6, y - h, 12, h + 16, o.wood); return s + rect(x - 26, y - 2, w + 52, 18, o.wood) + roof(x + w / 2, y - h + 8, w * 1.06, h * 0.72, o.roof, o.hi, o.snow) }
const S = {
  dojo() {
    let b = sky(['#7d93a8', '#b9c4c9', '#e8dcc8', '#f4e6cb']) + glow(420, 250, 420, '#fff3da', 0.8) + ridge(420, 150, 2, '#8ea0ad', '#e6dfd0', 220, 5) + mist(3, 480, '#f6eddc', 0.5)
    const r = rng(3); for (let i = 0; i < 18; i++) b += cedar(i * 96 + r() * 40, 560 + r() * 30, 300 + r() * 160, mix('#5b7670', '#22403B', r() * 0.6), i); b += mist(4, 540, '#f2eadb', 0.6, 14) + inkGround(580, '#b9b294', '#4d5a4a') + mist(6, 600, '#f0e6d0', 0.4)
    b += hall(860, 650, 520, 160, { wall: '#7d6a52', wood: '#33291f', paper: '#efe4cb', lit: '#f6d894', roof: '#2f3c44', hi: '#728790' })
    for (let i = 0; i < 4; i++) b += cedar([60, 190, 1480, 1580][i], 780, 620, '#1d3531', i + 30)
    return { base: b, detail: [330, 450, 570, 690].map((x, i) => post(x, 760 + i * 8, 170, '#5b4530')).join('') }
  },
  forge() {
    let b = rect(0, 0, W, H, '#15151f'); const r = rng(9)
    for (let x = 0; x < W; x += 110) b += rect(x, 0, 104, 700, mix('#26242f', '#171620', r()))
    b += inkGround(660, '#3a2a2a', '#100e14') + rect(0, 90, W, 46, '#0e0d14') + rect(250, 0, 46, 700, '#0e0d14') + rect(1330, 0, 46, 700, '#0e0d14')
    b += path('M560,690 C560,520 640,470 800,470 C960,470 1040,520 1040,690 Z', '#3d2b28') + path('M640,690 C650,590 700,550 800,550 C900,550 950,590 960,690 Z', '#7a1f12') + glow(800, 650, 640, '#E2583E', 0.75) + glow(800, 660, 300, '#ffb24d', 0.95)
    for (let i = 0; i < 60; i++) b += ell(680 + r() * 240, 686 - r() * 60, 14, 8, ['#ffd98a', '#ff8d3a', '#c93a1c'][(r() * 3) | 0])
    b += grad([[0, '#ffb24d', 0.0], [1, '#ffe0a0', 0.9]], (f) => path('M740,680 C730,610 770,600 780,540 C810,590 830,580 840,620 C870,600 870,650 862,680 Z', f))
    b += poly([[380, 720], [560, 720], [540, 750], [510, 762], [510, 830], [430, 830], [430, 762], [390, 750]], '#4a4a58') + rect(380, 714, 180, 10, '#e8a060')
    let d = line(1080, 720, 1540, 720, '#0b0a10', 18) + line(1120, 560, 1540, 560, '#0b0a10', 14)
    for (let i = 0; i < 7; i++) { const x = 1150 + i * 58; d += curve(`M${x},720 Q${x + 12},600 ${x - 6},430`, i === 3 ? '#ffb24d' : '#8d97a8', 8) + line(x, 720, x + 2, 800, '#2a1e1a', 12) + line(x - 14, 716, x + 14, 722, '#D8B15A', 6) }
    d += line(120, 136, 120, 330, '#0b0a10', 4) + lantern(120, 370, 34, '#f0a24a', '#ffb85c')
    return { base: b, detail: d }
  },
  archive() {
    let b = grad([[0, '#1b2036'], [1, '#2c2a36']], (f) => rect(0, 0, W, H, f)); const r = rng(4)
    for (let side = 0; side < 2; side++) for (let i = 0; i < 7; i++) { const x = side ? W - i * 92 - 80 : i * 92, sh = 1 - i * 0.07; b += rect(x, 80 + i * 22, 84, 720 * sh, mix('#4a3527', '#231c22', i * 0.1)); for (let j = 0; j < 9; j++) for (let k = 0; k < 3; k++) b += ell(x + 18 + k * 24, 130 + i * 24 + j * 72 * sh, 10, 10, mix(['#F2EAD9', '#d8c59a', '#b98f5a'][(r() * 3) | 0], '#231c22', i * 0.07)) }
    b += poly([[640, 300], [960, 300], [1010, 660], [590, 660]], '#e9d7a8') + glow(800, 420, 520, '#ffe6ad', 0.85)
    for (let i = 1; i < 6; i++) b += line(640 + i * 53 - i * 2, 300, 590 + i * 70, 660, '#6b5136', 6) + line(640 - i * 8, 300 + i * 60, 960 + i * 8, 300 + i * 60, '#6b5136', 5)
    b += grad([[0, '#5a4030'], [1, '#17131a']], (f) => poly([[560, 660], [1040, 660], [1620, 910], [-20, 910]], f)); for (let i = 0; i < 12; i++) b += line(570 + i * 42, 662, -100 + i * 165, 910, '#1c1518', 4, 0.5)
    b += grad([[0, '#ffe9b8', 0.32], [1, '#ffe9b8', 0]], (f) => poly([[680, 300], [900, 300], [1250, 900], [420, 900]], f))
    let d = line(300, 120, 1300, 120, '#120e14', 16)
    for (const [x, w, h] of [[380, 80, 300], [510, 70, 220], [1080, 74, 240], [1200, 84, 320]]) d += line(x, 120, x, 150, '#120e14', 4) + rect(x - w / 2, 150, w, h, '#F2EAD9') + rect(x - w / 2, 150, w, 30, '#2b4d52') + rect(x - w / 2, 120 + h, w, 30, '#2b4d52') + rect(x - w / 2 - 8, 148 + h, w + 16, 10, '#3a2418') + curve(`M${x},${200} q14,30 -4,60 t2,${h * 0.28}`, '#1c2030', 7, 0.8)
    return { base: b, detail: d }
  },
  battlement() {
    let b = sky(['#2a1f3d', '#7a3140', '#d9572f', '#f59a3f', '#ffd07a']) + glow(1120, 430, 520, '#ffcf72', 0.85) + ell(1120, 430, 70, 70, '#fff0bf') + clouds(7, '#e2683c', 14, 60, 360, 0.5) + ridge(540, 170, 8, '#6d2f42', '#e8743a', 230, 5) + ridge(640, 130, 18, '#45203a', '#c94f30', 260, 6, 0.6) + mist(5, 660, '#ffb066', 0.35)
    b += castle(420, 560, 260, { wall: '#b9745c', wood: '#2a1a28', roof: '#1f1426', roofHi: '#7a3f4a', stone: '#4a2838', lit: '#ffd98a', gold: '#D8B15A' })
    b += grad([[0, '#4a2a34'], [1, '#140d18']], (f) => poly([[-10, 720], [300, 700], [520, 712], [560, 660], [760, 668], [790, 730], [1010, 716], [1060, 640], [1180, 650], [1200, 712], [1610, 690], [1610, 910], [-10, 910]], f))
    const r = rng(6); for (let i = 0; i < 150; i++) b += rect(r() * W, 730 + r() * 170, 40 + r() * 60, 16 + r() * 14, mix('#5a3640', '#1c121c', r()), 0.6)
    b += maple(1420, 730, 420, ['#E2583E', '#f07a3f', '#b83b2c', '#ffab4d'], '#1c1218', 4) + maple(150, 760, 330, ['#c9402c', '#E2583E', '#8e2a24'], '#1c1218', 5)
    return { base: b, detail: [[660, 662, 190], [1120, 644, 230], [880, 722, 150]].map(([x, y, h]) => line(x, y, x, y - h, '#140d14', 7) + path(`M${x},${y - h} q40,10 34,${h * 0.28} q-8,20 4,${h * 0.36} l-30,-12 l-8,0 Z`, '#8e2a24') + ell(x + 17, y - h * 0.75, 9, 9, '#D8B15A')).join('') }
  },
  temple() {
    let b = sky(['#0e1526', '#1a2740', '#33486a', '#6d84a0']) + stars(5, 90, 300) + ridge(420, 160, 5, '#3a4f6f', '#8ba0b8', 230, 5) + mist(4, 500, '#a9b8c4', 0.35) + inkGround(560, '#8fa2b8', '#dfe8f0')
    const r = rng(2); for (let i = 0; i < 20; i++) { const x = r() * W; if (x > 520 && x < 1130) continue; b += cedar(x, 560 + r() * 60, 220 + r() * 220, '#22403B', i) } for (let i = 0; i < 70; i++) b += ell(r() * W, 600 + r() * 300, 60 + r() * 160, 10 + r() * 18, r() > 0.5 ? '#eef3f8' : '#9fb2c8', 0.4)
    b += hall(590, 640, 460, 170, { wall: '#3a2a2a', wood: '#1c1418', paper: '#d8b98a', lit: '#ffc86a', roof: '#33435c', hi: '#9fb2c8', snow: '#eef3f8' }) + glow(820, 580, 420, '#ffc063', 0.4) + path('M700,910 C740,780 790,720 800,660 L850,660 C860,720 910,780 960,910 Z', '#c3d0dd')
    b += rect(1180, 470, 16, 190, '#1c1418') + rect(1300, 470, 16, 190, '#1c1418') + roof(1248, 480, 170, 60, '#33435c', '#9fb2c8', '#eef3f8') + path('M1222,500 C1220,470 1276,470 1274,500 L1284,560 L1212,560 Z', '#6b5a34')
    return { base: b, detail: [[440, 690, 26], [540, 720, 30], [620, 790, 36], [1020, 790, 36], [1100, 720, 30], [1390, 700, 26]].map(([x, y, k]) => rect(x - 6, y, 12, k * 3.4, '#39465a') + rect(x - k * 0.7, y + k * 3, k * 1.4, k * 0.5, '#39465a') + lantern(x, y - 4, k, '#ffcf83', '#ffb24d') + poly([[x - k * 1.3, y - k], [x, y - k * 1.9], [x + k * 1.3, y - k]], '#eef3f8')).join('') }
  },
  tower(clear) {
    let b = sky(clear ? ['#050914', '#0B1020', '#18233F', '#35507c'] : ['#0a0e18', '#1a2233', '#303b4d', '#4b5868']) + (clear ? stars(8, 700, 640) + `<g transform="rotate(-24 800 300)">${ell(800, 300, 900, 90, '#8aa2d0', 0.12) + ell(800, 300, 700, 44, '#c6d6f2', 0.13)}</g>` + glow(360, 190, 360, '#a9c4e6', 0.6) + ell(360, 190, 74, 74, '#f3f6fb') : clouds(8, '#5b6778', 26, 20, 420, 0.6) + clouds(18, '#141a26', 20, 40, 460, 0.6) + glow(360, 190, 300, '#7d8ea6', 0.4))
    b += ridge(600, 150, 3, clear ? '#22345a' : '#3a4656', clear ? '#4a6183' : '#59677a', 220, 6) + mist(5, 680, clear ? '#5d7697' : '#76849a', 0.35) + ridge(720, 110, 13, clear ? '#131f3a' : '#232c3a', '#2b394e', 240, 5, 0.7)
    b += grad([[0, '#1a2130'], [1, '#080b13']], (f) => path('M560,910 C700,780 840,700 960,640 C1010,620 1120,620 1170,650 C1300,730 1450,820 1610,870 L1610,910 Z', f)) + cedar(820, 740, 130, '#16292b', 3) + cedar(1300, 740, 150, '#16292b', 4)
    let d = poly([[1000, 650], [1032, 330], [1108, 330], [1140, 650]], '#12151f')
    for (let i = 0; i < 5; i++) d += line(1006 + i * 5.5, 600 - i * 58, 1134 - i * 5.5, 600 - i * 58, '#333d50', 6) + line(1006 + i * 5, 600 - i * 58, 1128 - i * 5, 545 - i * 56, '#333d50', 4)
    d += rect(1010, 300, 120, 34, '#1c2230') + roof(1070, 230, 170, 60, '#0c111c', '#43536d') + line(1024, 300, 1024, 226, '#1c2230', 8) + line(1116, 300, 1116, 226, '#1c2230', 8)
    d += clear ? glow(1070, 280, 280, '#ffb24d', 0.9) + path('M1044,300 C1036,262 1066,262 1070,232 C1090,256 1104,268 1096,300 Z', '#ffd98a') : rect(1046, 284, 48, 16, '#2a1e1a')
    return { base: b, detail: d }
  },
  final() {
    let b = sky(['#070b18', '#101a34', '#2b3f68', '#7a88a8', '#d9b48c']) + stars(13, 260, 400) + glow(820, 400, 620, '#DCE8F5', 0.6) + ell(820, 400, 190, 190, '#f5f3ea') + ell(760, 360, 50, 36, '#dfe2e2', 0.5) + ell(890, 450, 40, 30, '#dfe2e2', 0.5) + ridge(620, 190, 33, '#2c3f63', '#7f8fac', 220, 6) + mist(9, 690, '#a9b8c4', 0.4) + ridge(740, 130, 43, '#16223c', '#4a5f82', 220, 6, 0.6)
    return { base: b + path('M-10,910 L-10,730 C120,720 300,716 420,740 L520,910 Z', '#0a0f1c') + path('M1160,910 C1240,790 1400,770 1610,760 L1610,910 Z', '#0a0f1c'), detail: line(-10, 726, 420, 732, '#05080f', 16) + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => line(20 + i * 52, 736, -60 + i * 70, 910, '#1f2c48', 4, 0.5)).join('') }
  },
  waterfall() {
    let b = sky(['#22344f', '#5f7f8f', '#b9c9c0', '#e9e0c6']) + ridge(360, 170, 51, '#567080', '#a9bcb8', 260, 5) + mist(3, 420, '#eef0e4', 0.5) + grad([[0, '#3a5252'], [1, '#14222a']], (f) => path('M-10,200 C200,220 420,260 560,360 C640,460 640,720 600,910 L-10,910 Z', f)) + grad([[0, '#3f5856'], [1, '#14222a']], (f) => path('M1610,180 C1400,220 1180,260 1030,360 C960,460 960,720 1010,910 L1610,910 Z', f)) + grad([[0, '#eaf1ee'], [0.7, '#c3d8da'], [1, '#6f97a0']], (f) => path('M690,330 L900,330 C930,520 950,740 980,910 L620,910 C650,740 670,520 690,330 Z', f))
    const r = rng(5); for (let i = 0; i < 50; i++) { const x = 690 + r() * 210; b += line(x, 350 + r() * 300, x + (x - 795) * 0.2, 560 + r() * 320, '#ffffff', 3 + r() * 5, 0.4) }
    return { base: b + mist(8, 850, '#f4f6f0', 0.6, 12) + pine(380, 400, 260, '#22403B', '#1c1a1c', 4) + pine(1260, 380, 280, '#22403B', '#1c1a1c', 6, -0.25), detail: curve('M430,430 Q800,250 1170,430', '#7e2f27', 18) + curve('M430,390 Q800,206 1170,390', '#E2583E', 7) + Array.from({ length: 13 }, (_, i) => { const t = i / 12, x = 430 + 740 * t, q = (1 - t) * (1 - t) * 430 + 2 * t * (1 - t) * 250 + t * t * 430; return line(x, q, x, q - 46, '#7e2f27', 7) }).join('') }
  },
  bamboo() {
    let b = sky(['#1c3a34', '#3f6a55', '#9ab98a', '#e9e2b0']) + glow(900, 420, 620, '#fbf2c4', 0.8); const r = rng(6)
    for (let k = 0; k < 3; k++) for (let i = 0; i < 26; i++) { const x = r() * W, w = 8 + k * 9 + r() * 6; if (k === 2 && x > 560 && x < 1060) continue; const c = mix(['#8fb08a', '#4d7a5c', '#22403B'][k], '#e9e2b0', r() * 0.15); b += line(x, 0, x + r() * 20 - 10, 900, c, w); for (let j = 0; j < 8; j++) b += line(x - w * 0.5, j * 120 + r() * 60, x + w * 0.5, j * 120 + 20, mix(c, '#0B1020', 0.5), 3, 0.6) }
    b += grad([[0, '#d9cf9a'], [1, '#4a5a3a']], (f) => path('M760,560 C780,640 640,760 480,910 L1180,910 C1040,760 880,640 860,560 Z', f)) + mist(9, 620, '#f4efcc', 0.5); for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * 360; b += line(x, y, x + 30 + r() * 30, y + 16 + r() * 20, r() > 0.5 ? '#3f6a4a' : '#86ab72', 4, 0.7) }
    return { base: b, detail: '' }
  },
  harbor() {
    let b = sky(['#0d1730', '#22406a', '#5f86a0', '#c9d6cf']) + glow(1180, 300, 420, '#DCE8F5', 0.7) + ell(1180, 300, 70, 70, '#f3f6fb') + ridge(500, 130, 61, '#33527a', '#8fb0bc', 160, 6) + grad([[0, '#9fc0c6'], [0.3, '#4a7391'], [1, '#12233c']], (f) => rect(0, 560, W, 340, f)); const r = rng(8)
    for (let i = 0; i < 220; i++) { const t = r(), y = 566 + t * 330, x = r() * W; b += line(x, y, x + 16 + t * 110, y, Math.abs(x - 1180) < 130 + t * 160 ? '#eef5f7' : r() > 0.5 ? '#6f9ab0' : '#1a3350', 2 + t * 5, 0.45) }
    const boat = (x, y, k, c) => path(`M${x - 110 * k},${y - 22 * k} Q${x},${y + 40 * k} ${x + 120 * k},${y - 34 * k} L${x + 96 * k},${y + 18 * k} Q${x},${y + 44 * k} ${x - 84 * k},${y + 16 * k} Z`, '#17131a') + line(x, y, x, y - 210 * k, '#17131a', 8 * k) + path(`M${x - 70 * k},${y - 200 * k} L${x + 74 * k},${y - 200 * k} Q${x + 90 * k},${y - 110 * k} ${x + 66 * k},${y - 30 * k} L${x - 64 * k},${y - 30 * k} Q${x - 48 * k},${y - 110 * k} ${x - 70 * k},${y - 200 * k} Z`, c) + [1, 2, 3].map((j) => line(x - 62 * k, y - (200 - j * 42) * k, x + 80 * k, y - (200 - j * 42) * k, '#8e7a5a', 2 * k, 0.7)).join('')
    return { base: b, detail: boat(560, 700, 1.2, '#F2EAD9') + boat(1000, 610, 0.6, '#d9c9a4') + boat(1330, 590, 0.4, '#b9b294') + lantern(640, 640, 14, '#ffcf83', '#ffb24d') }
  },
  beacon() {
    let b = sky(['#1a1430', '#4a2c52', '#b0566a', '#f0a070']) + stars(3, 80, 200) + ridge(480, 230, 71, '#5a3a62', '#d9806a', 260, 4) + mist(3, 560, '#f0b08a', 0.4) + ridge(620, 170, 81, '#33264a', '#8e5266', 260, 6, 0.5) + inkGround(760, '#241c36', '#0c0a18') + pine(260, 800, 420, '#1c2f34', '#120f18', 9) + pine(1450, 820, 340, '#1c2f34', '#120f18', 11, -0.25)
    return { base: b, detail: peaks(81, 620, 170, 6).slice(1, 5).map(([x, y], i) => [x, y, 10 + (i % 2) * 5]).map(([x, y, k]) => glow(x, y, k * 8, '#ffb24d', 0.9) + path(`M${x - k},${y} q${k * 0.2},${-k * 2} ${k},${-k * 2.4} q${k},${k} ${k},${k * 2.4} Z`, '#ffe0a0') + [1, 2, 3].map((j) => ell(x + j * 8, y - k * 3 - j * 26, k * (0.7 + j * 0.4), k * 0.6, '#d9b9c0', 0.3 - j * 0.06)).join('')).join('') }
  },
}
// Vertical province map, 1200×900: valley at the foot, castle at the summit.
function mapArt() {
  let b = grad([[0, '#e6dcc6'], [0.5, '#F2EAD9'], [1, '#e0d2b4']], (f) => rect(0, 0, W, H, f)); const r = rng(5)
  for (let i = 0; i < 24; i++) b += ell(r() * W, r() * H, 60 + r() * 180, 30 + r() * 90, r() > 0.5 ? '#cbb893' : '#fbf5e6', 0.2)
  b += ridge(250, 190, 91, '#8b98a8', '#e6dcc6', 200, 5) + ridge(360, 170, 92, '#5d7080', '#e9dfca', 240, 4)
  b += grad([[0, '#2c3a52'], [0.4, '#4a6064'], [1, '#e0d2b4', 0.2]], (f) => path('M340,900 C430,700 560,520 700,380 C760,300 840,240 900,190 L1180,190 C1240,260 1320,420 1400,560 C1470,690 1540,800 1620,900 Z', f))
  b += mist(6, 420, '#F2EAD9', 0.6, 6) + ridge(690, 130, 93, '#4d6a5e', '#d9cba8', 200, 6, 0.4) + mist(7, 640, '#F2EAD9', 0.6, 8) + ridge(820, 90, 94, '#22403B', '#4d6a5e', 180, 7, 0.9)
  b += curve('M880,300 C840,420 900,470 820,560 C740,650 640,640 560,740 C500,820 420,840 380,910', '#7fa0ae', 26) + curve('M880,300 C840,420 900,470 820,560 C740,650 640,640 560,740 C500,820 420,840 380,910', '#dfe9ea', 7, 0.8)
  for (let i = 0; i < 26; i++) b += cedar(40 + r() * 1520, 800 + r() * 100, 60 + r() * 60, '#22403B', i); for (let i = 0; i < 9; i++) b += pine(120 + r() * 420, 640 + r() * 120, 80 + r() * 40, '#22403B', '#1c1a1c', i)
  const o = { wall: '#b99a70', wood: '#33291f', paper: '#F2EAD9', lit: '#f2c25f', roof: '#2c3a52', hi: '#7f95aa' }, at = (x, y) => [(x * 4) / 3, y]
  let d = castle(1040, 190, 110, { wall: '#e9e0cc', wood: '#2a2f3f', roof: '#2c3a52', roofHi: '#7f95aa', stone: '#6f7888', lit: '#f2c25f', gold: '#D8B15A' })
  let [x, y] = at(215, 720); d += hall(x - 50, y + 10, 100, 34, o)
  ;[x, y] = at(500, 610); d += hall(x - 34, y + 10, 68, 34, { ...o, wall: '#5a4038' }) + glow(x, y - 4, 40, '#E2583E', 0.8) + [0, 1, 2].map((i) => ell(x + 24 + i * 8, y - 40 - i * 14, 8 + i * 3, 6 + i * 2, '#6f7888', 0.5)).join('')
  ;[x, y] = at(290, 440); d += hall(x - 40, y + 10, 80, 44, o)
  ;[x, y] = at(690, 400); d += rect(x - 60, y - 14, 120, 34, '#6f7888') + [0, 1, 2, 3].map((i) => rect(x - 60 + i * 34, y - 28, 18, 16, '#6f7888')).join('') + mapleLeaves(x + 70, y - 20, 34, 26, 70, ['#E2583E', '#f07a3f'], 3)
  ;[x, y] = at(960, 560); d += hall(x - 38, y + 10, 76, 36, { ...o, snow: '#eef3f8' }) + lantern(x - 60, y, 9, '#ffcf83', '#ffb24d')
  ;[x, y] = at(1010, 180); d += poly([[x - 16, y + 30], [x - 8, y - 46], [x + 8, y - 46], [x + 16, y + 30]], '#2a2f3f') + roof(x, y - 50, 50, 18, '#2c3a52', '#7f95aa') + glow(x, y - 52, 34, '#ffb24d', 0.9)
  return { base: b, detail: d + `<rect x="14" y="14" width="1572" height="872" fill="none" stroke="#2c3a52" stroke-width="3" opacity=".5"/>` }
}

// ---------- the brush ----------
const svg = (s) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`)
async function strokes(src, seed, radii = [16, 8, 4]) {
  const r = rng(seed); let canvas = src
  for (const R of radii) {
    const { data: ref, info } = await sharp(src).blur(R * 0.6).raw().toBuffer({ resolveWithObject: true }), cur = await sharp(canvas).raw().toBuffer(), ch = info.channels
    const ix = (x, y) => (Math.max(0, Math.min(H - 1, y | 0)) * W + Math.max(0, Math.min(W - 1, x | 0))) * ch
    const lum = (x, y) => { const i = ix(x, y); return ref[i] * 0.3 + ref[i + 1] * 0.59 + ref[i + 2] * 0.11 }, at = (b, x, y) => { const i = ix(x, y); return [b[i], b[i + 1], b[i + 2]] }
    const out = []
    for (let gy = 0; gy < H; gy += R) for (let gx = 0; gx < W; gx += R) {
      let x = gx + (r() - 0.5) * R, y = gy + (r() - 0.5) * R; const c = at(ref, x, y)
      if (R < 16) { const q = at(cur, x, y), e = Math.abs(c[0] - q[0]) + Math.abs(c[1] - q[1]) + Math.abs(c[2] - q[2]); if (e < (R === 8 ? 14 : 20) && r() > 0.12) continue }
      const j = (r() - 0.5) * 14, col = `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v + j)))).join()})`
      let d = `M${n(x)},${n(y)}`, px = 1, py = 0
      for (let i = 0; i < 5; i++) {
        const gxv = lum(x + R, y) - lum(x - R, y), gyv = lum(x, y + R) - lum(x, y - R), m = Math.hypot(gxv, gyv)
        let dx = m > 5 ? -gyv / m : px, dy = m > 5 ? gxv / m : py
        if (dx * px + dy * py < 0) { dx = -dx; dy = -dy }
        dx = dx * 0.6 + px * 0.4; dy = dy * 0.6 + py * 0.4; x += dx * R; y += dy * R; px = dx; py = dy
        const q = at(ref, x, y); if (Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) + Math.abs(q[2] - c[2]) > 46) break
        d += `L${n(x)},${n(y)}`
      }
      out.push([r(), `<path d="${d}" stroke="${col}"/>`])
    }
    out.sort((a, b) => a[0] - b[0])
    for (let i = 0; i < out.length; i += 20000) canvas = await sharp(canvas).composite([{ input: svg(`<g fill="none" stroke-width="${R * 1.25}" stroke-linecap="round" stroke-linejoin="round" opacity=".9">${out.slice(i, i + 20000).map((s) => s[1]).join('')}</g>`) }]).png().toBuffer()
  }
  return canvas
}
const flat = (s, bg) => sharp(svg(s)).flatten({ background: bg }).removeAlpha().png().toBuffer()
async function paint({ base, detail }, seed) {
  const c = await strokes(await flat(base, '#0B1020'), seed)
  return sharp(c).composite([{ input: svg(detail) }]).png().toBuffer()
}
// Transparent layer: paint over a colour-extended ground, then restore the (slightly roughened) silhouette.
async function paintLayer(s, seed, bg, detailOnly) {
  const c = detailOnly ? await flat(s, bg) : await strokes(await flat(s, bg), seed, [12, 5])
  const alpha = await sharp(svg(`<filter id="rough" x="0" y="0" width="100%" height="100%"><feTurbulence baseFrequency=".035" numOctaves="3" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter><g filter="url(#rough)">${s}</g>`)).extractChannel(3).raw().toBuffer()
  return sharp(await sharp(c).removeAlpha().png().toBuffer()).joinChannel(alpha, { raw: { width: W, height: H, channels: 1 } }).png().toBuffer()
}
mkdirSync('public/art', { recursive: true })
const only = process.argv.slice(2), want = (k) => !only.length || only.some((o) => k.startsWith(o)), jobs = []
const save = async (name, img, q = 74) => { await sharp(img).webp({ quality: q, alphaQuality: 80, effort: 6 }).toFile(`public/art/${name}-1600.webp`); await sharp(img).resize(800).webp({ quality: q - 4, alphaQuality: 75, effort: 6 }).toFile(`public/art/${name}-800.webp`) }
for (const k of Object.keys(HERO)) if (want('hero-' + k)) jobs.push(async () => {
  const L = heroLayers(k), p = HERO[k], done = {}
  done.sky = await strokes(await flat(L.sky, p.sky[2]), 1)
  done.far = await paintLayer(L.far, 2, p.far[1]); done.castle = await paintLayer(L.castle, 3, p.far[2]); done.mid = await paintLayer(L.mid, 4, p.dark); done.fore = await paintLayer(L.fore, 5, p.dark, true); done.sit = await paintLayer(L.sit, 5, p.dark, true)
  for (const [l, img] of Object.entries(done)) await save(`hero-${k}-${l}`, img, 70)
  if (k === 'night') await sharp(await sharp(done.sky).composite(['far', 'castle', 'mid', 'fore'].map((l) => ({ input: done[l] }))).png().toBuffer()).resize(1200, 630).png({ palette: true, quality: 80 }).toFile('public/og.png')
})
const scenes = { ...S, 'tower-clear': () => S.tower(true), map: mapArt }
Object.entries(scenes).forEach(([k, f], i) => want(k) && jobs.push(async () => save(k, await paint(f(), 100 + i))))
if (want('mist')) jobs.push(async () => save('mist', await sharp(svg(mist(1, 150, '#ffffff', 0.8, 12) + mist(2, 400, '#f2eee4', 0.9, 16) + mist(3, 600, '#ffffff', 0.8, 16) + mist(4, 780, '#f2eee4', 0.9, 14))).blur(14).png().toBuffer(), 60))
if (want('grain')) jobs.push(async () => { const g = Buffer.alloc(160 * 160 * 4), r = rng(1); for (let i = 0; i < 25600; i++) { const v = r() > 0.5 ? 255 : 0; g[i * 4] = g[i * 4 + 1] = g[i * 4 + 2] = v; g[i * 4 + 3] = r() * 14 } await sharp(g, { raw: { width: 160, height: 160, channels: 4 } }).webp({ quality: 60 }).toFile('public/art/grain.webp') })
await Promise.all(jobs.map((j) => j()))
