import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import MapSearch from './MapSearch.jsx'



// MAP SEARCH

test('the map search looks like the site’s other search boxes, with a bigger glass', () => {
  const html = renderToStaticMarkup(<MapSearch places={[]} onTown={() => {}} onPlace={() => {}} />)

  expect(html).toContain('role="search"')
  expect(html).toContain('placeholder="Search for a place"')
  expect(html).toContain('width="20"')
  expect(html).toContain('aria-live="polite"')
})
