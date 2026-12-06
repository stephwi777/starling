import { createRoot } from 'react-dom/client'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/pages/Tools.css'
import { PlanetIcon } from '../src/components/sky-icons/planets.jsx'
import PhotoScene from '../src/components/tools/PhotoScene.jsx'
import SolarSystemScene from '../src/components/tools/SolarSystemScene.jsx'



// SHAPES

const W = [[-44, -10], [-22, 8], [0, -6], [22, 10], [44, -14]]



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



// PHONE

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



// EARLIER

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

// FRAMES

function Laptop({ id, children }) {
  return (
    <>
      <defs><clipPath id={id}><rect x="80" y="44" width="160" height="98" rx="6" /></clipPath></defs>
      <rect x="72" y="36" width="176" height="114" rx="12" fill="var(--high)" stroke="var(--lilac)" strokeWidth="3" />
      <rect x="80" y="44" width="160" height="98" rx="6" fill="var(--zenith)" />
      <g clipPath={`url(#${id})`}>{children}</g>
      <path d="M52 152 H268 L256 166 H64 Z" fill="var(--high)" stroke="var(--lilac)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M142 152 H178" stroke="var(--lilac)" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
    </>
  )
}

function Monitor({ id, children }) {
  return (
    <>
      <defs><clipPath id={id}><rect x="70" y="34" width="180" height="104" rx="6" /></clipPath></defs>
      <path d="M150 146 L146 166 H174 L170 146 Z" fill="var(--high)" stroke="var(--lilac)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M126 168 H194" stroke="var(--lilac)" strokeWidth="4" strokeLinecap="round" />
      <rect x="62" y="26" width="196" height="120" rx="12" fill="var(--high)" stroke="var(--lilac)" strokeWidth="3" />
      <rect x="70" y="34" width="180" height="104" rx="6" fill="var(--zenith)" />
      <g clipPath={`url(#${id})`}>{children}</g>
    </>
  )
}

function South({ x, y, r = 7 }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill="var(--beak)" />
      <text x={x} y={y + r * 0.42} textAnchor="middle" fill="var(--ink)" fontFamily="var(--font-body)" fontSize={r * 1.25} fontWeight="900">S</text>
    </>
  )
}



// DOMES

function GlassDome() {
  return (
    <Svg>
      <ellipse cx="160" cy="150" rx="118" ry="22" fill="var(--high)" />
      <path d="M42 150 A118 108 0 0 1 278 150 Z" fill="var(--zenith)" />
      <path d="M42 150 A118 108 0 0 1 278 150" fill="none" stroke="var(--lilac)" strokeWidth="2.6" />
      <path d="M42 150 A118 22 0 0 0 278 150" fill="none" stroke="var(--lilac)" strokeWidth="2.6" />
      <Dots list={[[92, 120, 1], [150, 64, 1.2], [246, 120, 1], [180, 126, 0.9]]} opacity={0.5} />
      <Shape x={118} y={92} scale={0.72} />
      <Jupiter x={208} y={86} r={10} />
      <Corners x={208} y={86} size={18} />
    </Svg>
  )
}

function GridDome() {
  return (
    <Svg>
      <ellipse cx="160" cy="150" rx="118" ry="22" fill="var(--high)" />
      <path d="M42 150 A118 108 0 0 1 278 150" fill="none" stroke="var(--lilac)" strokeWidth="2.4" opacity="0.7" />
      <path d="M58 116 A102 17 0 0 0 262 116" fill="none" stroke="var(--lilac)" strokeWidth="1.8" strokeDasharray="2 7" strokeLinecap="round" opacity="0.6" />
      <path d="M92 76 A68 11 0 0 0 228 76" fill="none" stroke="var(--lilac)" strokeWidth="1.8" strokeDasharray="2 7" strokeLinecap="round" opacity="0.6" />
      <path d="M160 42 V172" stroke="var(--lilac)" strokeWidth="1.8" strokeDasharray="2 7" strokeLinecap="round" opacity="0.6" />
      <path d="M42 150 A118 22 0 0 0 278 150" fill="none" stroke="var(--lilac)" strokeWidth="2.4" opacity="0.7" />
      <Jupiter x={212} y={96} r={10} />
      <Corners x={212} y={96} size={18} />
      <South x={160} y={172} />
    </Svg>
  )
}



// SCREENS

