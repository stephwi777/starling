import { createRoot } from 'react-dom/client'
import { useEffect, useId } from 'react'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/pages/Tools.css'
import AlmanacScene from '../src/components/tools/AlmanacScene.jsx'
import PrintablesScene from '../src/components/printables/PrintablesScene.jsx'
import { placeShape } from '../src/components/map/placeIcons.js'
import { GRID, NA_CITIES, NA_DARK, NORTH_AMERICA, WORLD, WORLD_CITIES, WORLD_DARK, ZOOMED } from './tool-map-tile-shapes.js'



// OPTIONS

const params = new URLSearchParams(location.search)
const RED = params.get('light') === 'red'
const EMBED = params.has('embed')

if (RED) document.documentElement.dataset.light = 'red'
if (EMBED) document.documentElement.classList.add('embed')



// PICKS

const pick = (set, names) => Object.fromEntries(names.map(name => [name, set[name]]))

const DARK_FEW = pick(WORLD_DARK, ['Big Bend', 'Jasper', 'Elqui', 'NamibRand', 'Aoraki', 'Kerry', 'Warrumbungle', 'Gobi'])
const CITIES_FEW = pick(WORLD_CITIES, ['New York', 'Los Angeles', 'London', 'Tokyo', 'Delhi', 'São Paulo', 'Lagos', 'Shanghai', 'Cairo'])
const ATLANTIC = [
  ['Big Bend', 'Jasper', 'Cherry Springs', 'Atacama', 'Kerry', 'NamibRand', 'Westhavelland'],
  ['New York', 'Los Angeles', 'Chicago', 'Mexico', 'São Paulo', 'London', 'Lagos', 'Cairo'],
]



// PARTS

function Back({ children }) {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      {children}
    </svg>
  )
}

function Glow({ points, r = 2.6 }) {
  return Object.values(points).map(([x, y]) => (
    <g key={`${x} ${y}`}>
      <circle cx={x} cy={y} r={r * 2.4} fill="var(--bronze)" opacity="0.3" />
      <circle cx={x} cy={y} r={r} fill="var(--moon)" />
    </g>
  ))
}

function Dark({ points, r = 3 }) {
  return Object.values(points).map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={r} fill="var(--teal)" stroke="var(--zenith)" strokeWidth="1.4" />)
}

function Marker({ kind, x, y, size = 26 }) {
  const { outer, cut, transform } = placeShape(kind)
  const fill = { forest: 'var(--lilac)', observatory: 'var(--bronze)' }[kind] ?? 'var(--teal)'

  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})`}>
      <path d={outer} fill={fill} stroke="var(--zenith)" strokeWidth="1.6" />
      <path d={cut} fill="var(--zenith)" transform={transform ?? undefined} />
    </g>
  )
}



// SCENES

function NightEarth() {
  return (
    <Back>
      <path d={WORLD} fill="var(--wing)" />
      <Glow points={CITIES_FEW} r={3} />
      <Dark points={DARK_FEW} r={4.4} />
    </Back>
  )
}

function Zoomed({ letter, dark, glow, names = [Object.keys(DARK_FEW), Object.keys(CITIES_FEW)] }) {
  const zoom = ZOOMED.find(each => each.letter === letter)
  const keep = (set, list) => Object.fromEntries(Object.entries(set).filter(([name]) => list.includes(name)))

  return (
    <Back>
      <path d={zoom.land} fill="var(--wing)" />
      <Glow points={keep(zoom.cities, names[1])} r={glow} />
      <Dark points={keep(zoom.dark, names[0])} r={dark} />
    </Back>
  )
}

function DotWorld() {
  const lit = new Map([...Object.values(DARK_FEW).map(p => [near(p), 'dark']), ...Object.values(CITIES_FEW).map(p => [near(p), 'city'])])

  return (
    <Back>
      {GRID.map(([x, y]) => {
        const kind = lit.get(`${x} ${y}`)

        if (kind === 'dark') return <circle key={`${x} ${y}`} cx={x} cy={y} r="3.6" fill="var(--teal)" />
        if (kind === 'city') return <circle key={`${x} ${y}`} cx={x} cy={y} r="3.2" fill="var(--bronze)" />

        return <circle key={`${x} ${y}`} cx={x} cy={y} r="2.3" fill="var(--wing)" />
      })}
    </Back>
  )
}

function near([x, y]) {
  const best = GRID.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a))

  return `${best[0]} ${best[1]}`
}

function WorldMarkers() {
  const d = WORLD_DARK

  return (
    <Back>
      <path d={WORLD} fill="var(--wing)" />
      <Marker kind="forest" x={d.Jasper[0]} y={d.Jasper[1]} />
      <Marker kind="park" x={d['Big Bend'][0]} y={d['Big Bend'][1]} />
      <Marker kind="observatory" x={d.Elqui[0]} y={d.Elqui[1]} />
      <Marker kind="park" x={d.NamibRand[0]} y={d.NamibRand[1]} />
      <Marker kind="park" x={d.Westhavelland[0]} y={d.Westhavelland[1] - 4} />
      <Marker kind="park" x={d.Aoraki[0]} y={d.Aoraki[1]} />
      <Marker kind="forest" x={d.Gobi[0]} y={d.Gobi[1]} />
    </Back>
  )
}

function FoldedMap() {
  const id = useId()
  const panels = [
    'M52 50 L124 40 L124 162 L52 172 Z',
    'M124 40 L196 50 L196 172 L124 162 Z',
    'M196 50 L268 40 L268 162 L196 172 Z',
  ]

  return (
    <Back>
      <defs>
        <clipPath id={`${id}-paper`}><path d="M52 50 L124 40 L196 50 L268 40 L268 162 L196 172 L124 162 L52 172 Z" /></clipPath>
      </defs>
      <path d="M56 56 L124 46 L196 56 L272 46 L272 168 L196 178 L124 168 L56 178 Z" fill="var(--high)" />
      {panels.map((panel, i) => <path key={panel} d={panel} fill={i === 1 ? 'var(--snow)' : 'var(--mist)'} />)}
      <g clipPath={`url(#${id}-paper)`}>
        <path d={WORLD} transform="translate(-58 -2) scale(1.4)" fill="var(--lilac)" opacity="0.8" />
      </g>
      <Marker kind="park" x={176} y={88} size={34} />
    </Back>
  )
}

