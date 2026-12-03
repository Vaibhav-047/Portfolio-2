import { Camera, Cylinder, Geometry, Mesh, Plane, Program, Quat, RenderTarget, Renderer, Texture, Transform, Triangle, Vec3 } from 'ogl'
import { portfolio } from '../data/portfolio'
import { sfx } from '../lib/audio'
import { add, along, axisCut, cross, dot, norm, strokePlane, type V3 } from './cut'
import * as S from './shaders'

const calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)').matches
const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const V = (value: any) => ({ value })

export type GroveEvents = { say: (text: string) => void; trail: (points: string) => void; opened: () => void }
/** The moonlit grove. Throws when the browser cannot draw it, so the caller can go straight to the page. */
export function createGrove(canvas: HTMLCanvasElement, on: GroveEvents) {
const renderer = new Renderer({ canvas, webgl: 2, depth: true, antialias: false, dpr: 1, powerPreference: 'high-performance' })
const gl = renderer.gl as WebGL2RenderingContext & typeof renderer.gl
const deep = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))
if (!deep) throw new Error('no float targets')
gl.getExtension('OES_texture_float_linear')
const camera = new Camera(gl, { fov: 42, near: 0.3, far: 70 }), scene = new Transform()
const target = new RenderTarget(gl, { width: 2, height: 2, type: gl.HALF_FLOAT, internalFormat: gl.RGBA16F, minFilter: gl.NEAREST })

// ---------- programs ----------
const time = V(0), moonDir = V([0, 0.3, -1])
const plateTex = new Texture(gl, { generateMipmaps: false })
const plateImg = new Image()
plateImg.onload = () => { plateTex.image = plateImg; inkU.uPlate.value = 1 }
plateImg.src = `/art/final-${touch ? 800 : 1600}.webp`
const piecesU = () => ({ uTime: time, uMoonDir: moonDir, uLo: V([0, 1, 0, 0]), uHi: V([0, 1, 0, 1]), uR: V(0.1), uPhase: V(0), uSway: V(1), uGlow: V(0), uFade: V(1) })
const culmP = new Program(gl, { vertex: S.culmVert, fragment: S.culmFrag, uniforms: piecesU(), cullFace: false as never })
const leafP = new Program(gl, { vertex: S.leafVert, fragment: S.leafFrag, uniforms: piecesU(), cullFace: false as never })
const inkU = { tS: V(target.texture), tPlate: V(plateTex), uPlate: V(0), uShafts: V(touch ? 0 : 0.6), uExpo: V(0.3), uRes: V([1, 1]), uMoon: V([0, 0]), uA: V([0, 0]), uB: V([1, 0]), uTime: time, uAge: V(1), uSplit: V(0), uStark: V(0), uDpr: V(1) }
const ink = new Mesh(gl, { geometry: new Triangle(gl), program: new Program(gl, { vertex: S.quadVert, fragment: S.filmFrag, uniforms: inkU, depthTest: false }) })

// ---------- fixed things ----------
// where the moon sits in the rendered plate
const MOON_AT = [0.5, 0.335]
new Mesh(gl, { geometry: new Geometry(gl, { position: { size: 3, data: new Float32Array([-40, 0, 8, 40, 0, 8, -40, 0, -50, 40, 0, -50]) }, index: { data: new Uint16Array([0, 1, 2, 2, 1, 3]) } }), program: new Program(gl, { vertex: S.groundVert, fragment: S.groundFrag, uniforms: { uMoonDir: moonDir }, cullFace: false as never }) }).setParent(scene)
const lit = V(0.9)
const sign = document.createElement('canvas'), signTex = new Texture(gl, { image: sign, generateMipmaps: false })
const nameMesh = new Mesh(gl, { geometry: new Plane(gl), program: new Program(gl, { vertex: S.nameVert, fragment: S.nameFrag, uniforms: { tMap: V(signTex), uLit: lit }, cullFace: false as never }) })
nameMesh.position.set(0, 3.2, -11)
nameMesh.setParent(scene)
function paintName(tall: boolean) {
  const lines = tall ? [portfolio.name.first, portfolio.name.last] : [portfolio.name.full], g = sign.getContext('2d')!
  sign.width = 2048; sign.height = tall ? 1000 : 400
  g.font = "800 290px 'Shippori Mincho B1', serif"
  const widest = Math.max(...lines.map((l) => g.measureText(l).width))
  g.font = `800 ${Math.min(420, (290 * 1960) / widest)}px 'Shippori Mincho B1', serif`
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#111'
  lines.forEach((l, i) => g.fillText(l, 1024, (sign.height * (i + 0.5)) / lines.length))
  const k = tall ? 150 : 120, x = tall ? 1850 - k : 2030 - k, y = sign.height - k - 6
  g.fillStyle = '#c2321c'; g.fillRect(x, y, k, k)
  g.globalCompositeOperation = 'destination-out'; g.font = `800 ${k * 0.56}px 'Shippori Mincho B1', serif`; g.fillText(portfolio.name.monogram, x + k / 2, y + k * 0.53); g.globalCompositeOperation = 'source-over'
  signTex.needsUpdate = true
}

