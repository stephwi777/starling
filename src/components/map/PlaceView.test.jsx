import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import PlaceView from './PlaceView.jsx'
import { directionsUrl, findPlace } from '../../map/placeWords.js'



// HELPERS

const none = () => {}
const stLouis = { name: 'St. Louis', country: 'US', latitude: 38.63, longitude: -90.2 }
const stacy = {
  id: 'stacy-park-urban-night-sky-place',
  name: 'Stacy Park',
  kind: 'urban',
  latitude: 38.6708,
  longitude: -90.3922,
  country: 'US',
  timeZone: 'America/Chicago',
  year: 2021,
  website: 'https://www.olivetteparksandrec.com/stacy-park.html',
  darkSky: 'https://darksky.org/places/stacy-park-urban-night-sky-place/',
  step: 8,
}
const view = props => renderToStaticMarkup(
  <PlaceView place={stacy} home={stLouis} clouds="Checking…" tonight={{ moon: 'Sets at 5:54pm', dark: '6:15pm' }} advanced={false} onBack={none} {...props} />,
)



// PLACE VIEW

test('the place view gives its facts in words, with directions and its own page', () => {
  const html = view({})

  expect(html).toContain('<h2 id="place-title">Stacy Park</h2>')
  expect(html).toContain('aria-label="Back to all places"')
  expect(html).toContain('Urban night sky place · 11 mi west')
  expect(html).toContain('City · 8 of 9')
  expect(html).toContain('Not visible')
  expect(html).toContain('About 200')
  expect(html).toContain('Sets at 5:54pm')
  expect(html).toContain('6:15pm')
  expect(html).toContain(`href="${directionsUrl(stacy).replace('&', '&amp;')}"`)
  expect(html).toContain('href="https://www.olivetteparksandrec.com/stacy-park.html"')
  expect(html).not.toContain('Certified 2021')
})

test('Advanced mode adds the range, about-Bortle, coordinates and the certification year', () => {
  const html = view({ advanced: true })

  expect(html).toContain('17.80–18.38 mag/arcsec² · about Bortle 8')
  expect(html).toContain('38.67° N, 90.39° W')
  expect(html).toContain('Certified 2021')
})

test('directions carry only the destination, never the visitor’s location', () => {
  expect(directionsUrl(stacy)).toBe('https://www.google.com/maps/dir/?api=1&destination=38.6708,-90.3922')
})

test('a place without its own site links to its DarkSky page', () => {
  expect(view({ place: { ...stacy, website: null } })).toContain(`href="${stacy.darkSky}"`)
})

test('a link to a place that doesn’t exist finds nothing', () => {
  expect(findPlace([stacy], 'old-name')).toBeNull()
  expect(findPlace([stacy], stacy.id)).toBe(stacy)
})



// PARKS

const hawnOsm = { id: 'hawn-state-park-35n95w-w33166421', name: 'Hawn State Park', kind: 'state-park', source: 'osm', latitude: 37.83, longitude: -90.2, step: 3 }

test('a park from OpenStreetMap says to check it’s open, and links to its OpenStreetMap page when it has no website', () => {
  const html = view({ place: hawnOsm })

  expect(html).toContain('Check it’s open at night before you go.')
  expect(html).toContain('href="https://www.openstreetmap.org/way/33166421"')
  expect(html).toContain('On OpenStreetMap')
  expect(html).not.toContain('>Website<')
})

test('an observatory says to check visiting hours', () => {
  expect(view({ place: { ...hawnOsm, id: 'hill-35n95w-n7', kind: 'observatory' } })).toContain('Check visiting hours.')
})

test('a place with star nights shows its line and a link to the club', () => {
  const html = view({ nights: { line: 'Public stargazing nights a few times a year.', club: 'St. Louis Astronomical Society', link: 'https://nightsky.jpl.nasa.gov/events/slas718/' } })

  expect(html).toContain('Public stargazing nights a few times a year.')
  expect(html).toContain('href="https://nightsky.jpl.nasa.gov/events/slas718/"')
  expect(html).toContain('Visit the club’s site')
})

test('while a park’s time zone is still coming, its Moon and dark times say Checking', () => {
  const html = view({ place: hawnOsm, tonight: { moon: 'Checking…', dark: 'Checking…' } })

  expect(html.match(/Checking…/g).length).toBeGreaterThanOrEqual(3)
})
