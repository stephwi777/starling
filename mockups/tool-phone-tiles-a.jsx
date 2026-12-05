import { useId } from 'react'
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
      <circle cx="78" cy="22" r="1.2" fill="var(--frost)" />
      <circle cx="150" cy="26" r="1.6" fill="var(--frost)" />
      <circle cx="226" cy="22" r="1.2" fill="var(--frost)" />
      <circle cx="298" cy="30" r="1.6" fill="var(--frost)" />
      <circle cx="296" cy="96" r="1.2" fill="var(--frost)" />
      <circle cx="120" cy="104" r="1.2" fill="var(--frost)" />
      <path d={TWINKLE} transform="translate(116 52)" fill="var(--star-warm)" />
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



// PLANET

function Jupiter({ x, y, r }) {
  const id = useId()

  return (
    <g transform={`translate(${x} ${y}) scale(${r / 9.4})`}>
      <defs><clipPath id={id}><circle r="9.4" /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <rect x="-10" y="-10" width="20" height="20" fill="var(--jupiter-zone)" />
        <path d="M-10 -10 H10 V-7 Q5 -6.4 0 -7.1 Q-5 -6.6 -10 -7.2 Z" fill="var(--jupiter-belt)" />
        <path d="M-10 -4.6 Q-5 -5.1 0 -4.5 Q5 -4 10 -4.7 V-2.6 Q5 -2.1 0 -2.8 Q-5 -2.3 -10 -2.8 Z" fill="var(--jupiter-belt)" />
        <path d="M-10 -0.9 Q-4 -1.4 2 -0.8 Q6 -0.5 10 -1.1 V1.4 Q4 1.9 -2 1.3 Q-6 1 -10 1.5 Z" fill="var(--jupiter-band)" />
        <path d="M-10 3.1 Q-4 2.6 1 3.2 Q6 3.7 10 3.1 V5.4 Q5 6 0 5.3 Q-5 4.8 -10 5.5 Z" fill="var(--jupiter-belt)" />
        <path d="M-10 7.6 Q0 7 10 7.6 V10 H-10 Z" fill="var(--jupiter-belt)" />
        <ellipse cx="3.6" cy="4.2" rx="2.5" ry="1.55" fill="var(--jupiter-band)" />
        <ellipse cx="3.6" cy="4.2" rx="1.55" ry="0.9" fill="var(--jupiter-spot)" />
      </g>
    </g>
  )
}

function Glow({ x, y, r = 4.6 }) {
  return (
    <>
      <circle cx={x} cy={y} r={r * 3.4} fill="var(--jupiter)" opacity="0.12" />
      <circle cx={x} cy={y} r={r * 2} fill="var(--jupiter)" opacity="0.24" />
      <circle cx={x} cy={y} r={r} fill="var(--jupiter)" />
    </>
  )
}

function Halo({ x, y, r }) {
  return (
    <>
      <circle cx={x} cy={y} r={r * 2.1} fill="var(--jupiter)" opacity="0.1" />
      <circle cx={x} cy={y} r={r * 1.5} fill="var(--jupiter)" opacity="0.16" />
    </>
  )
}

function Corners({ x, y, size, color = 'var(--teal)' }) {
  const a = size
  const b = size - 7

  return (
    <path
      d={`M${x - a} ${y - b}V${y - a}H${x - b} M${x + b} ${y - a}H${x + a}V${y - b} M${x + a} ${y + b}V${y + a}H${x + b} M${x - b} ${y + a}H${x - a}V${y + b}`}
      fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"
    />
  )
}

function Label({ x, y, text = 'Jupiter' }) {
  return (
    <>
      <rect x={x - 27} y={y - 9} width="54" height="18" rx="9" fill="var(--high)" />
      <text x={x} y={y + 4} textAnchor="middle" fill="var(--frost)" fontFamily="var(--font-body)" fontSize="10.5" fontWeight="800">{text}</text>
    </>
  )
}



// PHONE

