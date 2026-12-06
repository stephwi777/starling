import { createRoot } from 'react-dom/client'
import { useId } from 'react'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/App.css'
import { PlanetIcon } from '../src/components/sky-icons/planets.jsx'
import { Earth, MilkyWay } from '../src/components/ui/icons.jsx'
import { SmallPine, TallPine } from '../src/components/sky/Ground.jsx'
import { MoonShape } from '../src/components/tonight/Icons.jsx'
import { BookScene, ElevatorScene, GalaxyScene, OrbitScene } from '../src/components/learn/ShelfScenes.jsx'



// PARTS

const STARS = [[22, 26, 1], [64, 14, 1.4], [108, 44, 0.9], [150, 18, 1], [206, 34, 1.5], [254, 12, 1], [292, 50, 0.9], [36, 70, 0.9], [184, 80, 0.8], [280, 92, 1]]

function Stars({ below = 180 }) {
  return STARS.filter(([, y]) => y < below).map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="var(--frost)" opacity={r > 1.2 ? 0.9 : 0.55} />)
}

function Sparkle({ x, y, r, color }) {
  return <path d={`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`} fill={color} />
}

function Art({ children, fill }) {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="180" fill={fill} />
      {children}
    </svg>
  )
}

function Pod({ x, y }) {
  return (
    <g className="sc-pod" transform={`translate(${x} ${y})`}>
      <rect x="-6" y="-27" width="12" height="8" rx="3" fill="var(--bronze)" />
      <rect x="-6" y="19" width="12" height="8" rx="3" fill="var(--bronze)" />
      <rect x="-17" y="-21" width="34" height="42" rx="13" fill="var(--beak)" />
      <circle cy="-2" r="8.5" fill="var(--ink)" />
      <circle cx="-3" cy="-5" r="2.2" fill="var(--frost)" opacity="0.7" />
      <path d="M-9 13 H9" stroke="var(--bronze)" strokeWidth="3" strokeLinecap="round" />
    </g>
  )
}

function Probe({ x, y, angle }) {
  return (
    <g className="sc-probe" transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path d="M6 0 H34" stroke="var(--mist)" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="30" y="-4" width="9" height="8" rx="2" fill="var(--mist)" />
      <path d="M-4 -8 L-4 -22" stroke="var(--mist)" strokeWidth="2" strokeLinecap="round" />
      <rect x="-6" y="-6" width="14" height="12" rx="3" fill="var(--star-blue)" />
      <circle cx="-14" r="14" fill="var(--frost)" />
      <circle cx="-14" r="5" fill="var(--star-blue)" />
    </g>
  )
}

function Pine({ x, y, s = 1 }) {
  return <path d={`M${x} ${y - 30 * s} L${x + 11 * s} ${y - 10 * s} H${x + 5 * s} L${x + 14 * s} ${y} H${x - 14 * s} L${x - 5 * s} ${y - 10 * s} H${x - 11 * s} Z`} fill="var(--wing)" />
}

function Galaxy({ glow = true }) {
  return (
    <g transform="rotate(-20)">
      <ellipse rx="90" ry="30" fill="var(--lilac)" opacity="0.15" />
      <ellipse rx="64" ry="21" fill="var(--lilac)" opacity="0.28" />
      <g fill="none" stroke="var(--lilac)" strokeWidth="5" strokeLinecap="round">
        <path d="M-22 -9 C10 -27 58 -23 72 -4" />
        <path d="M22 9 C-10 27 -58 23 -72 4" />
      </g>
      <g fill="var(--frost)">
        <circle cx="40" cy="-19" r="1.6" />
        <circle cx="-48" cy="17" r="1.4" />
        <circle cx="62" cy="-10" r="1.1" />
        <circle cx="-30" cy="20" r="1" />
      </g>
      {glow && <ellipse rx="30" ry="13" fill="var(--star-cream)" opacity="0.35" />}
      <ellipse rx="19" ry="8.5" fill="var(--star-cream)" />
    </g>
  )
}



// PLAY: SPACE ELEVATOR

