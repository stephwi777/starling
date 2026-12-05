import { createRoot } from 'react-dom/client'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/pages/Tools.css'



// SHAPES

const TWINKLE = 'M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z'
const PINE = 'M30 0 L42 22 L36 22 L48 44 L40 44 L54 70 L34 70 L34 84 L26 84 L26 70 L6 70 L20 44 L12 44 L24 22 L18 22 Z'

function Stars() {
  return (
    <>
      <circle cx="26" cy="30" r="1.4" fill="var(--frost)" />
      <circle cx="78" cy="16" r="1.2" fill="var(--frost)" />
      <circle cx="170" cy="22" r="1.6" fill="var(--frost)" />
      <circle cx="226" cy="14" r="1.2" fill="var(--frost)" />
      <circle cx="298" cy="26" r="1.6" fill="var(--frost)" />
      <circle cx="288" cy="76" r="1.2" fill="var(--frost)" />
      <path d={TWINKLE} transform="translate(120 38)" fill="var(--star-warm)" />
    </>
  )
}

function Hills() {
  return (
    <>
      <path d="M0 160c46-18 98-22 150-12s104 6 170-14v66H0z" fill="var(--far-hills)" />
      <path d="M0 184c60-12 120-12 180-3s100 6 140-6v25H0z" fill="var(--snow)" />
      <path d={PINE} transform="translate(14 150) scale(0.42)" fill="var(--ink)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
    </>
  )
}

function Phone({ x, y, width, height, rotate = 0 }) {
  return (
    <g transform={`rotate(${rotate} ${x + width / 2} ${y + height})`}>
      <rect x={x} y={y} width={width} height={height} rx="12" fill="var(--high)" stroke="var(--lilac)" strokeWidth="3" />
      <rect x={x + 5} y={y + 5} width={width - 10} height={height - 10} rx="8" fill="var(--zenith)" />
    </g>
  )
}



// SCENES

function SceneA() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars />
      <circle cx="64" cy="64" r="16" fill="none" stroke="var(--beak)" strokeWidth="3.2" />
      <circle cx="64" cy="64" r="6" fill="var(--bronze)" />
      <Hills />
      <Phone x={170} y={58} width={92} height={150} rotate={-8} />
      <g transform="rotate(-8 216 208)">
        <circle cx="216" cy="100" r="15" fill="none" stroke="var(--beak)" strokeWidth="3" />
        <circle cx="216" cy="100" r="5.5" fill="var(--bronze)" />
        <circle cx="190" cy="80" r="1.4" fill="var(--frost)" />
        <circle cx="240" cy="76" r="1.4" fill="var(--frost)" />
        <circle cx="238" cy="130" r="1.2" fill="var(--frost)" />
      </g>
    </svg>
  )
}

function SceneB() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars />
      <path d="M40 74L66 52L98 70L130 46" fill="none" stroke="var(--teal)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="40" cy="74" r="2.4" fill="var(--frost)" />
      <circle cx="66" cy="52" r="2.8" fill="var(--frost)" />
      <circle cx="98" cy="70" r="2.4" fill="var(--frost)" />
      <circle cx="130" cy="46" r="2.8" fill="var(--frost)" />
      <Hills />
      <Phone x={188} y={50} width={96} height={156} />
      <g transform="translate(176 8)">
        <path d="M40 74L66 52L98 70L130 46" transform="translate(0 0) scale(0.5) translate(110 100)" fill="none" stroke="var(--teal)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="75" cy="145" r="2" fill="var(--frost)" />
        <circle cx="88" cy="134" r="2.4" fill="var(--frost)" />
        <circle cx="104" cy="143" r="2" fill="var(--frost)" />
        <circle cx="120" cy="131" r="2.4" fill="var(--frost)" />
      </g>
      <path d="M236 206c-16 0-34-12-34-34 0-10 8-14 14-8l6 8" fill="var(--bronze)" stroke="var(--bronze-shade)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SceneC() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars />
      <Hills />
      <Phone x={104} y={26} width={112} height={190} />
      <path d="M126 150A34 34 0 0 1 194 150" fill="none" stroke="var(--teal)" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M160 108V118" stroke="var(--frost)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="160" cy="150" r="3.4" fill="var(--beak)" />
      <circle cx="160" cy="68" r="15" fill="none" stroke="var(--beak)" strokeWidth="3" />
      <circle cx="160" cy="68" r="5.5" fill="var(--bronze)" />
      <rect x="124" y="88" width="72" height="20" rx="10" fill="var(--high)" />
      <text x="160" y="102" textAnchor="middle" fill="var(--frost)" fontFamily="var(--font-body)" fontSize="12" fontWeight="800">Jupiter</text>
    </svg>
  )
}

function SceneD() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars />
      <circle cx="160" cy="100" r="64" fill="var(--high)" stroke="var(--lilac)" strokeWidth="3.4" />
      <circle cx="160" cy="100" r="54" fill="var(--zenith)" />
      <circle cx="160" cy="100" r="54" fill="none" stroke="var(--teal)" strokeWidth="1.6" strokeDasharray="2 8" strokeLinecap="round" />
      <circle cx="160" cy="100" r="14" fill="none" stroke="var(--beak)" strokeWidth="3" />
      <circle cx="160" cy="100" r="5.5" fill="var(--bronze)" />
      <circle cx="128" cy="78" r="2" fill="var(--frost)" />
      <circle cx="196" cy="124" r="2.2" fill="var(--frost)" />
      <path d={TWINKLE} transform="translate(190 70) scale(0.8)" fill="var(--star-warm)" />
      <path d="M160 36V46M160 154V164M96 100H106M214 100H224" stroke="var(--frost)" strokeWidth="3" strokeLinecap="round" />
      <path d="M0 176c60-12 120-12 180-3s100 6 140-6v39H0z" fill="var(--snow)" />
      <path d="M0 190c60-8 120-8 180-2s100 4 140-4v16H0z" fill="var(--far-hills)" />
    </svg>
  )
}



// OPTIONS

const TITLE = 'Phone sky view'
const LINE = 'Hold up your phone and see what you’re looking at.'

const CHOICES = [
  { letter: 'A', name: 'Raised to the sky', line: 'A phone tipped up to the night, with Jupiter ringed on its screen and in the sky behind it.', Scene: SceneA },
  { letter: 'B', name: 'Same constellation', line: 'A hand holds a phone whose screen shows the very same teal constellation as the sky behind it.', Scene: SceneB },
  { letter: 'C', name: 'Compass and label', line: 'A phone with a small compass arc, Jupiter ringed above a “Jupiter” label.', Scene: SceneC },
  { letter: 'D', name: 'A window on the sky', line: 'A round porthole glass with a compass ring, Jupiter ringed in the middle, over the hills.', Scene: SceneD },
]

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



// PAGE

function Sheet() {
  return (
    <main className="sheet">
      <h1>Phone sky view tile: picture options</h1>
      <p>Four ideas for the Phone sky view’s picture on the Tools page, in the same hills, stars and teal lines as the other tiles. Each is shown on the real tile at desktop and phone sizes.</p>
      <Options />
    </main>
  )
}

createRoot(document.getElementById('root')).render(<Sheet />)
