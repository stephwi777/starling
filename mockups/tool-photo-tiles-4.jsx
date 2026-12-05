import { createRoot } from 'react-dom/client'
import { useEffect } from 'react'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/pages/Tools.css'
import DomeScene from '../src/components/tools/DomeScene.jsx'
import PhoneScene from '../src/components/tools/PhoneScene.jsx'
import SolarSystemScene from '../src/components/tools/SolarSystemScene.jsx'



// OPTIONS

const params = new URLSearchParams(location.search)
const RED = params.get('light') === 'red'
const EMBED = params.has('embed')

if (RED) document.documentElement.dataset.light = 'red'
if (EMBED) document.documentElement.classList.add('embed')



// SHAPES

const KITE = {
  stars: [[0, -33, 2.2], [-16, -15, 2], [16, -15, 2.8], [0, 1, 2.2], [-5, 13, 1.5], [4, 23, 1.5], [-2, 33, 1.7]],
  lines: [[0, 1, 3, 2, 0], [3, 4, 5, 6]],
  warm: 2,
}

const HEART = {
  stars: [[0, -14, 1.8], [-13, -26, 2.2], [-25, -11, 2], [0, 24, 2.8], [25, -11, 2], [13, -26, 2.2]],
  lines: [[0, 1, 2, 3, 4, 5, 0]],
  warm: 3,
}

const HOUSE = {
  stars: [[0, -30, 2.8], [-21, -10, 2], [21, -10, 2.2], [-19, 24, 2], [19, 24, 2], [-4, 24, 1.4], [-4, 9, 1.4]],
  lines: [[1, 0, 2, 4, 3, 1], [5, 6]],
  warm: 0,
}

const ROCKET = {
  stars: [[0, -32, 2.4], [-10, -14, 1.8], [10, -14, 1.8], [-10, 14, 1.8], [10, 14, 1.8], [-20, 26, 2], [20, 26, 2], [0, 31, 2.6]],
  lines: [[1, 0, 2, 4, 3, 1], [3, 5], [4, 6]],
  warm: 7,
}



// PARTS

function Constellation({ shape, x, y }) {
  const at = ([sx, sy]) => [x + sx, y + sy]
  const lines = shape.lines.map(line => `M${line.map(i => at(shape.stars[i]).join(' ')).join(' L')}`).join(' ')

  return (
    <g>
      <path d={lines} fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {shape.stars.map((star, i) => <circle key={i} cx={at(star)[0]} cy={at(star)[1]} r={star[2]} fill={i === shape.warm ? 'var(--star-warm)' : 'var(--frost)'} />)}
    </g>
  )
}

function Print({ shape }) {
  return (
    <g>
      <rect x="40" y="39" width="108" height="132" rx="6" fill="var(--snow-shade)" />
      <rect x="36" y="34" width="108" height="132" rx="6" fill="var(--moon)" />
      <rect x="44" y="42" width="92" height="92" rx="3" fill="var(--zenith)" />
      <circle cx="56" cy="122" r="0.9" fill="var(--frost)" opacity="0.5" />
      <circle cx="126" cy="54" r="1" fill="var(--frost)" opacity="0.6" />
      <Constellation shape={shape} x={90} y={88} />
      <path d="M74 150H106" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" opacity="0.22" />
    </g>
  )
}

function Arrow() {
  return <path d="M158 100H180 M174 94L181 100L174 106" fill="none" stroke="var(--mist)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
}

function Info() {
  return (
    <g>
      <rect x="190" y="56" width="102" height="88" rx="18" fill="var(--high)" />
      <path d="M204 79L208 73L212 77" fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M220 76H270" stroke="var(--mist)" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
      <circle cx="208" cy="100" r="3.4" fill="var(--star-orange)" />
      <path d="M220 100H258" stroke="var(--mist)" strokeWidth="4" strokeLinecap="round" opacity="0.4" />
      <circle cx="208" cy="124" r="3.4" fill="var(--star-blue)" />
      <path d="M220 124H264" stroke="var(--mist)" strokeWidth="4" strokeLinecap="round" opacity="0.4" />
    </g>
  )
}

function Scene({ shape }) {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Print shape={shape} />
      <Arrow />
      <Info />
    </svg>
  )
}



// SHEET DATA

const TITLE = 'Photo star finder'
const LINE = 'Share a night photo and we’ll name what’s in it.'