function Phone({ x, y, width, height, rotate = 0, children }) {
  return (
    <g transform={`rotate(${rotate} ${x + width / 2} ${y + height})`}>
      <rect x={x} y={y} width={width} height={height} rx="13" fill="var(--high)" stroke="var(--lilac)" strokeWidth="3" />
      <rect x={x + 5} y={y + 5} width={width - 10} height={height - 10} rx="9" fill="var(--zenith)" />
      <rect x={x + width / 2 - 9} y={y + 10} width="18" height="5" rx="2.5" fill="var(--high)" />
      {children}
    </g>
  )
}

function Mitten() {
  return (
    <>
      <path d="M160 214V172c0-12 8-20 20-20h30c12 0 20 8 20 20v42z" fill="var(--teal)" stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <ellipse cx="172" cy="150" rx="8" ry="15" transform="rotate(-28 172 150)" fill="var(--teal)" stroke="var(--ink)" strokeWidth="2.4" />
      <path d="M166 172c8-4 18-4 26 0" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      <rect x="156" y="190" width="78" height="14" rx="7" fill="var(--star-teal)" stroke="var(--ink)" strokeWidth="2.4" />
    </>
  )
}



// SCENES

function SceneNow() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars />
      <circle cx="64" cy="64" r="16" fill="none" stroke="var(--beak)" strokeWidth="3.2" />
      <circle cx="64" cy="64" r="6" fill="var(--bronze)" />
      <Hills />
      <Phone x={170} y={58} width={92} height={150} rotate={-8}>
        <circle cx="216" cy="100" r="15" fill="none" stroke="var(--beak)" strokeWidth="3" />
        <circle cx="216" cy="100" r="5.5" fill="var(--bronze)" />
        <circle cx="190" cy="80" r="1.4" fill="var(--frost)" />
        <circle cx="240" cy="76" r="1.4" fill="var(--frost)" />
        <circle cx="238" cy="130" r="1.2" fill="var(--frost)" />
      </Phone>
    </svg>
  )
}

function SceneWhole() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars />
      <Glow x={70} y={66} />
      <Hills />
      <Phone x={182} y={40} width={80} height={130} rotate={-8}>
        <circle cx="222" cy="92" r="20" fill="none" stroke="var(--mist)" strokeWidth="1.6" opacity="0.6" />
        <Jupiter x={222} y={92} r={12} />
        <circle cx="200" cy="64" r="1.3" fill="var(--frost)" />
        <circle cx="246" cy="128" r="1.2" fill="var(--frost)" />
        <circle cx="200" cy="140" r="1.1" fill="var(--frost)" />
      </Phone>
    </svg>
  )
}

function SceneCutHalo() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars />
      <Glow x={64} y={64} />
      <Hills />
      <Phone x={170} y={58} width={92} height={150} rotate={-8}>
        <Halo x={216} y={102} r={13} />
        <Jupiter x={216} y={102} r={13} />
        <circle cx="190" cy="80" r="1.4" fill="var(--frost)" />
        <circle cx="242" cy="78" r="1.3" fill="var(--frost)" />
        <circle cx="240" cy="140" r="1.2" fill="var(--frost)" />
      </Phone>
    </svg>
  )
}

function SceneHand() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars />
      <Glow x={64} y={64} />
      <Hills />
      <Phone x={172} y={50} width={86} height={140} rotate={-8}>
        <Halo x={215} y={94} r={12} />
        <Jupiter x={215} y={94} r={12} />
        <circle cx="192" cy="72" r="1.3" fill="var(--frost)" />
        <circle cx="240" cy="74" r="1.3" fill="var(--frost)" />
        <Mitten />
      </Phone>
    </svg>
  )
}

function SceneLinked() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars />
      <Hills />
      <path d="M82 68C124 82 166 84 204 86" fill="none" stroke="var(--teal)" strokeWidth="2.2" strokeDasharray="1 7" strokeLinecap="round" />
      <Glow x={70} y={62} />
      <Phone x={186} y={40} width={80} height={130}>
        <Halo x={226} y={92} r={12} />
        <Jupiter x={226} y={92} r={12} />
        <circle cx="204" cy="66" r="1.3" fill="var(--frost)" />
        <circle cx="250" cy="130" r="1.2" fill="var(--frost)" />
      </Phone>
    </svg>
  )
}