function ElevatorA() {
  const id = useId()

  return (
    <Art fill="var(--moonlit-top)">
      <rect y="60" width="320" height="120" fill="var(--moonlit-middle)" />
      <rect y="108" width="320" height="72" fill="var(--moonlit-low)" />
      <Stars below={100} />
      <g transform="translate(62 38)"><MoonShape angle={70} r={12} /></g>

      <g transform="translate(252 44) rotate(-18)">
        <rect x="-15" y="-3" width="10" height="6" rx="1.5" fill="var(--star-blue)" />
        <rect x="5" y="-3" width="10" height="6" rx="1.5" fill="var(--star-blue)" />
        <rect x="-5" y="-5" width="10" height="10" rx="2.5" fill="var(--frost)" />
      </g>

      <circle cx="160" cy="540" r="408" fill="var(--star-blue)" opacity="0.18" />
      <clipPath id={id}><circle cx="160" cy="540" r="400" /></clipPath>
      <g clipPath={`url(#${id})`}>
        <circle cx="160" cy="540" r="400" fill="var(--earth-sea)" />
        <path d="M40 150 C70 140 110 146 120 160 C100 172 60 170 40 150 Z M210 146 C240 136 290 142 300 158 C270 170 230 166 210 146 Z" fill="var(--earth-land)" />
        <path d="M90 146 C96 140 110 140 114 146 Z M236 150 C242 144 256 144 262 150 Z" fill="var(--frost)" opacity="0.8" />
      </g>

      <path d="M160 0 V142" stroke="var(--mist)" strokeWidth="2.5" />
      <g stroke="var(--mist)" strokeWidth="2" strokeLinecap="round" opacity="0.5">
        {[124, 104, 50, 30, 10].map(y => <path key={y} d={`M150 ${y} H155`} />)}
      </g>
      <Pod x={160} y={78} />
    </Art>
  )
}

function ElevatorB() {
  return (
    <Art fill="var(--moonlit-middle)">
      <Stars />
      <circle cx="250" cy="48" r="46" fill="var(--moon)" opacity="0.08" />
      <g transform="translate(250 48)">
        <MoonShape angle={150} r={32} />
        <g fill="var(--crater)">
          <circle cx="10" cy="-12" r="5" />
          <circle cx="18" cy="10" r="3.5" />
          <circle cx="2" cy="18" r="2.5" />
        </g>
      </g>

      <path d="M112 0 V152" stroke="var(--mist)" strokeWidth="2.5" />
      <g className="sc-speed" stroke="var(--frost)" strokeWidth="3" strokeLinecap="round" opacity="0.45">
        <path d="M102 108 V122" />
        <path d="M122 108 V122" />
        <path d="M112 114 V134" />
      </g>
      <Pod x={112} y={74} />

      <path d="M0 150 C80 134 240 134 320 150 V180 H0 Z" fill="var(--snow)" />
      <Pine x={42} y={156} s={0.9} />
      <Pine x={64} y={158} s={0.7} />
      <Pine x={248} y={156} s={1} />
      <Pine x={276} y={160} s={0.75} />
    </Art>
  )
}



// FLY: EYES ON THE SOLAR SYSTEM

function OrbitA() {
  const id = useId()

  return (
    <Art fill="var(--horizon)">
      <Stars />
      <path d="M214 66 C176 84 150 30 96 24" fill="none" stroke="var(--mist)" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="0.1 8" opacity="0.7" />

      <g transform="translate(104 116) rotate(-16)">
        <path d="M-72 0 A72 18 0 0 1 72 0" fill="none" stroke="var(--bronze)" strokeWidth="8" />
        <path d="M-58 0 A58 13 0 0 1 58 0" fill="none" stroke="var(--crater)" strokeWidth="3" opacity="0.8" />
        <clipPath id={id}><circle r="38" /></clipPath>
        <g clipPath={`url(#${id})`}>
          <circle r="38" fill="var(--saturn)" />
          <rect x="-40" y="-20" width="80" height="7" fill="var(--jupiter)" />
          <rect x="-40" y="2" width="80" height="10" fill="var(--bronze)" opacity="0.45" />
        </g>
        <path d="M-72 0 A72 18 0 0 0 72 0" fill="none" stroke="var(--bronze)" strokeWidth="8" />
        <path d="M-58 0 A58 13 0 0 0 58 0" fill="none" stroke="var(--crater)" strokeWidth="3" opacity="0.8" />
      </g>

      <circle cx="196" cy="148" r="6" fill="var(--bronze)" />
      <Probe x={238} y={58} angle={-24} />
    </Art>
  )
}

