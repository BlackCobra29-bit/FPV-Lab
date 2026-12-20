import * as T from 'three'
import { get, useLab } from './state'
export function course(canvas: HTMLCanvasElement) {
  const r = new T.WebGLRenderer({ canvas, antialias: true })
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(73, 2, 0.1, 600)
  let seed = 52
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const sky = document.createElement('canvas')
  sky.width = 4
  sky.height = 256
  let ctx = sky.getContext('2d')!,
    grad = ctx.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#4b9ee0')
  grad.addColorStop(0.52, '#ffeccc')
  grad.addColorStop(1, '#ffffff')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 4, 256)
  scene.background = new T.CanvasTexture(sky)
  scene.background.colorSpace = T.SRGBColorSpace
  scene.fog = new T.FogExp2(0xc1d7e4, 0.008)
  scene.add(new T.HemisphereLight(0xe7f4ff, 0xf9d791, 1.55))
  let dir = new T.DirectionalLight(0xffefce, 2.24)
  dir.position.set(-10, 6, -3)
  scene.add(dir)
  let ground = new T.PlaneGeometry(420, 410, 120, 130)
  ground.rotateX(-Math.PI / 2)
  ground.translate(0, 0, -70)
  let pos = ground.attributes.position,
    colors = []
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i),
      z = pos.getZ(i),
      edge = Math.max(Math.abs(x) - 27, -z - 138, 0),
      h =
        edge * (0.32 + 0.12 * Math.sin(x / 18 + z / 28) + rand() * 0.18) +
        rand() * 0.19
    pos.setY(i, h)
    let color = new T.Color(
      h > 45
        ? 0xf5faff
        : h > 4
          ? 0x52687e
          : Math.abs(x) < 2
            ? 0xcbb480
            : 0x91a955,
    ).multiplyScalar(0.79 + rand() * 0.34)
    colors.push(...color.toArray())
  }
  ground.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  ground.computeVertexNormals()
  scene.add(
    new T.Mesh(
      ground,
      new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
    ),
  )
  let trees = new T.InstancedMesh(
    new T.ConeGeometry(1, 4, 7),
    new T.MeshStandardMaterial({ flatShading: true }),
    1400,
  )
  let o = new T.Object3D()
  for (let i = 0; i < 700; i++) {
    let x = (i % 2 ? 1 : -1) * (7 + rand() * 43),
      z = 56 - rand() * 216,
      h = 0.7 + rand() * 1.9,
      col = new T.Color(0x164035).multiplyScalar(0.62 + rand())
    for (let j = 0; j < 2; j++) {
      o.position.set(x, (1.5 + j) * h, z)
      o.scale.setScalar(h * (1 - j * 0.22))
      o.updateMatrix()
      trees.setMatrixAt(i * 2 + j, o.matrix)
      trees.setColorAt(i * 2 + j, col)
    }
  }
  scene.add(trees)
  const gate = new T.BoxGeometry(),
    mats = [0xf9530a, 0xffffff, 0x1a2535].map(
      (color) => new T.MeshStandardMaterial({ color }),
    )
  for (let z = 18; z > -130; z -= 24) {
    for (let j of [-1, 1])
      for (let k = 0; k < 8; k++) {
        const bar = new T.Mesh(gate, mats[k === 1 ? 2 : k % 3 === 0 ? 1 : 0])
        bar.position.set(j * 3.55, k * 0.78 + 0.39, z)
        bar.scale.set(0.49, 0.79, 0.5)
        scene.add(bar)
      }
    for (let j = -5; j <= 5; j++) {
      let bar = new T.Mesh(gate, mats[Math.abs(j) === 4 ? 1 : 0])
      bar.position.set(j * 0.68, 6.3, z)
      bar.scale.set(0.69, 0.65, 0.51)
      scene.add(bar)
    }
  }
  function render() {
    let s = get(),
      [yaw, throttle, roll, pitch] = s.sticks,
      t = s.time
    let a = canvas.clientWidth,
      b = canvas.clientHeight
    if (!a || !b) return
    let scale = s.low ? 1 : 1.4
    if (
      canvas.width !== Math.floor(a * scale) ||
      canvas.height !== Math.floor(b * scale)
    )
      r.setSize(a * scale, b * scale, false)
    cam.aspect = a / b
    cam.updateProjectionMatrix()
    cam.position.set(
      sin(t * 12) * 1.1 + roll * 2,
      3.4 + throttle * 2 + sin(t * 17) * 0.55,
      28 - 120 * t - pitch * 4,
    )
    cam.rotation.set(
      -0.09 - pitch * 0.3,
      -yaw * 0.62 + sin(t * 12) * 0.09,
      roll * 0.47 + (s.page === 5 ? 0 : sin(t * 19 + 0.4) * 0.14),
      'YXZ',
    )
    if (s.demo === 'Goggle view') {
      // FPV headsets can present the same monocular signal to both eyes.
      cam.aspect = a / (2 * b)
      cam.updateProjectionMatrix()
      let half = canvas.width / 2
      r.setViewport(0, 0, half, canvas.height)
      r.render(scene, cam)
      r.autoClear = false
      r.setViewport(half, 0, half, canvas.height)
      r.render(scene, cam)
      r.autoClear = true
    } else {
      r.setViewport(0, 0, canvas.width, canvas.height)
      r.render(scene, cam)
    }
  }
  const sin = Math.sin
  const ob = new ResizeObserver(render)
  ob.observe(canvas)
  const unsubscribe = useLab.subscribe((s, p) => {
    if (s.time !== p.time || s.sticks !== p.sticks || s.low !== p.low) render()
  })
  render()
  return () => {
    unsubscribe()
    ob.disconnect()
    if (scene.background instanceof T.Texture) scene.background.dispose()
    scene.traverse((m) => {
      if (m instanceof T.Mesh) {
        m.geometry.dispose()
        m.material.dispose()
      }
    })
    trees.dispose()
    r.dispose()
    r.forceContextLoss()
  }
}