function NorthAmerica() {
  return (
    <Back>
      <path d={NORTH_AMERICA} fill="var(--wing)" />
      <Glow points={NA_CITIES} r={3.4} />
      <Dark points={NA_DARK} r={5} />
    </Back>
  )
}



// SHEET DATA

const TITLE = 'Sky map'
const LINE = 'Dark places, light pollution, clouds and the aurora on one map.'

const CHOICES = [
  { letter: 'N1', name: 'Night Earth, a little closer', line: 'M1 zoomed in until the continents fill the tile. Alaska and New Zealand run off the edges.', Scene: () => <Zoomed letter="N1" dark={4.6} glow={3.2} /> },
  { letter: 'N2', name: 'Night Earth, Americas to Africa', line: 'Closer still, from the Americas across to Europe and Africa. Asia and Australia are off the edge.', Scene: () => <Zoomed letter="N2" dark={5} glow={3.4} names={ATLANTIC} /> },
  { letter: 'N3', name: 'Night Earth, as close as M5', line: 'About M5’s zoom, but centered on the Atlantic so it shows two sides of the world instead of one.', Scene: () => <Zoomed letter="N3" dark={5.4} glow={3.6} names={ATLANTIC} /> },
  { letter: 'M1', name: 'Night Earth (before)', line: 'The whole world, for comparison.', Scene: NightEarth },
  { letter: 'M5', name: 'Close up on North America (before)', line: 'For comparison.', Scene: NorthAmerica },
]

const NEIGHBOURS_AFTER = [
  { title: 'Almanac', line: 'Rise, set and twilight times for any date.', Scene: AlmanacScene },
  { title: 'Printable charts', line: 'Star wheels and finder charts to print and take outside.', Scene: PrintablesScene },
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
      if (event.data?.mapSheetHeight) document.querySelector('.red-frame').style.height = `${event.data.mapSheetHeight}px`
    }

    window.addEventListener('message', fit)

    return () => window.removeEventListener('message', fit)
  }, [])

  return <iframe className="red-frame" title="The options in red light" src="?light=red&embed=1" />
}

function ReportHeight() {
  useEffect(() => {
    const watcher = new ResizeObserver(() => parent.postMessage({ mapSheetHeight: document.body.scrollHeight }, '*'))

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
      <h1>Sky map tile: round 2</h1>
      <p>M1’s night Earth, zoomed in so the continents fill the tile. The dots sit on real places: teal for dark sky places, warm for big cities. M1 and M5 are at the end for comparison.</p>

      <h2>Normal colors</h2>
      <small>Desktop tiles are about 280px wide in the four-across grid. Phone tiles fill a 390px screen and crop the picture to a wider strip.</small>
      <Options />

      <h2>Red light</h2>
      <small>The same tiles with red light switched on.</small>
      <RedFrame />

      <h2>In its group</h2>
      <small>Each option in the “Plan your night out” row.</small>
      {CHOICES.map(choice => (
        <ul key={choice.letter} className="neighbours">
          <Tile title={`${choice.letter}. ${TITLE}`} line={LINE} Scene={choice.Scene} />
          {NEIGHBOURS_AFTER.map(other => <Tile key={other.title} {...other} />)}
        </ul>
      ))}
    </main>
  )
}

createRoot(document.getElementById('root')).render(<Sheet />)