function SceneLittleSky() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars />
      <Glow x={70} y={66} />
      <Hills />
      <Phone x={182} y={36} width={84} height={136} rotate={-8}>
        <path d="M187 148c16-8 34-10 52-6s20 2 22 0v19a4 4 0 0 1-4 4h-66a4 4 0 0 1-4-4z" fill="var(--far-hills)" />
        <Jupiter x={224} y={84} r={11} />
        <Label x={224} y={110} />
        <circle cx="200" cy="58" r="1.3" fill="var(--frost)" />
        <circle cx="250" cy="62" r="1.2" fill="var(--frost)" />
        <circle cx="198" cy="128" r="1.1" fill="var(--frost)" />
      </Phone>
    </svg>
  )
}

function SceneCorners() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars />
      <Glow x={64} y={64} />
      <Hills />
      <Phone x={170} y={58} width={92} height={150} rotate={-8}>
        <Jupiter x={216} y={102} r={12} />
        <Corners x={216} y={102} size={21} />
        <circle cx="190" cy="80" r="1.4" fill="var(--frost)" />
        <circle cx="242" cy="78" r="1.3" fill="var(--frost)" />
        <circle cx="240" cy="144" r="1.2" fill="var(--frost)" />
      </Phone>
    </svg>
  )
}

function SceneClose() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars />
      <Glow x={56} y={70} />
      <Hills />
      <Phone x={150} y={30} width={150} height={220} rotate={-6}>
        <Halo x={225} y={96} r={22} />
        <Jupiter x={225} y={96} r={22} />
        <Label x={225} y={142} />
        <circle cx="180" cy="62" r="1.5" fill="var(--frost)" />
        <circle cx="272" cy="70" r="1.4" fill="var(--frost)" />
        <circle cx="186" cy="170" r="1.3" fill="var(--frost)" />
      </Phone>
    </svg>
  )
}



// OPTIONS

const TITLE = 'Phone sky view'
const LINE = 'Hold up your phone and see what you’re looking at.'

const CHOICES = [
  { letter: 'A', name: 'As it is now', line: 'The picture you liked, for comparison: thick yellow rings and small bronze dots.', Scene: SceneNow },
  { letter: 'A1', name: 'Whole phone, soft glow', line: 'The full phone fits inside the picture. Jupiter is a warm glowing dot in the sky and Starling’s striped Jupiter on the screen, in a thin misty ring.', Scene: SceneWhole },
  { letter: 'A2', name: 'Cut off, gentle halo', line: 'Same framing as now, with the bottom running off the edge. No yellow ring: the striped Jupiter sits in a soft warm halo.', Scene: SceneCutHalo },
  { letter: 'A3', name: 'In a mitten', line: 'A teal winter mitten holds the phone, so the cut-off bottom reads as “someone is holding this”.', Scene: SceneHand },
  { letter: 'A4', name: 'Dotted link', line: 'The whole phone, standing straight. A faint dotted teal line runs from Jupiter in the sky to Jupiter on the screen.', Scene: SceneLinked },
  { letter: 'A5', name: 'Little sky on the screen', line: 'The whole phone shows a tiny version of the real view: its own hills, stars, and a “Jupiter” name tag under the planet.', Scene: SceneLittleSky },
  { letter: 'A6', name: 'Finder corners', line: 'Cut off like now, but Jupiter is framed by four teal corner marks, like a camera finding its target, instead of a circle.', Scene: SceneCorners },
  { letter: 'A7', name: 'Close up', line: 'A big phone that runs off the right and bottom edges, so the striped Jupiter and its name tag can be large and clear.', Scene: SceneClose },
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
      <h1>Phone sky view tile: option A, more tries</h1>
      <p>Seven new takes on “Raised to the sky”, with the current one on top for comparison. They try a nicer Jupiter (Starling’s own striped planet with a soft glow instead of the thick yellow ring) and different ways of framing the phone: whole, cut off, held in a mitten, or close up.</p>
      <Options />
    </main>
  )
}

createRoot(document.getElementById('root')).render(<Sheet />)
