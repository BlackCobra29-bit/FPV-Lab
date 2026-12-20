import { create } from 'zustand'

export const pages = [
  'Explore',
  'Lessons',
  'Components',
  'Assembly Lab',
  'Systems',
  'Flight',
  'Tests',
  'Reference',
  'Settings',
]
export const views = ['Isometric', 'Front', 'Top', 'Side', 'Bottom']
export const num = (i: number) => String(i + 1).padStart(2, '0')
export const label = ['Video', 'Control', 'Power', 'Sensors', 'Motor']
export const colors = ['#16a34a', '#2680df', '#ff6800', '#9655e6', '#ff6800']
export const routes = [
  ['camera', 'vtx', 'antenna', 'goggles'],
  ['radio', 'receiver', 'fc', 'esc', 'motor'],
  ['battery', 'plug', 'esc', 'motor'],
  ['imu', 'fc', 'esc', 'motor'],
  ['motor', 'prop'],
]
export const stages = [
  ['bottom', 'arms'],
  ['posts', 'screws', 'mount'],
  ['motor', 'wire'],
  ['esc', 'cap', 'plug'],
  ['fc', 'imu', 'buzz'],
  ['camera'],
  ['vtx', 'receiver', 'antenna'],
  ['top', 'gps'],
  ['battery', 'strap'],
  ['prop'],
]
export const zero = [0, 0, 0, 0]
const blank = {
  lessonView: false,
  part: '',
  index: -1,
  isolate: false,
  cut: false,
  failed: false,
  xray: false,
  layer: 0,
  auto: false,
  view: 0,
  exp: 0,
  direction: 0,
  tab: 0,
  follow: false,
  playing: false,
  time: 0,
  slow: false,
  demo: '',
  cam: 0,
  sticks: zero,
  menu: '',
  sheet: false,
  channels: [0],
  sys: 0,
  focus: 0,
  tray: -1,
  feedback: '',
  preview: false,
}
const initial = {
  ...blank,
  page: 0,
  lesson: 0,
  completed: [] as number[],
  dark: false,
  low: false,
  reduced:
    globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ??
    false,
  grid: true,
  tags: true,
  thumbs: {} as Record<string, string>,
  step: 0,
  undoMax: 0,
  challenge: false,
  mystery: '',
  progress: 0,
  full: false,
  reset: 0,
}
const key = 'fpv-lab-v1'
function saveFields({
  completed,
  dark,
  low,
  reduced,
  grid,
  tags,
  step,
  undoMax,
  challenge,
}: typeof initial) {
  return { completed, dark, low, reduced, grid, tags, step, undoMax, challenge }
}
function restore() {
  try {
    let data = JSON.parse(localStorage.getItem(key) || '{}').state
    if (data && Array.isArray(data.completed))
      return saveFields({ ...initial, ...data })
  } catch {
    /* Storage may be unavailable in private browsing. */
  }
  return {}
}
export const useLab = create<typeof initial>(() => ({
  ...initial,
  ...restore(),
}))
useLab.subscribe((s, p) => {
  if (
    s.completed === p.completed &&
    s.dark === p.dark &&
    s.low === p.low &&
    s.reduced === p.reduced &&
    s.grid === p.grid &&
    s.tags === p.tags &&
    s.step === p.step &&
    s.undoMax === p.undoMax &&
    s.challenge === p.challenge
  )
    return
  try {
    localStorage.setItem(key, JSON.stringify({ state: saveFields(s) }))
  } catch {
    /* Keep working in memory when storage is full. */
  }
})
export const get = useLab.getState,
  set = useLab.setState
export function navigate(
  page: number,
  lesson = get().lesson,
  extra: Partial<typeof initial> = {},
) {
  set({
    ...blank,
    mystery: '',
    page,
    lesson,
    reset: get().reset + 1,
    sheet: [1, 2, 6, 7, 8].includes(page),
    ...extra,
  })
}
export function select(part: string, isolate = false, index = -1) {
  set({
    lessonView: false,
    layer: 0,
    direction: 0,
    part,
    index,
    isolate,
    tab: 0,
    cut: false,
    failed: false,
    auto: false,
    view: 0,
    menu: '',
    demo: '',
    playing: false,
    follow: false,
    time: 0,
    reset: get().reset + 1,
    page: get().page === 2 ? 2 : 0,
    sheet: false,
    ...(isolate ? { exp: 0, direction: 0, xray: false, layer: 0 } : {}),
  })
}
export function camera(view = 0) {
  set({ view, reset: get().reset + 1, auto: false, menu: '', follow: false })
}
export function explode() {
  let s = get()
  if (s.exp || s.direction) {
    set({
      part: '',
      index: -1,
      isolate: false,
      direction: s.direction === 1 ? -1 : s.direction === -1 ? 1 : -1,
    })
    return
  }
  navigate(0, s.lesson, { direction: 1 })
}
export function system(sys: number) {
  navigate(4, get().lesson, {
    sys,
    channels: [sys],
    playing: !get().reduced,
    cut: sys === 4,
    isolate: sys === 4,
    part: sys === 4 ? 'motor' : '',
  })
}
export function demo(demo: string) {
  set({ demo, playing: true, time: 0, sheet: false, menu: '', auto: false })
}
export function complete() {
  let { completed, lesson } = get()
  if (!completed.includes(lesson)) set({ completed: [...completed, lesson] })
}
export function assemble(i: number, placed = true) {
  let { step, undoMax } = get()
  if (step >= stages.length) return
  if (i !== step || !placed)
    return set({
      feedback:
        i === step
          ? 'Aim for the highlighted sockets on the model.'
          : 'Try again. Look at the shape of the highlighted area.',
    })
  set({
    step: step + 1,
    undoMax: Math.max(undoMax, step + 1),
    feedback: 'Snapped into place.',
    tray: -1,
    demo: '',
    playing: false,
  })
}

// Keep per-frame timeline changes local to the playback controls and 3D views.
import { useShallow } from 'zustand/react/shallow'
export function useInterface() {
  return useLab(useShallow(({ time, ...state }) => state))
}