function OrbitB() {
  return (
    <Art fill="var(--horizon)">
      <Stars />
      <g fill="none" stroke="var(--mist)" strokeOpacity="0.25" strokeWidth="2.5">
        <circle cx="-10" cy="90" r="110" />
        <circle cx="-10" cy="90" r="172" />
        <circle cx="-10" cy="90" r="244" />
      </g>

      <g stroke="var(--beak)" strokeWidth="5" strokeLinecap="round">
        {[-60, -30, 0, 30, 60].map(angle => {
          const a = (angle * Math.PI) / 180

          return <path key={angle} d={`M${-10 + 60 * Math.cos(a)} ${90 + 60 * Math.sin(a)} L${-10 + 72 * Math.cos(a)} ${90 + 72 * Math.sin(a)}`} />
        })}
      </g>
      <circle cx="-10" cy="90" r="50" fill="var(--beak)" />

      <path d="M104 54 C170 30 214 150 268 126" fill="none" stroke="var(--mist)" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="0.1 8" opacity="0.8" />
      <Earth x={93} y={52} r={10} />
      <g transform="translate(150 146) scale(1.4)"><PlanetIcon name="Mars" /></g>
      <g transform="translate(232 52) scale(2.1)"><PlanetIcon name="Jupiter" /></g>
      <Probe x={280} y={122} angle={-14} />
    </Art>
  )
}



// HELP: GALAXY ZOO

function GalaxyA() {
  const id = useId()

  return (
    <Art fill="var(--moonlit-middle)">
      <Stars />
      <g transform="translate(116 88)"><Galaxy /></g>

      <g className="sc-lens">
        <clipPath id={id}><circle cx="222" cy="106" r="31" /></clipPath>
        <g clipPath={`url(#${id})`}>
          <rect x="190" y="74" width="64" height="64" fill="var(--moonlit-low)" />
          <g transform="translate(222 106) scale(1.9) translate(-40 6)"><Galaxy glow={false} /></g>
        </g>
        <path d="M244 128 L272 156" stroke="var(--bronze)" strokeWidth="13" strokeLinecap="round" />
        <circle cx="222" cy="106" r="31" fill="none" stroke="var(--beak)" strokeWidth="9" />
        <path d="M206 92 A20 20 0 0 1 220 84" fill="none" stroke="var(--frost)" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
      </g>
    </Art>
  )
}

