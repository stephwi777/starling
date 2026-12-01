import { createRoot } from 'react-dom/client'
import { useEffect } from 'react'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/pages/Tools.css'
import PrintablesScene from '../src/components/printables/PrintablesScene.jsx'
import MoonMapScene from '../src/components/tools/MoonMapScene.jsx'
import AuroraScene from '../src/components/tools/AuroraScene.jsx'



// OPTIONS

const params = new URLSearchParams(location.search)
const RED = params.get('light') === 'red'
const EMBED = params.has('embed')

if (RED) document.documentElement.dataset.light = 'red'
if (EMBED) document.documentElement.classList.add('embed')



// SHAPES

const TWINKLE = 'M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z'
const PINE = 'M30 0 L42 22 L36 22 L48 44 L40 44 L54 70 L34 70 L34 84 L26 84 L26 70 L6 70 L20 44 L12 44 L24 22 L18 22 Z'
const SMALL_PINE = 'M0 -11 L8 4 L-8 4 Z M0 -4 L9 10 L-9 10 Z'

function wavyCircle(r, bump, waves) {
  const points = Array.from({ length: 96 }, (_, i) => {
    const a = (i / 96) * Math.PI * 2
    const radius = r + bump * Math.sin(waves * a + 0.6)

    return `${(radius * Math.cos(a)).toFixed(1)} ${(radius * Math.sin(a)).toFixed(1)}`
  })

  return `M${points.join(' L')} Z`
}

function Stars({ list }) {
  return list.map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="var(--frost)" />)
}

function Figure({ points }) {
  const line = `M${points.map(([x, y]) => `${x} ${y}`).join(' L')}`

  return (
    <g>
      <path d={line} fill="none" stroke="var(--teal)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {points.map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="var(--frost)" />)}
    </g>
  )
}

function SmallPine({ x, y, scale = 1, angle = 0, fill = 'var(--ink)' }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
      <path d={SMALL_PINE} fill={fill} stroke={fill} strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="-1.5" y="10" width="3" height="3.5" fill={fill} />
    </g>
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



// OPTION A: DOME OVER THE HILLS

function DomeHillsScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars list={[[24, 34, 1.6], [50, 72, 1.2], [294, 30, 1.8], [302, 84, 1.2]]} />

      <path d="M48 156 A112 112 0 0 1 272 156 Z" fill="var(--zenith)" stroke="var(--wing)" strokeWidth="4" />
      <Stars list={[[96, 122, 1.2], [104, 74, 1.4], [212, 70, 1.2], [230, 118, 1.6]]} />
      <path d={TWINKLE} transform="translate(208 98)" fill="var(--star-warm)" />
      <Figure points={[[118, 88, 2.2], [134, 106, 2], [150, 92, 2.6], [166, 108, 2], [184, 84, 2.2]]} />

      <Hills />
      <text x="160" y="146" fill="var(--beak)" fontFamily="var(--font-body)" fontSize="14" fontWeight="900" textAnchor="middle">N</text>
      <path d={PINE} transform="translate(238 132) scale(0.44)" fill="var(--ink)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
      <SmallPine x={274} y={158} scale={0.9} />
    </svg>
  )
}



// OPTION B: WHOLE-SKY CIRCLE

const RING_PINES = [[150, 0.8], [168, 0.65], [24, 0.75]]

function SkyCircleScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars list={[[30, 40, 1.6], [62, 150, 1.2], [70, 30, 1.2], [280, 36, 1.8], [292, 140, 1.4]]} />
      <path d={TWINKLE} transform="translate(256 78)" fill="var(--star-warm)" />

      <g transform="translate(160 100)">
        <circle r="78" fill="var(--snow)" />
        <circle r="72" fill="var(--far-hills)" />
        <path d={wavyCircle(62, 2.5, 5)} fill="var(--zenith)" />

        {RING_PINES.map(([angle, scale]) => {
          const a = (angle * Math.PI) / 180

          return <SmallPine key={angle} x={(60 * Math.cos(a)).toFixed(1)} y={(60 * Math.sin(a)).toFixed(1)} scale={scale} angle={angle - 270} fill="var(--far-hills)" />
        })}

        <text y="-61" fill="var(--beak)" fontFamily="var(--font-body)" fontSize="12" fontWeight="900" textAnchor="middle">N</text>
        <Stars list={[[-34, -24, 1.4], [30, -34, 1.2], [36, 22, 1.6], [-26, 30, 1.2]]} />
        <Figure points={[[-32, -2, 2.2], [-16, 14, 2], [0, 0, 2.6], [16, 16, 2], [34, -6, 2.2]]} />
      </g>
    </svg>
  )
}



