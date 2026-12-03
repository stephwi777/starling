import { createRoot } from 'react-dom/client'
import { useEffect } from 'react'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/pages/Tools.css'
import { MoonIcon, PlanetIcon } from '../src/components/sky-icons/planets.jsx'
import AlmanacScene from '../src/components/tools/AlmanacScene.jsx'
import PrintablesScene from '../src/components/printables/PrintablesScene.jsx'
import SkyColorsScene from '../src/components/tools/SkyColorsScene.jsx'
import SunScene from '../src/components/tools/SunScene.jsx'



// OPTIONS

const params = new URLSearchParams(location.search)
const RED = params.get('light') === 'red'
const EMBED = params.has('embed')

if (RED) document.documentElement.dataset.light = 'red'
if (EMBED) document.documentElement.classList.add('embed')

const TITLE = 'Almanac'
const LINE = 'Rise, set and twilight times for any date.'
const RAYS = [0, 45, 90, 135, 180, 225, 270, 315]



// PARTS

function Sun({ x, y, r }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g stroke="var(--beak)" strokeWidth={r * 0.18} strokeLinecap="round">
        {RAYS.map(angle => {
          const a = (angle * Math.PI) / 180

          return <path key={angle} d={`M${r * 1.32 * Math.cos(a)} ${r * 1.32 * Math.sin(a)} L${r * 1.66 * Math.cos(a)} ${r * 1.66 * Math.sin(a)}`} />
        })}
      </g>
      <circle r={r} fill="var(--beak)" />
    </g>
  )
}

function Moon({ x, y, size, angle }) {
  return <g transform={`translate(${x} ${y}) scale(${size / 20})`}><MoonIcon angle={angle} /></g>
}

function Planet({ x, y, size, name }) {
  return <g transform={`translate(${x} ${y}) scale(${size / 20})`}><PlanetIcon name={name} /></g>
}

