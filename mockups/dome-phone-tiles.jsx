import { createRoot } from 'react-dom/client'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/pages/Tools.css'
import { PlanetIcon } from '../src/components/sky-icons/planets.jsx'
import DomeScene from '../src/components/tools/DomeScene.jsx'
import PhoneScene from '../src/components/tools/PhoneScene.jsx'
import PhotoScene from '../src/components/tools/PhotoScene.jsx'
import SolarSystemScene from '../src/components/tools/SolarSystemScene.jsx'



// SHAPES

const W = [[-44, -10], [-22, 8], [0, -6], [22, 10], [44, -14]]
const HILLS_FAR = 'M0 156 C 64 130, 118 172, 182 148 S 278 130, 320 150 V200 H0 Z'
const HILLS_NEAR = 'M0 174 C 74 158, 128 182, 202 166 S 288 164, 320 170 V200 H0 Z'



// PARTS

function Jupiter({ x, y, r }) {
  return <g transform={`translate(${x} ${y}) scale(${r / 9.4})`}><PlanetIcon name="Jupiter" /></g>
}

function Corners({ x, y, size, width = 2.6 }) {
  const a = size
  const b = size - 7

  return (
    <path
      d={`M${x - a} ${y - b}V${y - a}H${x - b} M${x + b} ${y - a}H${x + a}V${y - b} M${x + a} ${y + b}V${y + a}H${x + b} M${x - b} ${y + a}H${x - a}V${y + b}`}
      fill="none" stroke="var(--teal)" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round"
    />
  )
}

function Shape({ x, y, scale = 1 }) {
  const points = W.map(([px, py]) => [x + px * scale, y + py * scale])

  return (
    <>
      <path d={`M${points.map(point => point.join(' ')).join('L')}`} fill="none" stroke="var(--teal)" strokeWidth={2 * Math.min(1, scale + 0.3)} strokeLinecap="round" strokeLinejoin="round" />
      {points.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={(i % 2 ? 1.8 : 2.3) * Math.min(1, scale + 0.2)} fill="var(--frost)" />)}
    </>
  )
}

