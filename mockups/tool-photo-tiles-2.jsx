import { createRoot } from 'react-dom/client'
import { useEffect } from 'react'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/pages/Tools.css'
import DomeScene from '../src/components/tools/DomeScene.jsx'
import PhotoScene from '../src/components/tools/PhotoScene.jsx'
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
  return list.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="var(--frost)" />)
}

function Orion({ x, y, scale, traced = true }) {
  const at = name => [x + ORION[name].x * scale, y + ORION[name].y * scale]
  const lines = ORION_LINES.map(names => `M${names.map(name => at(name).join(' ')).join(' L')}`).join(' ')

  return (
    <g>
      {traced && <path d={lines} fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
      {Object.keys(ORION).map(name => <circle key={name} cx={at(name)[0]} cy={at(name)[1]} r={ORION[name].r * Math.min(scale, 1.2)} fill={ORION[name].color} />)}
    </g>
  )
}

function Label({ x, y, text, color = 'var(--teal)', size = 13, anchor = 'start' }) {
  return (
    <text x={x} y={y} fill={color} stroke="var(--zenith)" strokeWidth="3.5" strokeLinejoin="round" paintOrder="stroke" fontFamily="var(--font-body)" fontSize={size} fontWeight="800" textAnchor={anchor}>
      {text}
    </text>
  )
}

function Hills() {
  return (
    <g>
      <path d="M0 148c46-20 98-24 150-14s104 6 170-14v80H0z" fill="var(--far-hills)" />
      <path d="M0 172c60-14 120-14 180-4s100 6 140-6v38H0z" fill="var(--snow)" />
    </g>
  )
}

function Pine({ x, y, scale }) {
  return <path d={PINE} transform={`translate(${x} ${y}) scale(${scale})`} fill="var(--ink)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
}

function Print({ x, y, width, height, turn, children, caption }) {
  const middle = [x + width / 2, y + height / 2]

  return (
    <g transform={`rotate(${turn} ${middle.join(' ')})`}>
      <rect x={x + 4} y={y + 5} width={width} height={height} rx="6" fill="var(--snow-shade)" />
      <rect x={x} y={y} width={width} height={height} rx="6" fill="var(--moon)" />
      <rect x={x + 8} y={y + 8} width={width - 16} height={height - 40} rx="3" fill="var(--zenith)" />
      {children}
      {caption && <text x={middle[0]} y={y + height - 11} fill="var(--ink)" fontFamily="var(--font-display)" fontSize="15" fontWeight="600" textAnchor="middle">{caption}</text>}
    </g>
  )
}

function Sky({ children }) {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      {children}
    </svg>
  )
}



// OPTION A: JUST THE PRINT

function PrintScene() {
  return (
    <Sky>
      <Stars list={[[40, 40, 1.4], [92, 70, 1.2], [118, 26, 1.6], [286, 34, 1.6], [300, 88, 1.2]]} />
      <path d={TWINKLE} transform="translate(64 92)" fill="var(--star-warm)" />
      <Hills />
      <Pine x={30} y={128} scale={0.48} />
      <Print x={150} y={34} width={106} height={130} turn={6} caption="Orion">
        <Orion x={185} y={58} scale={1.1} />
      </Print>
    </Sky>
  )
}



// OPTION B: BEFORE AND AFTER

function BeforeAfterScene() {
  return (
    <Sky>
      <Stars list={[[30, 34, 1.4], [150, 22, 1.2], [296, 30, 1.6], [304, 96, 1.2]]} />
      <Hills />
      <Print x={42} y={52} width={88} height={108} turn={-6}>
        <Orion x={70} y={72} scale={0.9} traced={false} />
      </Print>
      <path d={TWINKLE} transform="translate(160 96) scale(1.5)" fill="var(--beak)" />
      <Print x={186} y={40} width={98} height={120} turn={5} caption="Orion">
        <Orion x={217} y={62} scale={1} />
      </Print>
    </Sky>
  )
}



// OPTION C: A NAME TAG

function NameTagScene() {
  return (
    <Sky>
      <Stars list={[[30, 40, 1.4], [62, 96, 1.2], [270, 30, 1.6], [296, 84, 1.2]]} />
      <Hills />
      <Pine x={30} y={128} scale={0.48} />
      <rect x="104" y="22" width="124" height="126" rx="16" fill="var(--zenith)" />
      <Stars list={[[120, 120, 1.1], [212, 40, 1.1], [124, 40, 1]]} />
      <Orion x={150} y={50} scale={1.2} />
      <rect x="128" y="134" width="76" height="28" rx="14" fill="var(--beak)" />
      <text x="166" y="153" fill="var(--ink)" fontFamily="var(--font-body)" fontSize="14" fontWeight="900" textAnchor="middle">Orion</text>
    </Sky>
  )
}



// OPTION D: THE PHOTO AND ITS LIST

function Chip({ y, color, text, line = false }) {
  return (
    <g>
      <rect x="172" y={y} width="118" height="28" rx="14" fill="var(--high)" />
      {line ? <path d={`M184 ${y + 18} L190 ${y + 9} L196 ${y + 16}`} fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /> : <circle cx="190" cy={y + 14} r="4" fill={color} />}
      <text x="204" y={y + 19} fill={line ? 'var(--teal)' : 'var(--frost)'} fontFamily="var(--font-body)" fontSize="13" fontWeight="800">{text}</text>
    </g>
  )
}

