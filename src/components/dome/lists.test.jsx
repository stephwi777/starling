import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import NightRuler from './NightRuler.jsx'
import FindPanel, { SearchResults } from './FindPanel.jsx'
import WhatsUpList from './WhatsUpList.jsx'



// HELPERS

const none = () => {}
const zone = 'UTC'
const time = Date.UTC(2026, 10, 30, 21, 40)
const range = { start: Date.UTC(2026, 10, 30, 17), end: Date.UTC(2026, 11, 1, 7) }
const marks = [
  { key: 'sunset', label: 'Sunset', time: Date.UTC(2026, 10, 30, 17, 30) },
  { key: 'dark', label: 'Dark', time: Date.UTC(2026, 10, 30, 19, 10) },
]

const saturn = { item: { kind: 'body', id: 'saturn', name: 'Saturn', object: { kind: 'planet', name: 'Saturn' } }, name: 'Saturn', line: 'Planet' }
const vega = { item: { kind: 'star', id: 'vega', name: 'Vega', mag: 0, object: { tint: 'white' } }, name: 'Vega', line: 'White star in Lyra' }
const orion = { item: { kind: 'shape', id: 'Ori', name: 'Orion', object: { id: 'Ori' } }, name: 'Orion', line: 'Constellation' }

function ruler(overrides = {}) {
  return renderToStaticMarkup(<NightRuler open time={time} onTime={none} range={range} marks={marks} timeZone={zone} dayLine="Tonight" onDate={none} onPlay={none} playing={false} onNow={none} onClose={none} {...overrides} />)
}

function find(overrides = {}) {
  return renderToStaticMarkup(<FindPanel open entries={[saturn, vega, orion]} recents={[saturn]} favorites={[]} search={() => []} onPick={none} onClose={none} {...overrides} />)
}



// RULER

test('the ruler slider says the time in words', () => {
  expect(ruler()).toContain('aria-valuetext="9:40pm"')
})

test('the ruler shows its marks and the day line', () => {
  const html = ruler()

  expect(html).toContain('Sunset 5:30pm')
  expect(ruler({ dayLine: 'Tuesday, December 1' })).toContain('Tuesday, December 1')
})

test('labeled ticks sit on local whole hours in a half-hour zone', () => {
  const html = ruler({ timeZone: 'Asia/Kolkata' })

  expect(html).toMatch(/<text x="45"[^>]*>11pm<\/text>/)
  expect(html).not.toMatch(/<text x="0"[^>]*>/)
})

test('labeled ticks sit on local whole hours in a 45-minute zone', () => {
  const html = ruler({ timeZone: 'Asia/Kathmandu' })

  expect(html).toMatch(/<text x="22.5"[^>]*>11pm<\/text>/)
})

test('the ruler accepts Dates for time, range and marks', () => {
  const html = ruler({
    time: new Date(time),
    range: { start: new Date(range.start), end: new Date(range.end) },
    marks: marks.map(mark => ({ ...mark, time: new Date(mark.time) })),
  })

  expect(html).toContain('aria-valuetext="9:40pm"')
  expect(html).toContain('Sunset 5:30pm')
  expect(html).not.toContain('NaN')
})

test('the date box shows the night’s evening date after midnight', () => {
  const chicago = { start: Date.UTC(2026, 10, 26, 23), end: Date.UTC(2026, 10, 27, 13) }
  const html = ruler({ timeZone: 'America/Chicago', range: chicago, time: Date.UTC(2026, 10, 27, 9), marks: [] })

  expect(html).toContain('value="2026-11-26"')
})

test('the play button changes its label while playing', () => {
  expect(ruler()).toContain('</svg>Play</button>')
  expect(ruler({ playing: true })).toContain('</svg>Pause</button>')
})



// FIND

test('find with an empty query shows Recent and Browse', () => {
  const html = find()

  expect(html).toContain('Recent')
  expect(html).toContain('Browse')
  expect(html).toContain('Planets and the Moon')
})

test('find lists saved things first, under the same word as the Save button, and autofocuses the search', () => {
  const html = find({ favorites: [vega] })

  expect(html).toContain('>Saved<')
  expect(html).not.toContain('Favorites')
  expect(html.indexOf('>Saved<')).toBeLessThan(html.indexOf('Browse'))
  expect(html).toContain('Vega')
  expect(html).toContain('type="search"')
})

test('a search with no matches says Nothing found', () => {
  expect(renderToStaticMarkup(<SearchResults found={[]} onPick={none} />)).toContain('Nothing found')
})

test('a search with matches lists them without the Nothing found line', () => {
  const html = renderToStaticMarkup(<SearchResults found={[saturn]} onPick={none} />)

  expect(html).toContain('Saturn')
  expect(html).not.toContain('Nothing found')
})



// WHAT'S UP

test('what’s up rows keep their order and where-words', () => {
  const rows = [
    { item: saturn.item, name: 'Saturn', where: 'Southeast, three fists up' },
    { item: vega.item, name: 'Vega', where: 'North, one fist up' },
  ]
  const html = renderToStaticMarkup(<WhatsUpList open rows={rows} time={time} timeZone={zone} onPick={none} onClose={none} />)

  expect(html.indexOf('Saturn')).toBeLessThan(html.indexOf('Vega'))
  expect(html).toContain('Southeast, three fists up')
  expect(html).toContain('At 9:40pm, brightest first')
})



// OUTSIDE THE NIGHT

test('a time outside the night keeps the ruler on its nearest end', () => {
  const noon = ruler({ time: Date.UTC(2026, 10, 30, 12) })
  const later = ruler({ time: Date.UTC(2026, 11, 1, 12) })

  expect(noon).toContain('translateX(0px)')
  expect(later).toContain(`translateX(-${14 * 90}px)`)
})