// ---------- bamboo ----------
const LEN = 15
const tube = new Cylinder(gl, { radiusTop: 0.4, radiusBottom: 1, height: LEN, radialSegments: 12, heightSegments: 96, openEnded: true } as never)
{ // stand it on the ground, and swell it at the joints
  const p = tube.attributes.position.data as Float32Array
  const nm = tube.attributes.normal.data as Float32Array
  for (let i = 0; i < p.length; i += 3) { p[i + 1] += LEN / 2; const k = 1 + 0.13 * Math.exp(-(((((p[i + 1] / 0.62) % 1) - 0.0) * 9) ** 2)); p[i] *= k; p[i + 2] *= k; nm[i + 1] = 0 }
}
function leaves() {
  const pos: number[] = [], anc: number[] = []
  for (let k = 0; k < 38; k++) {
    const y = rnd(2.6, LEN), a0 = rnd(0, 6.28), reach = rnd(0.12, 0.6)
    const at: V3 = [Math.cos(a0) * reach, y + reach * 0.3, Math.sin(a0) * reach]
    for (let j = 0; j < 4; j++) {
      const a = a0 + rnd(-1, 1), l = rnd(0.3, 0.62), d: V3 = norm([Math.cos(a), rnd(-1.1, 0.1), Math.sin(a)]), side = norm(cross(d, [0, 1, 0.2])), w = l * 0.085
      const mid = add(at, d, l * 0.4), tip = add(at, add(d, [0, -0.3, 0]), l)
      for (const v of [at, add(mid, side, w), add(mid, side, -w), add(mid, side, w), tip, add(mid, side, -w)]) { pos.push(...v); anc.push(...at) }
    }
  }
  return new Geometry(gl, { position: { size: 3, data: new Float32Array(pos) }, anchor: { size: 3, data: new Float32Array(anc) } })
}
const foliage = Array.from({ length: 5 }, leaves)
type Plane4 = { n: V3; d: number }
type Piece = { root: Transform; meshes: Mesh[]; r: number; phase: number; kind: number; lo: Plane4; hi: Plane4; loY: number; hiY: number; glow: number; fade: number; sway: number; grown: number; cuttable: boolean; free: boolean; delay: number; com: V3; v: V3; w: V3; rest: number; q: Quat }
let pieces: Piece[] = []
const UP: V3 = [0, 1, 0]
function make(p: Omit<Piece, 'meshes' | 'root'> & { pos: V3 }): Piece {
  const root = new Transform(), piece = { ...p, root, meshes: [] as Mesh[] } as Piece
  root.position.set(...p.pos); root.quaternion.copy(p.q); root.setParent(scene)
  for (const [geometry, program] of [[tube, culmP], [foliage[p.kind], leafP]] as [Geometry, Program][]) {
    const m = new Mesh(gl, { geometry, program, frustumCulled: false })
    m.onBeforeRender(() => {
      const u = program.uniforms, top = Math.min(piece.hi.d, piece.grown * LEN)
      u.uLo.value = [...piece.lo.n, piece.lo.d]; u.uHi.value = piece.grown < 1 ? [0, 1, 0, top] : [...piece.hi.n, piece.hi.d]
      u.uR.value = piece.r; u.uPhase.value = piece.phase; u.uSway.value = calm.matches ? 0 : piece.sway; u.uGlow.value = piece.glow; u.uFade.value = piece.fade
    })
    m.setParent(root); piece.meshes.push(m)
  }
  return piece
}
function plant(x: number, z: number, cuttable: boolean, grown: number) {
  const q = new Quat()
  q.fromAxisAngle(new Vec3(rnd(-1, 1), 0, rnd(-1, 1)).normalize(), rnd(0, 0.055))
  pieces.push(make({ pos: [x, 0, z], q, r: rnd(0.075, 0.14), phase: rnd(0, 6.28), kind: Math.floor(rnd(0, 5)), lo: { n: UP, d: 0 }, hi: { n: UP, d: LEN }, loY: 0, hiY: LEN, glow: 0, fade: 1, sway: 1, grown, cuttable, free: false, delay: 0, com: [0, 0, 0], v: [0, 0, 0], w: [0, 0, 0], rest: 0 }))
}
const NEAR = touch ? 44 : 62, FAR = touch ? 26 : 40
const roots = Array.from({ length: NEAR }, (_, i) => { const z = rnd(-8.2, -1.2), wide = 3.2 + -z * 0.72; return [-wide + ((i + rnd(0.1, 0.9)) / NEAR) * 2 * wide, z] as const })
for (let i = 0; i < FAR; i++) plant(rnd(-17, 17), rnd(-25, -15), false, 1)
roots.forEach(([x, z]) => plant(x, z, true, 1))

