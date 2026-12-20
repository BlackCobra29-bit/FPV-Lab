import '@fontsource-variable/inter/index.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import {
  ArrowRight,
  BookOpen,
  Box,
  Boxes,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUp,
  ClipboardCheck,
  Expand,
  Focus,
  Gamepad2,
  Grid3x3,
  Layers3,
  Maximize,
  Minimize,
  Moon,
  Mouse,
  NotebookText,
  Orbit,
  Pause,
  Play,
  Rewind,
  Rotate3d,
  RotateCcw,
  Scan,
  Settings,
  Shrink,
  Sun,
  Tags,
  Workflow,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { useEffect, useRef } from 'react'
import { catalog } from './catalog'
import { Icon } from './icon'
import { preview, titles } from './lessons'
import { Content, Overlay, start } from './panels'
import {
  camera,
  explode,
  get,
  navigate,
  num,
  pages,
  set,
  system,
  useInterface,
  views,
} from './state'
import './style.css'

const icons = [
  Box,
  BookOpen,
  Boxes,
  Wrench,
  Workflow,
  Gamepad2,
  ClipboardCheck,
  NotebookText,
  Settings,
]
const names = [
  'Explore',
  'Lessons',
  'Components',
  'Assembly Lab',
  'System Explorer',
  'Flight Principles',
  'Knowledge Tests',
  'Reference',
  'Settings',
]
function Header() {
  let s = useInterface(),
    i = s.lesson
  return (
    <header>
      <button className="brand" onClick={() => start(0)}>
        <img src="/mark.svg" />
        FPV<span>Lab</span>
      </button>
      <i />
      <button className="crumb" onClick={() => navigate(1)}>
        <BookOpen /> Lesson {num(i)} <ChevronRight />
        <strong>{titles[i]}</strong>
      </button>
      <div className="progress">
        <div>
          <b style={{ width: s.completed.length * 5 + '%' }} />
        </div>
        <strong>{s.completed.length}</strong> / 20<span> lessons</span>
      </div>
      <i />
      <Icon
        title={s.dark ? 'Light mode' : 'Dark mode'}
        I={s.dark ? Sun : Moon}
        onClick={() => set({ dark: !s.dark })}
      />
      <Icon title="Lab settings" I={Settings} onClick={() => navigate(8)} />
      <Icon
        title="Fullscreen"
        I={s.full ? Minimize : Maximize}
        onClick={() => {
          if (document.fullscreenElement) document.exitFullscreen()
          else if (document.documentElement.requestFullscreen)
            document.documentElement
              .requestFullscreen()
              .catch(() => set({ preview: true }))
          else set({ preview: true })
        }}
      />
    </header>
  )
}
function Rail() {
  let s = useInterface()
  return (
    <nav>
      {icons.map((I, i) => (
        <button
          key={i}
          title={names[i]}
          aria-label={names[i]}
          className={s.page === i ? 'active' : ''}
          onClick={() => (i === 4 ? system(0) : navigate(i))}
        >
          <I />
          <span>
            {
              [
                'Explore',
                'Lessons',
                'Parts',
                'Build',
                'Systems',
                'Flight',
                'Tests',
                'Library',
                'Settings',
              ][i]
            }
          </span>
        </button>
      ))}
    </nav>
  )
}
function Strip() {
  let s = useInterface(),
    ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.children[s.lesson]?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: s.reduced ? 'instant' : 'smooth',
    })
  }, [s.lesson])
  let slide = (n: number) =>
    ref.current?.scrollBy({
      left: n * ref.current.clientWidth * 0.78,
      behavior: s.reduced ? 'instant' : 'smooth',
    })
  return (
    <footer>
      <div className="stripTitle">
        <BookOpen />
        Lessons
        <button onClick={() => navigate(1)}>
          View all <ChevronRight />
        </button>
      </div>
      <Icon title="Scroll left" I={ChevronLeft} onClick={() => slide(-1)} />
      <div
        className="strip"
        ref={ref}
        onWheel={(e) => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX))
            e.currentTarget.scrollLeft += e.deltaY
        }}
      >
        {titles.map((t, i) => (
          <button
            key={i}
            onClick={() => start(i)}
            className={'card ' + (i === s.lesson ? 'current' : '')}
          >
            <div className="thumb">
              {s.thumbs[preview[i]] && (
                <img alt="" src={s.thumbs[preview[i]]} />
              )}
            </div>
            <div>
              <small>{num(i)}</small>
              <strong>{t}</strong>
            </div>
            <span className={s.completed.includes(i) ? 'done' : ''}>
              {s.completed.includes(i) && <Check />}
            </span>
          </button>
        ))}
      </div>
      <Icon title="Scroll right" I={ChevronRight} onClick={() => slide(1)} />
    </footer>
  )
}
function Tools() {
  let s = useInterface()
  if (s.cam === 2 || s.demo === 'Onboard camera' || s.demo === 'Goggle view')
    return null
  let exp = !!(s.direction || s.exp),
    simple = ![3, 4, 5, 6].includes(s.page)
  let menu = (name: string) => set({ menu: s.menu === name ? '' : name })
  let zoom = (factor: number) =>
    window.dispatchEvent(new CustomEvent('zoomLab', { detail: factor }))
  return (
    <>
      <div className="modes">
        <button className="surface" onClick={() => menu('view')}>
          <Box />
          {views[s.view]}
          <ChevronDown />
        </button>
        {simple && (
          <>
            <button
              className={'surface ' + (exp ? 'active' : '')}
              onClick={explode}
            >
              <Layers3 />
              Exploded<span> view</span>
            </button>
            <button
              className={'surface ' + (s.xray ? 'active' : '')}
              onClick={() => set({ xray: !s.xray })}
            >
              <Scan />
              X-Ray
            </button>
          </>
        )}
        {s.menu === 'view' && (
          <div className="popup surface">
            {views.map((v, i) => (
              <button key={v} onClick={() => camera(i)}>
                {v} {s.view === i && <Check />}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="dock">
        {exp && (
          <div className="surface tools separation">
            <Icon
              title={s.direction ? 'Pause' : 'Resume'}
              I={s.direction ? Pause : Play}
              onClick={() =>
                set({ direction: s.direction ? 0 : s.exp >= 1 ? -1 : 1 })
              }
            />
            <Icon
              title="Reverse"
              I={Rewind}
              onClick={() =>
                set({
                  direction: s.direction ? -s.direction : s.exp > 0 ? -1 : 1,
                })
              }
            />
            <input
              aria-label="Separation"
              type="range"
              value={s.exp}
              min="0"
              max="1"
              step=".001"
              onChange={(e) =>
                set({ direction: 0, part: '', index: -1, exp: +e.target.value })
              }
            />
            <small>{Math.round(s.exp * 100)}%</small>
            <button
              onClick={() =>
                set({ direction: -1, part: '', index: -1, reset: s.reset + 1 })
              }
            >
              Reassemble
            </button>
          </div>
        )}
        {!exp && !s.demo && !s.part && s.page === 0 && (
          <div className="hint">
            <Orbit /> Drag to rotate <em /> <Mouse /> Scroll to zoom <em />{' '}
            <Focus /> Click to inspect
          </div>
        )}
        <div className="surface tools">
          <Icon title="Reset camera" I={RotateCcw} onClick={() => camera()} />
          <i />
          <Icon title="Zoom out" I={ZoomOut} onClick={() => zoom(1.2)} />
          <Icon title="Zoom in" I={ZoomIn} onClick={() => zoom(0.83)} />
          <i />
          <Icon
            title="Auto rotate"
            I={Rotate3d}
            active={s.auto}
            onClick={() => set({ auto: !s.auto })}
          />
          {(![3, 5, 6].includes(s.page) && !s.part) || s.cut ? (
            <Icon
              title="Annotations"
              I={Tags}
              active={s.tags}
              onClick={() => set({ tags: !s.tags })}
            />
          ) : null}
          <Icon
            title="Grid"
            I={Grid3x3}
            active={s.grid}
            onClick={() => set({ grid: !s.grid })}
          />
          <i />
          <Icon
            title="Fullscreen inspection"
            I={s.preview ? Shrink : Expand}
            onClick={() => set({ preview: !s.preview })}
          />
        </div>
      </div>
    </>
  )
}
function Workspace() {
  let s = useInterface(),
    ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let stop: undefined | (() => void),
      alive = true
    import('./scene')
      .then(({ mount }) => {
        if (alive) stop = mount(ref.current!)
      })
      .catch((e) => {
        console.error(e)
        set({ progress: -1 })
      })
    return () => {
      alive = false
      stop?.()
    }
  }, [])
  return (
    <main>
      <div
        ref={ref}
        id="scene"
        onPointerDown={() => {
          if (get().menu === 'view') set({ menu: '' })
        }}
      />
      <Tools />
      <Overlay />
      {s.progress !== 100 && (
        <div className="loader">
          <img src="/mark.svg" />
          <strong>FPV Lab</strong>
          {s.progress < 0 ? (
            'WebGL 2 unavailable. Enable hardware acceleration and reload.'
          ) : (
            <progress value={s.progress} max={100} />
          )}
        </div>
      )}
    </main>
  )
}
function Panel() {
  let s = useInterface(),
    i = s.lesson,
    ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.scrollTo(0, 0)
  }, [s.page, s.lesson, s.tab, s.part])
  return (
    <aside className={s.sheet ? 'open' : ''}>
      <button className="grip" onClick={() => set({ sheet: !s.sheet })}>
        {s.page
          ? pages[s.page]
          : s.lessonView
            ? titles[i]
            : catalog[s.part]?.name || titles[i]}
        {s.sheet ? <X /> : <ChevronsUp />}
      </button>
      <div className="content" ref={ref}>
        <Content />
      </div>
      <div className="next">
        <Icon
          title="Previous lesson"
          I={ChevronLeft}
          disabled={!i}
          onClick={() => start(i - 1)}
        />
        <button
          className="primary"
          onClick={() => (i < 19 ? start(i + 1) : navigate(1))}
        >
          {i === 19 ? 'View progress' : 'Next lesson'}
          <ArrowRight />
        </button>
      </div>
    </aside>
  )
}
function App() {
  const s = useInterface()
  useEffect(() => {
    let key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (get().menu) set({ menu: '' })
        else if (get().preview) set({ preview: false })
        else navigate(0)
      }
    }
    window.addEventListener('keydown', key)
    document.onfullscreenchange = () =>
      set({ full: !!document.fullscreenElement })
    return () => window.removeEventListener('keydown', key)
  }, [])
  return (
    <div
      className={
        'app ' +
        (s.dark ? 'dark ' : '') +
        (s.preview ? 'inspect ' : '') +
        (s.reduced ? 'reduce ' : '')
      }
    >
      <Header />
      <Rail />
      <Workspace />
      <Panel />
      <Strip />
    </div>
  )
}
export default App
