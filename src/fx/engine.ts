import { Flowmap, Geometry, Mesh, Program, RenderTarget, Renderer, Texture, Triangle } from 'ogl'
import { SCENES } from '../data/places'
import { settings, ui } from '../lib/state'
import type { Time } from '../lib/time'
import { gsap, u } from './core'
import { ambientVert, burstVert, heroFrag, pointFrag, quadVert, sceneFrag } from './shaders'

export type Engine = Awaited<ReturnType<typeof createEngine>>
const LAYERS = ['sky', 'far', 'castle', 'mid', 'fore'] as const
const MIST: Record<Time, number[]> = { dawn: [0.96, 0.89, 0.81], dusk: [0.94, 0.62, 0.4], night: [0.5, 0.6, 0.74], snow: [0.8, 0.86, 0.91] }
// Resolution, particles, post effects. Dropped one step at a time when frames run long.
const LEVELS = [[1, 1, 1], [0.75, 1, 1], [0.75, 0.5, 1], [0.6, 0.5, 0]]
const AMBIENT: Record<string, number> = { opening: 0, territory: 6, dojo: 1, forge: 4, archive: 6, battlement: 0, temple: 2, tower: 3, finale: 1 }
// Air inside each contract's painting.
const CONTRACT: Record<string, number> = { waterfall: 7, bamboo: 5, harbor: 6, beacon: 4 }
const SHARE: Record<number, number> = { 0: 0.3, 1: 0.35, 5: 0.25, 7: 0.2 }
const BURST = 260
// A second render of the same shot that the shader can blend towards: a low fire, a lightning flash.
const LIT: Record<string, string> = { forge: 'forge-off', tower: 'tower-flash' }
const SWAY: Record<string, number> = { battlement: 1, bamboo: 2, dojo: 2 }
// Burst sprites: leaf, ink, spark, bird, splash
export const SPRITE = { leaf: 0, ink: 8, spark: 9, bird: 10, splash: 11, smoke: 7 } as const

