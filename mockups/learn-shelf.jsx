import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import '../src/styles/reset.css'
import '../src/styles/theme.css'
import '../src/App.css'
import '../src/pages/Learn.css'
import { PlaceProvider } from '../src/place/PlaceContext.jsx'
import { SettingsProvider } from '../src/settings/SettingsContext.jsx'
import Header from '../src/components/Header.jsx'
import Footer from '../src/components/Footer.jsx'
import ApodCard from '../src/components/learn/ApodCard.jsx'
import ConstellationCard from '../src/components/learn/ConstellationCard.jsx'
import { SKY_SHAPES } from '../src/sky/catalog/sky.js'



// OPTIONS

const params = new URLSearchParams(location.search)
const variant = params.get('v') === 'b' ? 'b' : 'a'
const title = params.get('title') ?? 'now'
const TITLES = [['now', 'Title: as now'], ['left', 'Title: lined up'], ['center', 'Title: centered']]
const TAURUS = SKY_SHAPES.find(shape => shape.name === 'Taurus')



// SCENE PARTS

const STARS = [[24, 30, 1], [70, 18, 1.4], [112, 52, 0.9], [160, 22, 1], [214, 40, 1.5], [262, 16, 1], [296, 58, 0.9], [40, 84, 0.9], [188, 92, 0.8], [282, 100, 1]]

function Stars({ spots = STARS }) {
  return spots.map(([x, y, r], index) => <circle key={index} cx={x} cy={y} r={r} fill="var(--frost)" opacity={r > 1.2 ? 0.9 : 0.55} />)
}

function Sparkle({ x, y, r, color = 'var(--beak)' }) {
  return <path d={`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`} fill={color} />
}



// SCENES

function ElevatorScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--moonlit-middle)" />
      <Stars />
      <path d="M160 0 V176" stroke="var(--mist)" strokeWidth="3" />
      <path d="M100 128 C100 114 122 110 130 118 C136 104 162 104 168 118 C178 110 200 114 198 128 Z" fill="var(--cloud-front)" />
      <rect x="146" y="70" width="28" height="34" rx="8" fill="var(--beak)" />
      <rect x="152" y="77" width="16" height="12" rx="4" fill="var(--ink)" />
      <path d="M0 176 C80 160 240 160 320 176 V200 H0 Z" fill="var(--snow)" />
    </svg>
  )
}

function OrbitScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--horizon)" />
      <Stars />
      <g fill="none" stroke="var(--far-hills)" strokeWidth="2.5">
        <ellipse cx="60" cy="110" rx="70" ry="30" />
        <ellipse cx="60" cy="110" rx="140" ry="58" />
        <ellipse cx="60" cy="110" rx="220" ry="90" />
      </g>
      <circle cx="60" cy="110" r="24" fill="var(--beak)" />
      <circle cx="122" cy="96" r="7" fill="var(--teal)" />
      <circle cx="176" cy="148" r="9" fill="var(--mars)" />
      <g transform="translate(262 72) rotate(-18)">
        <ellipse rx="22" ry="6" fill="none" stroke="var(--bronze)" strokeWidth="3" />
        <circle r="11" fill="var(--saturn)" />
      </g>
      <g transform="translate(218 44) rotate(24)">
        <rect x="-16" y="-4" width="10" height="8" rx="2" fill="var(--star-blue)" />
        <rect x="6" y="-4" width="10" height="8" rx="2" fill="var(--star-blue)" />
        <rect x="-6" y="-6" width="12" height="12" rx="3" fill="var(--frost)" />
      </g>
    </svg>
  )
}

function GalaxyScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--moonlit-middle)" />
      <Stars />
      <g transform="translate(130 96) rotate(-24)">
        <ellipse rx="84" ry="30" fill="var(--lilac)" opacity="0.22" />
        <ellipse rx="58" ry="20" fill="var(--lilac)" opacity="0.4" />
        <g fill="none" stroke="var(--lilac)" strokeWidth="5" strokeLinecap="round">
          <path d="M14 -6 C50 -12 74 4 64 18" />
          <path d="M-14 6 C-50 12 -74 -4 -64 -18" />
        </g>
        <ellipse rx="22" ry="10" fill="var(--star-cream)" />
      </g>
      <circle cx="214" cy="118" r="34" fill="var(--frost)" opacity="0.12" />
      <circle cx="214" cy="118" r="34" fill="none" stroke="var(--beak)" strokeWidth="9" />
      <path d="M238 142 L270 174" stroke="var(--bronze)" strokeWidth="13" strokeLinecap="round" />
    </svg>
  )
}

function BookScene() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="200" fill="var(--raised)" />
      <Sparkle x={130} y={58} r={12} />
      <Sparkle x={176} y={44} r={8} color="var(--frost)" />
      <Sparkle x={204} y={70} r={10} color="var(--teal)" />
      <Sparkle x={104} y={84} r={6} color="var(--frost)" />
      <path d="M160 108 C130 94 96 96 72 106 V170 C96 160 130 158 160 172 Z" fill="var(--moon)" />
      <path d="M160 108 C190 94 224 96 248 106 V170 C224 160 190 158 160 172 Z" fill="var(--star-cream)" />
      <g fill="none" stroke="var(--snow-shade)" strokeWidth="3" strokeLinecap="round">
        <path d="M88 122 C106 116 126 116 144 122" />
        <path d="M88 136 C106 130 126 130 144 136" />
        <path d="M88 150 C106 144 120 144 132 148" />
      </g>
      <circle cx="204" cy="136" r="18" fill="var(--teal)" />
      <path d="M198 126 L213 136 L198 146 Z" fill="var(--ink)" />
    </svg>
  )
}



// SHELF