// ---------- leaves and splinters in the air ----------
const N = 220, bPos = new Float32Array(N * 3), bLook = new Float32Array(N * 4), bits = Array.from({ length: N }, () => ({ v: [0, 0, 0] as V3, l: 0, g: 1 }))
const bGeo = new Geometry(gl, { pos: { size: 3, data: bPos, usage: gl.DYNAMIC_DRAW }, look: { size: 4, data: bLook, usage: gl.DYNAMIC_DRAW } }), px = V(1)
new Mesh(gl, { mode: gl.POINTS, geometry: bGeo, frustumCulled: false, program: new Program(gl, { vertex: S.bitVert, fragment: S.bitFrag, uniforms: { uPx: px } }) }).setParent(scene)
let bn = 0
function toss(at: V3, n: number, spark: boolean, speed: number) {
  for (let k = 0; k < n; k++) {
    const i = bn++ % N
    bits[i] = { v: [rnd(-1, 1) * speed, rnd(-0.2, 1) * speed, rnd(-0.4, 1) * speed], l: spark ? rnd(0.25, 0.6) : rnd(3, 6), g: spark ? 6 : 0.5 }
    bPos.set(add(at, [rnd(-0.1, 0.1), rnd(-0.1, 0.1), rnd(-0.1, 0.1)]), i * 3); bLook.set([spark ? rnd(0.03, 0.07) : rnd(0.12, 0.22), 1, rnd(0, 6), spark ? 1 : 0], i * 4)
  }
}

