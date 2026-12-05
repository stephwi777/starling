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
  stars: [[0, 16, 2], [15, 2, 2.2], [33, 0, 2.8], [42, 18, 2], [26, 30, 2.2], [52, 42, 1.8], [68, 38, 2]],
  lines: [[0, 1, 2, 3, 4, 0], [3, 5, 6]],
  warm: 2,
}

const SKY = [
  [22, 30, 1.3, 1],
  [64, 18, 0.9, 0.55],
  [118, 22, 1.2, 0.8],
  [16, 104, 1, 0.6],
  [24, 168, 0.8, 0.45],
  [170, 26, 1.4, 0.9],
  [214, 18, 0.9, 0.5],
  [262, 30, 1.6, 1],
  [304, 20, 1, 0.6],
  [306, 96, 1.2, 0.8],
  [298, 170, 0.9, 0.5],
  [176, 178, 1, 0.55],
]

const ROWS = [
  ['var(--teal)', 62],
  ['var(--star-orange)', 48],
  ['var(--star-blue)', 38],
  ['var(--lilac)', 54],
]



// PARTS

function Stars({ list }) {
  return list.map(([x, y, r, opacity]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={r} fill="var(--frost)" opacity={opacity} />)
}

function Constellation({ x, y, scale = 1 }) {
  const at = ([sx, sy]) => [x + sx * scale, y + sy * scale]
  const lines = KITE.lines.map(line => `M${line.map(i => at(KITE.stars[i]).join(' ')).join(' L')}`).join(' ')

  return (
    <g>
      <path d={lines} fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {KITE.stars.map((star, i) => <circle key={i} cx={at(star)[0]} cy={at(star)[1]} r={star[2]} fill={i === KITE.warm ? 'var(--star-warm)' : 'var(--frost)'} />)}
    </g>
  )
}

function Photo({ x, y, width, height, turn = 0, edge = false, land = false, id }) {
  const middle = `${x + width / 2} ${y + height / 2}`
  const inset = edge ? 3 : 0
  const inner = { x: x + inset, y: y + inset, width: width - inset * 2, height: height - inset * 2 }

  return (
    <g transform={`rotate(${turn} ${middle})`}>
      <rect x={x + 3} y={y + 4} width={width} height={height} rx="10" fill="var(--zenith)" opacity="0.45" />
      {edge && <rect x={x} y={y} width={width} height={height} rx="10" fill="var(--frost)" />}
      <rect {...inner} rx={edge ? 7 : 10} fill="var(--zenith)" />
      <Stars list={[[inner.x + 12, inner.y + 14, 1, 0.5], [inner.x + inner.width - 12, inner.y + 18, 1.1, 0.6], [inner.x + inner.width - 18, inner.y + inner.height * 0.62, 0.9, 0.45], [inner.x + 14, inner.y + inner.height * 0.7, 0.9, 0.4]]} />
      {land && (
        <>
          <clipPath id={id}><rect {...inner} rx={edge ? 7 : 10} /></clipPath>
          <path d={`M${inner.x} ${inner.y + inner.height - 16} q${inner.width * 0.35} -12 ${inner.width * 0.6} -4 t${inner.width * 0.4} -6 V${inner.y + inner.height} H${inner.x} Z`} fill="var(--far-hills)" clipPath={`url(#${id})`} />
        </>
      )}
      <Constellation x={inner.x + inner.width / 2 - 34} y={inner.y + (land ? 18 : 24)} />
    </g>
  )
}

function Rows({ x, y, gap = 22, first = 'dot' }) {
  return ROWS.map(([color, length], i) => {
    const top = y + i * gap

    return (
      <g key={color}>
        {i === 0 && first === 'shape'
          ? <path d={`M${x - 4} ${top + 3} L${x} ${top - 3} L${x + 4} ${top + 1}`} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          : <circle cx={x} cy={top} r="3.4" fill={color} />}
        <path d={`M${x + 12} ${top}H${x + 12 + length}`} stroke="var(--mist)" strokeWidth="4" strokeLinecap="round" opacity={i === 0 ? 0.6 : 0.4} />
      </g>
    )
  })
}

function Sky({ children }) {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars list={SKY} />
      {children}
    </svg>
  )
}



// D1: FLOATING LIST

function FloatingScene() {
  return (
    <Sky>
      <Photo x={48} y={40} width={112} height={116} />
      <Rows x={192} y={65} />
    </Sky>
  )
}



// D2: LIST IN A CARD

function CardScene() {
  return (
    <Sky>
      <Photo x={40} y={42} width={110} height={114} turn={-4} />
      <rect x="172" y="52" width="114" height="102" rx="18" fill="var(--high)" />
      <Rows x={190} y={70} />
    </Sky>
  )
}



// D3: A THIN WHITE EDGE

function EdgeScene() {
  return (
    <Sky>
      <Photo x={46} y={40} width={112} height={116} turn={-5} edge />
      <Rows x={192} y={65} />
    </Sky>
  )
}



// D4: A HORIZON INSIDE THE PHOTO

function LandScene() {
  return (
    <Sky>
      <Photo x={48} y={40} width={112} height={116} land id="d4-photo" />
      <Rows x={192} y={65} first="shape" />
    </Sky>
  )
}



// D5: A CARD OVER THE CORNER

function CornerScene() {
  return (
    <Sky>
      <Photo x={34} y={30} width={168} height={120} land id="d5-photo" />
      <rect x="176" y="98" width="118" height="100" rx="18" fill="var(--high)" />
      <Rows x={194} y={118} gap={20} first="shape" />
    </Sky>
  )
}



// SHEET DATA

const TITLE = 'Photo star finder'
const LINE = 'Share a night photo and we’ll name what’s in it.'

const CHOICES = [
  { letter: 'D1', name: 'Floating list', line: 'A plain dark photo with a made-up constellation traced in teal. Beside it, four soft rows: a colored dot and a faint line where a name would be.', Scene: FloatingScene },
  { letter: 'D2', name: 'List in a card', line: 'The same, with the photo tipped a little and the rows sitting in a rounded card, like the Star dome tile’s card.', Scene: CardScene },
  { letter: 'D3', name: 'A thin white edge', line: 'The photo gets a thin white border, like a real printed photo, without the thick instant-print frame.', Scene: EdgeScene },
  { letter: 'D4', name: 'A horizon inside the photo', line: 'A low hill inside the photo makes it read as a night photo. The first row’s dot becomes a tiny teal line, for the constellation.', Scene: LandScene },
  { letter: 'D5', name: 'A card over the corner', line: 'A wider photo, with the rows in a card tucked over its corner, the closest to the Star dome tile.', Scene: CornerScene },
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
      <h1>Photo star finder tile: round 3</h1>
      <p>Five takes on “the photo and its list”: no hills, a photo that looks like a photo, a made-up constellation, and a quiet list on the right with a dot and a faint line where each name would be.</p>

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