const SHELF = [
  {
    title: 'Play with space',
    Scene: ElevatorScene,
    picks: [
      { title: 'Space Elevator', line: 'Ride from the ground to the edge of space, one floor at a time.', tag: '5 min', href: 'https://neal.fun/space-elevator/' },
      { title: 'If the Moon Were Only 1 Pixel', line: 'Scroll across the solar system drawn to true scale. It’s a long way!', tag: '10 min', href: 'https://www.joshworth.com/dev/pixelspace/pixelspace_solarsystem.html' },
      { title: 'Scale of the Universe', line: 'Zoom from the tiniest things there are to the whole universe.', tag: '5 min', href: 'https://scaleofuniverse.com/en' },
    ],
  },
  {
    title: 'Fly through space',
    Scene: OrbitScene,
    picks: [
      { title: 'Eyes on the Solar System', line: 'Ride along with real NASA spacecraft in 3D, right in your browser.', tag: '3D', href: 'https://eyes.nasa.gov/apps/solar-system/' },
      { title: 'Eyes on Exoplanets', line: 'Visit thousands of planets circling other stars.', tag: '3D', href: 'https://eyes.nasa.gov/apps/exo/' },
      { title: 'Webb’s pictures', line: 'The sharpest pictures of deep space ever taken.', tag: 'Pictures', href: 'https://science.nasa.gov/mission/webb/multimedia/images/' },
    ],
  },
  {
    title: 'Help real scientists',
    Scene: GalaxyScene,
    picks: [
      { title: 'Galaxy Zoo', line: 'Sort galaxies by shape for real research. No experience needed!', tag: 'Real science', href: 'https://www.zooniverse.org/projects/zookeeper/galaxy-zoo' },
      { title: 'Globe at Night', line: 'Count the stars from your yard to help map light pollution.', tag: 'Tonight', href: 'https://globeatnight.org/' },
      { title: 'NASA citizen science', line: 'Dozens more ways to help NASA, no science degree needed.', tag: 'Real science', href: 'https://science.nasa.gov/citizen-science/' },
    ],
  },
  {
    title: 'Read and watch',
    Scene: BookScene,
    picks: [
      { title: 'NASA Space Place', line: 'Games, crafts and short reads for kids (and grown-ups).', tag: 'Kid-friendly', href: 'https://spaceplace.nasa.gov/' },
      { title: 'Crash Course Astronomy', line: 'Short, lively videos that cover the whole sky.', tag: 'Videos', href: 'https://thecrashcourse.com/topic/astronomy/' },
      { title: 'OpenStax Astronomy', line: 'A whole astronomy textbook by experts, free to read.', tag: 'Free book', href: 'https://openstax.org/details/books/astronomy-2e' },
    ],
  },
]



// PICK LINK

function PickLink({ pick, className }) {
  return (
    <a className={className} href={pick.href} target="_blank" rel="noopener noreferrer">
      <strong>{pick.title}<span aria-hidden="true">{' ↗'}</span></strong>
      <span className="visually-hidden"> (opens in a new tab)</span>
      <span className="shelf-line">{pick.line}</span>
      <span className="shelf-tag">{pick.tag}</span>
    </a>
  )
}



// OPTION A: FEATURED PICK AND LIST

function ShelfA() {
  return SHELF.map((group, index) => {
    const [featured, ...rest] = group.picks

    return (
      <section key={group.title} className={`shelf-a${index % 2 ? ' flip' : ''}`}>
        <h2>{group.title}</h2>

        <div className="shelf-a-row">
          <div className="shelf-feature">
            <div className="shelf-art"><group.Scene /></div>
            <PickLink pick={featured} />
          </div>

          <ul className="shelf-list">
            {rest.map(pick => <li key={pick.href}><PickLink pick={pick} /></li>)}
          </ul>
        </div>
      </section>
    )
  })
}



// OPTION B: FOUR SHELVES

function ShelfB() {
  return (
    <div className="shelf-b">
      {SHELF.map(group => (
        <section key={group.title} className="shelf-card">
          <div className="shelf-art"><group.Scene /></div>
          <h2>{group.title}</h2>

          <ul className="shelf-list">
            {group.picks.map(pick => <li key={pick.href}><PickLink pick={pick} /></li>)}
          </ul>
        </section>
      ))}
    </div>
  )
}



// PAGE

function Page() {
  return (
    <MemoryRouter initialEntries={['/learn']}>
      <SettingsProvider>
        <PlaceProvider>
          <p className="picked">
            <a href={`?v=a&title=${title}`} aria-current={variant === 'a' ? 'page' : undefined}>A: featured pick + list</a>
            <a href={`?v=b&title=${title}`} aria-current={variant === 'b' ? 'page' : undefined}>B: four shelves</a>
          </p>

          <p className="picked titles">
            {TITLES.map(([key, label]) => (
              <a key={key} href={`?v=${variant}&title=${key}`} aria-current={title === key ? 'page' : undefined}>{label}</a>
            ))}
          </p>

          <Header />

          <main className="learn-page">
            <div className="inner">
              <div className={`learn-head ${title}`}>
                <h1>Learn</h1>
                <p className="learn-lede">A new picture every day, this month’s constellation, and the best space stuff on the web.</p>
              </div>

              <div className="learn-top-row">
                <ApodCard apod={null} status="failed" />
                <ConstellationCard constellation={TAURUS} />
              </div>

              <div className="shelf">
                {variant === 'a' ? <ShelfA /> : <ShelfB />}
              </div>
            </div>
          </main>

          <Footer />
        </PlaceProvider>
      </SettingsProvider>
    </MemoryRouter>
  )
}

createRoot(document.getElementById('root')).render(<Page />)
