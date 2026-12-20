import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { catalog } from './catalog'
import { preview } from './lessons'
import { build, V, type Part } from './model'
import { mix } from './physics'
import './scene.css'
import {
  assemble,
  colors,
  get,
  routes,
  select,
  set,
  stages,
  useLab,
  zero,
} from './state'
const { max, min, abs, sin, cos, PI } = Math,
  clamp = T.MathUtils.clamp
const smooth = (t: number) => t * t * (3 - 2 * t)
const dirs = [
  [0.47, 0.64, 0.95],
  [0, 0.03, 1],
  [0, 1, 0.0001],
  [1, 0.03, 0],
  [0, -1, 0.0001],
].map((v) => new T.Vector3(...v).normalize())
function floor() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.scale(1.28, 1.28)
  ctx.translate(200, 200)
  function shade(
    x: number,
    y: number,
    w: number,
    h: number,
    opacity: number,
    angle = 0,
  ) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(w, h)
    let gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    gr.addColorStop(0, 'rgba(19,27,40,' + opacity + ')')
    gr.addColorStop(0.48, 'rgba(19,27,40,' + opacity * 0.47 + ')')
    gr.addColorStop(1, 'rgba(19,27,40,0)')
    ctx.fillStyle = gr
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  shade(1, -2, 140, 143, 0.14)
  shade(1, 0, 53, 97, 0.36)
  for (let x of [-1, 1])
    for (let z of [-1, 1]) {
      shade(x * 45, z * 38, 82, 21, 0.34, x * z * 0.7)
      shade(x * 84, z * 71, 30, 30, 0.45)
      shade(x * 84, z * 71, 16, 16, 0.6)
    }
  let o = new T.Mesh(
    new T.PlaneGeometry(400, 400),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  )
  o.rotation.x = -PI / 2
  o.position.y = -7.6
  return o
}
export function mount(el: HTMLElement) {
  const r = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  const canvas = r.domElement
  el.replaceChildren(canvas)
  canvas.setAttribute(
    'aria-label',
    '3D quadcopter. Drag to rotate, right drag to pan, and scroll to zoom.',
  )
  r.toneMapping = T.NeutralToneMapping
  r.toneMappingExposure = 1.03
  r.localClippingEnabled = true
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(21, 1, 0.5, 5000),
    orbit = new OrbitControls(cam, canvas)
  orbit.enableDamping = true
  orbit.dampingFactor = 0.12
  orbit.minDistance = 10
  orbit.maxDistance = 2200
  orbit.zoomSpeed = 0.85
  set({ progress: 12 })
  const { root, parts, positions } = build((progress) => set({ progress }))
  const shadow = floor(),
    grid = new T.GridHelper(1800, 54, 0xbac2cf, 0xc8d0dd)

  grid.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 gridPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ngridPoint=position;',
      )
    shader.fragmentShader =
      'varying vec3 gridPoint;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'diffuseColor.a*=1.-smoothstep(70.,390.,length(gridPoint));\n#include <opaque_fragment>',
      )
  }
  grid.position.y = -8
  grid.material.transparent = true
  grid.material.opacity = 0.35
  scene.add(root, shadow, grid)
  const ambient = new T.HemisphereLight(0xffffff, 0xadb9ce, 1.38),
    key = new T.DirectionalLight(0xfff8ef, 2.3),
    rim = new T.DirectionalLight(0xcbdfff, 2.2)
  key.position.set(160, 320, 175)
  rim.position.set(-220, 155, -180)
  scene.add(ambient, key, rim)
  const room = new RoomEnvironment(),
    pm = new T.PMREMGenerator(r),
    env = pm.fromScene(room, 0.04)
  room.dispose()
  pm.dispose()
  scene.environment = env.texture
  scene.environmentIntensity = 0.75
  set({ progress: 80 })
  const first = (id: string) => parts.find((p) => p.id === id)!
  const center = (p: Part) =>
    p.g.position
      .clone()
      .add(p.center)
      .applyQuaternion(root.quaternion)
      .add(root.position)
  const point = (v: T.Vector3) => {
    v.project(cam)
    return { x: ((1 + v.x) * w) / 2, y: ((1 - v.y) * h) / 2 }
  }
  let w = 0,
    h = 0,
    dirty = true,
    ratio = 1,
    lastReset = -1,
    oldExp = 0,
    anim = 0,
    from = V(0, 0, 0),
    start = V(0, 0, 0),
    target = V(0, 0, 0),
    to = V(0, 0, 0)
  let tmp = V(0, 0, 0)
  function resize() {
    w = el.clientWidth
    h = el.clientHeight
    if (!w || !h) return
    ratio = get().low ? 1 : min(devicePixelRatio, 1.8)
    r.setPixelRatio(ratio)
    r.setSize(w, h)
    cam.aspect = w / h
    cam.updateProjectionMatrix()
    dirty = true
    lastReset = -1
  }
  const observer = new ResizeObserver(resize)
  observer.observe(el)
  resize()
  function frame(id: string, view: number, immediate = false) {
    let s = get(),
      p = parts[s.index]?.id === id ? parts[s.index] : first(id)
    const dir = dirs[view].clone()
    target.set(-5, 8, 0)
    if (!view && h < 550) dir.set(0.47, 0.46, 0.95).normalize()
    let padding = h < 410 ? 95 : h < 550 ? 125 : 145,
      span = max(
        392 / cam.aspect,
        ((h < 550 ? 170 : 212) * h) / max(1, h - padding),
      )
    if (w < 560) span = max(384 / cam.aspect, 240)
    if (view === 2 || view === 4) span = max(span, (377 * h) / max(h - 80, 1))
    if (s.page === 4 && s.channels.some((k) => k < 2) && s.sys !== 4) {
      span = max(715 / cam.aspect, 360)
      target.x =
        s.channels.includes(0) && s.channels.includes(1)
          ? 0
          : s.channels.includes(0)
            ? 95
            : -95
    }
    if (s.page === 4 && s.sys === 4) target.set(0, 0, 0)
    if (s.page === 5 || s.demo === 'Flight preview') {
      span = max(478 / cam.aspect, 345)
      target.y = 12
    }
    if ((s.cam === 3 || s.demo === 'Flight preview') && w > 550) {
      target.x = 72
      target.z = -35
      span = max(span, 610 / cam.aspect)
    }
    if (s.page === 5 && w < 550) {
      target.y = -38
      span = max(550 / cam.aspect, 365)
    }
    if (s.exp || s.direction) {
      target.y = 40
      span = max(455 / cam.aspect, (382 * h) / max(1, h - 112))
      if (view === 0) dir.set(0.55, 0.32, 0.91).normalize()
    }
    if (p) {
      target.copy(center(p))
      span =
        max(
          p.size.y,
          p.size.x / cam.aspect,
          p.size.z / cam.aspect,
          p.size.length() * 0.56,
        ) * (s.isolate ? 1.65 : 2.25)
      span = max(43, span, ((span * h) / max(h - 80, 1)) * 0.94)
      if (view === 0) {
        if (id === 'camera') dir.set(0.37, 0.31, 1).normalize()
        if (
          [
            'esc',
            'fc',
            'imu',
            'receiver',
            'arms',
            'bottom',
            'top',
            'prop',
          ].includes(id)
        )
          dir.set(0.45, 1, 0.58).normalize()
        if (id === 'motor') dir.set(0.86, 0.36, 0.74).normalize()
        if (p.external) dir.set(0.46, 0.34, 1).normalize()
      }
      if (s.sys === 4 || s.demo === 'Rotation' || s.demo === 'Cutaway') {
        target.y -= p.size.y * 0.15
        span *= 1.2
      }
      if (s.follow || s.demo === 'Guided tour') span = max(115, span)
    }
    to.copy(dir)
      .multiplyScalar(span / (2 * Math.tan((cam.fov * PI) / 360)))
      .add(target)
    from.copy(cam.position)
    start.copy(orbit.target)
    anim = immediate || s.reduced ? 1 : 0
    dirty = true
    if (immediate) {
      cam.position.copy(to)
      orbit.target.copy(target)
      orbit.update()
    }
  }
  frame('', 0, true)
  if (!get().reduced) cam.position.multiplyScalar(1.14)
  orbit.addEventListener('start', () => {
    anim = 2
    dirty = true
  })
  orbit.addEventListener('change', () => (dirty = true))
  function zoom(e: Event) {
    anim = 2
    cam.position
      .sub(orbit.target)
      .multiplyScalar((e as CustomEvent).detail)
      .add(orbit.target)
    orbit.update()
  }
  window.addEventListener('zoomLab', zoom)
  const ray = new T.Raycaster(),
    pointer = new T.Vector2(),
    tip = document.createElement('div')
  tip.className = 'tip surface'
  el.append(tip)
  tip.hidden = true
  let over: Part | undefined,
    downX = 0,
    downY = 0
  function hit(e: PointerEvent) {
    let rect = canvas.getBoundingClientRect()
    pointer.set(
      ((e.clientX - rect.left) / w) * 2 - 1,
      1 - ((e.clientY - rect.top) / h) * 2,
    )
    ray.setFromCamera(pointer, cam)
    return ray.intersectObjects(
      parts
        .filter((p) => p.g.visible && (!get().xray || !outer.includes(p.id)))
        .map((p) => p.g),
      true,
    )[0]?.object.userData.part as Part | undefined
  }
  function clear() {
    over = undefined
    tip.hidden = true
    canvas.style.cursor = 'grab'
    dirty = true
  }
  canvas.onpointerdown = (e) => {
    downX = e.clientX
    downY = e.clientY
    clear()
  }
  canvas.onpointerleave = clear
  canvas.onpointermove = (e) => {
    if (
      e.buttons ||
      e.pointerType === 'touch' ||
      [3, 4, 5, 6].includes(get().page)
    )
      return
    over = hit(e)
    if (!over) return clear()
    dirty = true
    tip.hidden = false
    canvas.style.cursor = 'pointer'
    tip.style.left = clamp(e.offsetX + 16, 4, w - 200) + 'px'
    tip.style.top = max(4, e.offsetY - 55) + 'px'
    tip.textContent = title(over.id) + ' · ' + catalog[over.id].abbr
  }
  canvas.onpointerup = (e) => {
    if (e.button || Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return
    const s = get(),
      p = hit(e)
    clear()
    if (s.page === 3) {
      if (s.tray >= 0) place(e.clientX, e.clientY)
      return
    }
    if ([4, 5, 6].includes(s.page)) return
    if (p) select(p.id, s.isolate, parts.indexOf(p))
    else if (s.part && !s.isolate) select('')
  }
  canvas.ondblclick = (e) => {
    if ([3, 4, 5, 6].includes(get().page)) return
    let p = hit(e as PointerEvent)
    if (p) select(p.id, true, parts.indexOf(p))
  }
  function place(x: number, y: number) {
    let s = get(),
      rect = canvas.getBoundingClientRect()
    let ok = parts.some((p) => {
      if (!stages[s.step]?.includes(p.id)) return false
      let pt = point(center(p))
      return (
        Math.hypot(pt.x - x + rect.left, pt.y - y + rect.top) <
        max(36, min(92, (p.size.length() * 0.58 * h) / 240))
      )
    })
    assemble(s.tray, ok)
  }
  canvas.ondragover = (e) => {
    if (get().page === 3) e.preventDefault()
  }
  canvas.ondrop = (e) => {
    e.preventDefault()
    if (get().page === 3 && get().tray >= 0) place(e.clientX, e.clientY)
  }
  const outer = ['arms', 'top', 'bottom', 'battery', 'strap', 'prop', 'mount']
  const names: Record<string, string> = {
    prop: 'Propeller',
    battery: 'LiPo battery',
    motor: 'Brushless motor',
    camera: 'FPV camera',
    fc: 'Flight controller',
    esc: '4-in-1 ESC',
    antenna: 'Antenna',
    bottom: 'Base plate',
    arms: 'Carbon frame',
    top: 'Top plate',
    plug: 'Power connector',
    wire: 'Motor wires',
    vtx: 'Video transmitter',
    imu: 'Motion sensor',
    cap: 'Capacitor',
    gps: 'GPS module',
    buzz: 'Buzzer',
    posts: 'Standoff',
    screws: 'Screw',
    mount: 'Protective mount',
    strap: 'Battery strap',
  }
  function title(id: string) {
    return names[id] || id[0].toUpperCase() + id.slice(1)
  }
  const lineCanvas = document.createElement('canvas')
  lineCanvas.className = 'labels'
  el.append(lineCanvas)
  const c = lineCanvas.getContext('2d')!
  const labels = Array.from({ length: 6 }, () => {
    let a = document.createElement('button')
    a.className = 'tag surface'
    el.append(a)
    return a
  })
  function annotate() {
    let s = get(),
      exp = s.exp > 0
    if (lineCanvas.width !== w * 2 || lineCanvas.height !== h * 2) {
      lineCanvas.width = w * 2
      lineCanvas.height = h * 2
      c.scale(2, 2)
    }
    c.clearRect(0, 0, w, h)
    let ids = exp
      ? ['battery', 'prop', 'top', 'fc', 'esc', 'bottom']
      : s.xray
        ? ['fc', 'vtx', 'camera', 'esc']
        : ['prop', 'battery', 'camera', 'motor']
    if (s.page === 4)
      ids = s.follow || !s.channels.includes(s.sys) ? [] : routes[s.sys]
    let cut = s.tags && s.cut && s.part === 'motor' && w > 460
    if (cut) ids = ['shaft', 'rotor', 'stator', 'magnets', 'coils', 'bearing']
    let active =
      cut ||
      (s.tags && !s.part && ![3, 5, 6].includes(s.page) && !s.demo && !s.layer)
    let compact = h < 450 || w < 570
    let prev: { x: number; y: number }[] = []
    labels.forEach((a, i) => {
      a.hidden = true
      if (
        !active ||
        !ids[i] ||
        (w < 520 && i > 1 && (h < 450 || exp || s.page === 4)) ||
        (h < 340 && exp && i > 3)
      )
        return
      let id = ids[i],
        p = first(id)
      if (cut) p = parts[s.index] || first('motor')
      if (id === 'motor') p = parts.filter((p) => p.id === 'motor')[1]
      if (!p?.g.visible) return
      let pos = center(p)
      if (id === 'prop')
        pos = V(33, 2, 1).applyQuaternion(p.rotor!.quaternion).add(p.g.position)
      if (id === 'battery') pos.y += 16
      if (id === 'camera') pos.z += 17
      if (id === 'motor') pos.y -= 5
      if (cut)
        pos = p.g.position.clone().add(
          new T.Vector3(
            ...[
              [1, 26, 0],
              [-7, 16, 10],
              [3, 8, 1],
              [4, 10, 11],
              [4, 10, 7],
              [2, 15, 2],
            ][i],
          ),
        )
      const pt = point(pos)
      if (pt.x < 0 || pt.x > w || pt.y < 0 || pt.y > h) return
      const right = i % 2 === 1,
        rows = Math.ceil(ids.length / 2)
      let x = right ? w * 0.85 : w * 0.15,
        y = compact ? 75 : Math.max(94, h * 0.17)
      if (w < 520) y = max(86, h * 0.26)
      y +=
        (Math.floor(i / 2) * (h - y - (exp ? 115 : compact ? 79 : 126))) /
        (rows - 1)
      if (w < 520 && h >= 450 && !exp && s.page !== 4 && i > 1) y = h * 0.75
      if (s.page === 4 || cut)
        y = 75 + (Math.floor(i / 2) * (h - 198)) / (rows - 1)
      x = clamp(x, 75, w - 75)
      if (prev.some((v) => abs(pt.x - v.x) < 26 && abs(pt.y - v.y) < 18)) return
      prev.push(pt)
      a.textContent = cut
        ? [
            'Shaft',
            'Rotor bell',
            'Stator',
            'Magnets',
            'Copper windings',
            'Bearing',
          ][i]
        : (exp ? '0' + (i + 1) + '  ' : '') + title(id)
      a.hidden = false
      a.style.left = x + 'px'
      a.style.top = y + 'px'
      a.onclick = () => {
        if (cut) {
          set({
            feedback: [
              'The shaft turns with the rotor and carries the propeller.',
              'The outer bell carries the magnets.',
              'The fixed iron core carries the coils.',
              'Alternating magnetic poles follow the moving field.',
              'The ESC pulses current through these stationary coils.',
              'The bearing supports the rotating shaft.',
            ][i],
            playing: false,
            sheet: true,
          })
          return
        }
        if (s.page === 4) {
          set({
            follow: true,
            playing: false,
            time: (i + 0.05) / ids.length,
            channels: [s.sys],
          })
        } else select(id, false, parts.indexOf(p))
      }
      c.strokeStyle = s.dark ? '#a7b4c9' : '#8793a5'
      c.lineWidth = 1
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (pt.x - x) * 0.52, y)
      c.lineTo(pt.x, pt.y)
      c.stroke()
      c.beginPath()
      c.arc(pt.x, pt.y, 4.3, 0, PI * 2)
      c.fillStyle = '#ff5c00'
      c.fill()
      c.strokeStyle = 'white'
      c.lineWidth = 1.65
      c.stroke()
    })
    function line(
      a: { x: number; y: number },
      b: { x: number; y: number },
      color: string,
      width = 2,
      arrow = false,
    ) {
      let angle = Math.atan2(b.y - a.y, b.x - a.x)
      c.beginPath()
      c.strokeStyle = color
      c.lineWidth = width
      c.moveTo(a.x, a.y)
      c.lineTo(b.x, b.y)
      c.stroke()
      if (arrow) {
        c.beginPath()
        c.moveTo(b.x, b.y)
        for (let side of [-1, 1])
          c.lineTo(
            b.x - 11 * cos(angle + side * 0.43),
            b.y - 11 * sin(angle + side * 0.43),
          )
        c.closePath()
        c.fillStyle = color
        c.fill()
      }
    }
    if (s.page === 4 && s.sys !== 4 && !s.follow) {
      for (let k of s.channels) {
        let route = routes[k],
          t = s.time * (route.length - 1)
        const path = (a: Part, b: Part, j: number) => {
          const v = center(a),
            u = center(b)
          if (v.distanceTo(cam.position) < 5) return
          const mid = v.clone().lerp(u, 0.5)
          mid.y += k === 0 ? 61 : k === 3 ? 32 : 19
          const curve = new T.QuadraticBezierCurve3(v, mid, u)
          let pts = curve.getPoints(22).map(point)
          for (let n = 1; n < pts.length; n++)
            line(pts[n - 1], pts[n], colors[k], 2.4, n === 22)
          let q = point(curve.getPoint(t % 1))
          if (Math.floor(t) === j) {
            c.fillStyle = colors[k]
            c.beginPath()
            c.arc(q.x, q.y, 5, 0, 2 * PI)
            c.fill()
            c.strokeStyle = 'white'
            c.stroke()
          }
        }
        for (let j = 0; j < route.length - 1; j++) {
          let a = first(route[j]),
            b = first(route[j + 1])
          if (b.id === 'motor')
            parts.filter((p) => p.id === 'motor').forEach((m) => path(a, m, j))
          else path(a, b, j)
        }
        if (k === 2) {
          path(first('esc'), first('fc'), 2)
          path(first('fc'), first('camera'), 2)
          path(first('fc'), first('receiver'), 2)
        }
      }
    }
    if (s.page === 5) {
      let origin = root.position.clone().add(V(0, 18, 0)),
        o = point(origin.clone())
      for (let [axis, color] of [
        [V(61, 0, 0), '#eb635a'],
        [V(0, 68, 0), '#16a34a'],
        [V(0, 0, 77), '#2680df'],
      ] as [T.Vector3, string][]) {
        line(
          o,
          point(axis.applyQuaternion(root.quaternion).add(origin)),
          color,
          2,
          true,
        )
      }
      c.fillStyle = '#fff'
      c.beginPath()
      c.arc(o.x, o.y, 6, 0, 2 * PI)
      c.fill()
      c.strokeStyle = '#17212f'
      c.stroke()
      positions.forEach(([x, _, z], i) => {
        let a = V(x, 32, z),
          b = V(x, 43 + thrust[i] * 69, z)
        if (s.cam === 1)
          b.set(x * (1.1 + thrust[i] * 0.41), 32, z * (1.1 + thrust[i] * 0.41))
        line(
          point(a.applyQuaternion(root.quaternion).add(root.position)),
          point(b.applyQuaternion(root.quaternion).add(root.position)),
          '#ff5c00',
          3,
          true,
        )
      })
    }
    // Orientation indicator in camera space
    if (w < 590 || s.cam === 3 || s.demo === 'Flight preview') return
    for (let [v, col, t] of [
      [V(1, 0, 0), '#eb635a', 'X'],
      [V(0, 1, 0), '#32a473', 'Y'],
      [V(0, 0, 1), '#4184df', 'Z'],
    ] as [T.Vector3, string, string][]) {
      v.applyQuaternion(cam.quaternion.clone().invert())
      let x = w - 51,
        y = 50
      c.beginPath()
      c.moveTo(x - v.x * 14, y + v.y * 14)
      c.lineTo(x + v.x * 23, y - v.y * 23)
      c.strokeStyle = col
      c.lineWidth = 1.5
      c.stroke()
      c.beginPath()
      c.arc(x + v.x * 23, y - v.y * 23, 7, 0, 2 * PI)
      c.fillStyle = col
      c.fill()
      c.font = 'bold 9px Arial'
      c.textAlign = 'center'
      c.fillStyle = 'white'
      c.fillText(t, x + v.x * 23, y - v.y * 23 + 3)
    }
  }
  let thumb = 0
  const thumbnails = [...new Set([...preview, ...Object.keys(catalog)])]
  const neutral = new Map<T.Material, T.Material>()
  for (const p of parts) {
    for (const m of p.materials) neutral.set(m, m.clone())
  }
  const thumbCam = new T.PerspectiveCamera(28, 1, 0.1, 5000)
  function thumbnail() {
    const id = thumbnails[thumb++],
      all = id.startsWith('drone') || id === 'exploded',
      stack = id === 'stack',
      bounds = new T.Box3()
    let selection = parts.filter((p) =>
      all
        ? !p.external
        : stack
          ? ['top', 'bottom', 'fc', 'esc', 'posts', 'camera'].includes(p.id)
          : id === 'arms'
            ? ['arms', 'bottom', 'top', 'posts'].includes(p.id)
            : p.id === id.replace('2', '') &&
              ((p.id !== 'motor' && p.id !== 'prop') || p === first(p.id)),
    )
    let mini = new T.Scene()
    mini.environment = env.texture
    mini.add(key.clone(), ambient.clone(), rim.clone())
    selection.forEach((p) => {
      let g = p.g.clone()
      g.traverse((node) => {
        if (node instanceof T.Mesh) node.material = neutral.get(node.material)
      })
      g.visible = true
      g.position
        .copy(p.base)
        .addScaledVector(p.delta, id === 'exploded' ? 0.8 : stack ? 0.35 : 0)
      g.scale.setScalar(1)
      mini.add(g)
      bounds.expandByObject(g, true)
    })
    let target = bounds.getCenter(tmp),
      size = bounds.getSize(new T.Vector3())
    thumbCam.position
      .copy(target)
      .addScaledVector(
        V(
          id.endsWith('2') ? -0.5 : 0.55,
          id.startsWith('radio') ? 0.27 : 0.75,
          1,
        ).normalize(),
        max(...size.toArray()) * 2.53,
      )
    thumbCam.lookAt(target)
    let d = 144,
      scale = r.getPixelRatio()
    r.setViewport(0, 0, d / scale, d / scale)
    r.render(mini, thumbCam)
    let image = document.createElement('canvas')
    image.width = image.height = d
    image
      .getContext('2d')!
      .drawImage(canvas, 0, canvas.height - d, d, d, 0, 0, d, d)
    set({ thumbs: { ...get().thumbs, [id]: image.toDataURL() } })
    r.setViewport(0, 0, w, h)
    dirty = true
  }
  const clipping = new T.Plane(V(-1, 0, 0), 0)
  let thrust = mix(zero),
    angles = [0, 0, 0, 0],
    response = zero.slice(),
    previousStep = -1,
    snap = 1,
    elapsed = 0
  const corners = parts.filter((p) => p.id === 'motor' || p.id === 'prop')
  const angleMap = new Map(
    corners.map((p, i) => [p, [i >> 1, p.rotor!.rotation.y]]),
  )
  let samples = 0,
    slowFrames = 0
  let last = performance.now(),
    raf = 0,
    oldFrame = ''
  const unsub = useLab.subscribe((s, prev) => {
    dirty = true
    if (s.low !== prev.low) resize()
    if (s.part !== prev.part || s.reset !== prev.reset) {
      clear()
      elapsed = 0
    }
  })
  function tick(now: number) {
    raf = requestAnimationFrame(tick)
    if (!w || !h || document.hidden) {
      last = now
      return
    }
    let s = get(),
      dt = min(0.22, (now - last) / 1000)
    if ((s.low || s.demo || s.page === 4) && dt < 0.029) return
    last = now
    if (
      dirty &&
      anim > 1 &&
      (s.playing || s.auto || s.direction) &&
      !s.low &&
      ratio > 1
    ) {
      samples++
      if (dt > 0.035) slowFrames++
      if (samples > 50) {
        if (slowFrames > 30) {
          ratio = max(1, ratio - 0.25)
          r.setPixelRatio(ratio)
        }
        samples = slowFrames = 0
      }
    }
    if (s.direction) {
      let raw = 0.5 - Math.asin(1 - 2 * s.exp) / PI
      let exp =
        0.5 -
        0.5 *
          cos(PI * clamp(raw + s.direction * (s.reduced ? 1 : dt / 3), 0, 1))
      set({ exp, direction: exp === 1 || exp === 0 ? 0 : s.direction })
      s = get()
    }
    if (s.playing) {
      let time = s.time + (dt * (s.slow ? 0.35 : 1)) / 10
      if (time >= 1 && s.demo === 'Placement') {
        set({ time: 0, playing: false, demo: '' })
      } else
        set({
          time: s.page === 4 ? time % 1 : min(time, 0.999),
          playing: time < 1 || s.page === 4,
        })
      s = get()
    }
    let e = s.exp,
      id = s.part
    const flight = s.page === 5,
      sys = s.page === 4,
      assembly = s.page === 3,
      previewing = s.demo === 'Flight preview',
      tour = s.demo === 'Guided tour'
    if (tour)
      id = ['camera', 'battery', 'motor', 'antenna'][Math.floor(s.time * 4)]
    if (s.follow) id = routes[s.sys][Math.floor(s.time * routes[s.sys].length)]
    let requested =
      id !== oldFrame ||
      s.reset !== lastReset ||
      !!oldExp !== !!(s.exp || s.direction)
    oldFrame = id
    oldExp = s.exp || s.direction
    lastReset = s.reset
    elapsed += dt
    let showRotation =
      !s.reduced &&
      !sys &&
      !s.demo &&
      !s.failed &&
      !!id &&
      elapsed < 3 &&
      ['motor', 'prop'].includes(id)
    if (
      !dirty &&
      !showRotation &&
      !flight &&
      !s.auto &&
      snap === 1 &&
      anim > 1 &&
      thumb >= thumbnails.length
    ) {
      orbit.update()
      return
    }
    grid.visible = s.grid
    grid.material.opacity = s.dark ? 0.075 : 0.24
    let input = previewing
      ? [0.2 * sin(s.time * 10), 0.35, 0.6 * sin(s.time * 19 + 0.4), 0.2]
      : sys && s.sys === 3
        ? [0, 0, 0.5 * sin(s.time * PI * 4) * (1 - s.time), 0]
        : s.sticks
    response = response.map((v, i) =>
      s.reduced ? input[i] : T.MathUtils.damp(v, input[i], s.slow ? 2 : 8, dt),
    )
    let [yaw, lift, roll, pitch] = response
    thrust = mix(response)
    let motion = flight || previewing || (sys && [1, 3].includes(s.sys))
    root.rotation.set(
      motion ? pitch * 0.33 : 0,
      motion ? yaw * 0.62 : 0,
      motion ? roll * 0.42 : 0,
      'YXZ',
    )
    root.position.set(
      motion ? -roll * 19 : 0,
      motion ? lift * 40 : 0,
      motion ? pitch * 24 : 0,
    )
    if (showRotation) angles = angles.map(() => elapsed * 3.2)
    else if (flight) {
      angles = angles.map((v, i) => v + dt * thrust[i] * (s.slow ? 6 : 24))
    } else
      angles = angles.map(
        (_, i) =>
          s.time *
          ((sys && s.sys === 4) || s.demo === 'Rotation'
            ? 18
            : motion
              ? 100 * thrust[i]
              : 0),
      )
    if (
      s.cam === 2 ||
      s.demo === 'Onboard camera' ||
      s.demo === 'Goggle view'
    ) {
      lastReset = -1
      return
    }
    if (s.step !== previousStep) {
      snap = s.step > previousStep && previousStep >= 0 && !s.reduced ? 0 : 1
      previousStep = s.step
    }
    snap = min(1, snap + dt * 1.95)
    shadow.visible =
      !assembly && !motion && !s.isolate && !s.layer && s.page !== 5
    shadow.material.opacity = 1 - e
    for (let p of parts) {
      let selected =
        p.id === id && (s.index < 0 ? p === first(id) : p === parts[s.index])
      p.g.visible = s.isolate ? selected : !p.external
      p.g.position.copy(p.base).addScaledVector(p.delta, e)
      let ghost = false
      if (sys && s.sys !== 4 && p.external) {
        p.g.visible =
          (p.id === 'radio' && s.channels.includes(1)) ||
          (p.id === 'goggles' && s.channels.includes(0))
        p.g.position.set(p.id === 'radio' ? -234 : 235, 27, 0)
      }
      if (s.layer && s.layer < 4)
        p.g.visible =
          !p.external &&
          ['Mechanical', 'Electrical', 'Electronics']
            .slice(0, s.layer)
            .includes(catalog[p.id].category)
      if (assembly) {
        const j = stages.findIndex((stage) => stage.includes(p.id))
        p.g.visible = j >= 0 && j <= s.step
        ghost = j === s.step
        if (j === s.step - 1 && snap < 1)
          p.g.position.y += 52 * (1 - smooth(snap))
        if (ghost && s.demo === 'Placement')
          p.g.position.y += 55 * (1 - smooth(s.time))
      }
      if (selected && s.cut)
        clipping.constant =
          center(p).x +
          (id === 'motor' ? 4.4 : 0) +
          (s.demo === 'Cutaway'
            ? p.size.x * 0.59 * (1 - smooth(min(s.time * 2, 1)))
            : 0)
      p.leader.visible = p.g.visible && s.exp > 0.03 && !id
      if (p.leader.visible) {
        const a = p.leader.geometry.getAttribute('position')
        a.setXYZ(1, ...p.g.position.toArray())
        a.needsUpdate = true
        p.leader.computeLineDistances()
      }
      if (p.rotor) {
        const [j, initial] = angleMap.get(p)!
        p.rotor.rotation.y = initial + p.spin * angles[j]
      }
      if (!p.g.visible) continue
      let alpha = ghost
        ? s.demo === 'Placement'
          ? 0.8
          : 0.4
        : selected && s.failed
          ? 0.19
          : sys && !s.follow && s.sys !== 4
            ? s.channels.some((k) => routes[k].includes(p.id))
              ? 1
              : 0.15
            : s.xray && outer.includes(p.id) && !selected
              ? 0.145
              : id && !selected
                ? tour || s.follow
                  ? 0.24
                  : 0.058
                : 1
      for (let m of p.materials) {
        let transparent = alpha < 1 || m.userData.transparent
        if (m.transparent !== transparent) {
          m.transparent = transparent
          m.needsUpdate = true
        }
        m.opacity = m.userData.opacity * alpha
        m.depthWrite = m.userData.write
        m.emissive.setHex(
          ghost
            ? 0xff6700
            : s.failed && selected
              ? 0xcc2300
              : p === over
                ? 0x632400
                : selected && !s.isolate
                  ? 0x251004
                  : 0,
        )
        m.clippingPlanes = s.cut && selected ? [clipping] : null
      }
    }
    if (requested) frame(id, s.view)
    if (anim <= 1) {
      let t = smooth(anim)
      orbit.target.lerpVectors(start, target, t)
      let u = from.clone().sub(start),
        v = to.clone().sub(target),
        a = u.length(),
        b = v.length()
      let q = new T.Quaternion().setFromUnitVectors(
        u.normalize(),
        v.normalize(),
      )
      cam.position
        .copy(u)
        .applyQuaternion(new T.Quaternion().slerp(q, t))
        .multiplyScalar(a + (b - a) * t)
        .add(orbit.target)
      anim = anim === 1 ? 2 : min(1, anim + dt / 1.02)
    }
    orbit.autoRotate = s.auto
    orbit.autoRotateSpeed = 1.4
    orbit.update(dt)
    if (thumb < thumbnails.length && anim > 1) thumbnail()
    r.render(scene, cam)
    annotate()
    dirty = false
    if (get().progress !== 100) set({ progress: 100 })
  }
  raf = requestAnimationFrame(tick)
  return () => {
    unsub()
    observer.disconnect()
    window.removeEventListener('zoomLab', zoom)
    cancelAnimationFrame(raf)
    orbit.dispose()
    neutral.forEach((material) => material.dispose())
    env.dispose()
    scene.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Line) {
        o.geometry.dispose()
        o.material.map?.dispose()
        o.material.dispose()
      }
    })
    r.dispose()
    el.replaceChildren()
  }
}
