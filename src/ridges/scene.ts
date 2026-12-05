import { Camera, Mesh, Plane, Program, RenderTarget, Renderer, Texture, Transform, Triangle, Vec3 } from 'ogl'
import * as S from './shaders'

const MAX = 16, K = 0.42, GAP = 3.4, V = (value: any) => ({ value })
export type Peak = { h: number }
/** Mountains from surprisal, at dusk. `onLabels` gets each peak's screen position every frame. Throws without WebGL 2. */
export function createRidges(canvas: HTMLCanvasElement, onLabels: (pts: { x: number; y: number; on: boolean }[], water: { x: number; y: number }) => void) {
  const renderer = new Renderer({ canvas, webgl: 2, antialias: true, dpr: Math.min(devicePixelRatio, 1.5) })
  const gl = renderer.gl as WebGL2RenderingContext & typeof renderer.gl
  if (!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) throw new Error('no float targets')
  const camera = new Camera(gl, { fov: 40, near: 0.1, far: 300 }), scene = new Transform()
  const target = new RenderTarget(gl, { width: 2, height: 2, type: gl.HALF_FLOAT, internalFormat: gl.RGBA16F })
  // x, height, rise per peak, one texel each (this renderer cannot take array uniforms)
  const data = new Float32Array(MAX * 4), peaks = new Texture(gl, { image: data, width: MAX, height: 1, type: gl.FLOAT, format: gl.RGBA, internalFormat: gl.RGBA32F, minFilter: gl.NEAREST, magFilter: gl.NEAREST, generateMipmaps: false, flipY: false })
  const sunDir = new Vec3(-0.55, 0.22, -0.8).normalize()
  const time = V(0), n = V(0), water = V(-2), sun = V([sunDir[0], sunDir[1], sunDir[2]])
  const shared = { tPeaks: V(peaks), uN: n, uK: V(K), uWater: water, uTime: time, uSun: sun }
  const land = new Plane(gl, { width: 90, height: 70, widthSegments: 300, heightSegments: 230 })
  const flat = (g: Plane) => { const p = g.attributes.position.data as Float32Array; for (let i = 0; i < p.length; i += 3) { p[i + 2] = -p[i + 1]; p[i + 1] = 0 } g.attributes.position.needsUpdate = true; return g }
  new Mesh(gl, { geometry: flat(land), program: new Program(gl, { vertex: S.landVert, fragment: S.landFrag, uniforms: shared, cullFace: false as never }), frustumCulled: false }).setParent(scene)
  new Mesh(gl, { geometry: flat(new Plane(gl, { width: 600, height: 600 })), program: new Program(gl, { vertex: S.waterVert, fragment: S.waterFrag, uniforms: shared, cullFace: false as never }), renderOrder: 2, frustumCulled: false }).setParent(scene)
  const finU = { tS: V(target.texture), uRes: V([1, 1]), uSunAt: V([0.3, 0.4]), uTime: time }
  const finish = new Mesh(gl, { geometry: new Triangle(gl), program: new Program(gl, { vertex: S.quadVert, fragment: S.finishFrag, uniforms: finU, depthTest: false }) })
  let W = 1, H = 1
  function resize() {
    const box = canvas.parentElement!
    W = box.clientWidth; H = box.clientHeight
    renderer.setSize(W, H); target.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight)
    camera.perspective({ aspect: W / Math.max(1, H) }); finU.uRes.value = [gl.drawingBufferWidth, gl.drawingBufferHeight]
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas.parentElement!)
  resize()
  let heights: number[] = [], rise: number[] = [], born = 0, level = 0, yaw = 0.25, drag = 0, raf = 0, alive = true, last = performance.now(), still = false
  const frame = (now: number) => {
    if (!alive) return
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (document.hidden) return
    time.value = now / 1000
    const age = (now - born) / 1000
    heights.forEach((h, i) => { rise[i] = still ? 1 : Math.min(1, Math.max(0, (age - i * 0.32) / 0.9)) ; const r = rise[i]; data.set([(i - (heights.length - 1) / 2) * GAP, h, r * r * (3 - 2 * r), 0], i * 4) })
    peaks.needsUpdate = true
    // the water rises to the mean once every ridge stands
    const done = heights.length ? Math.min(1, Math.max(0, (age - heights.length * 0.32 - 0.6) / 1.6)) : 0
    water.value += ((-1.4 + (level * K + 1.4) * (still ? 1 : done)) - water.value) * Math.min(1, dt * 4)
    if (!drag && !still) yaw += dt * 0.05
    // on a narrow screen, step back until the whole range fits across
    const span = Math.max(14, heights.length * GAP * 1.05), r = Math.max(span * 1.05 + 6, (span / 2 + 3) / (Math.tan((20 * Math.PI) / 180) * (W / H)) * 0.8)
    camera.position.set(Math.sin(yaw) * r, 4 + span * 0.32, Math.cos(yaw) * r); camera.lookAt([0, 2.2, 0]); camera.updateMatrixWorld()
    const sp = new Vec3(...[camera.position[0] + sunDir[0] * 200, camera.position[1] + sunDir[1] * 200, camera.position[2] + sunDir[2] * 200]); camera.project(sp)
    finU.uSunAt.value = [sp[0] * 0.5 + 0.5, sp[1] * 0.5 + 0.5]
    gl.clearColor(0, 0, 0, 1000)
    renderer.render({ scene, camera, target }); renderer.render({ scene: finish })
    const at = (x: number, y: number, z: number) => { const v = new Vec3(x, y, z); camera.project(v); return { x: (v[0] * 0.5 + 0.5) * W, y: (0.5 - v[1] * 0.5) * H } }
    onLabels(heights.map((h, i) => ({ ...at((i - (heights.length - 1) / 2) * GAP, h * K * rise[i] + 0.6, 0), on: rise[i] > 0.95 })), at(-(heights.length / 2) * GAP - 2, water.value + 0.3, 3))
  }
  raf = requestAnimationFrame(frame)
  return {
    show(hs: number[], mean: number, calm: boolean) { heights = hs.slice(0, MAX); rise = heights.map(() => 0); level = mean; n.value = heights.length; born = performance.now(); still = calm },
    turn(dx: number) { yaw += dx * 0.006 },
    hold(on: boolean) { drag = on ? 1 : 0 },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}