function ListScene() {
  return (
    <Sky>
      <Stars list={[[24, 30, 1.4], [150, 24, 1.2], [300, 22, 1.4]]} />
      <Hills />
      <Print x={34} y={36} width={104} height={128} turn={-5} caption="Orion">
        <Orion x={68} y={60} scale={1.1} />
      </Print>
      <Chip y={44} text="Orion" line />
      <Chip y={80} color="var(--star-orange)" text="Betelgeuse" />
      <Chip y={116} color="var(--star-blue)" text="Rigel" />
    </Sky>
  )
}



// OPTION E: CAMERA CORNERS

function Corner({ x, y, dx, dy }) {
  return <path d={`M${x} ${y + dy * 18} V${y} H${x + dx * 18}`} fill="none" stroke="var(--frost)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
}

function CornersScene() {
  return (
    <Sky>
      <Stars list={[[30, 34, 1.4], [70, 92, 1.2], [58, 22, 1.2], [270, 28, 1.6], [298, 76, 1.2], [262, 110, 1.4]]} />
      <path d={TWINKLE} transform="translate(286 46)" fill="var(--star-warm)" />
      <Hills />
      <Pine x={28} y={128} scale={0.48} />
      <Corner x={104} y={22} dx={1} dy={1} />
      <Corner x={228} y={22} dx={-1} dy={1} />
      <Corner x={104} y={150} dx={1} dy={-1} />
      <Corner x={228} y={150} dx={-1} dy={-1} />
      <Orion x={150} y={52} scale={1.2} />
      <Label x={139} y={56} text="Orion" anchor="end" />
    </Sky>
  )
}



// OPTION F: A LENS OVER THE PRINT

function LensScene() {
  return (
    <Sky>
      <defs>
        <clipPath id="lens-glass"><circle cx="163" cy="87" r="33" /></clipPath>
      </defs>
      <Stars list={[[30, 36, 1.4], [70, 90, 1.2], [282, 30, 1.6], [300, 86, 1.2]]} />
      <Hills />
      <Pine x={30} y={128} scale={0.48} />
      <rect x="104" y="30" width="148" height="128" rx="6" fill="var(--snow-shade)" transform="translate(4 5)" />
      <rect x="104" y="30" width="148" height="128" rx="6" fill="var(--moon)" />
      <rect x="112" y="38" width="132" height="112" rx="3" fill="var(--zenith)" />
      <Stars list={[[124, 52, 1.2], [232, 54, 1.3], [128, 136, 1.1], [226, 124, 1.2], [214, 88, 1], [120, 98, 1]]} />
      <Orion x={150} y={66} scale={0.8} traced={false} />
      <g clipPath="url(#lens-glass)">
        <Orion x={150} y={66} scale={0.8} />
      </g>
      <circle cx="163" cy="87" r="33" fill="none" stroke="var(--bronze)" strokeWidth="5" />
      <path d="M187 111 L212 136" stroke="var(--bronze)" strokeWidth="9" strokeLinecap="round" />
    </Sky>
  )
}



// SHEET DATA

const TITLE = 'Photo star finder'
const LINE = 'Share a night photo and we’ll name what’s in it.'

const CHOICES = [
  { letter: 'A', name: 'Just the print', line: 'Today’s tile, tidied up: the little print with Orion traced and named, on the hill. The plain Orion in the sky is gone, so nothing repeats.', Scene: PrintScene },
  { letter: 'B', name: 'Before and after', line: 'Two prints on the hill: a plain starry photo, a little yellow sparkle, then the same photo with Orion traced and named.', Scene: BeforeAfterScene },
  { letter: 'C', name: 'A name tag', line: 'One dark photo with Orion traced, and a yellow name tag pinned to its bottom edge.', Scene: NameTagScene },
  { letter: 'D', name: 'The photo and its list', line: 'The print on the left, and the names it found on the right, as little chips like the ones on the result page.', Scene: ListScene },
  { letter: 'E', name: 'Camera corners', line: 'No print at all: four camera corners frame a patch of the real sky, and inside them Orion is traced and named.', Scene: CornersScene },
  { letter: 'F', name: 'A lens over the print', line: 'A plain starry print, with a magnifying glass showing Orion’s lines wherever it looks.', Scene: LensScene },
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
      <h1>Photo star finder tile: round 2</h1>
      <p>Six calmer ideas for the Photo star finder’s picture on the Tools page. Each has one clear subject and plenty of open sky, with the same hills, pine and teal lines as the other tiles.</p>

      <h2>Today’s tile</h2>
      <small>For comparison: the print on the misty hill, as it is now.</small>
      <ul className="neighbours">
        {NEIGHBOURS_BEFORE.map(other => <Tile key={other.title} {...other} />)}
        <Tile title={TITLE} line={LINE} Scene={PhotoScene} />
        {NEIGHBOURS_AFTER.map(other => <Tile key={other.title} {...other} />)}
      </ul>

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
