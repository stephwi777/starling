import { range } from 'd3-array'
import { renderToStaticMarkup } from 'react-dom/server'
import { feature } from 'topojson-client'
import { expect, test } from 'vitest'
import world from 'world-atlas/land-110m.json'
import { toGrid } from '../../sky/auroraGrid.js'
import AuroraGlobe, { WaitingGlobe } from './AuroraGlobe.jsx'



// HELPERS

const KC = { name: 'Kansas City', latitude: 39.1, longitude: -94.58 }
const LAND = feature(world, world.objects.land)
const ring = toGrid({ coordinates: range(0, 360).flatMap(lon => range(60, 72).map(lat => [lon, lat, 20])) })

function draw(estimate, children = null) {
  return renderToStaticMarkup(<AuroraGlobe grid={ring} place={KC} land={LAND} estimate={estimate} mid={new Date('2026-12-01T03:00:00Z')} advanced={false} updated="9:17pm">{children}</AuroraGlobe>)
}



// GLOBE

test('the globe says in words what it shows', () => {
  const html = draw(true)

  expect(html).toContain('role="img"')
  expect(html).toContain('aria-label="Estimated aurora: strongest')
  expect(html).toContain('>Estimate<')
  expect(html.match(/fill="var\(--aurora-\d\)"/g)).toHaveLength(5)
})

test('the live globe names NOAA’s forecast time and has no estimate chip', () => {
  const html = draw(false)

  expect(html).not.toContain('>Estimate<')
  expect(html).toContain('NOAA’s forecast for 9:17pm.')
  expect(html).toContain('>Eyes<')
  expect(html).toContain('>Phone camera<')
})

test('the time strip sits right under the globe, before the readout', () => {
  const html = draw(false, <div className="strip">strip</div>)

  expect(html.indexOf('class="globe"')).toBeLessThan(html.indexOf('class="strip"'))
  expect(html.indexOf('class="strip"')).toBeLessThan(html.indexOf('globe-readout'))
})



// WAITING

test('while NOAA answers, the globe shows the land and the visitor’s place, with the message in words', () => {
  const html = renderToStaticMarkup(<WaitingGlobe place={KC} land={LAND}>Asking NOAA where the aurora is…</WaitingGlobe>)

  expect(html).toContain('fill="var(--globe-land)"')
  expect(html).toContain('>You<')
  expect(html).toContain('aria-label="Globe with Kansas City marked. The aurora appears here when NOAA answers."')
  expect(html).toMatch(/role="status"[^>]*>Asking NOAA where the aurora is…</)
  expect(html).not.toContain('--aurora-')
  expect(html).not.toContain('--frost')
})