function Card({ x, y, angle, size = 1, children, picked }) {
  return (
    <g className="sc-card" transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}>
      <rect x="-40" y="-50" width="80" height="100" rx="14" fill="var(--high)" />
      <rect x="-32" y="-42" width="64" height="58" rx="9" fill="var(--moonlit-top)" />
      <g transform="translate(0 -13)">{children}</g>
      <path d="M-20 31 H20" stroke="var(--mist)" strokeWidth="5" strokeLinecap="round" opacity="0.45" />
      {picked && (
        <g transform="translate(34 -44)">
          <circle r="13" fill="var(--teal)" />
          <path d="M-5 0 L-1.5 4 L5.5 -4" fill="none" stroke="var(--ink)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  )
}

function GalaxyB() {
  return (
    <Art fill="var(--moonlit-low)">
      <Stars below={30} />
      <Card x={84} y={98} angle={-10}>
        <ellipse rx="22" ry="14" fill="var(--lilac)" opacity="0.3" />
        <ellipse rx="13" ry="8" fill="var(--star-cream)" opacity="0.55" />
        <ellipse rx="6" ry="4" fill="var(--star-cream)" />
      </Card>
      <Card x={236} y={98} angle={10}>
        <circle cx="-8" cy="-4" r="10" fill="var(--lilac)" opacity="0.35" />
        <circle cx="8" cy="5" r="8" fill="var(--lilac)" opacity="0.3" />
        <circle cx="-2" cy="8" r="5" fill="var(--teal)" opacity="0.35" />
        <circle cx="-6" cy="-4" r="2" fill="var(--star-cream)" />
        <circle cx="9" cy="4" r="1.6" fill="var(--frost)" />
      </Card>
      <Card x={160} y={88} angle={0} size={1.14} picked>
        <g transform="scale(0.4)"><Galaxy /></g>
      </Card>
    </Art>
  )
}



// READ: NASA SPACE PLACE

function BookA() {
  return (
    <Art fill="var(--raised)">
      <Sparkle x={104} y={44} r={7} color="var(--frost)" />
      <Sparkle x={222} y={34} r={9} color="var(--teal)" />
      <Sparkle x={240} y={78} r={6} color="var(--frost)" />
      <Sparkle x={86} y={84} r={9} color="var(--beak)" />

      <path d="M160 116 C128 102 90 104 62 114 V162 C90 154 128 154 160 168 C192 154 230 154 258 162 V114 C230 104 192 102 160 116 Z" fill="var(--teal)" transform="translate(0 6)" />
      <path d="M160 112 C130 98 94 100 68 110 V160 C94 150 130 150 160 164 Z" fill="var(--moon)" />
      <path d="M160 112 C190 98 226 100 252 110 V160 C226 150 190 150 160 164 Z" fill="var(--star-cream)" />
      <path d="M150 166 V182 L156 177 L162 182 V168" fill="var(--mars)" />

      <g fill="none" stroke="var(--snow-shade)" strokeWidth="3" strokeLinecap="round">
        <path d="M84 124 C102 118 122 118 140 124" />
        <path d="M84 138 C102 132 122 132 140 138" />
        <path d="M84 152 C98 146 112 146 124 150" />
      </g>

      <ellipse cx="160" cy="104" rx="46" ry="10" fill="var(--glow-gold)" opacity="0.16" />
      <g fill="none" stroke="var(--frost)" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="0.1 7" opacity="0.6">
        <path d="M142 108 C136 96 140 86 146 80" />
        <path d="M178 108 C184 96 180 86 174 80" />
      </g>
      <g className="sc-popup">
        <g transform="translate(160 64) scale(3)"><PlanetIcon name="Saturn" /></g>
      </g>
    </Art>
  )
}

function BookB() {
  return (
    <Art fill="var(--raised)">
      <rect y="146" width="320" height="34" fill="var(--horizon)" />
      <Sparkle x={118} y={36} r={9} color="var(--beak)" />
      <Sparkle x={150} y={60} r={5} color="var(--frost)" />

      <g>
        <rect x="38" y="122" width="108" height="24" rx="5" fill="var(--teal)" />
        <rect x="134" y="126" width="8" height="16" rx="2" fill="var(--star-cream)" />
        <rect x="50" y="98" width="92" height="24" rx="5" fill="var(--lilac)" />
        <rect x="130" y="102" width="8" height="16" rx="2" fill="var(--star-cream)" />
        <rect x="44" y="74" width="98" height="24" rx="5" fill="var(--beak)" />
        <rect x="130" y="78" width="8" height="16" rx="2" fill="var(--star-cream)" />
        <Sparkle x={70} y={86} r={5} color="var(--ink)" />
        <path d="M62 134 H96" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" opacity="0.35" />
      </g>

      <g className="sc-screen">
        <rect x="226" y="132" width="14" height="16" fill="var(--ink)" />
        <rect x="206" y="144" width="54" height="6" rx="3" fill="var(--ink)" />
        <rect x="170" y="44" width="126" height="92" rx="14" fill="var(--ink)" />
        <rect x="178" y="52" width="110" height="76" rx="8" fill="var(--moonlit-middle)" />
        <circle cx="198" cy="66" r="1.2" fill="var(--frost)" />
        <circle cx="272" cy="112" r="1" fill="var(--frost)" opacity="0.7" />
        <Earth x={262} y={74} r={13} />
        <circle className="sc-play" cx="226" cy="98" r="15" fill="var(--teal)" />
        <path d="M220 89 L235 98 L220 107 Z" fill="var(--ink)" />
      </g>
    </Art>
  )
}



// FINAL PARTS

function Tall({ x, y, height, color }) {
  const s = height / 86

  return <g transform={`translate(${x - 30 * s} ${y - 84 * s}) scale(${s})`}><TallPine color={color} /></g>
}

function Small({ x, y, height, color }) {
  const s = height / 25

  return <g transform={`translate(${x} ${y - 13.5 * s}) scale(${s})`}><SmallPine color={color} /></g>
}

function YellowCabin({ x, y }) {
  return (
    <g className="sc-pod" transform={`translate(${x} ${y})`}>
      <path d="M0 -150 V-36" stroke="var(--mist)" strokeWidth="2.5" />
      <rect x="-5" y="-38" width="10" height="6" rx="1.5" fill="var(--bronze)" />
      <path
        d="M-19 -28 H19 A3 3 0 0 1 22 -25 V25 A3 3 0 0 1 19 28 H-19 A3 3 0 0 1 -22 25 V-25 A3 3 0 0 1 -19 -28 Z M-15 -21 V20 H15 V-21 Z"
        fill="var(--beak)"
        fillRule="evenodd"
      />
      <path d="M-15 6 H15" stroke="var(--bronze)" strokeWidth="2.5" />
      <rect x="-26" y="-34" width="52" height="7" rx="2" fill="var(--bronze)" />
      <rect x="-26" y="26" width="52" height="6" rx="2" fill="var(--bronze)" />
    </g>
  )
}

function ElevatorMoon() {
  return (
    <Art fill="var(--moonlit-middle)">
      <Stars />
      <circle cx="250" cy="48" r="46" fill="var(--moon)" opacity="0.08" />
      <g transform="translate(250 48)">
        <MoonShape angle={150} r={32} />
        <g fill="var(--crater)">
          <circle cx="10" cy="-12" r="5" />
          <circle cx="18" cy="10" r="3.5" />
          <circle cx="2" cy="18" r="2.5" />
        </g>
      </g>

      <g className="sc-speed" stroke="var(--frost)" strokeWidth="3" strokeLinecap="round" opacity="0.45">
        <path d="M102 112 V126" />
        <path d="M122 112 V126" />
        <path d="M112 118 V138" />
      </g>
      <YellowCabin x={112} y={72} />

      <path d="M0 150 C80 134 240 134 320 150 V180 H0 Z" fill="var(--snow)" />
      <Tall x={42} y={157} height={36} color="var(--wing)" />
      <Small x={66} y={157} height={22} color="var(--wing)" />
      <Tall x={250} y={156} height={40} color="var(--wing)" />
      <Small x={278} y={159} height={24} color="var(--wing)" />
    </Art>
  )
}



// DETAILED GALAXY

function seeded(seed) {
  let s = seed

  return () => {
    s = (s * 16807) % 2147483647

    return (s - 1) / 2147483646
  }
}

const SPIRAL = { a: 6, b: 0.4, start: 0.2, end: 6.6 }

function spiralPoint(t, phase) {
  const r = SPIRAL.a * Math.exp(SPIRAL.b * t)

  return [r * Math.cos(t + phase), r * Math.sin(t + phase)]
}

function arm(phase, width, end = SPIRAL.end, start = SPIRAL.start, squash = 1) {
  const left = []
  const right = []
  const point = t => {
    const [x, y] = spiralPoint(t, phase)

    return [x, y * squash]
  }

  for (let t = start; t <= end; t += 0.08) {
    const [x, y] = point(t)
    const [nx, ny] = point(t + 0.01)
    const length = Math.hypot(nx - x, ny - y)
    const u = (t - start) / (end - start)
    const w = (width / 2) * Math.sin(Math.PI * u) ** 0.6
    const ox = (-(ny - y) / length) * w
    const oy = ((nx - x) / length) * w

    left.push(`${(x + ox).toFixed(1)} ${(y + oy).toFixed(1)}`)
    right.unshift(`${(x - ox).toFixed(1)} ${(y - oy).toFixed(1)}`)
  }

  return `M${left.join(' L')} L${right.join(' L')} Z`
}

const ARMS = [0, Math.PI]
const CLUSTER_COLORS = ['var(--glow-pink)', 'var(--star-blue)', 'var(--frost)', 'var(--glow-pink)', 'var(--star-blue)']

const CLUSTERS = (() => {
  const random = seeded(7)

  return Array.from({ length: 150 }, () => {
    const t = 1.2 + random() * 5.3
    const [x, y] = spiralPoint(t + (random() - 0.5) * 0.3, ARMS[Math.floor(random() * 2)])
    const spread = 1 + (random() - 0.5) * 0.16

    return { x: x * spread, y: y * spread, r: 0.8 + random() * 1.8, color: CLUSTER_COLORS[Math.floor(random() * CLUSTER_COLORS.length)], opacity: 0.55 + random() * 0.45 }
  })
})()

function GalaxyArt({ id }) {
  return (
    <g transform="translate(116 90) rotate(-20) scale(1.18 0.62)">
      <circle r="100" fill="var(--lilac)" opacity="0.22" filter={`url(#${id}-soft)`} />
      <circle r="88" fill={`url(#${id}-disk)`} />
      {ARMS.map(phase => <path key={`s${phase}`} d={arm(phase + Math.PI / 2, 18, 5.2)} fill="var(--star-blue)" opacity="0.18" filter={`url(#${id}-blur)`} />)}
      {ARMS.map(phase => <path key={`w${phase}`} d={arm(phase, 44)} fill="var(--neptune)" opacity="0.4" filter={`url(#${id}-blur)`} />)}
      {ARMS.map(phase => <path key={`m${phase}`} d={arm(phase, 22)} fill="var(--star-blue)" opacity="0.55" filter={`url(#${id}-fine)`} />)}
      {ARMS.map(phase => <path key={`d${phase}`} d={arm(phase - 0.42, 7, 5.8)} fill="var(--ink)" opacity="0.45" filter={`url(#${id}-fine)`} />)}
      {ARMS.map(phase => <path key={`b${phase}`} d={arm(phase, 7)} fill="var(--frost)" opacity="0.7" />)}
      {CLUSTERS.map((c, index) => <circle key={index} cx={c.x.toFixed(1)} cy={c.y.toFixed(1)} r={c.r.toFixed(2)} fill={c.color} opacity={c.opacity.toFixed(2)} />)}
      <circle r="36" fill={`url(#${id}-core)`} />
      <circle r="8" fill="var(--star-cream)" />
    </g>
  )
}

function GalaxyDetailed() {
  const id = useId().replace(/:/g, '')

  return (
    <Art fill="var(--moonlit-middle)">
      <defs>
        <filter id={`${id}-blur`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.5" /></filter>
        <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8" /></filter>
        <filter id={`${id}-fine`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="0.8" /></filter>
        <radialGradient id={`${id}-disk`}>
          <stop offset="0" stopColor="var(--star-blue)" stopOpacity="0.5" />
          <stop offset="1" stopColor="var(--star-blue)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-core`}>
          <stop offset="0" stopColor="var(--star-cream)" />
          <stop offset="0.35" stopColor="var(--glow-gold)" stopOpacity="0.8" />
          <stop offset="0.7" stopColor="var(--bronze)" stopOpacity="0.25" />
          <stop offset="1" stopColor="var(--bronze)" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-lens`}><circle cx="152" cy="64" r="31" /></clipPath>
      </defs>

      <Stars />
      <GalaxyArt id={id} />

      <g className="sc-lens">
        <g clipPath={`url(#${id}-lens)`}>
          <rect x="120" y="32" width="64" height="64" fill="var(--moonlit-middle)" />
          <g transform="translate(152 64) scale(1.9) translate(-148 -54)"><GalaxyArt id={id} /></g>
        </g>
        <path d="M178 90 L206 118" stroke="var(--bronze)" strokeWidth="13" strokeLinecap="round" />
        <circle cx="152" cy="64" r="31" fill="none" stroke="var(--beak)" strokeWidth="9" />
        <path d="M136 50 A20 20 0 0 1 150 42" fill="none" stroke="var(--frost)" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
      </g>
    </Art>
  )
}

function Cabin({ x, y }) {
  return (
    <g className="sc-pod" transform={`translate(${x} ${y})`}>
      <rect x="-32" y="-46" width="64" height="14" rx="7" fill="var(--earth-sea)" />
      <rect x="-7" y="-42" width="14" height="5" rx="2.5" fill="var(--frost)" />
      <rect x="-29" y="-33" width="58" height="72" fill="var(--neptune)" opacity="0.55" />
      <path d="M-22 -26 L-12 -26 L-22 -14 Z" fill="var(--frost)" opacity="0.25" />

      <circle cy="-10" r="9.5" fill="var(--frost)" stroke="var(--ink)" strokeWidth="1.6" />
      <circle cx="-3.4" cy="-10" r="1.5" fill="var(--ink)" />
      <circle cx="3.4" cy="-10" r="1.5" fill="var(--ink)" />
      <path d="M-3 22 V31 M3 22 V31" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
      <rect x="-7.5" y="1" width="15" height="22" rx="5" fill="var(--mars)" />
      <circle cy="10" r="1" fill="var(--ink)" />
      <circle cy="16" r="1" fill="var(--ink)" />
      <rect x="-9" y="-1" width="18" height="5" rx="2.5" fill="var(--teal)" />
      <rect x="3" y="1" width="5" height="12" rx="2.5" fill="var(--teal)" />

      <rect x="-29" y="-33" width="58" height="72" fill="none" stroke="var(--earth-sea)" strokeWidth="6" strokeLinejoin="round" />
      <rect x="-32" y="38" width="64" height="7" rx="3" fill="var(--earth-sea)" />
    </g>
  )
}



// FINAL PICTURES

function ElevatorFinal() {
  return (
    <Art fill="var(--moonlit-middle)">
      <Stars />
      <circle cx="250" cy="48" r="46" fill="var(--moon)" opacity="0.08" />
      <g transform="translate(250 48)">
        <MoonShape angle={150} r={32} />
        <g fill="var(--crater)">
          <circle cx="10" cy="-12" r="5" />
          <circle cx="18" cy="10" r="3.5" />
          <circle cx="2" cy="18" r="2.5" />
        </g>
      </g>

      <path d="M112 0 V150" stroke="var(--mist)" strokeWidth="2.5" />
      <g className="sc-speed" stroke="var(--frost)" strokeWidth="3" strokeLinecap="round" opacity="0.45">
        <path d="M98 126 V136" />
        <path d="M126 126 V136" />
      </g>
      <Cabin x={112} y={72} />

      <path d="M0 150 C80 134 240 134 320 150 V180 H0 Z" fill="var(--snow)" />
      <Tall x={40} y={154} height={44} />
      <Small x={66} y={154} height={28} />
      <Small x={236} y={153} height={24} />
      <Tall x={264} y={154} height={52} />
      <Small x={292} y={156} height={30} />
    </Art>
  )
}

function GalaxyFinal() {
  const id = useId()
  const galaxy = <g transform="translate(116 88) scale(6.4)"><MilkyWay /></g>

  return (
    <Art fill="var(--moonlit-middle)">
      <Stars />
      {galaxy}

      <g className="sc-lens">
        <clipPath id={id}><circle cx="222" cy="106" r="31" /></clipPath>
        <g clipPath={`url(#${id})`}>
          <rect x="190" y="74" width="64" height="64" fill="var(--moonlit-middle)" />
          <g transform="translate(222 106) scale(1.9) translate(-150 -80)">{galaxy}</g>
        </g>
        <path d="M248 132 L272 156" stroke="var(--bronze)" strokeWidth="13" strokeLinecap="round" />
        <circle cx="222" cy="106" r="31" fill="none" stroke="var(--beak)" strokeWidth="9" />
        <path d="M206 92 A20 20 0 0 1 220 84" fill="none" stroke="var(--frost)" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
      </g>
    </Art>
  )
}

function SpiralMilkyWay() {
  return (
    <g transform="translate(116 88) rotate(-18)">
      <ellipse rx="79" ry="33" fill="var(--neptune)" opacity="0.4" />
      <ellipse rx="61" ry="25" fill="var(--meteor-lilac)" opacity="0.75" />
      <ellipse rx="38" ry="16" fill="var(--meteor-rose)" />
      <g fill="color-mix(in srgb, var(--snow) 65%, var(--frost))" opacity="0.9">
        {ARMS.map(phase => <path key={phase} d={arm(phase, 6.5, 6.42, 1.6, 0.46)} />)}
      </g>
      <ellipse rx="18" ry="9.6" fill="var(--star-cream)" />
    </g>
  )
}

function GalaxySpiral() {
  return (
    <Art fill="var(--moonlit-middle)">
      <Stars />
      <SpiralMilkyWay />

      <g className="sc-lens">
        <path d="M248 132 L272 156" stroke="var(--bronze)" strokeWidth="13" strokeLinecap="round" />
        <circle cx="222" cy="106" r="31" fill="none" stroke="var(--beak)" strokeWidth="9" />
        <path d="M206 92 A20 20 0 0 1 220 84" fill="none" stroke="var(--frost)" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      </g>
    </Art>
  )
}

function BookFinal() {
  return (
    <Art fill="var(--raised)">
      <rect y="146" width="320" height="34" fill="var(--horizon)" />

      <rect x="38" y="122" width="108" height="24" rx="5" fill="var(--teal)" />
      <rect x="134" y="126" width="8" height="16" rx="2" fill="var(--star-cream)" />
      <path d="M62 134 H96" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" opacity="0.35" />
      <rect x="50" y="98" width="92" height="24" rx="5" fill="var(--lilac)" />
      <rect x="130" y="102" width="8" height="16" rx="2" fill="var(--star-cream)" />
      <rect x="44" y="74" width="98" height="24" rx="5" fill="var(--beak)" />
      <rect x="130" y="78" width="8" height="16" rx="2" fill="var(--star-cream)" />
      <path d="M58 86 H82" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" opacity="0.3" />

      <rect x="226" y="132" width="14" height="16" fill="var(--ink)" />
      <rect x="206" y="144" width="54" height="6" rx="3" fill="var(--ink)" />
      <rect x="170" y="44" width="126" height="92" rx="14" fill="var(--ink)" />
      <rect x="178" y="52" width="110" height="76" rx="8" fill="var(--moonlit-middle)" />
      <g className="sc-earth"><Earth x={233} y={82} r={20} /></g>

      <path d="M186 110 L196 116 L186 122 Z" fill="var(--teal)" />
      <rect x="204" y="114" width="74" height="4" rx="2" fill="var(--far-hills)" />
      <rect className="sc-progress" x="204" y="114" width="28" height="4" rx="2" fill="var(--teal)" />
      <circle className="sc-scrub" cx="232" cy="116" r="4.5" fill="var(--frost)" />
    </Art>
  )
}

const FINALS = [
  { title: 'Play with space', pick: 'Space Elevator', line: 'Ride from the ground to the edge of space, one floor at a time.', Scene: ElevatorMoon },
  { title: 'Fly through space', pick: 'Eyes on the Solar System', line: 'Ride along with real NASA spacecraft in 3D, right in your browser.', Scene: OrbitA },
  { title: 'Help real scientists: Milky Way icon', pick: 'Galaxy Zoo', line: 'Sort galaxies by shape for real research. No experience needed!', Scene: GalaxyFinal },
  { title: 'Help real scientists: spiral lines', pick: 'Galaxy Zoo', line: 'Sort galaxies by shape for real research. No experience needed!', Scene: GalaxySpiral },
  { title: 'Help real scientists: detailed galaxy', pick: 'Galaxy Zoo', line: 'Sort galaxies by shape for real research. No experience needed!', Scene: GalaxyDetailed },
  { title: 'Read and watch', pick: 'NASA Space Place', line: 'Games, crafts and short reads for kids (and grown-ups).', Scene: BookFinal },
]



// SHEET

const GROUPS = [
  { title: 'Play with space', pick: 'Space Elevator', line: 'Ride from the ground to the edge of space, one floor at a time.', current: ElevatorScene, options: [['A', 'Up from Earth', ElevatorA], ['B', 'Off to the Moon', ElevatorB]] },
  { title: 'Fly through space', pick: 'Eyes on the Solar System', line: 'Ride along with real NASA spacecraft in 3D, right in your browser.', current: OrbitScene, options: [['A', 'Saturn flyby', OrbitA], ['B', 'Leaving Earth', OrbitB]] },
  { title: 'Help real scientists', pick: 'Galaxy Zoo', line: 'Sort galaxies by shape for real research. No experience needed!', current: GalaxyScene, options: [['A', 'A closer look', GalaxyA], ['B', 'Sorting cards', GalaxyB]] },
  { title: 'Read and watch', pick: 'NASA Space Place', line: 'Games, crafts and short reads for kids (and grown-ups).', current: BookScene, options: [['A', 'Pop-up book', BookA], ['B', 'Books and a show', BookB]] },
]

function Tile({ label, Scene, pick, line }) {
  return (
    <figure className="sheet-tile">
      <figcaption>{label}</figcaption>
      <div className="sheet-card">
        <div className="sheet-art"><Scene /></div>
        <div className="sheet-text">
          <strong>{pick}{' ↗'}</strong>
          <span>{line}</span>
        </div>
      </div>
    </figure>
  )
}

function Sheet() {
  return (
    <main className="sheet">
      <h1>Learn shelf pictures</h1>
      <p>The four picks with your changes, shown at their real size on the page. Hover a tile to see its little motion. The earlier options are further down.</p>

      <section>
        <h2>Final four</h2>

        <div className="sheet-row finals">
          {FINALS.map(final => <Tile key={final.title} label={final.title} Scene={final.Scene} pick={final.pick} line={final.line} />)}
        </div>
      </section>

      <h2 className="sheet-earlier">Earlier options</h2>

      {GROUPS.map(group => (
        <section key={group.title}>
          <h2>{group.title}</h2>

          <div className="sheet-row">
            <Tile label="Now" Scene={group.current} pick={group.pick} line={group.line} />
            {group.options.map(([letter, name, Scene]) => <Tile key={letter} label={`${letter}: ${name}`} Scene={Scene} pick={group.pick} line={group.line} />)}
          </div>
        </section>
      ))}
    </main>
  )
}

createRoot(document.getElementById('root')).render(<Sheet />)
