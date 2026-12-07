import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import CloudAnswer from './CloudAnswer.jsx'
import ListView from './ListView.jsx'
import { directionsUrl } from '../../map/placeWords.js'



// HELPERS

const none = () => {}
const HAWN = { id: 'hawn', name: 'Hawn State Park', kind: 'park', latitude: 37.83, longitude: -90.2, step: 3 }
const ROWS = [
  { key: '2026-12-05T22:00', hour: '10pm', word: 'Cloudy', percent: 90 },
  { key: '2026-12-05T23:00', hour: '11pm', word: 'Clear', percent: 10 },
]
const draw = answer => renderToStaticMarkup(<MemoryRouter><CloudAnswer answer={answer} /></MemoryRouter>)
const drawList = props => renderToStaticMarkup(
  <MemoryRouter>
    <ListView isSample={false} placeName="St. Louis" home={{ name: 'St. Louis', country: 'US', latitude: 38.63, longitude: -90.2 }} homeStep={8} places={[]} onSetPlace={none} onTown={none} onPlace={none} onChoose={none} {...props} />
  </MemoryRouter>,
)



// CLOUD ANSWER

test('the answer shows its heading, sentence, directions and a closed hour-by-hour section', () => {
  const html = draw({ text: 'Cloudy here all night. Clear and dark at Hawn State Park, 55 mi south, from 11pm.', note: 'Check it’s open at night before you go.', place: HAWN, rows: ROWS })
  expect(html).toContain('<h3>Clouds tonight</h3>')
  expect(html).toContain('Get directions')
  expect(html).toContain(`href="${directionsUrl(HAWN).replaceAll('&', '&amp;')}"`)
  expect(html).toMatch(/<details class="map-how cloud-hours"><summary>Clouds here tonight, hour by hour<\/summary>/)
  expect(html).not.toContain('<details class="map-how cloud-hours" open')
  expect(html).toMatch(/<p class="map-credit">Weather data by <a [^>]*href="https:\/\/open-meteo\.com\/"[^>]*>Open-Meteo\.com<\/a><\/p>/)
})

test('the note sits in a small tag', () => {
  expect(draw({ text: 'Clear skies here all night!', note: 'Check it’s open at night before you go.', rows: ROWS })).toContain('<small>Check it’s open at night before you go.</small>')
})

test('without a place or note there is no directions link and no small tag', () => {
  const html = draw({ text: 'Clear skies here all night!', rows: ROWS })
  expect(html).not.toContain('Get directions')
  expect(html).not.toContain('<small')
})

test('Maybe tomorrow? links to Tonight inside the sentence', () => {
  expect(draw({ text: 'Cloudy here and within 150 miles all night.', link: { to: '/tonight', text: 'Maybe tomorrow?' }, rows: ROWS })).toMatch(/all night\. <a href="\/tonight"[^>]*>Maybe tomorrow\?<\/a><\/p>/)
})

test('no hour-by-hour section when there are no dark hours', () => {
  expect(draw({ text: 'It doesn’t get fully dark tonight.', rows: [] })).not.toContain('hour by hour')
})

test('while checking it says so politely', () => {
  expect(draw(null)).toContain('aria-live="polite">Getting the cloud forecast…')
})

test('the hour table has a hidden header row and a row per hour', () => {
  const html = draw({ text: 'Clear skies here all night!', rows: ROWS })
  expect(html).toContain('<th scope="col">Hour</th>')
  expect(html).toContain('<td>11pm</td><td>Clear</td><td>10%</td>')
})



// HOME SKY

test('HomeSky shows nothing about clouds while the layer is off', () => {
  expect(drawList({ clouds: undefined })).not.toContain('Clouds tonight')
  expect(drawList({ clouds: { text: 'Clear skies here all night!', rows: ROWS } })).toContain('Clouds tonight')
})

test('the clouds part sits between the step pill and What 1–9 means', () => {
  const html = drawList({ clouds: { text: 'Clear skies here all night!', rows: ROWS } })
  expect(html.indexOf('map-step')).toBeLessThan(html.indexOf('Clouds tonight'))
  expect(html.indexOf('Clouds tonight')).toBeLessThan(html.indexOf('What 1–9 means'))
})
