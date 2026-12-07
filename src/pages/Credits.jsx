import { Link } from 'react-router'
import Stars from '../components/Stars.jsx'
import './Credits.css'



// PLANETS

const planets = {
  ringed: (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <clipPath id="ringed-clip">
        <circle cx="50" cy="50" r="50" />
      </clipPath>
      <ellipse cx="50" cy="60" rx="61" ry="13" transform="rotate(-12 50 60)" fill="none" stroke="var(--mist)" strokeWidth="4.5" />
      <circle cx="50" cy="50" r="50" fill="var(--bronze)" />
      <g clipPath="url(#ringed-clip)" stroke="var(--bronze-shade)" strokeWidth="6">
        <path d="M0 12 H100" />
        <path d="M0 88 H100" />
      </g>
      <path d="M-11 60 A61 13 0 0 0 111 60" transform="rotate(-12 50 60)" fill="none" stroke="var(--mist)" strokeWidth="4.5" />
    </svg>
  ),
  cloudy: (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <clipPath id="cloudy-clip">
        <circle cx="50" cy="50" r="50" />
      </clipPath>
      <circle cx="50" cy="50" r="50" fill="var(--teal)" />
      <g clipPath="url(#cloudy-clip)" stroke="var(--frost)" strokeOpacity="0.4" strokeWidth="6" strokeLinecap="round">
        <path d="M8 14 H58" />
        <path d="M44 88 H96" />
      </g>
      <circle cx="98" cy="8" r="6" fill="var(--mist)" />
    </svg>
  ),
  aurora: (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <clipPath id="aurora-clip">
        <circle cx="50" cy="50" r="50" />
      </clipPath>
      <circle cx="50" cy="50" r="50" fill="var(--wing)" />
      <path clipPath="url(#aurora-clip)" d="M0 0 H100 V14 Q90 9 82 15 Q72 22 62 14 Q52 7 42 15 Q32 22 22 14 Q12 8 0 14 Z" fill="var(--teal)" />
    </svg>
  ),
  moon: (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="50" fill="var(--moon)" />
      <g fill="var(--crater)">
        <circle cx="24" cy="22" r="7" />
        <circle cx="80" cy="72" r="5" />
        <circle cx="30" cy="84" r="4" />
        <circle cx="76" cy="20" r="3" />
      </g>
    </svg>
  ),
  night: (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="49" fill="var(--far-hills)" stroke="var(--snow)" strokeOpacity="0.5" strokeWidth="1.5" />
      <g fill="var(--beak)">
        <circle cx="10" cy="40" r="1.2" />
        <circle cx="13" cy="47" r="0.9" />
        <circle cx="88" cy="30" r="1.1" />
        <circle cx="90" cy="62" r="1.2" />
        <circle cx="72" cy="90" r="0.9" />
        <circle cx="24" cy="86" r="1.1" />
        <circle cx="50" cy="6" r="0.9" />
        <circle cx="8" cy="58" r="0.9" />
      </g>
    </svg>
  ),
}



// SOURCES