const CHOICES = [
  { letter: 'E1', name: 'A little kite', line: 'A diamond of four stars with a wiggly tail hanging below, like a kite flying up.', Scene: () => <Scene shape={KITE} /> },
  { letter: 'E2', name: 'A heart', line: 'Six stars traced into a heart, with the warm star at its point.', Scene: () => <Scene shape={HEART} /> },
  { letter: 'E3', name: 'A little house', line: 'A roof, walls and a door made of stars, with the warm star on the roof’s peak.', Scene: () => <Scene shape={HOUSE} /> },
  { letter: 'E4', name: 'A rocket', line: 'A small rocket pointing straight up, two fins, and a warm star for its flame.', Scene: () => <Scene shape={ROCKET} /> },
]

const NEIGHBOURS_BEFORE = [
  { title: 'Star dome', line: 'Find your way around tonight’s sky.', Scene: DomeScene },
  { title: 'Phone sky view', line: 'Hold up your phone and see what you’re looking at.', Scene: PhoneScene },
]

const NEIGHBOURS_AFTER = [
  { title: 'Solar system view', line: 'See where the planets are around the Sun.', Scene: SolarSystemScene },
]



// TILE

function Tile({ title, line, Scene }) {
  return (
    <li className="tool">
      <div className="tool-text">
        <h3>{Scene ? <a href="#">{title}</a> : title}</h3>
        <p>{line}</p>
      </div>

      <div className="tool-art">
        {Scene ? <Scene /> : <span>Coming soon</span>}
      </div>
    </li>
  )
}



// OPTIONS LIST

function Options() {
  return (
    <div className="options">
      {CHOICES.map(choice => (
        <section key={choice.letter} className="option">
          <div>
            <h3><b>{choice.letter}</b>{choice.name}</h3>
            <p>{choice.line}</p>
          </div>

          <div>
            <span className="label">Desktop tile</span>
            <ul><Tile title={TITLE} line={LINE} Scene={choice.Scene} /></ul>
          </div>

          <div>
            <span className="label">Phone tile</span>
            <ul className="phone"><Tile title={TITLE} line={LINE} Scene={choice.Scene} /></ul>
          </div>
        </section>
      ))}
    </div>
  )
}



// RED FRAME

function RedFrame() {
  useEffect(() => {
    function fit(event) {
      if (event.data?.photoSheetHeight) document.querySelector('.red-frame').style.height = `${event.data.photoSheetHeight}px`
    }

    window.addEventListener('message', fit)

    return () => window.removeEventListener('message', fit)
  }, [])

  return <iframe className="red-frame" title="The options in red light" src="?light=red&embed=1" />
}

function ReportHeight() {
  useEffect(() => {
    const watcher = new ResizeObserver(() => parent.postMessage({ photoSheetHeight: document.body.scrollHeight }, '*'))

    watcher.observe(document.body)

    return () => watcher.disconnect()
  }, [])

  return null
}



// PAGE

function Sheet() {
  if (EMBED) {
    return (
      <main className="sheet">
        <ReportHeight />
        <Options />
      </main>
    )
  }

  return (
    <main className="sheet">
      <h1>Photo star finder tile: round 4</h1>
      <p>The instant print on a plain background, a little arrow, and the quiet list card from D2. Only the made-up constellation changes between options, each one standing upright.</p>

      <h2>Normal colors</h2>
      <small>Desktop tiles are about 280px wide in the four-across grid. Phone tiles fill a 390px screen and crop the picture to a wider strip.</small>
      <Options />

      <h2>Red light</h2>
      <small>The same tiles with red light switched on.</small>
      <RedFrame />

      <h2>In its group</h2>
      <small>Each option in the “Find your way around the sky” row. The Phone sky view shows its picture here so the four can be compared.</small>
      {CHOICES.map(choice => (
        <ul key={choice.letter} className="neighbours">
          {NEIGHBOURS_BEFORE.map(other => <Tile key={other.title} {...other} />)}
          <Tile title={`${choice.letter}. ${TITLE}`} line={LINE} Scene={choice.Scene} />
          {NEIGHBOURS_AFTER.map(other => <Tile key={other.title} {...other} />)}
        </ul>
      ))}
    </main>
  )
}

createRoot(document.getElementById('root')).render(<Sheet />)
