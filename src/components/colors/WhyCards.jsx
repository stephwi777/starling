import { DROP } from '../ui/icons.jsx'
import { BandHills, Pine } from './Hills.jsx'
import SunnyCloud from './SunnyCloud.jsx'
import { CLOUD_PATHS } from '../sky/cloudShapes.js'
import { arcPath, bands } from './rainbowArcs.js'



// SETTINGS

const BOWS = ['--bow-red', '--bow-orange', '--bow-yellow', '--bow-green', '--bow-blue', '--bow-violet']



// PIECES

function Rain({ x1, x2, y, count, color }) {
  return (
    <g fill={`var(${color})`}>
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`translate(${x1 + ((x2 - x1) * (i + 0.5)) / count} ${y + ((i * 37) % 23)})`}>
          <path className="drop" d={DROP} transform="scale(0.55)" style={{ animationDelay: `${-((i * 0.53) % 1.4)}s` }} />
        </g>
      ))}
    </g>
  )
}

function RainCloud({ fill }) {
  return (
    <g className="drift slow">
      <svg x="136" y="6" width="118" height="42" viewBox="0 0 200 72" overflow="visible">
        <path d={CLOUD_PATHS.wide} fill={`var(${fill})`} />
      </svg>
    </g>
  )
}

function Bow({ pale }) {
  return (
    <g opacity={pale ? 0.6 : 0.92} fill="none" strokeWidth="4.8">
      {bands(60, 4.4).map((radius, i) => (
        <path key={radius} d={arcPath(194, 146, radius)} style={{ stroke: pale ? `color-mix(in srgb, var(${BOWS[i]}) 75%, var(--frost))` : `var(${BOWS[i]})` }} />
      ))}
    </g>
  )
}

function Dog({ side }) {
  return (
    <g transform={side === 'right' ? 'translate(300 0) scale(-1 1)' : undefined}>
      <g className="glow">
        <ellipse cx="105" cy="76" rx="4.5" ry="10" fill="var(--bow-red)" opacity="0.85" />
        <ellipse cx="102.6" cy="76" rx="4.4" ry="9.4" fill="var(--beak)" />
        <ellipse cx="100" cy="76" rx="4" ry="8.4" fill="var(--dog-white)" />
        <path d="M97 73.6 L76 76 L97 78.4 Z" fill="var(--dog-white)" opacity="0.55" />
      </g>
    </g>
  )
}



// PICTURES

function SunsetColors() {
  return (
    <svg viewBox="0 0 300 170" aria-hidden="true">
      <rect width="300" height="170" fill="url(#colors-sky-sunset)" />
      <circle className="glow" cx="96" cy="144" r="56" fill="url(#colors-glow-sun)" />
      <circle cx="96" cy="144" r="14" fill="var(--sun-pale)" />
      <path d="M108 134 Q150 100 176 82" fill="none" stroke="var(--beak)" strokeWidth="2.6" strokeDasharray="1 7" strokeLinecap="round" />
      <g className="drift"><SunnyCloud shape="wide" x={146} y={36} w={122} sun="left" light="--glow-coral" /></g>
      <BandHills y={136} height={34} far="var(--far-hills)" snow="var(--snow-sunset)" />
      <g fill="var(--ink)" color="var(--ink)">
        <Pine x={222} y={128} width={20} height={30} />
        <Pine x={240} y={140} width={12} height={15} small />
      </g>
    </svg>
  )
}

function Rainbows() {
  return (
    <svg viewBox="0 0 300 170" aria-hidden="true">
      <rect width="300" height="170" fill="url(#colors-sky-day)" />
      <circle className="glow" cx="72" cy="40" r="40" fill="url(#colors-glow-sun)" />
      <circle cx="72" cy="40" r="12" fill="var(--beak)" />
      <Rain x1={150} x2={238} y={46} count={14} color="--rain-day" />
      <RainCloud fill="--rain-cloud-day" />
      <Bow />
      <BandHills y={132} height={38} far="var(--hill-day)" snow="var(--snow-day)" />
      <g fill="var(--ink)" color="var(--ink)">
        <use href="#colors-person" x="100" y="134" width="13" height="22" />
        <Pine x={36} y={122} width={22} height={33} />
        <Pine x={56} y={138} width={12} height={15} small />
      </g>
    </svg>
  )
}

