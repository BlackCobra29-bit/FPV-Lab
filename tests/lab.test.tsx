import { describe, expect, it, beforeEach } from 'vitest'
import { renderToString } from 'react-dom/server'
import App from '../src/main'
import { subjects, preview, titles, lesson } from '../src/lessons'
import { catalog } from '../src/catalog'
import { mix } from '../src/physics'
import {
  zero,
  stages,
  routes,
  assemble,
  navigate,
  select,
  get,
  set,
  complete,
  system,
  explode,
} from '../src/state'
import { start, activity } from '../src/panels'
beforeEach(() => {
  navigate(0, 0)
  set({ completed: [], step: 0, undoMax: 0 })
})
describe('curriculum integrity', () => {
  it('has 20 distinct lesson previews, questions and exercises', () => {
    expect(new Set(preview).size).toBe(20)
    expect(new Set(titles).size).toBe(20)
    const data = titles.map((_, i) => lesson(i))
    for (let key of ['question', 'objective', 'action'] as const)
      expect(new Set(data.map((d) => d[key])).size).toBe(20)
    for (let d of data) {
      expect(d.intro.length).toBeGreaterThan(30)
      expect(d.work.length).toBeGreaterThan(30)
      expect(new Set(d.answers).size).toBe(3)
    }
  })
  it.each(titles.map((title, i) => [title, i] as const))(
    'opens %s and transitions to the exercise',
    (_, i) => {
      start(i)
      expect(get().lesson).toBe(i)
      expect(get().part).toBe(subjects[i])
      activity(i)
      expect(get().lesson).toBe(i)
      if (get().part) expect(catalog[get().part]).toBeDefined()
    },
  )
  it('links every catalog entry and route to real components', () => {
    for (const p of Object.values(catalog)) {
      expect(titles[p.lesson]).toBeTruthy()
      p.links.forEach((id) => expect(catalog[id]).toBeDefined())
    }
    for (const route of routes)
      route.forEach((id) => expect(catalog[id]).toBeDefined())
  })
  it('only records a lesson once', () => {
    start(1)
    complete()
    complete()
    start(5)
    complete()
    expect(get().completed).toEqual([1, 5])
  })
  it('renders the first view without requiring a GPU during server rendering', () => {
    expect(renderToString(<App />)).toContain('What Is FPV?')
  })
})
describe('model states', () => {
  it('uses each onboard component exactly once', () => {
    expect(stages.flat().sort()).toEqual(
      Object.keys(catalog)
        .filter((id) => !['radio', 'charger', 'goggles'].includes(id))
        .sort(),
    )
  })
  it('rejects wrong parts and locations, completes all ten slots and stops', () => {
    navigate(3)
    assemble(2)
    assemble(0, false)
    expect(get().step).toBe(0)
    stages.forEach((_, i) => {
      assemble(i)
      expect(get().step).toBe(i + 1)
    })
    assemble(10)
    expect(get().step).toBe(10)
  })
  it('resets special modes on a new lesson', () => {
    system(4)
    expect(get().cut).toBe(true)
    start(0)
    expect(get().cut).toBe(false)
    explode()
    expect(get().direction).toBe(1)
    select('motor', true)
    expect(get().direction).toBe(0)
    expect(get().exp).toBe(0)
  })
})
describe('relative thrust', () => {
  it('holds symmetric hover and raises all motors with throttle', () => {
    expect(new Set(mix(zero)).size).toBe(1)
    expect(mix([0, 1, 0, 0]).every((x) => x > mix(zero)[0])).toBe(true)
  })
  it('uses diagonal pairs for yaw, sides for roll and front/rear for pitch', () => {
    let [a, b, c, d] = mix([1, 0, 0, 0])
    expect(a).toBe(d)
    expect(b).toBe(c)
    expect(a).not.toBe(b)
    let r = mix([0, 0, 1, 0])
    expect(r[0]).toBe(r[2])
    expect(r[0]).toBeLessThan(r[1])
    let p = mix([0, 0, 0, 1])
    expect(p[0]).toBe(p[1])
    expect(p[2]).toBeGreaterThan(p[1])
  })
})
