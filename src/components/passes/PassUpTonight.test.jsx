import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { PassLine, PassRow } from './PassUpTonight.jsx'



// HELPERS

const PASS = { id: 'iss', station: 'ISS', time: '6:42pm', word: 'Very bright' }



// ROW

test('the Up tonight row shows the station, its time and how bright', () => {
  const html = renderToStaticMarkup(<ul><PassRow pass={PASS} /></ul>)

  expect(html).toContain('<strong>ISS flies over</strong>')
  expect(html).toContain('<small>6:42pm · Very bright</small>')
  expect(html).toContain('class="well" aria-hidden="true"><svg')
  expect(html).not.toContain('<a ')
})



// LINE

test('the Up tonight panel says it in a sentence and links to the passes tool', () => {
  const html = renderToStaticMarkup(<MemoryRouter><PassLine pass={PASS} /></MemoryRouter>)

  expect(html).toContain('The ISS flies over at 6:42pm. Very bright!')
  expect(html).toContain('href="/tools/passes"')
  expect(html).toContain('See its path')
})

test('Tiangong is named without "The"', () => {
  const html = renderToStaticMarkup(<MemoryRouter><PassLine pass={{ id: 'tiangong', station: 'Tiangong', time: '7:02pm', word: 'Bright' }} /></MemoryRouter>)

  expect(html).toContain('Tiangong flies over at 7:02pm. Bright!')
})