function Arrow({ x, y, up, color }) {
  const tip = up ? -14 : 14

  return (
    <g transform={`translate(${x} ${y})`} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M0 ${-tip} L0 ${tip}`} />
      <path d={`M-9 ${tip * 0.4} L0 ${tip} L9 ${tip * 0.4}`} />
    </g>
  )
}

function Frame({ children, fill = 'var(--raised)' }) {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill={fill} />
      {children}
    </svg>
  )
}



// B. RISE AND SET

function RiseSet() {
  return (
    <Frame>
      <defs>
        <clipPath id="rise-set-sky"><rect width="320" height="130" /></clipPath>
      </defs>
      <rect y="130" width="320" height="70" fill="var(--horizon)" />
      <g clipPath="url(#rise-set-sky)">
        <Sun x={104} y={130} r={34} />
        <Moon x={222} y={122} size={56} angle={60} />
      </g>
      <path d="M24 130 H296" stroke="var(--lilac)" strokeWidth="4" strokeLinecap="round" />
      <Arrow x={104} y={46} up color="var(--beak)" />
      <Arrow x={222} y={58} color="var(--moon)" />
    </Frame>
  )
}



// C. TIMES CARD

function TimesCard() {
  const rows = [
    { y: 62, icon: <Sun x={92} y={62} r={10} />, bars: [54, 46] },
    { y: 102, icon: <Moon x={92} y={102} size={26} angle={60} />, bars: [46, 54] },
    { y: 142, icon: <Planet x={92} y={142} size={26} name="Jupiter" />, bars: [50, 42] },
  ]

  return (
    <Frame>
      <rect x="56" y="30" width="208" height="140" rx="18" fill="var(--high)" />
      <path d="M76 82 H244 M76 122 H244" stroke="var(--raised)" strokeWidth="3" />
      {rows.map(row => (
        <g key={row.y}>
          {row.icon}
          <rect x="122" y={row.y - 6} width={row.bars[0]} height="12" rx="6" fill="var(--mist)" />
          <rect x={186} y={row.y - 6} width={row.bars[1]} height="12" rx="6" fill="var(--lilac)" />
        </g>
      ))}
    </Frame>
  )
}



// D. DAY STRIP

function DayStrip() {
  const steps = [
    [20, 'night'], [56, 'astro'], [74, 'nautical'], [92, 'civil'], [110, 'day'], [210, 'civil'], [228, 'nautical'], [246, 'astro'], [264, 'night'], [300, null],
  ]

  return (
    <Frame>
      <defs>
        <clipPath id="day-strip-panel"><rect x="20" y="34" width="280" height="132" rx="18" /></clipPath>
      </defs>
      <g clipPath="url(#day-strip-panel)">
        {steps.slice(0, -1).map(([x, band], i) => <rect key={x} x={x} y="34" width={steps[i + 1][0] - x} height="132" fill={`var(--sky-${band})`} />)}
      </g>
      <rect x="128" y="62" width="82" height="16" rx="8" fill="var(--beak)" />
      <rect x="62" y="94" width="102" height="16" rx="8" fill="var(--moon)" />
      <rect x="204" y="126" width="80" height="16" rx="8" fill="var(--jupiter)" />
      <Sun x={112} y={70} r={7} />
      <Moon x={46} y={102} size={20} angle={60} />
      <Planet x={188} y={134} size={20} name="Jupiter" />
    </Frame>
  )
}



// E. 24-HOUR DIAL

function point(hour, r) {
  const a = ((90 + hour * 15) * Math.PI) / 180

  return [160 + r * Math.cos(a), 100 + r * Math.sin(a)]
}

function wedge(from, to, r) {
  const [x1, y1] = point(from, r)
  const [x2, y2] = point(to, r)
  const large = (to - from) * 15 > 180 ? 1 : 0

  return `M160 100 L${x1} ${y1} A${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`
}

function Dial() {
  const parts = [
    [0, 5.65, 'night'], [5.65, 6.18, 'astro'], [6.18, 6.73, 'nautical'], [6.73, 7.22, 'civil'], [7.22, 16.95, 'day'],
    [16.95, 17.43, 'civil'], [17.43, 17.98, 'nautical'], [17.98, 18.52, 'astro'], [18.52, 24, 'night'],
  ]

  return (
    <Frame>
      {parts.map(([from, to, band]) => <path key={from} d={wedge(from, to, 62)} fill={`var(--sky-${band})`} />)}
      <circle cx="160" cy="100" r="62" fill="none" stroke="var(--lilac)" strokeWidth="4" />
      {[0, 6, 12, 18].map(hour => {
        const [x1, y1] = point(hour, 68)
        const [x2, y2] = point(hour, 77)

        return <path key={hour} d={`M${x1} ${y1} L${x2} ${y2}`} stroke="var(--mist)" strokeWidth="4" strokeLinecap="round" />
      })}
      <Sun x={160} y={64} r={11} />
      <Moon x={160} y={134} size={26} angle={60} />
    </Frame>
  )
}



// F. YEAR OF DAYLIGHT

function yearBand(extra) {
  const top = []
  const bottom = []

  for (let i = 0; i <= 56; i++) {
    const x = 20 + i * 5
    const hours = Math.min(24, 12 + 5 * Math.cos(((i / 56) * 365 - 172) / 365 * Math.PI * 2) + extra * 2)
    const half = (hours / 24) * 66

    top.push(`${x} ${100 - half}`)
    bottom.unshift(`${x} ${100 + half}`)
  }

  return `M${top.join(' L')} L${bottom.join(' L')} Z`
}

function YearBand() {
  return (
    <Frame>
      <defs>
        <clipPath id="year-panel"><rect x="20" y="34" width="280" height="132" rx="18" /></clipPath>
      </defs>
      <g clipPath="url(#year-panel)">
        <rect x="20" y="34" width="280" height="132" fill="var(--sky-night)" />
        <path d={yearBand(1.5)} fill="var(--sky-astro)" />
        <path d={yearBand(1)} fill="var(--sky-nautical)" />
        <path d={yearBand(0.5)} fill="var(--sky-civil)" />
        <path d={yearBand(0)} fill="var(--sky-day)" />
        <rect x="231" y="34" width="4" height="132" fill="var(--beak)" />
      </g>
      <Sun x={233} y={34} r={9} />
    </Frame>
  )
}



// G. CALENDAR PAGE

function CalendarPage() {
  return (
    <Frame>
      <defs>
        <clipPath id="page-sky"><rect x="96" y="60" width="128" height="72" /></clipPath>
      </defs>
      <rect x="88" y="30" width="144" height="144" rx="18" fill="var(--snow)" />
      <path d="M88 48 A18 18 0 0 1 106 30 H214 A18 18 0 0 1 232 48 V62 H88 Z" fill="var(--lilac)" />
      <rect x="118" y="20" width="10" height="24" rx="5" fill="var(--ink)" />
      <rect x="192" y="20" width="10" height="24" rx="5" fill="var(--ink)" />
      <g clipPath="url(#page-sky)">
        <Sun x={160} y={128} r={26} />
      </g>
      <path d="M108 128 H212" stroke="var(--snow-shade)" strokeWidth="4" strokeLinecap="round" />
      <rect x="120" y="144" width="80" height="10" rx="5" fill="var(--snow-shade)" />
    </Frame>
  )
}



// H. TWILIGHT STEPS

function TwilightSteps() {
  const bands = [['night', 0, 46], ['astro', 46, 72], ['nautical', 72, 98], ['civil', 98, 124], ['day', 124, 150]]

  return (
    <Frame>
      <defs>
        <clipPath id="steps-sky"><rect width="320" height="150" /></clipPath>
      </defs>
      {bands.map(([band, from, to]) => <rect key={band} y={from} width="320" height={to - from} fill={`var(--sky-${band})`} />)}
      <g clipPath="url(#steps-sky)">
        <Sun x={160} y={150} r={32} />
      </g>
      <rect y="150" width="320" height="50" fill="var(--horizon)" />
      <path d="M0 150 H320" stroke="var(--lilac)" strokeWidth="4" />
    </Frame>
  )
}



// I. MONTH OF MOONS

function MonthMoons() {
  const moons = Array.from({ length: 28 }, (_, i) => i)

  return (
    <Frame>
      {moons.map(i => {
        const x = 52 + (i % 7) * 36
        const y = 46 + Math.floor(i / 7) * 36

        return (
          <g key={i}>
            {i === 17 && <circle cx={x} cy={y} r="16" fill="none" stroke="var(--beak)" strokeWidth="3" />}
            <Moon x={x} y={y} size={22} angle={((i + 3) / 29.5) * 360} />
          </g>
        )
      })}
    </Frame>
  )
}



// J. SUN PATH, NO HILLS

function SunPath() {
  return (
    <Frame>
      <rect y="150" width="320" height="50" fill="var(--horizon)" />
      <path d="M44 150 Q160 -6 276 150" fill="none" stroke="var(--beak)" strokeWidth="4" strokeDasharray="2 11" strokeLinecap="round" />
      <path d="M0 150 H320" stroke="var(--lilac)" strokeWidth="4" />
      <path d="M44 140 V160 M276 140 V160" stroke="var(--beak)" strokeWidth="5" strokeLinecap="round" />
      <Sun x={160} y={74} r={18} />
    </Frame>
  )
}



// CHOICES

const CHOICES = [
  { letter: 'A', name: 'Sun and Moon paths', line: 'What’s on the site now: dotted paths over the hills.', Scene: AlmanacScene },
  { letter: 'B', name: 'Rise and set', line: 'The Sun coming up and the Moon going down on a flat horizon, with arrows. The classic almanac sign.', Scene: RiseSet },
  { letter: 'C', name: 'Times card', line: 'A small table: Sun, Moon and Jupiter, each with two times. Says “tables of times” most plainly.', Scene: TimesCard },
  { letter: 'D', name: 'Day strip', line: 'The page’s own hour-by-hour picture: twilight steps behind the Sun, Moon and Jupiter lanes.', Scene: DayStrip },
  { letter: 'E', name: '24-hour dial', line: 'One day as a clock: midnight at the bottom, noon at the top, twilight wedges between.', Scene: Dial },
  { letter: 'F', name: 'Year of daylight', line: 'The Year view’s picture: long summer days in the middle, with a marker on today.', Scene: YearBand },
  { letter: 'G', name: 'Calendar page', line: 'A date page with the Sun rising on it. “Any date” at a glance.', Scene: CalendarPage },
  { letter: 'H', name: 'Twilight steps', line: 'The three twilights as flat steps of sky over a rising Sun.', Scene: TwilightSteps },
  { letter: 'I', name: 'Month of Moons', line: 'A month of Moon phases laid out like a calendar, with one day ringed in gold.', Scene: MonthMoons },
  { letter: 'J', name: 'Sun path', line: 'A, without the hills or the Moon: the Sun’s dotted path from rise to set.', Scene: SunPath },
]

const NEIGHBOURS = [
  { title: 'Printable charts', line: 'Star wheels and finder charts to print and take outside.', Scene: PrintablesScene },
  { title: 'Sky colors', line: 'Sunset color, rainbows and moonbows ahead.', Scene: SkyColorsScene },
  { title: 'The Sun today', line: 'Sunspots and flares on today’s Sun.', Scene: SunScene },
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
      if (event.data?.almanacSheetHeight) document.querySelector('.red-frame').style.height = `${event.data.almanacSheetHeight}px`
    }

    window.addEventListener('message', fit)

    return () => window.removeEventListener('message', fit)
  }, [])

  return <iframe className="red-frame" title="The options in red light" src="?light=red&embed=1" />
}

function ReportHeight() {
  useEffect(() => {
    const watcher = new ResizeObserver(() => parent.postMessage({ almanacSheetHeight: document.body.scrollHeight }, '*'))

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
      <h1>Almanac tile: picture options</h1>
      <p>Ten ideas for the Almanac’s picture on the Tools page. Only A uses hills. Each one uses the site’s flat colors, the Sun with rays, and the Moon and planet icons, shown on the real tile at desktop and phone sizes.</p>

      <h2>Normal colors</h2>
      <small>Desktop tiles are about 280px wide in the four-across grid. Phone tiles fill a 390px screen and crop the picture to a wider strip.</small>
      <Options />

      <h2>Red light</h2>
      <small>The same tiles with red light switched on.</small>
      <RedFrame />

      <h2>Next to the other ready tiles</h2>
      <small>Each option in a desktop row beside Printable charts, Sky colors and The Sun today.</small>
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