function Dots({ list, opacity = 0.7 }) {
  return list.map(([x, y, r = 1.4]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={r} fill="var(--frost)" opacity={opacity} />)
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

function Phone({ x, y, width, height, rotate = 0, children }) {
  return (
    <g transform={`rotate(${rotate} ${x + width / 2} ${y + height / 2})`}>
      <rect x={x} y={y} width={width} height={height} rx="13" fill="var(--high)" stroke="var(--lilac)" strokeWidth="3" />
      <rect x={x + 5} y={y + 5} width={width - 10} height={height - 10} rx="9" fill="var(--zenith)" />
      <rect x={x + width / 2 - 9} y={y + 10} width="18" height="5" rx="2.5" fill="var(--high)" />
      {children}
    </g>
  )
}

function Faint({ x, y }) {
  return (
    <>
      <path d={`M${x - 16} ${y}H${x + 16}`} stroke="var(--mist)" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
      <path d={`M${x - 8} ${y + 7}H${x + 8}`} stroke="var(--mist)" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
    </>
  )
}

function Svg({ fill = 'var(--raised)', children }) {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill={fill} />
      {children}
    </svg>
  )
}



// 1 ROUND WINDOW

function WindowComputer() {
  return (
    <Svg>
      <defs><clipPath id="window-sky"><circle cx="160" cy="100" r="70" /></clipPath></defs>
      <circle cx="160" cy="100" r="78" fill="var(--high)" />
      <circle cx="160" cy="100" r="70" fill="var(--zenith)" />
      <g clipPath="url(#window-sky)">
        <Dots list={[[110, 66, 1.1], [204, 50, 1.2], [126, 118, 1], [222, 114, 1]]} opacity={0.5} />
        <Shape x={136} y={82} scale={0.72} />
        <Jupiter x={200} y={88} r={9} />
        <Corners x={200} y={88} size={16} width={2.2} />
        <path d="M80 138 C 118 124, 150 142, 184 130 S 230 126, 240 132 V180 H80 Z" fill="var(--far-hills)" />
        <path d="M80 152 C 122 142, 160 156, 198 146 S 232 146, 240 148 V180 H80 Z" fill="var(--snow)" />
      </g>
    </Svg>
  )
}



function WindowPhone() {
  return (
    <Svg>
      <path d="M78 52l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="var(--star-warm)" />
      <Dots list={[[96, 130], [236, 46], [250, 136, 1.2]]} opacity={0.6} />
      <Phone x={122} y={30} width={76} height={140} rotate={-6}>
        <Jupiter x={160} y={84} r={11} />
        <Corners x={160} y={84} size={19} />
        <Dots list={[[138, 62, 1], [182, 64, 1], [142, 114, 0.9]]} opacity={0.35} />
        <Faint x={160} y={136} />
      </Phone>
    </Svg>
  )
}



// 2 SMOOTH HILLS

function HillsComputer() {
  return (
    <Svg fill="var(--zenith)">
      <Dots list={[[28, 30], [92, 92], [150, 24], [276, 30], [300, 96], [210, 104]]} />
      <Shape x={92} y={56} />
      <Jupiter x={226} y={70} r={11} />
      <Corners x={226} y={70} size={20} />
      <path d={HILLS_FAR} fill="var(--far-hills)" />
      <path d={HILLS_NEAR} fill="var(--snow)" />
    </Svg>
  )
}

function HillsPhone() {
  return (
    <Svg fill="var(--zenith)">
      <Dots list={[[28, 30], [120, 92], [150, 24], [290, 30], [300, 110]]} />
      <Glow x={70} y={66} />
      <path d={HILLS_FAR} fill="var(--far-hills)" />
      <path d={HILLS_NEAR} fill="var(--snow)" />
      <Phone x={172} y={58} width={92} height={160} rotate={-8}>
        <Jupiter x={218} y={102} r={12} />
        <Corners x={218} y={102} size={21} />
        <Dots list={[[192, 80, 1.2], [246, 80, 1], [248, 132, 1.1]]} opacity={0.35} />
        <Faint x={218} y={158} />
      </Phone>
    </Svg>
  )
}



// 3 LINE DOME

function LinesComputer() {
  return (
    <Svg>
      <ellipse cx="160" cy="150" rx="122" ry="24" fill="var(--high)" />
      <path d="M38 150 A122 112 0 0 1 282 150" fill="none" stroke="var(--lilac)" strokeWidth="2.4" opacity="0.6" />
      <path d="M86 150 A74 66 0 0 1 234 150" fill="none" stroke="var(--lilac)" strokeWidth="1.8" strokeDasharray="2 7" strokeLinecap="round" opacity="0.6" />
      <ellipse cx="160" cy="150" rx="122" ry="24" fill="none" stroke="var(--lilac)" strokeWidth="2.4" opacity="0.6" />
      <Shape x={118} y={70} scale={0.7} />
      <Jupiter x={214} y={70} r={10} />
      <Corners x={214} y={70} size={18} />
      <Dots list={[[160, 108, 1.2], [96, 116, 1], [250, 112, 1.1]]} opacity={0.6} />
    </Svg>
  )
}

function LinesPhone() {
  return (
    <Svg>
      <ellipse cx="160" cy="160" rx="122" ry="22" fill="var(--high)" />
      <ellipse cx="160" cy="160" rx="122" ry="22" fill="none" stroke="var(--lilac)" strokeWidth="2.4" opacity="0.6" />
      <path d="M150 64 Q 190 40 222 44" fill="none" stroke="var(--teal)" strokeWidth="2.2" strokeDasharray="1 6" strokeLinecap="round" />
      <Jupiter x={240} y={44} r={9} />
      <Corners x={240} y={44} size={16} width={2.2} />
      <Dots list={[[60, 50], [92, 96, 1.1], [286, 96, 1.1]]} opacity={0.6} />
      <Phone x={112} y={62} width={64} height={110} rotate={-14}>
        <Jupiter x={144} y={98} r={8} />
        <Corners x={144} y={98} size={14} width={2.2} />
        <Faint x={144} y={142} />
      </Phone>
    </Svg>
  )
}



// 4 LAPTOP AND PHONE

function ScreenSky({ x, y, width, height, id }) {
  const cx = x + width / 2
  const ground = y + height * 0.74

  return (
    <>
      <defs><clipPath id={id}><rect x={x} y={y} width={width} height={height} rx="6" /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={y} width={width} height={height} fill="var(--zenith)" />
        <Shape x={cx - width * 0.16} y={y + height * 0.36} scale={width / 260} />
        <Jupiter x={cx + width * 0.24} y={y + height * 0.36} r={width / 18} />
        <Corners x={cx + width * 0.24} y={y + height * 0.36} size={width / 9.5} width={2.2} />
        <ellipse cx={cx} cy={ground + height * 0.62} rx={width * 0.9} ry={height * 0.66} fill="var(--snow)" />
      </g>
    </>
  )
}

function LaptopComputer() {
  return (
    <Svg>
      <rect x="72" y="36" width="176" height="114" rx="12" fill="var(--high)" stroke="var(--lilac)" strokeWidth="3" />
      <ScreenSky x={80} y={44} width={160} height={98} id="laptop-screen" />
      <path d="M52 152 H268 L256 166 H64 Z" fill="var(--high)" stroke="var(--lilac)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M142 152 H178" stroke="var(--lilac)" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
    </Svg>
  )
}

function LaptopPhone() {
  return (
    <Svg>
      <defs><clipPath id="phone-screen"><rect x="127" y="33" width="66" height="134" rx="9" /></clipPath></defs>
      <g transform="rotate(-6 160 100)">
        <rect x="122" y="28" width="76" height="144" rx="13" fill="var(--high)" stroke="var(--lilac)" strokeWidth="3" />
        <g clipPath="url(#phone-screen)">
          <rect x="127" y="33" width="66" height="134" fill="var(--zenith)" />
          <Shape x={152} y={72} scale={0.42} />
          <Jupiter x={170} y={104} r={8} />
          <Corners x={170} y={104} size={14} width={2.2} />
          <ellipse cx="160" cy="196" rx="70" ry="50" fill="var(--snow)" />
        </g>
        <rect x="151" y="38" width="18" height="5" rx="2.5" fill="var(--high)" />
      </g>
    </Svg>
  )
}



// OPTIONS

const TITLE = 'Star dome'
const LINE = 'Find your way around tonight’s sky.'

const CHOICES = [
  { letter: '0', name: 'Today’s pictures', line: 'The two you have now, for comparison: a busy scene with a card, and the phone in the hills.', Computer: DomeScene, Mobile: PhoneScene },
  { letter: '1', name: 'Round window', line: 'One centered object on a plain background, like Moon map and Printable charts. Computers get a round window of sky with the hills inside it. Phones get the whole phone, upright.', Computer: WindowComputer, Mobile: WindowPhone },
  { letter: '2', name: 'Smooth hills', line: 'A calm scene like Space station passes and Aurora: the same smooth hills, no pine tree, fewer and softer stars. A big teal shape and Jupiter in its corners, or the phone rising from the hills.', Computer: HillsComputer, Mobile: HillsPhone },
  { letter: '3', name: 'Dome lines', line: 'Thin line drawing like the Solar system view: the dome as a curve over a round floor, Jupiter in its corners. On phones, the phone on that floor points a dotted line at Jupiter.', Computer: LinesComputer, Mobile: LinesPhone },
  { letter: '4', name: 'Laptop and phone', line: 'The device itself, showing the same little sky: a laptop on computers and a phone on phones, each with the teal shape, Jupiter in corners and a snowy horizon.', Computer: LaptopComputer, Mobile: LaptopPhone },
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
            <span className="label">On a computer</span>
            <ul><Tile title={TITLE} line={LINE} Scene={choice.Computer} /></ul>
          </div>

          <div>
            <span className="label">On a phone</span>
            <ul className="phone"><Tile title={TITLE} line={LINE} Scene={choice.Mobile} /></ul>
          </div>

          <ul className="neighbours">
            <Tile title={TITLE} line={LINE} Scene={choice.Computer} />
            <Tile title="Photo star finder" line="Share a night photo and we’ll name what’s in it." Scene={PhotoScene} />
            <Tile title="Solar system view" line="See where the planets are around the Sun." Scene={SolarSystemScene} />
          </ul>
        </section>
      ))}
    </div>
  )
}



// PAGE

function Sheet() {
  return (
    <main className="sheet">
      <h1>Star dome tile: computer and phone pictures</h1>
      <p>One Star dome tile, with one picture on computers and another on phones. Four matching pairs, each shown at both sizes and in its row next to the Photo star finder and Solar system view.</p>
      <Options />
    </main>
  )
}

createRoot(document.getElementById('root')).render(<Sheet />)