export async function createEngine(canvas: HTMLCanvasElement) {
  const mobile = matchMedia('(max-width: 767px), (pointer: coarse)').matches
  const renderer = new Renderer({ canvas, webgl: 2, alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', dpr: 1 })
  const gl = renderer.gl
  const url = (n: string) => `/art/${n}-${n.endsWith('-d') || mobile || settings.get().effects === 'balanced' ? 800 : 1600}.webp`
  const solid = (c: number[]) => new Texture(gl, { image: new Uint8Array(c), width: 1, height: 1, generateMipmaps: false, minFilter: gl.NEAREST, magFilter: gl.NEAREST })
  const blank = solid([11, 16, 32, 255]), clear = solid([0, 0, 0, 0])
  const cache = new Map<string, Texture>(), loading = new Map<string, Promise<void>>()
  function fetchTex(name: string) {
    if (!loading.has(name)) loading.set(name, (async () => {
      const img = new Image()
      img.src = url(name)
      await img.decode()
      cache.set(name, new Texture(gl, { image: img, generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR }))
    })().catch(() => void loading.delete(name)))
    return loading.get(name)!
  }
  const tex = (name: string, fall = blank) => { const t = cache.get(name); if (!t) void fetchTex(name); return t ?? fall }

  const geometry = new Triangle(gl)
  const flow = new Flowmap(gl, { size: 96, falloff: 0.22, dissipation: 0.94, alpha: 0.8 })
  const V = (value: unknown) => ({ value }) as { value: any }
  const heroU = { tSky: V(blank), tFar: V(clear), tCas: V(clear), tMid: V(clear), tFore: V(clear), tSit: V(clear), tFlow: flow.uniform, uRes: V([1, 1]), uPar: V([0, 0]), uTime: V(0), uWind: V(0), uPush: V(0), uCloud: V(0), uPaper: V(1), uInk: V(2), uReveal: V(1), uSit: V(0), uScarf: V(1), uPost: V(1), uMist: V(MIST.night) }
  const hero = new Mesh(gl, { geometry, program: new Program(gl, { vertex: quadVert, fragment: heroFrag, uniforms: heroU, depthTest: false }) })
  const target = () => new RenderTarget(gl, { width: 2, height: 2, depth: false })
  let heroNow = target(), heroOld = target()
  const sceneU = { tA: V(blank), tB: V(blank), tFlow: flow.uniform, uRes: V([1, 1]), uPar: V([0, 0]), uCut: V([0.5, 0.5]), uDolA: V(0), uDolB: V(0), tDA: V(clear), tDB: V(clear), tLA: V(blank), tLB: V(blank), uLitA: V(0), uLitB: V(0), uSwayA: V(0), uSwayB: V(0), uWind: V(0), uShockAmp: V(1), uHeroA: V(1), uHeroB: V(1), uP: V(0), uMode: V(0), uTime: V(0), uVel: V(0), uSlash: V(0), uAngle: V(0.42), uChroma: V(0), uShock: V(0), uShockAt: V([0.5, 0.5]), uHaze: V(0), uLens: V(0), uDim: V(1), uWhip: V(0), uPost: V(1), uFlash: V(0), uRays: V(0) }
  const scene = new Mesh(gl, { geometry, program: new Program(gl, { vertex: quadVert, fragment: sceneFrag, uniforms: sceneU, depthTest: false }) })

  // ambient particles
  const COUNT = mobile ? 70 : 150
  const ambU = { uTime: V(0), uDrift: V(0), uDpr: V(1), uAlpha: V(1), uType: V(0) }
  const points = (geo: Geometry, vertex: string, uniforms: Record<string, unknown>) => new Mesh(gl, { mode: gl.POINTS, geometry: geo, frustumCulled: false, program: new Program(gl, { vertex, fragment: pointFrag, uniforms: uniforms as any, transparent: true, depthTest: false, depthWrite: false }) })
  const ambGeo = new Geometry(gl, { seed: { size: 4, data: new Float32Array(COUNT * 4).map(() => Math.random()) } })
  const ambient = points(ambGeo, ambientVert, ambU)
  // pooled bursts
  const bData = new Float32Array(BURST * 4), bLook = new Float32Array(BURST * 2), bRes = V([1, 1])
  const live = Array.from({ length: BURST }, () => ({ life: 0, vx: 0, vy: 0, spin: 0, g: 0 }))
  const bGeo = new Geometry(gl, { data: { size: 4, data: bData, usage: gl.DYNAMIC_DRAW }, look: { size: 2, data: bLook, usage: gl.DYNAMIC_DRAW } })
  const bursts = points(bGeo, burstVert, { uDpr: ambU.uDpr, uRes: bRes })
  let bn = 0
  function emit(type: number, x: number, y: number, count: number, speed: number, life: number, g: number, sz = 10, vel?: [number, number]) {
    for (let k = 0; k < count; k++) {
      const i = bn++ % BURST, a = Math.random() * 6.28, s = speed * (0.3 + Math.random() * 0.7)
      Object.assign(live[i], { life: life * (0.6 + Math.random() * 0.4), vx: vel ? vel[0] : Math.cos(a) * s, vy: vel ? vel[1] : Math.sin(a) * s, spin: (Math.random() - 0.5) * 8, g })
      bData.set([x + (Math.random() - 0.5) * 16, y + (Math.random() - 0.5) * 16, sz * (0.6 + Math.random() * 0.8), a], i * 4)
      bLook.set([type, 1], i * 2)
    }
  }
  function birds(x: number, y: number) {
    for (let k = 0; k < 14; k++) emit(SPRITE.bird, x + (Math.random() - 0.5) * 180, y + (Math.random() - 0.5) * 70, 1, 0, 3.4, -18, 22, [-70 - Math.random() * 120, -30 - Math.random() * 60])
  }

  // ---------- size and quality ----------
  let level = 0, W = 1, H = 1
  let tops: number[] = []
  function measure() { tops = SCENES.map((s) => { const el = document.getElementById(s.id); return el ? el.getBoundingClientRect().top + scrollY : 1e9 }) }
  function resize() {
    W = innerWidth; H = innerHeight
    const dpr = Math.min(devicePixelRatio, mobile ? 1.25 : 1.75) * LEVELS[level][0] * (settings.get().effects === 'balanced' ? 0.75 : 1)
    renderer.dpr = dpr
    renderer.setSize(W, H)
    for (const rt of [heroNow, heroOld]) rt.setSize(Math.max(2, Math.round(W * dpr)), Math.max(2, Math.round(H * dpr)))
    heroU.uRes.value = sceneU.uRes.value = bRes.value = [W, H]
    ambU.uDpr.value = dpr
    flow.aspect = W / H
    measure()
  }
  let win: number[] = [], cool = 0
  function watch(dt: number, now: number) {
    if (dt > 0.25) return // a hidden tab or a long task, not a slow frame
    win.push(dt)
    if (win.length < 60) return
    const avg = win.reduce((a, b) => a + b, 0) / win.length
    win = []
    document.documentElement.dataset.frame = (avg * 1000).toFixed(1)
    if (avg > 0.02 && level < LEVELS.length - 1 && now > cool) { level++; cool = now + 2; resize(); document.documentElement.dataset.fx = String(level) }
  }

  let px = 0, py = 0, drift = 0, lastDraw = 0, lastScroll = 0, ready = false, bolt = 9, birdCool = 0, walk = 0, air = 0, airAlpha = 1, smokeAt = 0
  // ---------- hero ----------
  let time: Time = 'night', wash = 1, lastT = 0
  const slots = [heroU.tSky, heroU.tFar, heroU.tCas, heroU.tMid, heroU.tFore]
  const setLayers = (t: Time) => { LAYERS.forEach((l, i) => { slots[i].value = tex(`hero-${t}-${l}`, i ? clear : blank) }); heroU.uMist.value = MIST[t]; time = t }
  const loadLayers = (t: Time) => Promise.all(LAYERS.map((l) => fetchTex(`hero-${t}-${l}`)))
  async function setTime(t: Time) {
    await loadLayers(t)
    if (t === time) return
    drawHero(lastT) // freeze the outgoing light, then bleed the new one over it
    ;[heroNow, heroOld] = [heroOld, heroNow]
    setLayers(t)
    const w = { v: 0 }
    wash = 0
    gsap.to(w, { v: 1, duration: 1.8, ease: 'sine.inOut', onUpdate: () => { wash = w.v }, onComplete: () => { wash = 1 } })
  }
  function drawHero(t: number) {
    heroU.uTime.value = t; heroU.uWind.value = u.wind; heroU.uPush.value = u.push + walk * 1.7; heroU.uCloud.value = u.cloud; heroU.uPaper.value = u.paper
    heroU.uInk.value = u.ink; heroU.uReveal.value = u.reveal; heroU.uScarf.value = u.scarf; heroU.uPost.value = LEVELS[level][2]; heroU.uPar.value = [u.px, u.py]
    const sit = u.sit > 0.01 ? tex(`hero-${time}-sit`, clear) : clear
    heroU.tSit.value = sit
    heroU.uSit.value = sit === clear ? 0 : u.sit
    renderer.render({ scene: hero, target: heroNow })
  }

  // ---------- scene choice ----------
  const over: Record<string, string> = { battlement: 'battlement', tower: 'tower' }
  let trans: { key: string; from: string; p: number } | null = null
  let trip: { to: string; mid: boolean } | null = null
  const artOf = (i: number) => (i < 0 ? 'hero' : over[SCENES[i].id] ?? SCENES[i].art)
  function setArt(key: 'battlement' | 'tower', art: string) {
    if (over[key] === art) return
    void fetchTex(art).then(() => {
      const t = { key, from: over[key], p: 0 }
      over[key] = art
      trans = t
      gsap.to(t, { p: 1, duration: key === 'battlement' ? 1.1 : 2.2, ease: key === 'battlement' ? 'power1.in' : 'sine.inOut', onComplete: () => { if (trans === t) trans = null } })
    })
  }
  const bind = (slot: 'A' | 'B', name: string) => {
    const isHero = name === 'hero'
    ;(slot === 'A' ? sceneU.tA : sceneU.tB).value = isHero ? heroNow.texture : tex(name)
    ;(slot === 'A' ? sceneU.uHeroA : sceneU.uHeroB).value = isHero ? 1 : 0
    const plain = isHero || mobile || !LEVELS[level][2], alt = plain ? undefined : LIT[name]
    const at = alt ? tex(alt) : blank
    ;(slot === 'A' ? sceneU.tDA : sceneU.tDB).value = plain ? clear : tex(`${name}-d`, clear)
    ;(slot === 'A' ? sceneU.tLA : sceneU.tLB).value = at
    ;(slot === 'A' ? sceneU.uLitA : sceneU.uLitB).value = at === blank ? 0 : name === 'tower' ? Math.min(0.95, u.flash * 6.5) : 0.14 + 0.13 * Math.sin(lastT * 9.1) * Math.sin(lastT * 5.3 + 1) + 0.10 * Math.sin(lastT * 17.7)
    ;(slot === 'A' ? sceneU.uSwayA : sceneU.uSwayB).value = SWAY[name] ?? 0
  }

  // ---------- pointer ----------
  let mx = innerWidth / 2, my = innerHeight / 2, lx = -1, ly = -1, idle = 0
  const move = (e: PointerEvent) => {
    mx = e.clientX; my = e.clientY; idle = 0
    if (lx < 0) { lx = mx; ly = my }
    flow.mouse.set(mx / W, 1 - my / H)
    if (e.pointerType === 'mouse') flow.velocity.set((mx - lx) * 0.12, -(my - ly) * 0.12)
    // a fast sweep over foliage knocks leaves loose
    if (Math.hypot(mx - lx, my - ly) > 46 && ui.get().section === 'opening' && my < H * 0.36 && mx > W * 0.6) emit(SPRITE.leaf, mx, my, 5, 130, 2.4, 60, 13)
    lx = mx; ly = my
  }
  addEventListener('pointermove', move, { passive: true })
  addEventListener('resize', resize)
  const ro = new ResizeObserver(measure)
  ro.observe(document.querySelector('main')!)

  function frame(now: number, dt: number) {
    if (document.hidden || !ready) return
    idle += dt
    const { section: sec, beacon, dialog } = ui.get(), sy = scrollY, moved = Math.abs(sy - lastScroll) > 0.5
    lastScroll = sy
    // The duel and the rooftop run own the screen and their own canvas; this one rests.
    if (dialog === 'duel' || dialog === 'run' || dialog === 'bridge' || dialog === 'ridges' || ui.get().grove) return
    // 30fps while nothing is happening and someone is probably reading
    const quiet = !moved && idle > 0.6 && !trip && !trans && u.slash === 0 && u.shock === 0 && u.reveal >= 1 && wash >= 1
    if (quiet && now - lastDraw < 0.03) return
    if (!quiet) watch(dt, now)
    const d = Math.min(0.05, now - lastDraw)
    lastDraw = now; lastT = now % 600
    drift += u.wind * d * 0.12
    const q = LEVELS[level], bal = settings.get().effects === 'balanced'
    px += ((0.5 - mx / W) * 48 - px) * 0.1; py += ((my / H - 0.5) * 30 - py) * 0.1
    if (!mobile) { u.px = px; u.py = py }
    u.cloud = Math.max(0, Math.sin(now * 0.13)) ** 6
    u.vel *= 0.92

    let i = -1, p = 0
    for (let k = 0; k < tops.length; k++) { const t = (sy + H * 0.92 - tops[k]) / (H * 0.74); if (t >= 1) i = k; else { p = Math.max(0, t); break } }
    // one long walk forward: slow inside a place, quick through to the next
    const inside = i < 0 ? 0 : Math.max(0, Math.min(1, (sy - tops[i]) / Math.max(H, (tops[i + 1] ?? document.documentElement.scrollHeight) - tops[i] - H)))
    walk = i < 0 ? p * p : 0
    sceneU.uDolA.value = inside * 0.3 + p * p * 1.1; sceneU.uDolB.value = 0
    let mode: number = SCENES[i + 1]?.mode ?? 0
    let a = artOf(i), b = p > 0 ? artOf(i + 1) : a, pp = p
    if (trans && i >= 0 && SCENES[i].id === trans.key && p === 0) { a = trans.from; b = over[trans.key]; sceneU.uDolB.value = sceneU.uDolA.value; pp = trans.p; mode = trans.key === 'battlement' ? 6 : 0 }
    if (trip) { a = b = trip.mid ? trip.to : a; pp = 0; sceneU.uDolA.value = 0 }
    if (i + 1 < SCENES.length && sy > H * 0.3) tex(artOf(i + 1)) // one scene ahead

    if (a === 'hero' || b === 'hero') drawHero(lastT)
    if (!mobile && !bal && q[2]) { flow.update(); flow.velocity.set(0, 0) }
    bind('A', a); bind('B', b)
    if (wash < 1 && a === 'hero' && b === 'hero') { sceneU.tA.value = heroOld.texture; pp = wash; mode = 0 }
    sceneU.uP.value = pp; sceneU.uMode.value = mode; sceneU.uTime.value = lastT
    sceneU.uVel.value = u.vel; sceneU.uSlash.value = u.slash; sceneU.uAngle.value = u.angle; sceneU.uCut.value = [u.cutX, u.cutY]; sceneU.uChroma.value = bal ? 0 : u.chroma
    sceneU.uShock.value = u.shock; sceneU.uShockAt.value = [u.shockX, u.shockY]; sceneU.uShockAmp.value = u.shockAmp; sceneU.uWind.value = u.wind; sceneU.uWhip.value = u.whip; sceneU.uPost.value = bal || mobile ? 0 : q[2]
    sceneU.uPar.value = [u.px, u.py]
    const storm = sec === 'tower' && !beacon
    sceneU.uHaze.value = sec === 'forge' ? 1 : sec === 'battlement' && over.battlement === 'battlement' ? 0.6 : 0
    sceneU.uLens.value = storm ? 1 : 0
    sceneU.uRays.value = sec === 'archive' ? 1 : 0
    // rare, soft lightning: one slow swell, 10 to 18 seconds apart
    if (storm && now > bolt) { bolt = now + 10 + Math.random() * 8; gsap.timeline().to(u, { flash: 0.14, duration: 0.25, ease: 'sine.out' }).to(u, { flash: 0, duration: 1.2, ease: 'sine.in' }) }
    sceneU.uFlash.value = u.flash * (mobile ? 1 : 0.25)
    u.dim += ((sec === 'opening' || trip ? 1 : sec === 'territory' ? 0.5 : 0.86) - u.dim) * 0.06
    sceneU.uDim.value = u.dim
    if (u.shake > 0.05) canvas.style.transform = `translate(${(Math.random() - 0.5) * u.shake * 2}px,${(Math.random() - 0.5) * u.shake * 2}px)`
    else if (canvas.style.transform) canvas.style.transform = ''
    renderer.render({ scene })

    // one ambient system, plus the burst pool
    const { weather } = settings.get()
    let type = AMBIENT[sec] ?? 6
    if (sec === 'opening') type = u.sit > 0.5 ? 5 : weather === 'rain' ? 3 : weather === 'snow' ? 2 : weather === 'leaves' ? 0 : weather === 'clear' ? 6 : time === 'snow' ? 2 : time === 'dawn' ? 1 : 0
    if (sec === 'tower' && beacon) type = 5
    const { weather: sky } = settings.get(), indoors = sec === 'forge' || sec === 'archive'
    if (sec === 'battlement') type = CONTRACT[over.battlement] ?? type
    if (sky !== 'auto' && !indoors && sec !== 'opening') type = sky === 'rain' ? 3 : sky === 'snow' ? 2 : sky === 'leaves' ? 0 : 6
    // one kind of air thins out before the next arrives
    airAlpha = Math.max(0, Math.min(1, airAlpha + (air === type ? d : -d) * 2.5))
    if (airAlpha === 0) air = type
    ambU.uType.value = air; ambU.uTime.value = now % 3600; ambU.uDrift.value = drift; ambU.uAlpha.value = u.reveal >= 1 ? airAlpha : 0
    ambGeo.setDrawRange(0, Math.round(COUNT * q[1] * (SHARE[air] ?? 1)))
    renderer.render({ scene: ambient, clear: false })
    if (storm && Math.random() < 0.5) emit(SPRITE.splash, Math.random() * W, H - 8 - Math.random() * 40, 2, 60, 0.4, 260, 4)
    // what each transition sheds along its edge
    if (pp > 0.05 && pp < 0.95 && moved && q[2] && !trans) {
      const to = SCENES[i + 1]?.id
      const x = Math.random() * W
      if (to === 'dojo') emit(SPRITE.leaf, x, H * 0.2, 1, 160, 1.6, 120, 12)
      if (to === 'forge') emit(SPRITE.spark, x, H, 2, 90, 1.1, -160, 5)
      if (to === 'battlement') emit(SPRITE.spark, x, H * (1 - pp), 2, 60, 1, -140, 5)
      if (to === 'temple') emit(SPRITE.splash, x, Math.random() * H, 2, 120, 0.9, 40, 7)
    }
    // smoke over the burning wall, and a plume of embers from the lit beacon
    if (now > smokeAt && (sec === 'forge' || sec === 'battlement' || (sec === 'tower' && beacon))) {
      smokeAt = now + 0.28
      const w = Math.max(W, (H * 16) / 9) // the lantern's place in the cover-fitted painting
      if (sec === 'tower') emit(SPRITE.spark, W / 2 + w * 0.18, H / 2 - w * 0.12, 3, 40, 1.6, -120, 5)
      else if (sec === 'forge') emit(SPRITE.smoke, W / 2 + w * 0.11, H / 2 - w * 0.02, 1, 0, 4.5, -8, 120, [u.wind * 26, -60])
      else if (over.battlement === 'battlement') emit(SPRITE.smoke, Math.random() * W, H * 0.95, 1, 0, 4, -6, 150, [u.wind * 40, -70])
    }
    // birds scatter when the page is thrown
    if (Math.abs(u.vel) > 0.75 && now > birdCool) { birdCool = now + 6; birds(W * 0.7, H * 0.35) }
    let any = false
    for (let k = 0; k < BURST; k++) {
      const s = live[k]
      if (s.life <= 0) continue
      any = true
      s.life -= d; s.vy += s.g * d; if (bLook[k * 2] === SPRITE.leaf) s.vx += u.wind * 30 * d
      bData[k * 4] += s.vx * d; bData[k * 4 + 1] += s.vy * d; bData[k * 4 + 3] += (bLook[k * 2] === SPRITE.bird ? 1 : s.spin) * d
      bLook[k * 2 + 1] = Math.max(0, Math.min(1, s.life * 2)) * (bLook[k * 2] === SPRITE.smoke ? 0.14 : 1)
    }
    if (any) { bGeo.attributes.data.needsUpdate = true; bGeo.attributes.look.needsUpdate = true; renderer.render({ scene: bursts, clear: false }) }
  }

  resize()
  return {
    frame, emit, birds, setArt, setTime, refresh: resize,
    async begin(t: Time) { await loadLayers(t); setLayers(t); ready = true },
    beginTravel(id: string, art: string) { trip = { to: over[id] ?? art, mid: false }; void fetchTex(trip.to); canvas.dataset.raised = '1' },
    midTravel() { if (trip) trip.mid = true },
    endTravel() { trip = null; delete canvas.dataset.raised },
    destroy() { ready = false; removeEventListener('pointermove', move); removeEventListener('resize', resize); ro.disconnect(); delete canvas.dataset.raised; gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}
