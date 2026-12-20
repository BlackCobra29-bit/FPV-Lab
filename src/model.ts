import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export type Point = [number, number, number]
export const V = (...a: Point) => new T.Vector3(...a)
const pi = Math.PI,
  tau = 2 * pi
type Mat = T.MeshStandardMaterial
type Node = T.Object3D
export interface Part {
  g: T.Group
  id: string
  base: T.Vector3
  delta: T.Vector3
  center: T.Vector3
  size: T.Vector3
  rotor?: T.Group
  spin: number
  external: boolean
  materials: Mat[]
  leader: T.Line
}
function texture(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
  repeat = 1,
) {
  let canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.setScalar(repeat)
  tex.anisotropy = 4
  return tex
}
export function build(progress: (n: number) => void) {
  const root = new T.Group(),
    parts: Part[] = [],
    geos = new Map<string, T.BufferGeometry>(),
    mats = new Set<Mat>()
  function mat(
    color: string,
    metalness = 0.1,
    roughness = 0.5,
    map: T.Texture | null = null,
  ) {
    const m = new T.MeshStandardMaterial({ color, metalness, roughness, map })
    mats.add(m)
    return m
  }
  const carbonTex = texture(
    128,
    128,
    (c) => {
      for (let x = 0; x < 128; x += 16)
        for (let y = 0; y < 128; y += 16) {
          let vert = ((x + y) / 16) % 4 < 2
          let gr = c.createLinearGradient(
            x,
            y,
            x + (vert ? 16 : 0),
            y + (vert ? 0 : 16),
          )
          gr.addColorStop(0, '#14161b')
          gr.addColorStop(0.45, vert ? '#484b51' : '#292c34')
          gr.addColorStop(1, '#0e1216')
          c.fillStyle = gr
          c.fillRect(x, y, 16, 16)
          c.fillStyle = '#05060844'
          for (let j = 0; j < 16; j += 3)
            c.fillRect(
              x + (vert ? j : 0),
              y + (vert ? 0 : j),
              vert ? 1 : 16,
              vert ? 16 : 1,
            )
        }
    },
    0.085,
  )
  const carbon = mat('#ffffff', 0.38, 0.38, carbonTex),
    black = mat('#14161c', 0.58, 0.32),
    rubber = mat('#141519', 0, 0.78),
    gun = mat('#373c46', 0.77, 0.27),
    silver = mat('#a9b3bd', 0.86, 0.25),
    dark = mat('#07090f', 0.12, 0.38),
    copper = mat('#e4712d', 0.78, 0.25),
    gold = mat('#ffc359', 0.78, 0.29),
    orange = mat('#ff5500', 0.14, 0.36),
    red = mat('#cc1810'),
    yellow = mat('#ffac00'),
    white = mat('#edeff2'),
    pcb = mat('#153632', 0.2, 0.52),
    glass = mat('#101935', 0.62, 0.09),
    blue = mat('#2674ba', 0.7, 0.2)
  const resin = mat('#ff6000', 0.38, 0.235)
  resin.transparent = true
  resin.opacity = 0.88
  resin.side = T.DoubleSide
  resin.depthWrite = false
  const fabric = mat(
    '#ffffff',
    0,
    0.83,
    texture(
      64,
      64,
      (c) => {
        c.fillStyle = '#19191c'
        c.fillRect(0, 0, 64, 64)
        c.fillStyle = '#343538'
        for (let i = 0; i < 64; i += 4)
          for (let j = 0; j < 64; j += 4) c.fillRect(i, j + (i % 8) / 2, 3, 2)
      },
      3,
    ),
  )
  function cached(k: string, f: () => T.BufferGeometry) {
    if (!geos.has(k)) geos.set(k, f())
    return geos.get(k)!
  }
  function add(p: Node, geo: T.BufferGeometry, m: Mat, x = 0, y = 0, z = 0) {
    let a = new T.Mesh(geo, m)
    p.add(a)
    a.position.set(x, y, z)
    return a
  }
  function group(p: Node, x = 0, y = 0, z = 0) {
    let g = new T.Group()
    p.add(g)
    g.position.set(x, y, z)
    return g
  }
  function part(
    id: string,
    x: number,
    y: number,
    z: number,
    dx = 0,
    dy = 0,
    dz = 0,
    external = false,
  ) {
    const g = group(root, x, y, z)
    g.name = id
    const leader = new T.Line(
      new T.BufferGeometry().setFromPoints([
        V(x, y, z),
        V(x + dx, y + dy, z + dz),
      ]),
      new T.LineDashedMaterial({
        color: 0x8993a5,
        dashSize: 3,
        gapSize: 3,
        transparent: true,
        opacity: 0.55,
      }),
    )
    leader.computeLineDistances()
    leader.visible = false
    root.add(leader)
    parts.push({
      g,
      id,
      base: g.position.clone(),
      delta: V(dx, dy, dz),
      center: V(0, 0, 0),
      size: V(0, 0, 0),
      spin: 0,
      external,
      materials: [],
      leader,
    })
    return g
  }
  function box(
    p: Node,
    m: Mat,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
  ) {
    return add(
      p,
      cached('b' + [w, h, d, r], () =>
        r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      ),
      m,
      x,
      y,
      z,
    )
  }
  function cyl(
    p: Node,
    m: Mat,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    n = 32,
    rt = r,
  ) {
    return add(
      p,
      cached('c' + [r, h, n, rt], () => new T.CylinderGeometry(rt, r, h, n)),
      m,
      x,
      y,
      z,
    )
  }
  function ring(
    p: Node,
    m: Mat,
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
  ) {
    let a = add(
      p,
      cached('t' + [r, t], () => new T.TorusGeometry(r, t, 8, 40)),
      m,
      x,
      y,
      z,
    )
    a.rotation.x = pi / 2
    return a
  }
  function wire(p: Node, m: Mat, r: number, ...path: Point[]) {
    return add(
      p,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(path.map((a) => V(...a))),
        Math.max(12, path.length * 5),
        r,
        9,
        false,
      ),
      m,
    )
  }
  function plate(
    p: Node,
    m: Mat,
    y: number,
    h: number,
    points: number[][],
    holes: number[][] = [],
    slots: number[][] = [],
  ) {
    const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)))
    holes.forEach(([x, z, r]) => {
      let a = new T.Path()
      a.absarc(x, -z, r, 0, tau)
      shape.holes.push(a)
    })
    slots.forEach(([x, z, w, l]) => {
      let a = new T.Path()
      a.moveTo(x - w, -z - l)
      a.lineTo(x + w, -z - l)
      a.lineTo(x + w, -z + l)
      a.lineTo(x - w, -z + l)
      a.closePath()
      shape.holes.push(a)
    })
    let geo = new T.ExtrudeGeometry(shape, {
      depth: h - 0.55,
      bevelThickness: 0.28,
      bevelSize: 0.25,
      bevelSegments: 2,
      curveSegments: 12,
    })
    geo.rotateX(-pi / 2)
    return add(p, geo, m, 0, y - h / 2 + 0.27)
  }
  function stamp(
    p: Node,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    text: string,
    bg: string,
    fg: string,
    face = 'side',
  ) {
    let tex = texture(512, 128, (c) => {
      c.fillStyle = bg
      c.fillRect(0, 0, 512, 128)
      c.font = 'italic 900 96px Arial'
      c.textAlign = 'center'
      c.fillStyle = fg
      c.fillText(text, 256, 98, 464)
    })
    let a = add(
      p,
      new T.PlaneGeometry(w, h),
      mat('#ffffff', 0.08, 0.58, tex),
      x,
      y,
      z,
    )
    if (face === 'side') a.rotation.y = pi / 2
    if (face === 'top') a.rotation.set(-pi / 2, 0, pi / 2)
    return a
  }
  function bolt(p: Node, x: number, y: number, z: number, r = 2.4) {
    cyl(p, black, x, y, z, r * 1.15, 0.6)
    cyl(p, gun, x, y + 0.85, z, r, 1.25, 16, r * 0.81)
    cyl(p, dark, x, y + 1.49, z, r * 0.54, 0.1, 6)
  }
  function blade(dir: number) {
    let geo = new T.BufferGeometry(),
      v: number[] = [],
      indices: number[] = [],
      steps = 36,
      sides = 16
    for (let i = 0; i <= steps; i++) {
      let u = i / steps,
        r = 5 + 58 * u,
        chord =
          (5 + 12 * Math.pow(Math.sin(u * 2.6), 0.85)) *
          Math.sqrt(Math.min(1, (1.001 - u) * 12)),
        twist = 0.76 - 0.54 * u,
        bend = 3 * Math.sin(u * pi) - 8 * u ** 4
      for (let j = 0; j < sides; j++) {
        let a = (j / sides) * tau,
          d = (Math.cos(a) * chord) / 2,
          t = Math.sin(a) * (0.55 + 0.35 * (1 - u)) + 0.8 * Math.sin(a) ** 2
        v.push(
          r,
          t * Math.cos(twist) + d * Math.sin(twist) + u * u * 1.8,
          dir * (bend + d * Math.cos(twist) - t * Math.sin(twist)),
        )
        let b = i * sides + j,
          c = i * sides + ((j + 1) % sides)
        if (i < steps) indices.push(b, b + sides, c, c, b + sides, c + sides)
      }
    }
    geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    geo.setIndex(dir > 0 ? indices : indices.reverse())
    geo.computeVertexNormals()
    return geo
  }
  const positions: Point[] = []
  for (let i = 0; i < 4; i++) {
    let x = i % 2 ? 84 : -84,
      z = i < 2 ? 71 : -71,
      dir = x * z > 0 ? 1 : -1,
      angle = Math.atan2(x, z),
      len = Math.hypot(x, z),
      dx = x * 0.31,
      dz = z * 0.31
    positions.push([x, 0, z])
    let arm = part('arms', 0, 0, 0, dx, -34, dz)
    arm.rotation.y = angle
    plate(
      arm,
      carbon,
      0,
      5,
      [
        [-6, 9],
        [6, 9],
        [10, 22],
        [7.5, 51],
        [7, 88],
        [13, len - 7],
        [14, len + 5],
        [8, len + 13],
        [-8, len + 13],
        [-14, len + 5],
        [-13, len - 7],
        [-7, 88],
        [-7.5, 51],
        [-10, 22],
      ],
      [
        [0, 20, 2],
        [0, 34, 2],
        [0, len, 4],
      ],
    )
    let guard = part('mount', x, -2, z, dx, -55, dz)
    guard.rotation.y = angle
    cyl(guard, orange, 0, -2, 0, 15, 3.6, 12)
    cyl(guard, rubber, 0, -4, 0, 11, 2.2, 12)
    for (let k = -1; k <= 1; k++) {
      box(guard, orange, 0, k * 1.2, 13.4, 15, 0.85, 4, 0.4)
    }
    let wireGroup = part('wire', 0, 0, 0, dx, 4, dz)
    wireGroup.rotation.y = angle
    for (let j = -1; j <= 1; j++)
      wire(
        wireGroup,
        j === 1 ? gun : rubber,
        1.15,
        [j * 2.6, 9, 17],
        [j * 2.6, 4, 42],
        [j * 2.6, 4, 86],
        [j * 2, 5, 98],
      )
    for (let j of [49, 82])
      box(wireGroup, rubber, 0, 1.45, j, 15.7, 8.5, 6, 1.3)
    let a = part('motor', x, 2.5, z, dx, 34, dz)
    cyl(a, gun, 0, 1.5, 0, 13.8, 3, 40, 14.2)
    ring(a, orange, 0, 2.8, 0, 13.9, 0.58)
    cyl(a, black, 0, 4, 0, 13.7, 1.1)
    cyl(a, silver, 0, 9, 0, 5, 13)
    for (let j = 0; j < 12; j++) {
      let coil = group(a)
      coil.rotation.y = (j * pi) / 6
      box(coil, gun, 8.5, 9, 0, 6, 8, 3.6, 0.7)
      for (let k = 0; k < 6; k++) {
        let tor = ring(coil, copper, 6.4 + k * 0.85, 9, 0, 2.65, 0.51)
        tor.rotation.z = pi / 2
        tor.scale.x = 1.58
        tor.rotation.set(0, pi / 2, 0)
        tor.scale.set(0.9, 1.57, 1)
      }
    }
    for (let h of [4, 14.7]) {
      ring(a, silver, 0, h, 0, 4.2, 1)
      ring(a, black, 0, h + 0.4, 0, 3.2, 0.45)
    }
    let bell = group(a)
    bell.name = 'Rotor, magnets and shaft'
    parts.at(-1)!.rotor = bell
    parts.at(-1)!.spin = dir
    for (let j = 0; j < 14; j++) {
      let m = group(bell)
      m.rotation.y = (j * tau) / 14
      box(m, j % 2 ? gun : silver, 12.4, 10.2, 0, 1.1, 7.8, 5, 0.24)
    }
    add(
      bell,
      cached('bell', () => new T.CylinderGeometry(14.1, 14.2, 8, 56, 1, true)),
      black,
      0,
      11.7,
      0,
    )
    for (let [y, r, t, m] of [
      [7.7, 14, 0.45, gun],
      [8.4, 14.2, 0.27, silver],
      [14.5, 14.1, 0.55, orange],
      [15.65, 13.7, 0.78, gun],
      [16.35, 12.7, 0.74, black],
    ] as [number, number, number, Mat][])
      ring(bell, m, 0, y, 0, r, t)
    for (let j = 0; j < 7; j++) {
      let spoke = group(bell, 0, 17, 0)
      spoke.rotation.y = (j * tau) / 7
      box(spoke, black, 8, 0, 0, 10, 1.95, 3.5, 0.55).rotation.y = 0.29
    }
    cyl(bell, black, 0, 17.9, 0, 6.7, 2.9, 32, 5.3)
    cyl(bell, silver, 0, 15, 0, 2.45, 29)
    for (let t = 20; t < 29; t += 0.95) ring(bell, gun, 0, t, 0, 2.44, 0.17)
    ring(bell, orange, 0, 19, 0, 5, 0.52)
    let prop = part('prop', x, 24.5, z, dx, 105, dz)
    parts.at(-1)!.spin = dir
    let blades = group(prop)
    parts.at(-1)!.rotor = blades
    blades.rotation.y = [0.13, -0.025, -0.6, 1.39][i]
    for (let j = 0; j < 3; j++) {
      let b = add(
        blades,
        cached('blade' + dir, () => blade(dir)),
        resin,
      )
      b.rotation.y = (j * tau) / 3
    }
    cyl(blades, orange, 0, -0.3, 0, 7.2, 5.6, 40, 6.5)
    cyl(blades, gun, 0, 3, 0, 5.6, 1)
    cyl(blades, black, 0, 5, 0, 4.9, 3.7, 6, 4.5)
    ring(blades, gun, 0, 7, 0, 3.45, 0.75)
    cyl(blades, silver, 0, 7, 0, 2.45, 1)
    cyl(blades, dark, 0, 7.55, 0, 1.8, 0.2, 12)
  }
  progress(32)
  const outline = [
    [-15, -68],
    [15, -68],
    [20, -61],
    [18, -39],
    [26, -26],
    [26, 22],
    [19, 38],
    [19, 58],
    [14, 65],
    [-14, 65],
    [-19, 58],
    [-19, 38],
    [-26, 22],
    [-26, -26],
    [-18, -39],
    [-20, -61],
  ]
  let holes: number[][] = [],
    slots: number[][] = []
  for (let side of [-1, 1]) {
    for (let z of [-59, -28, 28, 55]) {
      let x = side * 15
      holes.push([x, z, 1.7])
      let a = part('posts', x, 17, z, side * 25, 0, 0)
      cyl(a, black, 0, 0, 0, 2.7, 24, 16)
      for (let y of [-11, -8, 8, 11]) ring(a, orange, 0, y, 0, 2.58, 0.38)
      let b = part('screws', x, 32, z, side * 25, 96, 0)
      bolt(b, 0, 0, 0)
      cyl(b, silver, 0, -3, 0, 1.38, 6)
    }
    for (let z of [-18, 17]) slots.push([side * 13, z, 1.6, 6])
  }
  plate(part('bottom', 0, 4, 0, 0, -45, 0), carbon, 0, 3, outline, holes, slots)
  plate(part('top', 0, 30.5, 0, 0, 67, 0), carbon, 0, 2.6, outline, holes, [
    ...slots,
    [0, -51, 8, 8],
    [0, 47, 7, 8],
    [0, 0, 7, 16],
  ])
  for (let [id, y, z, w, h, dy] of [
    ['esc', 10, 0, 38, 37, -18],
    ['fc', 20, 0, 36, 36, 29],
    ['vtx', 13, -43, 24, 27, 0],
    ['receiver', 22, -41, 17, 17, 39],
  ] as [string, number, number, number, number, number][]) {
    let p = part(id, 0, y, z, 0, dy, z * 0.99)
    box(p, id === 'fc' ? pcb : black, 0, 0, 0, w, 1.7, h, 0.8)
    for (let side of [-1, 1]) {
      for (let j = 0; j < 9; j++) {
        let k = ((j - 4) * h) / 11
        cyl(p, gold, side * (w / 2 - 1.65), 1, k, 0.83, 0.35, 12)
        cyl(p, black, side * (w / 2 - 1.65), 1.2, k, 0.47, 0.12, 12)
        box(
          p,
          j % 2 ? silver : rubber,
          side * w * 0.27,
          1.35,
          k,
          1.7,
          0.9,
          0.84,
        )
      }
      for (let end of [-1, 1]) {
        let x = side * (w / 2 - 3),
          t = end * (h / 2 - 3)
        cyl(p, rubber, x, 1, t, 2.6, 4, 16)
        ring(p, yellow, x, 2.7, t, 2.15, 0.57)
        bolt(p, x, 3, t, 1.5)
      }
    }
    if (id === 'esc') {
      for (let nx of [-9, -3, 3, 9])
        for (let nz of [-9, -3, 3, 9])
          box(p, dark, nx, 1.55, nz, 5, 1.6, 5, 0.2)
    } else {
      box(p, dark, 0, 1.68, 0, w * 0.34, 1.7, h * 0.33, 0.2).rotation.y = pi / 4
      for (let k = -4; k <= 4; k++)
        box(p, silver, (k * w) / 23, 1, h * 0.27, 0.46, 0.41, 3)
    }
    if (id === 'vtx')
      for (let k = -4; k <= 4; k++) box(p, gun, k * 2, 3, 0, 1, 2, 18)
    if (id === 'fc') {
      box(p, silver, w / 2, 2, 0, 5, 3.6, 9, 1)
      box(p, dark, w / 2 + 2.6, 2, 0, 0.3, 2, 7)
      box(p, white, 0, 2, -14, 15, 3, 4, 0.5)
      stamp(p, 0, 2, 13, 11, 3, 'FC  F7', '#172622', '#ffffff', 'top')
    }
  }
  let imu = part('imu', -9, 22, 9, -15, 42, 15)
  box(imu, gun, 0, 0, 0, 5, 2, 5, 0.24)
  cyl(imu, gold, 1.5, 1, 1.5, 0.38, 0.2)
  let cam = part('camera', 0, 17.5, 49, 0, 9, 49)
  let lens = group(cam)
  lens.rotation.x = -0.22
  box(lens, rubber, 0, 0, 0, 22, 21, 18, 3)
  for (let [z, r, h, m] of [
    [9, 10, 5, black],
    [12, 8.85, 3, gun],
    [15, 9.4, 3, dark],
    [17, 8.8, 1.5, gun],
    [18, 7.9, 1.3, black],
    [18.7, 6.2, 0.8, blue],
  ] as [number, number, number, Mat][])
    cyl(lens, m, 0, 0, z, r, h, 48).rotation.x = pi / 2
  for (let k = 0; k < 32; k++)
    box(
      lens,
      gun,
      Math.sin((k * pi) / 16) * 9.32,
      Math.cos((k * pi) / 16) * 9.32,
      15,
      0.6,
      0.65,
      3,
    )
  add(lens, new T.SphereGeometry(6, 36, 18), glass, 0, 0, 18.9).scale.z = 0.43
  for (let side of [-1, 1]) {
    let mount = part('mount', side * 14, 17, 49, side * 27, 10, 31)
    box(mount, orange, 0, 0, 1, 5.5, 23, 23, 2.6)
    cyl(mount, black, side * 3, 0, 0, 4, 2, 24).rotation.z = pi / 2
    cyl(mount, silver, side * 4, 0, 0, 2.65, 1, 6).rotation.z = pi / 2
  }
  progress(49)
  let bat = part('battery', 0, 50, -2, 0, 128, 0)
  box(bat, rubber, 0, -16, 0, 39, 3, 84, 1.4)
  box(bat, black, 0, 0, 0, 39, 32, 85, 4)
  for (let i = 0; i < 6; i++)
    box(bat, black, 0, -12.4 + i * 4.95, 0, 38, 4.85, 87, 2.1)
  box(bat, dark, 0, 0, 0, 39.5, 32.7, 77, 2.8)
  for (let side of [-1, 1]) {
    let a = group(bat)
    a.rotation.y = side === 1 ? 0 : pi
    box(a, orange, 19.68, -6, 0, 0.32, 3.5, 72)
    for (let k = 0; k < 3; k++)
      box(a, orange, 19.8, 3, 24 + k * 4, 0.3, 14, 2).rotation.x = -0.35
    stamp(a, 19.92, 3, 0, 28, 9, '1300', '#0b0d12', '#ffffff')
    stamp(a, 19.95, -6, 0, 24, 3.6, '6S   /   LiPo', '#ff5000', '#14151b')
  }
  stamp(bat, 0, 16.4, 0, 27, 11, 'FPV LAB', '#0c0d12', '#ffffff', 'top')
  for (let z of [-21, 18]) {
    let s = part('strap', 0, 48, z, 0, 149, 0)
    for (let x of [-20.9, 20.9]) {
      box(s, fabric, x, 0, 0, 2.5, 39, 12, 1)
      let lab = stamp(s, x * 1.07, 1, 0, 25, 8, 'FPV LAB', '#131416', '#fafafa')
      lab.rotation.order = 'YXZ'
      lab.rotateZ(pi / 2)
      if (x < 0) lab.rotateX(pi)
    }
    box(s, fabric, 0, 19.5, 0, 44, 3.3, 12, 1.5)
    box(s, fabric, 0, -19, 0, 44, 2, 12, 0.8)
    for (let pos of [-5, 5]) box(s, orange, 0, 21.1, pos, 39, 0.28, 0.44)
    box(s, gun, -11, 21, 0, 9, 3, 15, 1)
    box(s, fabric, -11, 22, 0, 5, 2, 11, 0.7)
  }
  let plug = part('plug', 0, 0, 0, 42, 53, -27)
  for (let side of [-1, 1]) {
    wire(
      plug,
      side === 1 ? red : rubber,
      2.35,
      [side * 8, 51, -44],
      [side * 10, 54, -56],
      [17 + side * 5, 46, -69],
      [29 + side * 4, 32, -62],
    )
    wire(
      plug,
      side === 1 ? red : rubber,
      2,
      [29 + side * 4, 20, -62],
      [26 + side * 4, 11, -43],
      [side * 6, 10, -16],
    )
    cyl(plug, gold, 29 + side * 4, 35, -62, 2.7, 3)
  }
  box(plug, yellow, 29, 27, -62, 18, 15, 9, 1.7)
  box(plug, dark, 29, 26, -62, 18.2, 1.4, 9.2, 0.65)
  let cap = part('cap', 0, 14, -64, 24, -10, -40)
  cyl(cap, gun, 0, 0, 0, 6, 17).rotation.x = pi / 2
  cyl(cap, silver, 0, 0, -8.6, 5.1, 0.6).rotation.x = pi / 2
  let ant = part('antenna', 0, 25, -61, 0, 26, -74)
  box(ant, orange, 0, 0, 0, 25, 12, 11, 3)
  let rod = group(ant)
  rod.rotation.x = -0.92
  cyl(rod, rubber, 0, 29, 0, 2.2, 59)
  cyl(rod, black, 0, 7, 0, 4, 13)
  cyl(rod, dark, 0, 61, 0, 8.6, 17, 32, 9.4)
  cyl(rod, orange, 0, 70, 0, 9.4, 3, 32, 9)
  ring(rod, gun, 0, 53, 0, 8.5, 0.52)
  for (let side of [-1, 1])
    wire(
      ant,
      rubber,
      1.25,
      [side * 6, 1, 0],
      [side * 13, 12, -9],
      [side * 28, 32, -21],
    )
  let gps = part('gps', 0, 35, -56, 0, 91, -36)
  box(gps, rubber, 0, 0, 0, 22, 7, 20, 2)
  box(gps, white, 0, 4, 0, 16, 2, 16, 0.9)
  box(gps, gold, 0, 5, 0, 12, 0.25, 12)
  let buzz = part('buzz', 0, 14, 29, -33, 22, 25)
  cyl(buzz, rubber, 0, 0, 0, 6, 9)
  cyl(buzz, dark, 0, 4.6, 0, 2, 0.3)
  progress(60)

  const gog = part('goggles', 0, 0, 0, 0, 0, 0, true)
  box(gog, gun, 0, 0, 0, 151, 61, 64, 19)
  box(gog, rubber, 0, 1, -32, 153, 64, 21, 10)
  for (let side of [-1, 1]) {
    let eye = group(gog, side * 37, 0, 13)
    eye.rotation.y = side * 0.2
    box(eye, black, 0, 0, 0, 78, 64, 54, 14)
    box(eye, dark, 0, 1, 26, 69, 48, 9, 4)
    box(eye, glass, 0, 1, 31, 61, 38, 5, 2)
    for (let j = 0; j < 6; j++)
      box(eye, gun, side * 35, -11 + j * 4, 24, 3, 2, 7)
    let ar = group(gog, side * 52, 27, 0)
    ar.rotation.z = -side * 0.3
    cyl(ar, gun, 0, 5, 0, 6, 12)
    box(ar, rubber, 0, 31, 0, 11, 42, 9, 4)
    cyl(gog, dark, side * 32, 0, -45, 25, 10).rotation.x = pi / 2
    cyl(gog, glass, side * 32, 0, -51, 20, 3).rotation.x = pi / 2
  }
  wire(
    gog,
    rubber,
    7,
    [-72, 0, -27],
    [-83, 0, -115],
    [0, 0, -166],
    [83, 0, -115],
    [72, 0, -27],
  )
  stamp(gog, 0, 0, 55, 36, 10, 'FPV LAB', '#181b1f', '#eeeeee', 'front')
  let radio = part('radio', 0, 0, 0, 0, 0, 0, true)
  box(radio, gun, 0, 0, 0, 159, 109, 44, 19)
  box(radio, rubber, 0, 0, 17, 147, 98, 17, 8)
  for (let side of [-1, 1]) {
    let x = side * 43
    box(radio, black, side * 68, -21, 0, 38, 104, 51, 16).rotation.z =
      side * 0.22
    for (let [r, z, m] of [
      [28, 26, silver],
      [26, 28, black],
      [23, 29, gun],
      [19, 30, dark],
    ] as [number, number, Mat][])
      cyl(radio, m, x, 8, z, r, 3, 48).rotation.x = pi / 2
    cyl(radio, silver, x, 8, 43, 2.5, 25).rotation.x = pi / 2
    cyl(radio, orange, x, 8, 55, 5, 9, 14).rotation.x = pi / 2
    for (let j = 0; j < 4; j++)
      box(radio, gun, x + j * 9 - 14, -32, 27, 6, 9, 4, 1)
    for (let j = 0; j < 2; j++) {
      cyl(radio, silver, x + j * 14, 60, 0, 2.2, 20)
      cyl(radio, black, x + j * 14, 52, 0, 5, 7, 6)
    }
  }
  box(radio, glass, 0, -26, 26, 43, 28, 6, 2)
  cyl(radio, orange, 0, 13, 26, 6, 2).rotation.x = pi / 2
  cyl(radio, rubber, 0, 76, 0, 4, 55)
  let charger = part('charger', 0, 0, 0, 0, 0, 0, true)
  box(charger, black, 0, 0, 0, 97, 45, 67, 7)
  box(charger, glass, -11, 22, 0, 57, 4, 46, 2)
  cyl(charger, orange, 30, 23, 0, 11, 8)
  for (let j = -5; j <= 5; j++) box(charger, gun, -17 + j * 4, 0, 33, 2, 19, 2)
  box(charger, yellow, 25, 0, 33, 20, 10, 5, 1)
  stamp(charger, -11, 24.2, 0, 42, 13, 'CHARGE', '#122339', '#58f7da', 'top')
  // Bake static detail into one draw per material per independently moving assembly.
  for (const p of parts) {
    for (const g of [p.g, p.rotor]) {
      if (!g) continue
      const grouped = new Map<Mat, T.BufferGeometry[]>()
      g.updateWorldMatrix(true, true)
      const inv = g.matrixWorld.clone().invert()
      function collect(node: Node) {
        if (node !== g && node === p.rotor) return
        if (node instanceof T.Mesh) {
          const geo = node.geometry.index
            ? node.geometry.toNonIndexed()
            : node.geometry.clone()
          geo.applyMatrix4(
            new T.Matrix4().multiplyMatrices(inv, node.matrixWorld),
          )
          const m = node.material
          if (!grouped.has(m)) grouped.set(m, [])
          grouped.get(m)!.push(geo)
          node.geometry.dispose()
        }
        node.children.forEach(collect)
      }
      collect(g)
      g.clear()
      if (g === p.g && p.rotor) g.add(p.rotor)
      grouped.forEach((geos, mat) => {
        let m = mat.clone()
        m.userData = {
          opacity: m.opacity,
          transparent: m.transparent,
          write: m.depthWrite,
        }
        p.materials.push(m)
        let mesh = add(g, mergeGeometries(geos), m)
        mesh.name = p.id
        Object.defineProperty(mesh.userData, 'part', { value: p })
        geos.forEach((a) => a.dispose())
      })
    }
    let bounds = new T.Box3().setFromObject(p.g, true)
    p.center = bounds.getCenter(new T.Vector3()).sub(p.base)
    bounds.getSize(p.size)
    p.g.visible = !p.external
  }
  mats.forEach((m) => m.dispose())
  return { root, parts, positions }
}
