import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import UpTonightCard from './UpTonightCard.jsx'



// HELPERS

const SKY = { night: { sun: [-20, -20], times: [new Date(0), new Date(1)], moonAngle: 0 }, moon: { visible: false }, planets: [], showers: [], deep: [], shapes: [], stars: [] }
const PLACE = { name: 'Kansas City', timeZone: 'America/Chicago' }

function card(pass) {
  return renderToStaticMarkup(<MemoryRouter><UpTonightCard sky={SKY} place={PLACE} link={{ current: null }} panelClose={{ current: null }} pass={pass} /></MemoryRouter>)
}



// PASS

test('a bright pass tonight is the first thing in Up tonight', () => {
  const html = card({ id: 'iss', station: 'ISS', time: '6:42pm', word: 'Very bright' })

  expect(html).toContain('ISS flies over')
  expect(html).not.toContain('Nothing easy to spot tonight.')
})

test('without a pass the card is unchanged', () => {
  const html = card(null)

  expect(html).not.toContain('flies over')
  expect(html).toContain('Nothing easy to spot tonight.')
})
