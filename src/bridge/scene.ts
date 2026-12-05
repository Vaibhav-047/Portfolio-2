import { Box, Camera, Geometry, Mesh, Program, RenderTarget, Renderer, Texture, Transform, Triangle } from 'ogl'
import * as S from './shaders'

const N = 128, STEP = 1.1, V = (value: any) => ({ value })
/** A night river, a walkway into the mist, and a lantern for every piece of the reply. Throws when WebGL 2 is missing. */
export function createBridge(canvas: HTMLCanvasElement) {
  const renderer = new Renderer({ canvas, webgl: 2, antialias: false, dpr: Math.min(devicePixelRatio, 1.5) })
  const gl = renderer.gl as WebGL2RenderingContext & typeof renderer.gl
  if (!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) throw new Error('no float targets')
  const camera = new Camera(gl, { fov: 50, near: 0.1, far: 120 }), scene = new Transform()
  const target = new RenderTarget(gl, { width: 2, height: 2, type: gl.HALF_FLOAT, internalFormat: gl.RGBA16F })
  const lampData = new Float32Array(N * 4), lit = new Float32Array(N), n = V(0), time = V(0)
  // lamp positions and brightness, one texel each: this renderer cannot take an array uniform
  const lampTex = new Texture(gl, { image: lampData, width: N, height: 1, type: gl.FLOAT, format: gl.RGBA, internalFormat: gl.RGBA32F, minFilter: gl.NEAREST, magFilter: gl.NEAREST, generateMipmaps: false, flipY: false })
  const lamps = V(lampTex)
  const lightU = { tLamps: lamps, uN: n }
  const wood = new Program(gl, { vertex: S.solidVert, fragment: S.woodFrag, uniforms: lightU })
  const rope = new Program(gl, { vertex: S.solidVert, fragment: S.ropeFrag, uniforms: lightU })
  const box = new Box(gl)
  const put = (p: Program, x: number, y: number, z: number, sx: number, sy: number, sz: number) => { const m = new Mesh(gl, { geometry: box, program: p }); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.setParent(scene) }
  const len = N * STEP + 14
  put(wood, 0, 0.5, -len / 2 + 4, 2.2, 0.12, len)
  for (let z = 4; z > -len + 4; z -= STEP * 2) for (const x of [-1.15, 1.15]) { put(wood, x, 0.2, z, 0.14, 2.8, 0.14); put(wood, x, 1.62, z, 0.1, 0.1, 0.1) }
  for (const x of [-1.15, 1.15]) put(rope, x, 1.55, -len / 2 + 4, 0.035, 0.035, len)
  // lanterns hang from the rails, side to side
  const pos = new Float32Array(N * 3), ids = new Float32Array(N)
  for (let i = 0; i < N; i++) { const x = i % 2 ? 1.15 : -1.15, z = 2 - i * STEP; pos.set([x, 1.25, z], i * 3); ids[i] = i; lampData.set([x, 1.25, z, 0], i * 4) }
  const lampP = new Program(gl, { vertex: S.lampVert, fragment: S.lampFrag, uniforms: { tLamps: lamps, uPx: V(1), uTime: time }, transparent: true, depthWrite: false })
  new Mesh(gl, { mode: gl.POINTS, geometry: new Geometry(gl, { pos: { size: 3, data: pos }, id: { size: 1, data: ids } }), program: lampP, frustumCulled: false, renderOrder: 9 }).setParent(scene)
  const finU = { tS: V(target.texture), uRes: V([1, 1]), uTime: time, uHor: V(0.42), uExpo: V(1.2) }
  const finish = new Mesh(gl, { geometry: new Triangle(gl), program: new Program(gl, { vertex: S.quadVert, fragment: S.finishFrag, uniforms: finU, depthTest: false }) })
  const px = lampP.uniforms.uPx
  function resize() {
    // the renderer pins the canvas to pixel sizes, so measure the box it sits in
    const box_ = canvas.parentElement!, w = box_.clientWidth, h = box_.clientHeight
    renderer.setSize(w, h)
    target.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight)
    camera.perspective({ aspect: w / Math.max(1, h) })
    finU.uRes.value = [gl.drawingBufferWidth, gl.drawingBufferHeight]
    px.value = gl.drawingBufferHeight / (2 * Math.tan((50 * Math.PI) / 360))
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas.parentElement!)
  resize()
  let shown = 0, camZ = 5, raf = 0, alive = true, last = performance.now()
  const frame = (now: number) => {
    if (!alive) return
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (document.hidden) return
    time.value = now / 1000
    for (let i = 0; i < N; i++) lampData[i * 4 + 3] += (lit[i] - lampData[i * 4 + 3]) * Math.min(1, dt * 7)
    lampTex.needsUpdate = true
    n.value = Math.min(N, shown + 3)
    camZ += (5 - Math.max(0, shown - 6) * STEP - camZ) * Math.min(1, dt * 1.2)
    camera.position.set(Math.sin(now / 4000) * 0.12, 1.7, camZ); camera.lookAt([0, 1.35, camZ - 10])
    // the horizon line the river mirrors about
    finU.uHor.value = 0.5 - (0.35 / Math.tan((25 * Math.PI) / 180)) * 0.5
    gl.clearColor(0, 0, 0, 1000)
    renderer.render({ scene, camera, target })
    renderer.render({ scene: finish })
  }
  raf = requestAnimationFrame(frame)
  return {
    /** Lantern i lights; gaps stay dark. */
    light(i: number, on: boolean) { if (i < N) { lit[i] = on ? 1 : 0; shown = Math.max(shown, i + 1) } },
    reset() { lit.fill(0); shown = 0 },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}
