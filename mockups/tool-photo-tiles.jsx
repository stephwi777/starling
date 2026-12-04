import { createRoot } from 'react-dom/client'
import { useEffect } from 'react'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/pages/Tools.css'
import DomeScene from '../src/components/tools/DomeScene.jsx'
import SolarSystemScene from '../src/components/tools/SolarSystemScene.jsx'



// OPTIONS

const params = new URLSearchParams(location.search)
const RED = params.get('light') === 'red'
const EMBED = params.has('embed')

if (RED) document.documentElement.dataset.light = 'red'
if (EMBED) document.documentElement.classList.add('embed')



// SHAPES

const TWINKLE = 'M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z'
const PINE = 'M30 0 L42 22 L36 22 L48 44 L40 44 L54 70 L34 70 L34 84 L26 84 L26 70 L6 70 L20 44 L12 44 L24 22 L18 22 Z'

const ORION = {
  meissa: { x: 14, y: -12, r: 1.4, color: 'var(--frost)' },
  betelgeuse: { x: 0, y: 0, r: 2.8, color: 'var(--star-orange)' },
  bellatrix: { x: 30, y: 3, r: 2, color: 'var(--frost)' },
  alnitak: { x: 11, y: 30, r: 1.8, color: 'var(--frost)' },
  alnilam: { x: 16, y: 28, r: 1.8, color: 'var(--frost)' },
  mintaka: { x: 21, y: 26, r: 1.8, color: 'var(--frost)' },
  saiph: { x: 6, y: 54, r: 1.8, color: 'var(--frost)' },
  rigel: { x: 34, y: 50, r: 2.8, color: 'var(--star-blue)' },
}

const ORION_LINES = [
  ['betelgeuse', 'meissa', 'bellatrix'],
  ['betelgeuse', 'alnitak', 'alnilam', 'mintaka', 'bellatrix'],
  ['alnitak', 'saiph'],
  ['mintaka', 'rigel'],
]



// PARTS

function Stars({ list }) {
  return list.map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="var(--frost)" />)
}

function Orion({ x, y, scale, traced = true }) {
  const at = name => [x + ORION[name].x * scale, y + ORION[name].y * scale]
  const lines = ORION_LINES.map(names => `M${names.map(name => at(name).join(' ')).join(' L')}`).join(' ')

  return (
    <g>
      {traced && <path d={lines} fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />}
      {Object.keys(ORION).map(name => <circle key={name} cx={at(name)[0]} cy={at(name)[1]} r={ORION[name].r * Math.min(scale, 1.2)} fill={ORION[name].color} />)}
    </g>
  )
}

function Label({ x, y, text, color = 'var(--teal)', size = 12, anchor = 'start' }) {
  return (
    <text x={x} y={y} fill={color} stroke="var(--zenith)" strokeWidth="3.5" strokeLinejoin="round" paintOrder="stroke" fontFamily="var(--font-body)" fontSize={size} fontWeight="800" textAnchor={anchor}>
      {text}
    </text>
  )
}

function Pine({ x, y, scale }) {
  return <path d={PINE} transform={`translate(${x} ${y}) scale(${scale})`} fill="var(--ink)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
}

function Hills() {
  return (
    <g>
      <path d="M0 148c46-20 98-24 150-14s104 6 170-14v80H0z" fill="var(--far-hills)" />
      <path d="M0 172c60-14 120-14 180-4s100 6 140-6v38H0z" fill="var(--snow)" />
    </g>
  )
}



// OPTION A: A FRAME AROUND THE SKY

function FrameScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars list={[[24, 40, 1.4], [58, 98, 1.2], [70, 30, 1.6], [262, 64, 1.2], [282, 30, 1.8], [302, 100, 1.2]]} />
      <path d={TWINKLE} transform="translate(40 66)" fill="var(--star-warm)" />

      <rect x="92" y="22" width="148" height="140" rx="16" fill="var(--zenith)" />
      <Stars list={[[112, 112, 1.2], [226, 38, 1.2], [120, 32, 1]]} />
      <Orion x={156} y={52} scale={1.3} />
      <Label x={148} y={56} text="Orion" anchor="end" />
      <Label x={202} y={136} text="Rigel" color="var(--mist)" size={11} anchor="middle" />

      <Hills />
      <Pine x={30} y={128} scale={0.48} />
      <rect x="92" y="22" width="148" height="140" rx="16" fill="none" stroke="var(--frost)" strokeWidth="3.5" />
    </svg>
  )
}



