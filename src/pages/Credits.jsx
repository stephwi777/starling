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
    size: '330px',
    name: 'Stars and planets',
    rows: [
      { label: 'Positions', links: [['Astronomy Engine', 'https://github.com/cosinekitty/astronomy'], ['d3-celestial', 'https://github.com/ofrohn/d3-celestial']] },
      { label: 'Milky Way', links: [['ESA/Gaia/DPAC', 'https://sci.esa.int/web/gaia/-/the-colour-of-the-sky-from-gaia-s-early-data-release-3-equirectangular-projection']], note: 'A. Moitinho, CC BY-SA 3.0 IGO' },
      { label: 'Space stations', links: [['CelesTrak', 'https://celestrak.org'], ['satellite.js', 'https://github.com/shashwatak/satellite-js']] },
    ],
  },
  {
    planet: 'cloudy',
    tone: 'dark',
    size: '300px',
    name: 'Weather and places',
    rows: [
      { label: 'Clouds', links: [['Open-Meteo.com', 'https://open-meteo.com']], note: 'CC BY 4.0' },
      { label: 'Place names', links: [['GeoNames', 'https://www.geonames.org']], note: 'CC BY 4.0' },
    ],
  },
  {
    planet: 'aurora',
    tone: 'light',
    size: '360px',
    name: 'The Sun and aurora',
    rows: [
      { label: 'Aurora and sunspots', links: [['NOAA SWPC', 'https://www.swpc.noaa.gov']] },
      { label: 'The Sun', links: [['NASA/SDO', 'https://sdo.gsfc.nasa.gov']], note: 'AIA, EVE and HMI teams' },
      { label: 'Magnetic north', links: [['NOAA NCEI', 'https://www.ncei.noaa.gov/products/world-magnetic-model']] },
      { label: 'Globe', links: [['Natural Earth', 'https://www.naturalearthdata.com'], ['d3', 'https://d3js.org']] },
    ],
  },
  {
    planet: 'moon',
    tone: 'dark',
    size: '350px',
    name: 'Pictures',
    rows: [
      { label: 'Picture of the day', links: [['NASA APOD', 'https://apod.nasa.gov']] },
      { label: 'The Moon', links: [['NASA SVS', 'https://svs.gsfc.nasa.gov/4720'], ['IAU names', 'https://planetarynames.wr.usgs.gov']] },
      { label: 'Photo star finder', links: [['astrometry.net', 'https://nova.astrometry.net']] },
      { label: 'Sample photos', links: [['Great Sand Dunes', 'https://commons.wikimedia.org/wiki/File:The_Constellation_Orion_over_a_Dune_Ridge_(52547949146).jpg'], ['Joshua Tree', 'https://commons.wikimedia.org/wiki/File:Milky_Way,_Jupiter,_and_night_sky_over_Queen_Valley_(50836084491).jpg'], ['Stephen Rahn', 'https://commons.wikimedia.org/wiki/File:The_Pleiades_Star_Cluster_(48824393137).jpg']] },
    ],
  },
  {
    planet: 'night',
    tone: 'light',
    size: '380px',
    name: 'The Sky map',
    rows: [
      { label: 'Map', links: [['MapLibre', 'https://maplibre.org'], ['OpenFreeMap', 'https://openfreemap.org'], ['OpenStreetMap', 'https://www.openstreetmap.org/copyright']], note: 'ODbL' },
      { label: 'City lights', links: [['NASA Black Marble', 'https://earthobservatory.nasa.gov/features/NightLights'], ['GIBS', 'https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api']] },
      { label: 'Sky darkness', links: [['Falchi et al. 2016', 'https://doi.org/10.1126/sciadv.1600377'], ['GFZ', 'https://doi.org/10.5880/GFZ.1.4.2016.001']], note: 'CC BY-NC 4.0' },
      { label: 'Places', links: [['DarkSky', 'https://darksky.org/what-we-do/international-dark-sky-places/'], ['Wikidata', 'https://www.wikidata.org'], ['Nominatim', 'https://nominatim.org']] },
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
                <dl>
                  {source.rows.map(row => (
                    <div key={row.label}>
                      <dt>{row.label}</dt>
                      <dd>
                        {row.links.map(([text, href], i) => (
                          <span key={href}>
                            <a href={href}>{text}</a>
                            {i < row.links.length - 1 && <>{'\u00a0·'} </>}
                          </span>
                        ))}
                        {row.note && <small>, {row.note}</small>}
                      </dd>
                    </div>
                  ))}
                </dl>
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