// OPTION C: LOOKING UP WITH A RING

function RingScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars list={[[30, 92, 1.2], [96, 30, 1.6], [212, 40, 1.2], [290, 30, 1.8], [262, 84, 1.4]]} />
      <path d={TWINKLE} transform="translate(196 92)" fill="var(--star-warm)" />
      <Figure points={[[34, 46, 2], [52, 34, 2.4], [72, 50, 2]]} />

      <circle cx="128" cy="80" r="17" fill="none" stroke="var(--beak)" strokeWidth="3" />
      <circle cx="128" cy="80" r="7" fill="var(--jupiter)" />

      <Hills />
      <path d={PINE} transform="translate(34 128) scale(0.48)" fill="var(--ink)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />

      <rect x="186" y="118" width="116" height="100" rx="18" fill="var(--high)" />
      <circle cx="208" cy="140" r="6" fill="var(--jupiter)" />
      <path d="M222 140H274" stroke="var(--frost)" strokeWidth="6" strokeLinecap="round" />
      <path d="M204 158H262M204 170H240" stroke="var(--mist)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}



// SHEET DATA

const TITLE = 'Star dome'
const LINE = 'Find your way around tonight’s sky.'

const CHOICES = [
  { letter: 'A', name: 'Dome over the hills', line: 'The sky as a big round dome sitting on the snowy hills, with Cassiopeia, a pine and a little N on the horizon.', Scene: DomeHillsScene },
  { letter: 'B', name: 'Whole-sky circle', line: 'The whole sky at once, the way the dome looks zoomed all the way out: hills and pines around the edge, stars inside.', Scene: SkyCircleScene },
  { letter: 'C', name: 'Looking up with a ring', line: 'A night sky over the hills with Jupiter circled in yellow and a small card peeking up, like after a tap.', Scene: RingScene },
]

const NEIGHBOURS = [
  { title: 'Aurora', line: 'Could you catch an aurora tonight?', Scene: AuroraScene },
  { title: 'Printable charts', line: 'Star wheels and finder charts to print and take outside.', Scene: PrintablesScene },
  { title: 'Moon map', line: 'Seas and craters you can spot with binoculars.', Scene: MoonMapScene },
]



// TILE

function Tile({ title, line, Scene }) {
  return (
    <li className="tool">
      <div className="tool-text">
        <h3><a href="#">{title}</a></h3>
        <p>{line}</p>
      </div>

      <div className="tool-art">
        <Scene />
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
      if (event.data?.domeSheetHeight) document.querySelector('.red-frame').style.height = `${event.data.domeSheetHeight}px`
    }

    window.addEventListener('message', fit)

    return () => window.removeEventListener('message', fit)
  }, [])

  return <iframe className="red-frame" title="The three options in red light" src="?light=red&embed=1" />
}

function ReportHeight() {
  useEffect(() => {
    const watcher = new ResizeObserver(() => parent.postMessage({ domeSheetHeight: document.body.scrollHeight }, '*'))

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
      <h1>Star dome tile: picture options</h1>
      <p>Three ideas for the Star dome’s picture on the Tools page. Each one uses the same hills, stars and teal lines as the other tiles, shown on the real tile at desktop and phone sizes.</p>

      <h2>Normal colors</h2>
      <small>Desktop tiles are about 280px wide in the four-across grid. Phone tiles fill a 390px screen and crop the picture to a wider strip.</small>
      <Options />

      <h2>Red light</h2>
      <small>The same tiles with red light switched on.</small>
      <RedFrame />

      <h2>Next to the other ready tiles</h2>
      <small>Each option in a desktop row beside Aurora, Printable charts and Moon map.</small>
      {CHOICES.map(choice => (
        <ul key={choice.letter} className="neighbours">
          <Tile title={`${choice.letter}. ${TITLE}`} line={LINE} Scene={choice.Scene} />
          {NEIGHBOURS.map(other => <Tile key={other.title} {...other} />)}
        </ul>
      ))}
    </main>
  )
}

createRoot(document.getElementById('root')).render(<Sheet />)