function LaptopTwin() {
  return (
    <Svg>
      <Laptop id="twin">
        <Dots list={[[104, 64, 1], [214, 60, 1.1], [112, 118, 0.9], [222, 114, 1]]} opacity={0.35} />
        <Jupiter x={160} y={82} r={11} />
        <Corners x={160} y={82} size={19} />
        <Faint x={160} y={124} />
      </Laptop>
    </Svg>
  )
}

function LaptopLines() {
  return (
    <Svg>
      <Laptop id="lines">
        <ellipse cx="160" cy="124" rx="62" ry="10" fill="var(--high)" />
        <path d="M98 124 A62 58 0 0 1 222 124" fill="none" stroke="var(--lilac)" strokeWidth="2" opacity="0.8" />
        <path d="M98 124 A62 10 0 0 0 222 124" fill="none" stroke="var(--lilac)" strokeWidth="2" opacity="0.8" />
        <path d="M118 100 A42 7 0 0 0 202 100" fill="none" stroke="var(--lilac)" strokeWidth="1.4" strokeDasharray="2 5" strokeLinecap="round" opacity="0.6" />
        <Jupiter x={186} y={88} r={7} />
        <Corners x={186} y={88} size={12} width={2} />
      </Laptop>
    </Svg>
  )
}

function MonitorHorizon() {
  return (
    <Svg>
      <Monitor id="monitor">
        <Dots list={[[92, 52, 1], [236, 50, 1.1], [124, 104, 0.9], [200, 60, 0.9]]} opacity={0.5} />
        <Shape x={124} y={74} scale={0.66} />
        <Jupiter x={204} y={82} r={9} />
        <Corners x={204} y={82} size={16} width={2.2} />
        <path d="M60 140 Q160 104 260 140" fill="none" stroke="var(--lilac)" strokeWidth="2.4" opacity="0.8" />
        <South x={160} y={128} r={6} />
      </Monitor>
    </Svg>
  )
}

function LaptopHorizon() {
  return (
    <Svg>
      <Laptop id="horizon">
        <Dots list={[[100, 58, 1], [228, 56, 1.1], [130, 106, 0.9], [206, 64, 0.9]]} opacity={0.5} />
        <Shape x={130} y={80} scale={0.6} />
        <Jupiter x={202} y={86} r={9} />
        <Corners x={202} y={86} size={16} width={2.2} />
        <path d="M70 146 Q160 108 250 146" fill="none" stroke="var(--lilac)" strokeWidth="2.4" opacity="0.8" />
        <South x={160} y={133} r={6} />
      </Laptop>
    </Svg>
  )
}



// OPTIONS

const TITLE = 'Star dome'
const LINE = 'Find your way around tonight’s sky.'

const CHOICES = [
  { letter: '3', name: 'Dome lines', line: 'From last time, for comparison.', Computer: LinesComputer },
  { letter: '4', name: 'Laptop', line: 'From last time, for comparison.', Computer: LaptopComputer },
  { letter: 'a', name: 'Glass dome', line: 'The dome filled in with night sky, sitting on a round floor, with the teal shape and Jupiter in its corners inside.', Computer: GlassDome },
  { letter: 'b', name: 'Dome grid', line: 'Only lines, like the Solar system view: the dome with dotted height rings and a center line, Jupiter in corners, and the dome’s yellow S badge on the floor.', Computer: GridDome },
  { letter: 'c', name: 'Laptop twin', line: 'The laptop shows exactly what the phone picture shows: Jupiter in teal corners, faint stars and two soft lines. The two tiles become a matching pair.', Computer: LaptopTwin },
  { letter: 'd', name: 'Laptop with a dome', line: 'Mixes 3 and 4: the laptop screen shows the little line-drawn dome with Jupiter in its corners.', Computer: LaptopLines },
  { letter: 'e', name: 'Screen with a horizon', line: 'A desktop screen like the real Star dome: a thin curved horizon line instead of hills, the teal shape, Jupiter in corners and the yellow S badge.', Computer: MonitorHorizon },
  { letter: 'f', name: 'Laptop with a horizon', line: 'The same idea on the laptop: thin curved horizon, teal shape, Jupiter in corners and the S badge.', Computer: LaptopHorizon },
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
            <span className="label">On a phone (your pick)</span>
            <ul className="phone"><Tile title={TITLE} line={LINE} Scene={WindowPhone} /></ul>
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
      <h1>Star dome tile: more computer pictures</h1>
      <p>Six more computer pictures built on the dome and the laptop, with no hills. Each sits next to the phone picture you picked (1) and in its row next to the Photo star finder and Solar system view.</p>
      <Options />
    </main>
  )
}

createRoot(document.getElementById('root')).render(<Sheet />)
