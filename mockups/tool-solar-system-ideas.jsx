import { createRoot } from 'react-dom/client'
import { useEffect, useMemo, useRef, useState } from 'react'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/App.css'
import '../src/components/ui/ui.css'
import '../src/components/solar-system/SolarSystem.css'
import { PlanetIcon } from '../src/components/sky-icons/planets.jsx'
import { BODIES, bodiesShown } from '../src/sky/solarBodies.js'
import { SQUEEZE, easeInOut, fitScale, helio, project, sampleOrbit, squeeze } from '../src/sky/solarSystem.js'
import { crowd } from '../src/components/solar-system/modelLayout.js'
import useSize from '../src/components/solar-system/useSize.js'
import ViewControls, { Glyph } from '../src/components/solar-system/ViewControls.jsx'
import TimeControls from '../src/components/solar-system/TimeControls.jsx'



// SETTINGS

const NOW = Date.now()
const START = { turn: 20, tilt: 28, zoom: 1 }

const COLORS = {
  Mercury: 'var(--mist)',
  Venus: 'var(--meteor-gold)',
  Earth: 'var(--earth-sea)',
  Mars: 'var(--mars)',
  Jupiter: 'var(--jupiter-belt)',
  Saturn: 'var(--bronze)',
  Uranus: 'var(--uranus)',
  Neptune: 'var(--neptune)',
}

const SIZES = { Mercury: 6.2, Venus: 7.6, Earth: 7.4, Mars: 7, Jupiter: 9.4, Saturn: 6.6, Uranus: 6.4, Neptune: 7 }

const STARS = Array.from({ length: 70 }, (_, i) => {
  const seed = Math.sin(i * 91.7) * 10000

  return { x: seed - Math.floor(seed), y: Math.abs(Math.sin(i * 12.9)), r: i % 7 === 0 ? 1.3 : 0.8 }
})

const BELT = Array.from({ length: 240 }, (_, i) => {
  const a = Math.abs(Math.sin(i * 47.3) * 10000) % (Math.PI * 2)
  const r = 2.2 + (Math.abs(Math.sin(i * 13.1) * 1000) % 1.1)
  const z = ((Math.abs(Math.sin(i * 7.7) * 1000) % 1) - 0.5) * 0.12

  return { x: r * Math.cos(a), y: r * Math.sin(a), z }
})

const TURNS = [
  { name: 'Turn left', d: 'M12 17c-4.4 0-8-2.2-8-5s3.6-5 8-5 8 2.2 8 5c0 1.5-1 2.8-2.6 3.7M17.6 12.3v4h-4', flip: true, change: v => ({ ...v, turn: v.turn - 20 }) },
  { name: 'Turn right', d: 'M12 17c-4.4 0-8-2.2-8-5s3.6-5 8-5 8 2.2 8 5c0 1.5-1 2.8-2.6 3.7M17.6 12.3v4h-4', change: v => ({ ...v, turn: v.turn + 20 }) },
  { name: 'Tilt toward side view', d: 'M3.5 12a8.5 3 0 1 0 17 0 8.5 3 0 1 0-17 0', change: v => ({ ...v, tilt: Math.min(88, v.tilt + 15) }) },
  { name: 'Tilt toward top view', d: 'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0', change: v => ({ ...v, tilt: Math.max(0, v.tilt - 15) }) },
  { name: 'Zoom in', d: 'M12 6v12M6 12h12', change: v => ({ ...v, zoom: Math.min(60, v.zoom * 1.4) }) },
  { name: 'Zoom out', d: 'M6 12h12', change: v => ({ ...v, zoom: Math.max(0.6, v.zoom / 1.4) }) },
]

const RESET = 'M5 12a7 7 0 1 0 2-5M5 4v4h4'



// MODEL

function half(r) {
  return `M0 ${-r} A${r} ${r} 0 0 1 0 ${r} Z`
}

