import { useId } from 'react'
import { createRoot } from 'react-dom/client'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/pages/Tools.css'



// SHAPES

const TWINKLE = 'M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6 Z'
const PINE = 'M30 0 L42 22 L36 22 L48 44 L40 44 L54 70 L34 70 L34 84 L26 84 L26 70 L6 70 L20 44 L12 44 L24 22 L18 22 Z'

const SKY = [
  [22, 44, 1.3, 1],
  [58, 28, 0.9, 0.55],
  [96, 22, 1.6, 1],
  [40, 104, 1, 0.6],
  [142, 74, 1.2, 0.85],
  [104, 116, 0.9, 0.5],
  [152, 36, 1, 0.7],
  [20, 136, 0.8, 0.45],
  [128, 138, 0.8, 0.4],
  [204, 30, 1.3, 0.9],
  [252, 46, 0.9, 0.55],
  [288, 24, 1.6, 1],
  [304, 70, 1, 0.65],
  [280, 104, 1.3, 0.85],
  [306, 134, 0.8, 0.45],
]

function Stars() {
  return (
    <>
      {SKY.map(([x, y, r, opacity]) => (
        <circle key={`${x} ${y}`} cx={x} cy={y} r={r} fill="var(--frost)" opacity={opacity} />
      ))}
      <path d={TWINKLE} transform="translate(116 60)" fill="var(--star-warm)" />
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

function Base({ children, corners = true }) {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Stars />
      <Glow x={64} y={64} />
      <Hills />
      <Phone x={170} y={58} width={92} height={150} rotate={-8}>
        <Jupiter x={216} y={98} r={12} />
        {corners && <Corners x={216} y={98} size={21} />}
        <circle cx="188" cy="76" r="1.2" fill="var(--frost)" opacity="0.4" />
        <circle cx="244" cy="74" r="1" fill="var(--frost)" opacity="0.3" />
        <circle cx="200" cy="124" r="0.9" fill="var(--frost)" opacity="0.25" />
        <circle cx="246" cy="128" r="1.1" fill="var(--frost)" opacity="0.35" />
        {children}
      </Phone>
    </svg>
  )
}



// SCENES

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

function SceneTealBar() {
  return (
    <Base>
      <rect x="181" y="146" width="70" height="22" rx="11" fill="var(--teal)" />
      <text x="216" y="161" textAnchor="middle" fill="var(--ink)" fontFamily="var(--font-body)" fontSize="11" fontWeight="800">Jupiter</text>
    </Base>
  )
}

function ScenePlate() {
  return (
    <Base>
      <rect x="180" y="142" width="72" height="30" rx="12" fill="var(--high)" stroke="var(--wing)" strokeWidth="1.6" />
      <Jupiter x={194} y={157} r={6} />
      <path d="M206 152H238" stroke="var(--frost)" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M206 162H228" stroke="var(--mist)" strokeWidth="2.6" strokeLinecap="round" opacity="0.7" />
    </Base>
  )
}

function SceneTabs() {
  return (
    <Base>
      <rect x="175" y="144" width="82" height="40" fill="var(--wing)" />
      <circle cx="194" cy="156" r="4" fill="var(--teal)" />
      <rect x="210" y="152" width="12" height="8" rx="4" fill="var(--mist)" opacity="0.8" />
      <rect x="232" y="152" width="12" height="8" rx="4" fill="var(--mist)" opacity="0.8" />
    </Base>
  )
}

function SceneLabelBar() {
  return (
    <Base>
      <rect x="175" y="142" width="82" height="44" fill="var(--horizon)" />
      <path d="M175 142H257" stroke="var(--teal)" strokeWidth="2" />
      <text x="216" y="159" textAnchor="middle" fill="var(--frost)" fontFamily="var(--font-body)" fontSize="11" fontWeight="800">Jupiter</text>
    </Base>
  )
}



function SceneSoftCard() {
  return (
    <Base>
      <rect x="182" y="146" width="68" height="22" rx="11" fill="var(--high)" opacity="0.9" />
      <circle cx="194" cy="157" r="3.4" fill="var(--jupiter)" />
      <path d="M203 157H236" stroke="var(--mist)" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
    </Base>
  )
}

function SceneSoftPill() {
  return (
    <Base>
      <rect x="190" y="148" width="52" height="16" rx="8" fill="var(--teal)" opacity="0.22" />
      <text x="216" y="159.5" textAnchor="middle" fill="var(--star-teal)" fontFamily="var(--font-body)" fontSize="8.5" fontWeight="800">Jupiter</text>
    </Base>
  )
}

function SceneSoftBar() {
  return (
    <Base>
      <rect x="175" y="146" width="82" height="40" fill="var(--high)" />
      <path d="M175 146H257" stroke="var(--teal)" strokeWidth="1" opacity="0.6" />
      <text x="216" y="161" textAnchor="middle" fill="var(--mist)" fontFamily="var(--font-body)" fontSize="8.5" fontWeight="800">Jupiter</text>
    </Base>
  )
}

function SceneSoftMix() {
  return (
    <Base>
      <rect x="175" y="146" width="82" height="40" fill="var(--high)" />
      <circle cx="198" cy="158" r="3" fill="var(--jupiter)" />
      <text x="205" y="161" fill="var(--mist)" fontFamily="var(--font-body)" fontSize="8.5" fontWeight="800">Jupiter</text>
    </Base>
  )
}

function SceneWhisper() {
  return (
    <Base>
      <path d="M200 156H232" stroke="var(--mist)" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
      <path d="M208 163H224" stroke="var(--mist)" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
    </Base>
  )
}



// OPTIONS

const TITLE = 'Phone sky view'
const LINE = 'Hold up your phone and see what you’re looking at.'

const CHOICES = [
  { letter: 'A6', name: 'Finder corners', line: 'The one you liked, for comparison.', Scene: SceneCorners },
  { letter: 'e', name: 'Quiet card', line: 'Like b, smaller and softer: a dark pill with a plain Jupiter dot and one faint line.', Scene: SceneSoftCard },
  { letter: 'f', name: 'Faint teal pill', line: 'Like a, but the teal is a see-through wash and “Jupiter” is small, pale teal.', Scene: SceneSoftPill },
  { letter: 'g', name: 'Quiet name bar', line: 'Like d, but the bar is just a shade lighter than the screen, with a hairline teal edge and small misty “Jupiter”.', Scene: SceneSoftBar },
  { letter: 'h', name: 'Bar with a dot', line: 'Mixes b and d: the quiet bar from g, with a small Jupiter dot beside the name and no edge line.', Scene: SceneSoftMix },
  { letter: 'i', name: 'Barely there', line: 'The quietest: no bar at all, just two faint lines where the words would be.', Scene: SceneWhisper },
  { letter: 'a', name: 'Teal name pill', line: 'A rounded teal bar near the bottom of the screen with “Jupiter” on it.', Scene: SceneTealBar },
  { letter: 'b', name: 'Like the real card', line: 'A dark rounded card with a tiny Jupiter and two short lines, like the card the tool really shows when it finds a planet.', Scene: ScenePlate },
  { letter: 'c', name: 'Menu bar', line: 'A violet bar across the bottom of the screen with three little buttons, like an app’s menu.', Scene: SceneTabs },
  { letter: 'd', name: 'Name bar', line: 'A deep violet bar across the bottom with a thin teal top edge and “Jupiter” in white.', Scene: SceneLabelBar },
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
      <h1>Phone sky view tile: A6 with a quieter bar</h1>
      <p>Five softer takes on the bars you liked (a, b and d), with the earlier four kept below for comparison.</p>
      <Options />
    </main>
  )
}

createRoot(document.getElementById('root')).render(<Sheet />)
