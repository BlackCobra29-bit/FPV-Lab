import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  Expand,
  Eye,
  Layers,
  Lightbulb,
  Orbit,
  Pause,
  Play,
  Power,
  RotateCcw,
  Scan,
  Search,
  Target,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { catalog, categories } from './catalog'
import { Icon } from './icon'
import { lesson, subjects, titles } from './lessons'
import './panels.css'
import { Assembly, Flight, Sticks } from './sim'
import {
  colors,
  complete,
  demo,
  get,
  label,
  navigate,
  num,
  routes,
  select,
  set,
  system,
  useInterface,
  useLab,
} from './state'
const entries = Object.entries(catalog)
export function start(i: number) {
  let id = subjects[i]
  navigate(0, i, {
    part: id,
    isolate: !!id,
    lessonView: true,
    ...(i === 15 ? { direction: 1 } : {}),
    ...(i === 2 ? { xray: true } : {}),
    ...(i === 17 ? { view: 2 } : {}),
  })
}
function identify() {
  let ids = [
    'prop',
    'camera',
    'motor',
    'battery',
    'antenna',
    'fc',
    'esc',
    'top',
    'receiver',
    'strap',
  ]
  let random = ids.filter((id) => id !== get().mystery)
  let mystery = random[Math.floor(Math.random() * random.length)]
  navigate(6, get().lesson, { mystery, part: mystery, sheet: false })
}
export function activity(i: number) {
  switch (i) {
    case 0:
      navigate(0, 0)
      demo('Flight preview')
      break
    case 1:
      navigate(0, 1)
      demo('Guided tour')
      break
    case 2:
      navigate(0, 2, { layer: 1, sheet: true })
      break
    case 3:
      select('arms', true)
      set({ auto: true, sheet: false })
      break
    case 4:
      system(4)
      break
    case 5:
      navigate(5, 5, { view: 1, sticks: [0, 0.5, 0, 0] })
      break
    case 6:
      system(1)
      set({ follow: true, playing: true })
      break
    case 7:
      system(2)
      set({ channels: [2, 1] })
      break
    case 8:
      system(2)
      break
    case 9:
      navigate(0, 9)
      demo('Onboard camera')
      break
    case 10:
      system(0)
      set({ follow: true, playing: true })
      break
    case 11:
      system(1)
      break
    case 12:
      select('goggles', true)
      demo('Goggle view')
      break
    case 13:
      system(3)
      break
    case 14:
      system(0)
      set({ channels: [0, 1, 2, 3] })
      break
    case 15:
      navigate(0, 15, { direction: 1 })
      break
    case 16:
      navigate(3, 16)
      break
    case 17:
      navigate(5, 17)
      break
    case 18:
      navigate(0, 18, { part: 'vtx', failed: true, sheet: true })
      break
    case 19:
      identify()
  }
}
function back(quiz = false) {
  navigate(0, get().lesson, { tab: quiz ? 2 : 0, sheet: true })
}
export function Feed({ large = false }: { large?: boolean }) {
  let ref = useRef<HTMLCanvasElement>(null),
    s = useInterface()
  useEffect(() => {
    let live = true,
      stop: (() => void) | undefined
    import('./course').then(({ course }) => {
      if (live && ref.current) stop = course(ref.current)
    })
    return () => {
      live = false
      stop?.()
    }
  }, [])
  return (
    <button
      className={
        'feed ' +
        (large ? 'large ' : '') +
        (s.failed ? 'lost' : s.demo === 'Goggle view' ? 'goggle' : '')
      }
      title={large ? 'Return to workbench' : 'Expand simulated camera'}
      disabled={s.failed}
      onClick={() =>
        s.page === 5
          ? set({ cam: large ? 0 : 2, reset: s.reset + 1 })
          : large
            ? set({ demo: '', playing: false, time: 0, reset: s.reset + 1 })
            : demo('Onboard camera')
      }
    >
      <canvas ref={ref} />
      <span>
        <b /> {s.failed ? 'NO SIGNAL' : 'FPV CAM'}
      </span>
      <small>SIM</small>
      <Expand />
      {!s.failed && <strong>＋</strong>}
    </button>
  )
}
export function Overview() {
  let s = useInterface(),
    i = s.lesson,
    l = lesson(i)
  return (
    <>
      <div className="eyebrow">
        <small>LESSON {num(i)}</small>
        <span>
          <Clock3 /> {i === 16 ? 10 : i === 0 ? 3 : 5} min
        </span>
      </div>
      <h1>{titles[i]}</h1>
      <div className="tabs">
        {['Overview', 'How it works', 'Quiz'].map((v, j) => (
          <button
            className={s.tab === j ? 'chosen' : ''}
            key={v}
            onClick={() => set({ tab: j })}
          >
            {v}
          </button>
        ))}
      </div>
      {!s.tab && (
        <>
          <p>
            {i === 0 ? (
              <>
                <strong>FPV</strong> stands for{' '}
                <strong>First Person View</strong>. A camera on the drone sends
                live video to your goggles, so you see what the drone sees as
                you fly.
              </>
            ) : (
              l.intro
            )}
          </p>
          {[0, 9, 10, 12].includes(i) && !s.demo && <Feed />}
          <div className="goal">
            <Lightbulb />
            <div>
              <strong>Learning objective</strong>
              <p>{l.objective}</p>
            </div>
          </div>
          <button className="wide playLesson" onClick={() => activity(i)}>
            <Play fill="currentColor" />
            {s.demo ? 'Restart demonstration' : l.action}
          </button>
        </>
      )}
      {s.tab === 1 && (
        <>
          <p>{l.work}</p>
          <button className="wide" onClick={() => activity(i)}>
            {l.action}
            <ArrowRight />
          </button>
        </>
      )}
    </>
  )
}