// OPTION B: A PHONE HELD UP

function PhoneScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars list={[[26, 36, 1.6], [66, 74, 1.2], [80, 24, 1.2], [254, 36, 1.4], [292, 70, 1.8], [270, 104, 1.2]]} />
      <path d={TWINKLE} transform="translate(238 76)" fill="var(--star-warm)" />
      <Hills />
      <Pine x={34} y={128} scale={0.48} />

      <g transform="rotate(-6 160 120)">
        <rect x="104" y="16" width="112" height="210" rx="20" fill="var(--ink)" />
        <rect x="111" y="23" width="98" height="196" rx="14" fill="var(--zenith)" />
        <path d="M111 162c26-12 52-14 98-4v61H111z" fill="var(--far-hills)" />
        <Stars list={[[124, 100, 1.1], [198, 40, 1.1], [126, 34, 1]]} />
        <Orion x={136} y={62} scale={1.2} />
        <Label x={160} y={40} text="Orion" anchor="middle" />
        <Label x={177} y={136} text="Rigel" color="var(--mist)" size={11} anchor="middle" />
      </g>
    </svg>
  )
}



// OPTION C: A PRINT ON THE MISTY HILL

function PrintScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars list={[[118, 30, 1.2], [150, 76, 1.2], [268, 26, 1.6], [300, 62, 1.2]]} />
      <path d={TWINKLE} transform="translate(116 92)" fill="var(--star-warm)" />
      <Orion x={44} y={46} scale={0.9} traced={false} />

      <path d="M0 142c46-20 98-24 150-14s104 6 170-14v86H0z" fill="var(--far-hills)" />
      <path d="M0 140c90-14 210-14 320-2v22H0z" fill="var(--snow)" opacity="0.22" />
      <path d="M0 164c60-14 120-14 180-4s100 6 140-6v46H0z" fill="var(--snow)" />
      <Pine x={24} y={118} scale={0.52} />

      <g transform="rotate(8 196 108)">
        <rect x="146" y="40" width="108" height="126" rx="6" fill="var(--snow-shade)" transform="translate(4 5)" />
        <rect x="146" y="40" width="108" height="126" rx="6" fill="var(--moon)" />
        <rect x="154" y="48" width="92" height="88" rx="3" fill="var(--zenith)" />
        <Stars list={[[166, 124, 1], [236, 58, 1.1]]} />
        <Orion x={181} y={64} scale={1.1} />
        <text x="200" y="157" fill="var(--ink)" fontFamily="var(--font-display)" fontSize="15" fontWeight="600" textAnchor="middle">Orion</text>
      </g>
    </svg>
  )
}



// SHEET DATA

const TITLE = 'Photo star finder'
const LINE = 'Share a night photo and we’ll name what’s in it.'

const CHOICES = [
  { letter: 'A', name: 'A frame around the sky', line: 'A rounded photo frame over the night hills: inside it Orion is traced and named, outside it the stars stay plain.', Scene: FrameScene },
  { letter: 'B', name: 'A phone held up', line: 'A phone tilted up against the sky, its screen showing a starry shot with Orion’s lines and names drawn on. It may feel close to the Phone sky view.', Scene: PhoneScene },
  { letter: 'C', name: 'A print on the misty hill', line: 'A little instant print leaning on the snowy hill with Orion traced and written on it, while the real Orion shines plain in the sky.', Scene: PrintScene },
]

const NEIGHBOURS_BEFORE = [
  { title: 'Star dome', line: 'Find your way around tonight’s sky.', Scene: DomeScene },
  { title: 'Phone sky view', line: 'Hold up your phone and see what you’re looking at.' },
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

  return <iframe className="red-frame" title="The three options in red light" src="?light=red&embed=1" />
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
      <h1>Photo star finder tile: picture options</h1>
      <p>Three ideas for the Photo star finder’s picture on the Tools page. Each one uses the same hills, stars and teal lines as the other tiles, with Orion traced and named the way the tool draws on a photo, shown on the real tile at desktop and phone sizes.</p>

      <h2>Normal colors</h2>
      <small>Desktop tiles are about 280px wide in the four-across grid. Phone tiles fill a 390px screen and crop the picture to a wider strip.</small>
      <Options />

      <h2>Red light</h2>
      <small>The same tiles with red light switched on.</small>
      <RedFrame />

      <h2>In its group</h2>
      <small>Each option in the “Find your way around the sky” row, between Phone sky view and Solar system view.</small>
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