// ---------- the cut ----------
const eye = (): V3 => [camera.position.x, camera.position.y, camera.position.z]
const ray = (x: number, y: number): V3 => { const v = new Vec3((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5); camera.unproject(v); return add([v[0], v[1], v[2]], eye(), -1) }
const screen = (p: V3): [number, number] => { const v = new Vec3(...p); camera.project(v); return [(v[0] * 0.5 + 0.5) * innerWidth, (0.5 - v[1] * 0.5) * innerHeight] }
const turn = (q: Quat, p: V3): V3 => { const v = new Vec3(...p).applyQuaternion(q); return [v[0], v[1], v[2]] }
const posOf = (p: Piece): V3 => [p.root.position.x, p.root.position.y, p.root.position.z]
let age = 1, hold = 0, slow = 0, split = 0, stark = 0, shake = 0, starkAt = -9, opened = false, tries = 0, alive = true
let sim = 0, clock = 0
function strike(a: [number, number], b: [number, number]) {
  const plane = strokePlane(eye(), ray(...a), ray(...b))
  if (!plane) return
  const flip = innerHeight, dpr = renderer.dpr
  inkU.uA.value = [a[0] * dpr, (flip - a[1]) * dpr]; inkU.uB.value = [b[0] * dpr, (flip - b[1]) * dpr]
  age = 0; tries++
  const made: Piece[] = [], gone = new Set<Piece>()
  const push = norm(add(ray(...b), ray(...a), -1))
  for (const p of pieces) {
    if (!p.cuttable || p.grown < 1 || p.fade < 1 || pieces.length + made.length > 300) continue
    const o = posOf(p), axis = turn(p.q, UP), y = axisCut(o, axis, plane.n, plane.d)
    if (y === null || y < p.loY + 0.12 || y > p.hiY - 0.12) continue
    const at = add(o, axis, y), [sx, sy] = screen(at), t = along(sx, sy, a, b)
    if (t < -0.03 || t > 1.03) continue
    const s = dot(plane.n, axis) < 0 ? -1 : 1, n: V3 = [plane.n[0] * s, plane.n[1] * s, plane.n[2] * s], d = plane.d * s
    const ln = turn(new Quat().copy(p.q).inverse(), n), cutP = { n: ln, d: d - dot(n, o) }
    const shared = { pos: o, r: p.r, phase: p.phase, kind: p.kind, glow: 1, fade: 1, grown: 1, cuttable: true, sway: p.sway, delay: 0, rest: 0 }
    const com = (l: number, h: number) => add(o, axis, (l + h) / 2)
    made.push(make({ ...shared, q: new Quat().copy(p.q), lo: p.lo, hi: cutP, loY: p.loY, hiY: y, free: p.free, com: com(p.loY, y), v: [...p.v], w: [...p.w] }))
    // the top slides down the face of the cut before it topples
    const down = norm(add([0, -1, 0], n, n[1])), k = p.free ? 0.9 : 0.55
    made.push(make({ ...shared, q: new Quat().copy(p.q), lo: cutP, hi: p.hi, loY: y, hiY: p.hiY, free: true, delay: t * 0.16, com: com(y, p.hiY), v: add(add(p.v, down, k), push, 0.5), w: [rnd(-0.25, 0.25) + push[2] * 0.3, rnd(-0.2, 0.2), -push[0] * rnd(0.15, 0.5)] }))
    toss(at, 4, true, 2.2); toss(add(at, axis, 0.4), 2, false, 0.8)
    p.root.setParent(null); gone.add(p)
  }
  pieces = pieces.filter((p) => !gone.has(p)).concat(made)
  sfx('draw')
  if (!gone.size) return
  sfx('clash')
  if (!calm.matches) {
    hold = 0.24; split = 1; shake = Math.min(4, 1 + gone.size * 0.25); if (gone.size > 5) slow = 0.7
    // never more than about one stark frame a second
    if (gone.size > 3 && clock - starkAt > 1.1) { stark = 1; starkAt = clock }
  }
  // only what the visitor can see counts, so a narrow screen can still clear the grove
  const inView = ([x, z]: readonly [number, number]) => { const sx = screen([x, 2, z])[0]; return sx > 0 && sx < innerWidth }
  const standing = pieces.filter((p) => p.cuttable && !p.free && p.hiY > 2.6 && inView([p.root.position.x, p.root.position.z])).length, left = Math.round((standing / Math.max(1, roots.filter(inView).length)) * 100)
  if (left <= 45 && !opened) { opened = true; on.say(portfolio.name.full); window.setTimeout(() => { if (alive) { sfx('bell'); on.opened() } }, calm.matches ? 300 : 3000) }
  else if (!opened) on.say(`${gone.size} cut. Once more.`)
}
// ---------- input ----------
let pts: [number, number][] = []
const reach = () => Math.hypot(pts.at(-1)![0] - pts[0][0], pts.at(-1)![1] - pts[0][1])
const loose = () => { idle = 0; if (pts.length > 1 && reach() > 60) strike(pts[0], pts.at(-1)!); pts = []; on.trail('') }
canvas.addEventListener('pointerdown', (e) => { if (!e.isPrimary) return; canvas.setPointerCapture(e.pointerId); idle = 0; pts = [[e.clientX, e.clientY]] })
canvas.addEventListener('pointermove', (e) => {
  if (!pts.length || !e.isPrimary) return
  pts.push([e.clientX, e.clientY])
  on.trail(pts.map((p) => p.join()).join(' '))
  // a full swing lands without waiting for the release
  if (reach() > Math.hypot(innerWidth, innerHeight) * 0.6) loose()
})
canvas.addEventListener('pointerup', loose)
canvas.addEventListener('pointercancel', () => { pts = []; on.trail('') })
const auto = () => { const y = innerHeight * rnd(0.58, 0.76), k = innerHeight * rnd(-0.14, 0.14), d = Math.random() < 0.5 ? 1 : -1; strike([innerWidth * (0.5 - 0.46 * d), y - k], [innerWidth * (0.5 + 0.46 * d), y + k]) }
// Nobody is kept waiting: an idle visitor, or one who scrolls, gets the cut anyway.
let idle = 0, next = 0
const wheel = () => { if (clock > next) { next = clock + 1.1; idle = 0; auto() } }
canvas.addEventListener('wheel', wheel, { passive: true })
let mx = 0, my = 0, cx = 0, cy = 0
const look = (e: PointerEvent) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5 }
addEventListener('pointermove', look, { passive: true })

