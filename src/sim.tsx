import { Play, Redo2, RotateCcw, Undo2 } from 'lucide-react'
import { Icon } from './icon'
import { assemble, camera, set, stages, useInterface, zero } from './state'

export const assemblyNames = [
  'Base and arms',
  'Posts and guards',
  'Motors and wires',
  'Motor drives',
  'Control board',
  'FPV camera',
  'Radio and video',
  'Top deck and GPS',
  'Battery and straps',
  'Propellers',
]
const hints = [
  'Start with the structure that holds the four corners apart.',
  'The posts give the boards clearance. Flexible guards protect the ends.',
  'Each arm carries one motor. Its three phase wires follow the arm.',
  'The four motor drives share a board at the bottom of the stack.',
  'The computer and motion sensor belong near the center.',
  'The lens needs a clear view through the front mounts.',
  'The receiver listens for controls while the video transmitter sends pictures.',
  'The upper plate protects the boards and supports the pack.',
  'Straps hold the load close to the center.',
  'Each propeller turns with a motor. Two spin each way.',
]
export function Assembly() {
  let s = useInterface(),
    i = s.step
  function jump(step: number) {
    set({ step, tray: -1, feedback: '', demo: '', playing: false })
  }
  return (
    <>
      <h1>Assembly lab</h1>
      <div className="pair">
        {['Guided', 'Challenge'].map((v, j) => (
          <button
            key={v}
            className={'wide ' + (s.challenge === !!j ? 'active' : '')}
            onClick={() =>
              set({
                challenge: !!j,
                feedback: '',
                tray: -1,
                demo: '',
                playing: false,
              })
            }
          >
            {v}
          </button>
        ))}
      </div>
      <small>{i} / 10 STAGES</small>
      <h2>
        {i === 10
          ? 'Assembly complete'
          : s.challenge
            ? 'Find the missing parts'
            : assemblyNames[i]}
      </h2>
      <p>
        {i === 10
          ? 'All assemblies are in place. Rotate the model to review your work.'
          : s.challenge
            ? 'Select a tray item, then click its ghost on the drone.'
            : hints[i]}
      </p>
      <div className="pair">
        <Icon
          title="Undo"
          I={Undo2}
          onClick={() => jump(i - 1)}
          disabled={!i}
        />
        <Icon
          title="Redo"
          I={Redo2}
          disabled={i >= s.undoMax}
          onClick={() => jump(i + 1)}
        />
        <Icon
          title="Reset assembly"
          I={RotateCcw}
          onClick={() => {
            jump(0)
            set({ undoMax: 0 })
          }}
        />
        {i < 10 && !s.challenge && (
          <button
            className="wide"
            onClick={() =>
              set({ demo: 'Placement', playing: true, time: 0, sheet: false })
            }
          >
            <Play />
            Replay step
          </button>
        )}
      </div>
      {s.feedback && (
        <div className="note" role="status">
          {s.feedback}
        </div>
      )}
      {i < 10 && (
        <>
          <h2>Component tray</h2>
          <p>
            Drag a group to its orange preview, or select a group and tap the
            preview.
          </p>
          {[i, (i + 3) % 10, (i + 7) % 10]
            .sort((a, b) => ((a * 7 + i) % 11) - ((b * 7 + i) % 11))
            .map((j) => (
              <button
                className={'row ' + (s.tray === j ? 'active' : '')}
                key={j}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', String(j))
                  set({ tray: j })
                }}
                onClick={() =>
                  set({
                    tray: j,
                    sheet: false,
                    feedback: 'Tap the orange preview.',
                  })
                }
              >
                {s.thumbs[stages[j][0]] && (
                  <img alt="" src={s.thumbs[stages[j][0]]} />
                )}{' '}
                {assemblyNames[j]}
              </button>
            ))}
          {!s.challenge && (
            <button className="wide primary" onClick={() => assemble(i)}>
              Place {assemblyNames[i].toLowerCase()}
            </button>
          )}
        </>
      )}
      <div className="note">
        Virtual grouping only. This is not a hardware installation sequence.
      </div>
    </>
  )
}
export function Sticks() {
  let s = useInterface()
  return (
    <div className="sticks">
      {[0, 2].map((k) => {
        let update = (e: React.PointerEvent<HTMLDivElement>) => {
          let rect = e.currentTarget.getBoundingClientRect(),
            a = s.sticks.slice()
          a[k] = Math.max(
            -1,
            Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1),
          )
          a[k + 1] = Math.max(
            -1,
            Math.min(1, 1 - ((e.clientY - rect.top) / rect.height) * 2),
          )
          set({ sticks: a })
        }
        return (
          <div key={k}>
            <small>{k ? 'Pitch' : 'Throttle'}</small>
            <div
              tabIndex={0}
              role="group"
              aria-label={k ? 'Roll and pitch' : 'Yaw and throttle'}
              className="stick"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                update(e)
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) update(e)
              }}
              onKeyDown={(e) => {
                if (!e.key.startsWith('Arrow')) return
                e.preventDefault()
                let a = s.sticks.slice(),
                  j = k + Number(['ArrowUp', 'ArrowDown'].includes(e.key))
                a[j] = Math.max(
                  -1,
                  Math.min(
                    1,
                    a[j] +
                      (['ArrowUp', 'ArrowRight'].includes(e.key) ? 0.2 : -0.2),
                  ),
                )
                set({ sticks: a })
              }}
            >
              <b
                style={{
                  left: 50 + s.sticks[k] * 40 + '%',
                  top: 50 - s.sticks[k + 1] * 40 + '%',
                }}
              />
            </div>
            <small>{k ? 'Roll' : 'Yaw'}</small>
          </div>
        )
      })}
      <Icon
        title="Center sticks"
        I={RotateCcw}
        onClick={() => set({ sticks: zero })}
      />
    </div>
  )
}
export function Flight() {
  let s = useInterface()
  return (
    <>
      <h1>Flight principles</h1>
      <div className="chips">
        {['External', 'Top-down', 'First person', 'Split view'].map((v, i) => (
          <button
            className={s.cam === i ? 'active' : ''}
            key={v}
            onClick={() => {
              camera(i === 1 ? 2 : 0)
              set({ cam: i, sheet: false })
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <Sticks />
      <button
        className={'wide ' + (s.slow ? 'active' : '')}
        onClick={() => set({ slow: !s.slow })}
      >
        {s.slow ? 'Normal speed' : 'Slow motion'}
      </button>
      <h2>Try one axis at a time</h2>
      <p>
        Drag either stick or use the arrow keys. The dots hold their position so
        you can compare changes. Orange arrows show relative thrust. The white
        point marks the estimated balance center.
      </p>
      {[
        'Yaw · turn the nose',
        'Throttle · change lift',
        'Roll · bank sideways',
        'Pitch · tip forward',
      ].map((v, i) => (
        <button
          className="row"
          key={v}
          onClick={() =>
            set({
              sticks: zero.map((_, j) => (i === j ? 0.8 : 0)),
              sheet: false,
            })
          }
        >
          {v}
          <small>{Math.round(s.sticks[i] * 100)}%</small>
        </button>
      ))}
      <div className="note">
        A bounded pose demonstration around hover. Inputs show a direction of
        change, not a predicted trajectory or actual flight rates.
      </div>
    </>
  )
}