const sources = [
  {
    planet: 'ringed',
    tone: 'dark',
    size: '390px',
    name: 'Astronomy Engine',
    use: 'Finds where the Sun, Moon, planets and stars are in your sky.',
    credits: [
      { text: 'MIT License, by Don Cross', href: 'https://github.com/cosinekitty/astronomy' },
      { text: 'Star lists: d3-celestial, BSD', href: 'https://github.com/ofrohn/d3-celestial' },
      { text: 'Milky Way picture: ESA/Gaia/DPAC, CC BY-SA 3.0 IGO, with thanks to A. Moitinho', href: 'https://sci.esa.int/web/gaia/-/the-colour-of-the-sky-from-gaia-s-early-data-release-3-equirectangular-projection' },
      { text: 'Space station orbits: CelesTrak', href: 'https://celestrak.org' },
      { text: 'Orbit math: satellite.js, MIT', href: 'https://github.com/shashwatak/satellite-js' },
    ],
  },
  {
    planet: 'cloudy',
    tone: 'dark',
    size: '310px',
    name: 'Open-Meteo',
    use: 'Cloud forecasts for Tonight, Sky colors, Passes, Aurora and the Sky map, plus the place search for setting your location.',
    credits: [
      { text: 'Weather data by Open-Meteo.com, CC BY 4.0', href: 'https://open-meteo.com' },
      { text: 'Place names from GeoNames, CC BY 4.0', href: 'https://www.geonames.org' },
    ],
  },
  {
    planet: 'aurora',
    tone: 'light',
    size: '380px',
    name: 'NOAA Space Weather Prediction Center',
    use: 'The Kp index and live aurora forecast for the Aurora tool, plus today’s sunspots and flares, and magnetic north for the Star dome.',
    credits: [
      { text: 'Public domain, U.S. government work', href: 'https://www.swpc.noaa.gov' },
      { text: 'Coastlines: Natural Earth, public domain', href: 'https://www.naturalearthdata.com' },
      { text: 'Globe drawing: d3-geo, d3-contour, ISC', href: 'https://d3js.org' },
      { text: 'World Magnetic Model 2025: NOAA NCEI, public domain', href: 'https://www.ncei.noaa.gov/products/world-magnetic-model' },
    ],
  },
  {
    planet: 'moon',
    tone: 'dark',
    size: '370px',
    name: 'NASA pictures and Moon maps',
    use: 'A new space picture every day, the real Moon on the Moon map, and the real Sun in The Sun today.',
    credits: [
      { text: 'APOD: each picture’s credit appears with it', href: 'https://apod.nasa.gov' },
      { text: 'CGI Moon Kit, NASA SVS, public domain', href: 'https://svs.gsfc.nasa.gov/4720' },
      { text: 'Moon names: IAU Gazetteer', href: 'https://planetarynames.wr.usgs.gov' },
      { text: 'The Sun: courtesy of NASA/SDO and the AIA, EVE, and HMI science teams', href: 'https://sdo.gsfc.nasa.gov' },
    ],
  },
  {
    planet: 'night',
    tone: 'light',
    size: '540px',
    name: 'MapLibre, OpenFreeMap and OpenStreetMap',
    use: 'The Sky map: how bright the night sky is, Earth’s city lights at night, and stargazing places: certified dark sky places, parks, campgrounds, viewpoints and observatories.',
    credits: [
      { text: 'MapLibre GL JS, BSD 3-Clause License', href: 'https://maplibre.org' },
      { text: 'Map: OpenFreeMap © OpenMapTiles', href: 'https://openfreemap.org' },
      { text: 'Black Marble, NASA Earth Observatory', href: 'https://earthobservatory.nasa.gov/features/NightLights' },
      { text: 'Night lights imagery from NASA GIBS', href: 'https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api' },
      { text: 'Light pollution: Falchi et al. 2016, The new world atlas of artificial night sky brightness, Science Advances, CC BY-NC 4.0', href: 'https://doi.org/10.1126/sciadv.1600377' },
      { text: 'Atlas data: Falchi et al. 2016, GFZ Data Services', href: 'https://doi.org/10.5880/GFZ.1.4.2016.001' },
      { text: '© OpenStreetMap contributors, ODbL', href: 'https://www.openstreetmap.org/copyright' },
      { text: 'Certified place facts from DarkSky International', href: 'https://darksky.org/what-we-do/international-dark-sky-places/' },
      { text: 'Place positions: Wikidata, CC0', href: 'https://www.wikidata.org' },
      { text: 'Positions found with Nominatim, from OpenStreetMap data', href: 'https://nominatim.org' },
    ],
  },
  {
    planet: 'moon',
    tone: 'dark',
    size: '380px',
    name: 'astrometry.net',
    use: 'Finds the stars in your photos for the Photo star finder.',
    credits: [
      { text: 'Run by the Canadian Astronomy Data Centre, NRC Canada', href: 'https://nova.astrometry.net' },
      { text: 'Orion over a dune: Great Sand Dunes National Park and Preserve, public domain', href: 'https://commons.wikimedia.org/wiki/File:The_Constellation_Orion_over_a_Dune_Ridge_(52547949146).jpg' },
      { text: 'Jupiter and the Milky Way: Joshua Tree National Park, public domain', href: 'https://commons.wikimedia.org/wiki/File:Milky_Way,_Jupiter,_and_night_sky_over_Queen_Valley_(50836084491).jpg' },
      { text: 'The Pleiades: Stephen Rahn, CC0', href: 'https://commons.wikimedia.org/wiki/File:The_Pleiades_Star_Cluster_(48824393137).jpg' },
    ],
  },
]



// CREDITS

function Credits() {
  return (
    <main className="sky">
      <title>Sky data credits | Starling</title>
      <Stars />

      <section className="credits">
        <div className="inner">
          <h1>Where our sky data comes from</h1>
          <p className="intro">Starling is built on generous open projects and public science. Here’s who to thank!</p>

          <ul className="sources">
            {sources.map((source, i) => (
              <li
                key={source.name}
                className={`${source.tone} planet-${source.planet}`}
                style={{ '--size': source.size, '--delay': `${i * -1.4}s` }}
              >
                {planets[source.planet]}
                <h2>{source.name}</h2>
                <p>{source.use}</p>
                <ul className="licenses">
                  {source.credits.map(credit => (
                    <li key={credit.href}>
                      <a href={credit.href}>{credit.text}</a>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>

          <div className="built-with">
            <h2>Built with</h2>
            <p>React, Vite and React Router, with the Fraunces and Nunito Sans typefaces (SIL Open Font License) from Google Fonts.</p>
            <p>Spotted a missing credit? <Link to="/contact">Let us know</Link>.</p>
          </div>
        </div>
      </section>
    </main>
  )
}

export default Credits