// ---------- size and quality ----------
let quality = touch ? 1.1 : 1.6
function resize() {
  renderer.dpr = Math.min(devicePixelRatio, quality); renderer.setSize(innerWidth, innerHeight)
  const w = Math.round(innerWidth * renderer.dpr), h = Math.round(innerHeight * renderer.dpr)
  target.setSize(w, h)
  inkU.uRes.value = [w, h]; inkU.uDpr.value = renderer.dpr
  camera.perspective({ aspect: innerWidth / innerHeight })
  px.value = h / (2 * Math.tan((42 * Math.PI) / 360))
  const tall = innerWidth < innerHeight, wide = 2 * Math.tan((42 * Math.PI) / 360) * 16.5 * (innerWidth / innerHeight), width = Math.min(13, wide * 0.8)
  paintName(tall)
  nameMesh.scale.set(width, (width * sign.height) / sign.width, 1)
}
addEventListener('resize', resize)
resize()
void document.fonts.load("800 100px 'Shippori Mincho B1'").then(resize, () => {})

// ---------- loop ----------
let last = performance.now(), slowFrames: number[] = [], thud = 0
function step(dt: number) {
  for (const p of pieces) {
    p.glow = Math.max(0, p.glow - dt * 0.9)
    if (p.grown < 1) p.grown = Math.min(1, p.grown + dt * (0.35 + Math.sin(p.phase) * 0.08))
    if (!p.free) continue
    if ((p.delay -= dt) > 0) continue
    const half = (p.hiY - p.loY) / 2
    p.v[1] -= 8.6 * dt; p.com = add(p.com, p.v, dt)
    const spin = Math.hypot(...p.w)
    if (spin > 1e-4) { const k = new Quat(); k.fromAxisAngle(new Vec3(p.w[0] / spin, p.w[1] / spin, p.w[2] / spin), spin * dt); p.q.multiply(k, p.q).normalize() }
    const axis = turn(p.q, UP), low = p.com[1] - Math.abs(axis[1]) * half - p.r
    if (low < 0) {
      if (p.v[1] < -1.6 && clock > thud) { thud = clock + 0.14; sfx('step') }
      p.com[1] -= low; p.v[1] = Math.max(0, -p.v[1] * 0.12); p.v[0] *= 0.9; p.v[2] *= 0.9
      // standing on its foot it topples the way it already leans; lying down it stills
      const lean = Math.hypot(axis[0], axis[2])
      if (Math.abs(axis[1]) > 0.04) { const t = norm(cross([0, axis[1] > 0 ? -1 : 1, 0], axis)); p.w = add(p.w, t, -((4.4 / Math.max(0.8, half)) * Math.max(0.12, lean)) * dt) }
      else p.w = [0, 0, 0]
      p.rest += dt
    }
    if (p.rest > 2.2) p.fade = Math.max(0, p.fade - dt * 0.7)
    const pos = add(p.com, axis, -(p.hiY + p.loY) / 2)
    p.root.position.set(...pos); p.root.quaternion.copy(p.q); p.sway = Math.max(0, p.sway - dt * 0.5)
  }
  if (pieces.some((p) => p.fade <= 0)) pieces = pieces.filter((p) => p.fade > 0 || (p.root.setParent(null), false))
  if (!calm.matches && Math.random() < dt * 1.6) toss([rnd(-7, 7), rnd(5, 8), rnd(-7, 0)], 1, false, 0.3)
  for (let i = 0; i < N; i++) {
    const b = bits[i]
    if ((b.l -= dt) <= 0) { bLook[i * 4 + 1] = 0; continue }
    b.v[1] -= b.g * dt
    if (b.g < 1) { b.v[0] += Math.sin(sim * 2 + i) * 0.7 * dt; b.v[1] = Math.max(b.v[1], -0.65); bLook[i * 4 + 2] += dt * 2.2 }
    for (let k = 0; k < 3; k++) bPos[i * 3 + k] += b.v[k] * dt
  }
  bGeo.attributes.pos.needsUpdate = bGeo.attributes.look.needsUpdate = true
}
let raf = 0
function frame(now: number) {
  if (!alive) return
  raf = requestAnimationFrame(frame)
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw)
  last = now
  if (document.hidden) return
  clock += dt
  inkU.uExpo.value = Math.min(0.68, inkU.uExpo.value + dt * 0.6); lit.value += ((opened ? 1.5 : 0.9) - lit.value) * 0.04
  if (!opened && !pts.length) { idle += dt; if (idle > (tries ? 2.6 : 8)) { idle = 0; auto() } }
  if (raw < 0.25) slowFrames.push(raw)
  if (slowFrames.length >= 60) { const avg = slowFrames.reduce((x, y) => x + y) / 60; canvas.dataset.frame = (avg * 1000).toFixed(1); slowFrames = []; if (avg > 0.021 && quality > 0.7) { quality *= 0.8; resize() } }
  if (hold > 0) hold -= dt
  else { const k = slow > 0 ? 0.3 : 1; slow -= dt; sim += dt * k; step(dt * k) }
  age = Math.min(1, age + dt * 1.6); split = hold > 0 ? 1 : Math.max(0, split - dt * 4); stark = hold > 0.1 ? stark : Math.max(0, stark - dt * 5); shake *= 0.88
  cx += (mx - cx) * 0.05; cy += (my - cy) * 0.05
  const j = calm.matches ? 0 : 1, sh = shake * 0.004 * j
  camera.position.set(cx * 0.9 * j + rnd(-sh, sh), 1.9 - cy * 0.35 * j + rnd(-sh, sh), 5.6)
  camera.lookAt([cx * 0.3 * j, 3.35, -8]); camera.updateMatrixWorld()
  time.value = sim; inkU.uAge.value = age; inkU.uSplit.value = split * j; inkU.uStark.value = stark * j
  // the plate's moon decides where the light comes from
  const ar = innerWidth / innerHeight, ia = 16 / 9, kx = ar > ia ? 1 : ar / ia, ky = ar > ia ? ia / ar : 1
  const m: [number, number] = [(((MOON_AT[0] - 0.5) * 1.06) / kx + 0.5) * innerWidth, (((MOON_AT[1] - 0.5) * 1.06) / ky + 0.5) * innerHeight], d = renderer.dpr
  moonDir.value = norm(ray(...m)); inkU.uMoon.value = [m[0] * d, (innerHeight - m[1]) * d]
  gl.clearColor(0, 0, 0, 60)
  renderer.render({ scene, camera, target })
  renderer.render({ scene: ink })
}
raf = requestAnimationFrame(frame)
return {
  strike, auto,
  destroy() { alive = false; cancelAnimationFrame(raf); removeEventListener('pointermove', look); removeEventListener('resize', resize); gl.getExtension('WEBGL_lose_context')?.loseContext() },
}
}