function List({ tests = false }: { tests?: boolean }) {
  let s = useInterface()
  return (
    <>
      <h1>{tests ? 'Knowledge tests' : 'Lessons'}</h1>
      {tests && (
        <button className="wide" onClick={identify}>
          <Target />
          Identify a component
        </button>
      )}
      {titles.map((t, i) => (
        <button
          className={'row ' + (s.lesson === i ? 'active' : '')}
          key={t}
          onClick={() =>
            tests ? navigate(0, i, { tab: 2, sheet: true }) : start(i)
          }
        >
          <small>{num(i)}</small>
          {t}
          {s.completed.includes(i) ? (
            <Check color="#16a34a" />
          ) : (
            <ChevronRight />
          )}
        </button>
      ))}
    </>
  )
}
function Quiz() {
  let s = useInterface(),
    l = lesson(s.lesson),
    [answer, choose] = useState(-1)
  let gate = s.lesson === 19 && !s.mystery && !s.completed.includes(19)
  if (gate)
    return (
      <>
        <p>Identify the highlighted component before the final question.</p>
        <button className="wide" onClick={identify}>
          Start identification
        </button>
      </>
    )
  return (
    <>
      <h2>{l.question}</h2>
      {[0, 1, 2].map((k) => {
        let j = (k + s.lesson * 2 + 1) % 3
        return (
          <button
            key={k}
            className={'row ' + (answer === j ? 'active' : '')}
            onClick={() => {
              choose(j)
              if (!j) complete()
            }}
          >
            {l.answers[j]}
            {answer === j && (j ? <X /> : <Check />)}
          </button>
        )
      })}
      {answer >= 0 && (
        <div className="note" role="status">
          <strong>{answer ? 'Try again' : 'Correct · Lesson complete'}</strong>
          <p>{answer ? l.work : l.answers[0] + '. ' + l.work}</p>
        </div>
      )}
    </>
  )
}
function Mystery() {
  let s = useInterface(),
    p = catalog[s.mystery],
    opts = entries.filter(([k]) => k !== s.mystery).slice(0, 3)
  opts.splice(s.mystery.length % 4, 0, [s.mystery, p])
  return (
    <>
      <small>IDENTIFICATION</small>
      <h1>Which part is highlighted?</h1>
      <p>Rotate the drone and compare the shape and location.</p>
      {opts.map(([id, v]) => (
        <button
          className="row"
          key={id}
          onClick={() =>
            set({ feedback: id === s.mystery ? 'Correct' : v.summary })
          }
        >
          {v.name}
        </button>
      ))}
      {s.feedback && (
        <div className="note">
          {s.feedback === 'Correct' ? (
            <>
              Correct. {p.summary}
              <button
                className="wide"
                onClick={() =>
                  s.lesson === 19
                    ? navigate(0, 19, {
                        tab: 2,
                        sheet: true,
                        mystery: s.mystery,
                      })
                    : identify()
                }
              >
                {s.lesson === 19 ? 'Final question' : 'Another part'}
                <ArrowRight />
              </button>
            </>
          ) : (
            <>Try again. {s.feedback}</>
          )}
        </div>
      )}
    </>
  )
}
function Library() {
  let [q, search] = useState(''),
    [cat, filter] = useState('All'),
    s = useInterface()
  let list = entries.filter(
    ([id, p]) =>
      (cat === 'All' || cat === p.category) &&
      (id + ' ' + p.name + ' ' + p.abbr)
        .toLowerCase()
        .includes(q.toLowerCase()),
  )
  return (
    <>
      <h1>Components</h1>
      <div className="search">
        <Search />
        <input
          aria-label="Search components"
          placeholder="Find a component"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      <select
        aria-label="Category"
        value={cat}
        onChange={(e) => filter(e.target.value)}
      >
        {['All', ...categories].map((c) => (
          <option key={c} value={c}>
            {c === 'All' ? 'All categories' : c}
          </option>
        ))}
      </select>
      {list.map(([id, p]) => (
        <button
          key={id}
          className="row"
          onClick={() => {
            select(id, true)
            set({ sheet: false })
          }}
        >
          {s.thumbs[id] && <img src={s.thumbs[id]} alt="" />}
          {p.name}
          <ChevronRight />
        </button>
      ))}
      {!list.length && <p>No matches. Try a different name or category.</p>}
    </>
  )
}
export function Inspect() {
  let s = useInterface(),
    id = s.part,
    p = catalog[id],
    external = ['radio', 'charger', 'goggles'].includes(id)
  return (
    <>
      <button
        className="back"
        onClick={() => (s.page === 2 ? navigate(2) : back())}
      >
        <ArrowLeft />
        {s.page === 2 ? 'Components' : 'Back to lesson'}
      </button>
      <div className="eyebrow">
        <small>{p.abbr}</small>
        <span>{p.category}</span>
      </div>
      <h1>{p.name}</h1>
      <div className="pair">
        {!external && (
          <button
            className="wide"
            onClick={() => {
              select(id, !s.isolate, s.index)
              set({ page: 0, sheet: false })
            }}
          >
            {s.isolate ? 'Show on drone' : 'Isolate'}
          </button>
        )}
        <button
          className={'wide ' + (s.cut ? 'active' : '')}
          onClick={() => {
            set({
              feedback: '',
              cut: !s.cut,
              isolate: true,
              failed: false,
              sheet: false,
              reset: s.reset + 1,
              exp: 0,
              direction: 0,
            })
            if (!s.cut) demo('Cutaway')
            else set({ demo: '', playing: false })
          }}
        >
          <Scan />
          Cutaway
        </button>
      </div>
      <p>{p.summary}</p>
      {s.cut && s.feedback && <div className="note">{s.feedback}</div>}
      <button
        className="wide"
        onClick={() => set({ failed: !s.failed, playing: false })}
      >
        <Power />
        {s.failed ? 'Restore component' : 'What happens if it fails?'}
      </button>
      {s.failed && (
        <div className="note">
          <strong>Simulated failure</strong>
          <p>{p.loss}</p>
          {['vtx', 'camera', 'antenna', 'goggles'].includes(id) && <Feed />}
        </div>
      )}
      <h2>How it works</h2>
      <p>{p.work}</p>
      <h2>Anatomy</h2>
      <p>{p.anatomy}.</p>
      <button
        className="wide"
        onClick={() => {
          set({ failed: false })
          if (['motor', 'prop'].includes(id)) {
            set({ isolate: true, cut: id === 'motor', reset: s.reset + 1 })
            demo('Rotation')
          } else if (['vtx', 'goggles', 'camera', 'antenna'].includes(id))
            system(0)
          else if (['radio', 'receiver', 'fc'].includes(id)) system(1)
          else if (['esc', 'battery', 'plug', 'wire'].includes(id)) system(2)
          else if (id === 'imu') system(3)
          else {
            set({ cut: true, isolate: true, reset: s.reset + 1 })
            demo('Cutaway')
          }
        }}
      >
        <Play />
        Run demonstration
      </button>
      <h2>Related components</h2>
      {p.links.map((k) => (
        <button key={k} className="row" onClick={() => select(k, true)}>
          {catalog[k].name}
          <ChevronRight />
        </button>
      ))}
      <button className="row" onClick={() => start(p.lesson)}>
        <small>{num(p.lesson)}</small>
        {titles[p.lesson]}
        <ChevronRight />
      </button>
    </>
  )
}
function Systems() {
  let s = useInterface(),
    stage = useLab((s) => Math.floor(s.time * routes[s.sys].length))
  return (
    <>
      <h1>System explorer</h1>
      <select
        aria-label="Select system"
        value={s.sys}
        onChange={(e) => system(+e.target.value)}
      >
        {[
          'Video link',
          'Radio control',
          'Power distribution',
          'Stabilization',
          'Brushless motor',
        ].map((v, i) => (
          <option key={v} value={i}>
            {v}
          </option>
        ))}
      </select>
      <p>
        {
          [
            'Watch the green pulse carry a picture from the camera to the headset.',
            'Stick input travels to the receiver. The flight controller mixes it into four commands for the ESC.',
            'The battery feeds the motor drives and onboard electronics through power distribution and regulation.',
            'The gyro measures rotation. The flight controller requests unequal motor thrust to counter unexpected rotation.',
            catalog.motor.work,
          ][s.sys]
        }
      </p>
      {s.sys === 4 && s.feedback && <div className="note">{s.feedback}</div>}
      {s.sys === 0 && !s.demo && (
        <>
          <Feed />
          <button className="row" onClick={() => demo('Goggle view')}>
            View through goggles
            <Eye />
          </button>
        </>
      )}
      {s.sys === 1 && <Sticks />}
      {s.sys !== 4 ? (
        <>
          <div className="chips">
            {label.slice(0, 4).map((t, i) => (
              <button
                key={t}
                className={s.channels.includes(i) ? 'active' : ''}
                onClick={() =>
                  set({
                    reset: s.reset + 1,
                    follow: false,
                    channels: s.channels.includes(i)
                      ? s.channels.filter((k) => k !== i)
                      : [...s.channels, i],
                  })
                }
              >
                <b style={{ background: colors[i] }} />
                {t}
              </button>
            ))}
          </div>
          <button
            className="wide"
            onClick={() =>
              set({
                follow: !s.follow,
                time: 0,
                playing: true,
                channels: [s.sys],
                sheet: false,
                reset: s.reset + 1,
              })
            }
          >
            <Orbit />
            {s.follow ? 'Show full path' : 'Follow the signal'}
          </button>
        </>
      ) : (
        <button className="wide" onClick={() => set({ cut: !s.cut })}>
          {s.cut ? 'Close cutaway' : 'Open cutaway'}
        </button>
      )}
      {routes[s.sys].map((id, i) => (
        <button
          key={id}
          className={'row ' + (stage === i ? 'active' : '')}
          onClick={() => {
            if (s.sys === 4) {
              navigate(0)
              select(id, true)
            } else
              set({
                time: (i + 0.05) / routes[s.sys].length,
                playing: false,
                follow: true,
                channels: [s.sys],
              })
          }}
        >
          <small>{num(i)}</small>
          {catalog[id].name}
          <ChevronRight />
        </button>
      ))}
      {s.sys === 4 && (
        <p>
          {catalog.motor.anatomy}. The spinning propeller pushes air down,
          creating upward thrust.
        </p>
      )}
      <div className="note">
        Illustration only. Timing, speed and signal paths are simplified.
      </div>
    </>
  )
}
function Settings() {
  let s = useInterface()
  return (
    <>
      <h1>Settings</h1>
      {(
        [
          ['dark', 'Dark mode'],
          ['low', 'Reduced quality'],
          ['reduced', 'Reduce motion'],
          ['tags', 'Annotations'],
          ['grid', 'Ground grid'],
        ] as const
      ).map(([key, name]) => (
        <label className="row" key={key}>
          {name}
          <input
            type="checkbox"
            checked={s[key]}
            onChange={() => set({ [key]: !s[key] })}
          />
        </label>
      ))}
      <h2>Camera controls</h2>
      <p>
        Drag to orbit. Use the wheel to zoom or right-drag to pan. On touch
        screens, pinch or slide with two fingers. Double-click a part to isolate
        it. Escape returns to the workbench.
      </p>
      <p>Quiz results and assembly progress stay in this browser.</p>
    </>
  )
}
function Reference() {
  return (
    <>
      <h1>Reference</h1>
      <p>
        These sources explain the concepts behind the lab. Equipment varies. The
        virtual layout and exercises are not hardware instructions.
      </p>
      {[
        [
          'PX4 · Flight systems',
          'https://docs.px4.io/main/en/getting_started/px4_basic_concepts',
        ],
        [
          'DJI · Video and control links',
          'https://support.dji.com/help/content?customId=en-us03400007239&documentType=artical&lang=en',
        ],
        [
          'ArduPilot · Motors and ESCs',
          'https://ardupilot.org/copter/docs/connect-escs-and-motors.html',
        ],
        [
          'Oriental Motor · Brushless motors',
          'https://www.orientalmotor.com/products/pdfs/F_TecRef/TecSpdCnt.pdf#page=4',
        ],
        [
          'University of Washington · Flight axes',
          'https://pita.ess.washington.edu/wp-content/uploads/sites/6/2019/06/Flight-Leader-Information-Packet-v1.1.pdf#page=13',
        ],
        [
          'FAA · US recreational flying',
          'https://www.faa.gov/uas/recreational_flyers',
        ],
      ].map(([t, u]) => (
        <a className="row" href={u} key={u} target="_blank" rel="noreferrer">
          {t}
          <ArrowRight />
        </a>
      ))}
      <h2>Other lab tools</h2>
      <button className="row" onClick={() => activity(2)}>
        Layer explorer
        <Layers />
      </button>
      <button className="row" onClick={() => activity(1)}>
        Cinematic tour
        <Orbit />
      </button>
      <button className="row" onClick={identify}>
        Identify a component
        <Target />
      </button>
    </>
  )
}
export function Content() {
  let s = useInterface()
  if (s.page === 0) {
    if (s.layer)
      return (
        <>
          <h1>Layer explorer</h1>
          <p>Reveal the structure, then add the power and control systems.</p>
          {[
            'Mechanical frame',
            'Add electrical parts',
            'Add electronics',
            'Complete drone',
          ].map((v, i) => (
            <button
              className={'row ' + (s.layer === i + 1 ? 'active' : '')}
              key={v}
              onClick={() => set({ layer: i + 1, sheet: false })}
            >
              {v}
              <ChevronRight />
            </button>
          ))}
          <button className="wide" onClick={() => back(true)}>
            Check your knowledge
          </button>
        </>
      )
    if (s.part && !s.lessonView) return <Inspect />
    return (
      <>
        <Overview />
        {s.tab === 2 && <Quiz key={s.lesson} />}
        {s.part && s.tab !== 2 && (
          <button className="row" onClick={() => select(s.part, true)}>
            Inspect {catalog[s.part].name}
            <ChevronRight />
          </button>
        )}
      </>
    )
  }
  let page = [
    null,
    <List />,
    s.part ? <Inspect /> : <Library />,
    <Assembly />,
    <Systems />,
    <Flight />,
    s.mystery ? <Mystery /> : <List tests />,
    <Reference />,
    <Settings />,
  ]
  return (
    <>
      {page[s.page]}
      {[3, 4, 5].includes(s.page) && (
        <button className="row" onClick={() => back(true)}>
          Lesson {num(s.lesson)} quiz
          <ArrowRight />
        </button>
      )}
    </>
  )
}
export function Overlay() {
  let s = useLab(),
    playing = s.page === 4 || !!s.demo
  return (
    <>
      {(s.demo === 'Onboard camera' ||
        s.demo === 'Goggle view' ||
        (s.page === 5 && s.cam === 2)) && <Feed large />}
      {(s.demo === 'Flight preview' || (s.page === 5 && s.cam === 3)) && (
        <div className="pip">
          <Feed />
        </div>
      )}
      {playing && (
        <div className="playback surface">
          <div>
            {s.follow
              ? catalog[
                  routes[s.sys][Math.floor(s.time * routes[s.sys].length)]
                ].name
              : s.demo === 'Guided tour'
                ? [
                    'Camera · The pilot’s eye',
                    'Battery · Energy supply',
                    'Motor · Spinning the propeller',
                    'Antenna · Video link',
                  ][Math.floor(s.time * 4) % 4]
                : s.demo || label[s.sys]}
          </div>
          <Icon
            title={s.playing ? 'Pause demo' : 'Play demo'}
            I={s.playing ? Pause : Play}
            onClick={() =>
              set({
                playing: !s.playing,
                time: !s.playing && s.time >= 0.999 ? 0 : s.time,
              })
            }
          />
          <Icon
            title="Replay"
            I={RotateCcw}
            onClick={() => set({ time: 0, playing: true })}
          />
          <input
            type="range"
            min="0"
            max=".999"
            step=".001"
            aria-label="Demo timeline"
            value={s.time}
            onChange={(e) => set({ playing: false, time: +e.target.value })}
          />
          <button onClick={() => set({ slow: !s.slow })}>
            {s.slow ? '0.35×' : '1×'}
          </button>
          <Icon
            title="Close demo"
            I={X}
            onClick={() =>
              s.page === 3 || s.demo
                ? set({ demo: '', playing: false, reset: s.reset + 1, time: 0 })
                : back()
            }
          />
        </div>
      )}
      {s.page === 5 && (
        <div className="mobileSticks">
          <Sticks />
        </div>
      )}
    </>
  )
}