function Moonbows() {
  const stars = [[30, 80, 1], [112, 18, 1.3], [128, 74, 0.9], [262, 56, 1.1], [40, 120, 0.8], [276, 16, 0.9]]

  return (
    <svg viewBox="0 0 300 170" aria-hidden="true">
      <rect width="300" height="170" fill="url(#colors-sky-night)" />
      <g fill="var(--frost)">
        {stars.map(([cx, cy, r]) => <circle key={cx} className="blink" cx={cx} cy={cy} r={r} />)}
      </g>
      <circle className="glow" cx="72" cy="42" r="42" fill="url(#colors-glow-moon)" />
      <circle cx="72" cy="42" r="11" fill="var(--moon)" />
      <Rain x1={150} x2={238} y={46} count={12} color="--rain-night" />
      <RainCloud fill="--rain-cloud-night" />
      <Bow pale />
      <BandHills y={132} height={38} far="var(--far-hills)" snow="var(--snow-moonlit)" />
      <g fill="var(--ink)" color="var(--ink)">
        <use href="#colors-person" x="100" y="134" width="13" height="22" fill="var(--person-moonlit)" />
        <Pine x={36} y={122} width={22} height={33} />
        <Pine x={56} y={138} width={12} height={15} small />
      </g>
    </svg>
  )
}

function SunDogs() {
  return (
    <svg viewBox="0 0 300 170" aria-hidden="true">
      <rect width="300" height="170" fill="url(#colors-sky-day)" />
      <g className="drift" fill="none" stroke="var(--frost)" strokeLinecap="round" opacity="0.16">
        <path d="M-20 34 Q70 20 160 34 T340 30" strokeWidth="12" />
        <path d="M-30 104 Q60 92 150 104 T330 100" strokeWidth="10" />
      </g>
      <circle cx="150" cy="76" r="47" fill="none" stroke="var(--frost)" strokeWidth="5" opacity="0.18" />
      <circle cx="150" cy="76" r="46" fill="none" stroke="var(--frost)" strokeWidth="1.6" opacity="0.5" />
      <circle cx="150" cy="76" r="43.5" fill="none" stroke="var(--bow-red)" strokeWidth="1.4" opacity="0.45" />
      <circle className="glow" cx="150" cy="76" r="30" fill="url(#colors-glow-white)" />
      <circle cx="150" cy="76" r="9" fill="var(--sun-white)" />
      <Dog />
      <Dog side="right" />
      <BandHills y={136} height={34} far="var(--hill-day)" snow="var(--snow-day)" />
      <g fill="var(--ink)" color="var(--ink)">
        <Pine x={62} y={126} width={22} height={33} />
        <Pine x={82} y={142} width={12} height={15} small />
        <Pine x={214} y={140} width={14} height={17} small />
      </g>
    </svg>
  )
}



// CARDS

const CARDS = [
  {
    title: 'Sunrise and sunset colors',
    Picture: SunsetColors,
    text: [
      'When the Sun is near the horizon, its light travels through so much air that the blues scatter away, leaving oranges and reds.',
      'The best shows need high or middle clouds to catch that light from underneath, and a clear gap where the Sun is so it can reach them. Too much haze or damp air mutes the reds.',
    ],
  },
  {
    title: 'Rainbows',
    Picture: Rainbows,
    text: [
      'Stand with the Sun behind you and rain in front. Each raindrop bends and splits the sunlight into colors.',
      'The bow is a circle around the point opposite the Sun, so it only shows when the Sun is fairly low: mornings and late afternoons.',
    ],
  },
  {
    title: 'Moonbows',
    Picture: Moonbows,
    text: [
      'A rainbow made by moonlight! It needs a bright, nearly full Moon low in the sky, a dark night, and rain on the opposite side.',
      'Moonlight is faint, so our eyes usually see a pale white arc. A long-exposure photo shows the colors.',
    ],
  },
  {
    title: 'Sun dogs and halos',
    Picture: SunDogs,
    text: [
      'Thin, high clouds are made of tiny ice crystals. They bend light into bright spots on each side of the Sun (sun dogs) or a full ring around it (a halo).',
      'The same ring can circle a bright Moon on a winter night. Forecasts can’t tell thin ice clouds from thick ones, so these guesses are extra rough.',
    ],
  },
]

function WhyCards() {
  return (
    <section className="why" aria-labelledby="why-title">
      <h2 id="why-title">Why it happens</h2>
      <p>Every one of these is sunlight or moonlight coming in low and lighting up clouds, raindrops or ice.</p>

      <div className="why-grid">
        {CARDS.map(({ title, Picture, text }) => (
          <article key={title} className="why-card">
            <Picture />
            <div>
              <h3>{title}</h3>
              {text.map(line => <p key={line}>{line}</p>)}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export default WhyCards