function IdeaModel({ ideas = [], view, onView, pick, onPick, fly, inset = 0 }) {
  const box = useRef(null)
  const { width, height } = useSize(box)
  const pressed = useRef(null)
  const [hinted, setHinted] = useState(true)
  const orbits = useMemo(() => BODIES.map(body => sampleOrbit(body, NOW)), [])
  const has = idea => ideas.includes(idea)

  const bodies = bodiesShown(false)
  const t = fly?.t ?? 0
  const scale = fitScale({ width: width - inset, height, tilt: view.tilt, zoom: view.zoom * (1 + 1.4 * t), power: SQUEEZE, showPluto: false })
  const middle = { x: (width - inset) / 2, y: height / 2 }
  const target = fly ? project(squeeze(helio(fly.name, NOW), SQUEEZE), view, scale, middle) : middle
  const center = { x: middle.x - (target.x - middle.x) * t, y: middle.y - (target.y - middle.y) * t }
  const at = point => project(squeeze(point, SQUEEZE), view, scale, center)
  const sun = at({ x: 0, y: 0, z: 0 })
  const sunSize = Math.max(10, Math.min(width, height) * 0.03)

  const places = bodies.map(body => {
    const spot = helio(body.name, NOW)

    return { ...body, real: spot, ...at(spot) }
  })

  const { kept, knot } = crowd(places, scale, SQUEEZE)
  const iconScale = Math.max(1, Math.min(1.6, width / 560))
  const labels = {}
  const behind = kept.filter(place => place.depth < 0).sort((a, b) => a.depth - b.depth)
  const front = kept.filter(place => place.depth >= 0).sort((a, b) => a.depth - b.depth)

  const paths = bodies.map(body => {
    const points = orbits[BODIES.indexOf(body)].map(at)

    return { name: body.name, d: `M${points.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}Z` }
  })


  function down(event) {
    pressed.current = { pick: event.target.closest('[data-pick]')?.dataset.pick, x: event.clientX, y: event.clientY, moved: 0 }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function move(event) {
    if (!pressed.current) return

    const dx = event.clientX - pressed.current.x
    const dy = event.clientY - pressed.current.y
    pressed.current = { ...pressed.current, x: event.clientX, y: event.clientY, moved: pressed.current.moved + Math.abs(dx) + Math.abs(dy) }
    onView(v => ({ ...v, turn: v.turn + dx / 3, tilt: Math.min(88, Math.max(0, v.tilt - dy / 3)) }))
    if (pressed.current.moved > 6) setHinted(false)
  }

  function up() {
    const press = pressed.current
    pressed.current = null
    if (press && press.moved <= 6 && press.pick && press.pick !== 'knot') onPick?.(press.pick)
  }


  function planet(place) {
    const spot = labels[place.name]
    const away = (Math.atan2(place.y - sun.y, place.x - sun.x) * 180) / Math.PI
    const grow = fly && fly.name === place.name ? 1 + 1.3 * t : 1

    return (
      <g key={place.name} transform={`translate(${place.x} ${place.y})`} data-pick={place.name} className="planet">
        <circle r="22" fill="transparent" />
        {place.name === pick && <circle r={15 * iconScale * grow} className="pick-ring" />}
        <g transform={`scale(${iconScale * grow})`}>
          <PlanetIcon name={place.name} />
          {has('light') && <path d={half(SIZES[place.name] + 0.3)} transform={`rotate(${away})`} fill="var(--sky-night)" opacity="0.55" />}
        </g>
        {spot && <text x={spot.x * grow} y={spot.y * grow} textAnchor={spot.anchor} className="name">{place.name}</text>}
      </g>
    )
  }

  return (
    <div className="solar-model" ref={box}>
      <svg viewBox={`0 0 ${width} ${height}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { pressed.current = null }} aria-hidden="true">
        <defs>
          <radialGradient id="idea-sun-glow">
            <stop offset="0" stopColor="var(--beak)" stopOpacity="0.45" />
            <stop offset="0.45" stopColor="var(--bronze)" stopOpacity="0.14" />
            <stop offset="1" stopColor="var(--bronze)" stopOpacity="0" />
          </radialGradient>
        </defs>

        {STARS.map((star, i) => <circle key={i} cx={star.x * width} cy={star.y * height} r={star.r} fill="var(--star-blue)" opacity="0.5" />)}

        {has('belt') && BELT.map((rock, i) => {
          const p = at(rock)
          return <circle key={i} cx={p.x} cy={p.y} r={i % 5 === 0 ? 1.3 : 0.9} fill="var(--mist)" opacity="0.4" />
        })}

        {paths.map(path => {
          const picked = path.name === pick
          const tint = has('colors') ? { stroke: COLORS[path.name], strokeOpacity: picked ? 0.95 : 0.5, strokeWidth: picked ? 2.4 : 1.6 } : undefined
          return <path key={path.name} d={path.d} className={picked ? 'orbit picked' : 'orbit'} style={tint} />
        })}

        {behind.map(planet)}

        <circle cx={sun.x} cy={sun.y} r={sunSize * 4.2} fill="url(#idea-sun-glow)" />
        <circle cx={sun.x} cy={sun.y} r={sunSize} fill="var(--beak)" />
        <circle cx={sun.x - sunSize * 0.25} cy={sun.y - sunSize * 0.25} r={sunSize * 0.55} fill="var(--moon)" opacity="0.55" />

        {front.map(planet)}

        {knot.length > 1 && (
          <g transform={`translate(${sun.x} ${sun.y - sunSize - 26})`}>
            <rect x="-58" y="-15" width="116" height="30" rx="15" className="knot" />
            <text y="5" textAnchor="middle" className="name">Inner planets</text>
          </g>
        )}
      </svg>

      {has('hint') && <p className={hinted ? 'idea-hint' : 'idea-hint gone'}>Drag to turn · Scroll or pinch to zoom</p>}
    </div>
  )
}



// PANELS

function useFly() {
  const [fly, setFly] = useState(null)
  const frame = useRef(0)

  function go(name, from, to) {
    cancelAnimationFrame(frame.current)
    const begin = performance.now()
    const tick = now => {
      const k = Math.min(1, (now - begin) / 900)
      setFly({ name, t: from + (to - from) * easeInOut(k) })
      if (k < 1) frame.current = requestAnimationFrame(tick)
      else if (to === 0) setFly(null)
    }
    frame.current = requestAnimationFrame(tick)
  }

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  return {
    fly,
    flyTo: name => go(name, fly && fly.name === name ? fly.t : 0, 1),
    flyBack: () => fly && go(fly.name, fly.t, 0),
  }
}

function Panel({ title, ideas, startPick = 'Earth', flies, startFly }) {
  const [view, setView] = useState(START)
  const [pick, setPick] = useState(startPick)
  const { fly, flyTo, flyBack } = useFly()

  useEffect(() => {
    if (startFly) flyTo(startFly)
  }, [])

  function choose(name) {
    setPick(name)
    if (flies) flyTo(name)
  }

  return (
    <figure className="idea">
      <figcaption>{title}</figcaption>
      <div className="stage">
        <div className="model-wrap">
          <IdeaModel ideas={ideas} view={view} onView={setView} pick={pick} onPick={choose} fly={fly} />
          {flies && fly && <button type="button" className="soft-button text idea-back" onClick={() => { flyBack(); setPick('Earth') }}><Glyph d={RESET} /> Whole system</button>}
        </div>
      </div>
    </figure>
  )
}

function TodayStage() {
  const [view, setView] = useState(START)
  const [unit, setUnit] = useState('days')

  return (
    <figure className="idea">
      <figcaption>Today: buttons in a row under the picture</figcaption>
      <div className="stage">
        <div className="model-wrap">
          <IdeaModel view={view} onView={setView} pick="Earth" />
          <p className="note">Planets drawn much bigger than real. Distances squeezed to fit.</p>
        </div>
        <ViewControls onView={setView} real={false} onReal={() => {}} />
        <TimeControls time={NOW} onTime={() => {}} unit={unit} onUnit={setUnit} playing={false} onPlaying={() => {}} still={false} announce={() => {}} />
      </div>
    </figure>
  )
}

function OverlayStage({ ideas = [], title, flies }) {
  const [view, setView] = useState(START)
  const [pick, setPick] = useState('Earth')
  const [real, setReal] = useState(false)
  const [unit, setUnit] = useState('days')
  const { fly, flyTo, flyBack } = useFly()

  function choose(name) {
    setPick(name)
    if (flies) flyTo(name)
  }

  return (
    <figure className="idea">
      <figcaption>{title}</figcaption>
      <div className="stage">
        <div className="model-wrap overlay">
          <IdeaModel ideas={ideas} view={view} onView={setView} pick={pick} onPick={choose} fly={fly} inset={64} />

          <div className="overlay-corner">
            <button type="button" className="soft-button text" onClick={() => { setView(START); flyBack(); setPick('Earth') }}><Glyph d={RESET} /> Reset view</button>
            <button type="button" role="switch" aria-checked={real} className="solar-switch" onClick={() => setReal(!real)}>
              <span className="track"><span className="thumb" /></span>
              Real distances
            </button>
          </div>

          <div className="overlay-column">
            {TURNS.map(button => (
              <button key={button.name} type="button" className="soft-button icon" aria-label={button.name} title={button.name} onClick={() => setView(button.change)}>
                <Glyph d={button.d} flip={button.flip} />
              </button>
            ))}
          </div>

          <p className="note">Planets drawn much bigger than real. Distances squeezed to fit.</p>
        </div>
        <TimeControls time={NOW} onTime={() => {}} unit={unit} onUnit={setUnit} playing={false} onPlaying={() => {}} still={false} announce={() => {}} />
      </div>
    </figure>
  )
}



// SHEET

const IDEAS = [
  { n: 1, name: 'Orbits in their planet’s color', idea: 'colors', note: 'Each ring takes its planet’s color, quietly, so you can follow a planet around. The picked planet’s ring is brighter. Seen on NASA Eyes, Solar System Scope and Meteor showers.' },
  { n: 3, name: 'Planets lit by the Sun', idea: 'light', note: 'Each flat planet gets a soft night side on the half facing away from the Sun, and it turns as the planet goes around. Seen on The Planets Today and NASA Eyes.' },
  { n: 5, name: 'A one-line hint', idea: 'hint', note: 'A small line says how to use the picture, then fades away after your first drag. Try dragging the right-hand picture. Seen on Meteor showers.' },
  { n: 6, name: 'A faint asteroid belt', idea: 'belt', note: 'A ring of small grey dots between Mars and Jupiter. Seen on Solar System Scope.' },
]

function Sheet() {
  return (
    <main className="sheet">
      <h1>Solar system view: six ideas</h1>
      <p>Each idea next to how the tool looks today, drawn with today’s real planet positions. Drag any picture to turn it. Pick the ones you like by number.</p>

      {IDEAS.map(item => (
        <section key={item.n}>
          <h2>{item.n}. {item.name}</h2>
          <small>{item.note}</small>
          <div className="pair">
            <Panel title="Today" ideas={[]} />
            <Panel title={`With idea ${item.n}`} ideas={[item.idea]} />
          </div>
        </section>
      ))}

      <section>
        <h2>2. View buttons on the picture</h2>
        <small>The turn, tilt and zoom buttons become a slim column on the picture’s right edge, with Reset view and Real distances in its top corner. The row under the picture goes away, so the picture gets about 70px taller and the whole tool still fits one screen. Seen on NASA Eyes and Solar System Scope.</small>
        <div className="stack">
          <TodayStage />
          <OverlayStage title="With idea 2: buttons on the picture" />
        </div>
      </section>

      <section>
        <h2>4. Fly to a picked planet</h2>
        <small>Tap a planet in the right-hand picture (or pick it from the list or card) and the model glides over and zooms in on it. “Whole system” glides back. It starts on Jupiter here. Seen on NASA Eyes.</small>
        <div className="pair">
          <Panel title="Today: Jupiter picked" ideas={[]} startPick="Jupiter" />
          <Panel title="With idea 4: tap a planet" ideas={[]} startPick="Jupiter" flies startFly="Jupiter" />
        </div>
      </section>

      <section>
        <h2>All six together</h2>
        <small>Every idea at once, at the size the tool really is. Tap a planet to fly to it; Reset view brings the whole system back.</small>
        <div className="together">
          <OverlayStage title="Ideas 1 to 6" ideas={['colors', 'light', 'hint', 'belt']} flies />
        </div>
      </section>
    </main>
  )
}



// RENDER

createRoot(document.getElementById('root')).render(<Sheet />)
