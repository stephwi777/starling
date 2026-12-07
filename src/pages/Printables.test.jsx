import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { PlaceContext } from '../place/usePlace.js'
import { SAMPLE_PLACE } from '../place/placeStorage.js'
import { SettingsContext } from '../settings/useSettings.js'
import Printables from './Printables.jsx'



// HELPERS

function page(address) {
  const place = { place: SAMPLE_PLACE, isSample: true, setPlace: () => {}, openPicker: () => {} }
  const settings = { mode: 'hobbyist', setMode: () => {} }

  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/tools/printables${address}`]}>
      <PlaceContext value={place}>
        <SettingsContext value={settings}>
          <Printables />
        </SettingsContext>
      </PlaceContext>
    </MemoryRouter>,
  )
}



// SHARED LINKS

test('a shared Tonight’s sky link opens with the same night and time chosen', () => {
  const html = page('?chart=sky&date=2026-12-25&hour=2')

  expect(html).toMatch(/<input type="radio" name="chart" checked="" value="sky"\/>/)
  expect(html).toContain('value="2026-12-25"')
  expect(html).toMatch(/<option value="2" selected="">2 am<\/option>/)
})

test('a shared finder chart link opens with the same object and circles', () => {
  const html = page('?chart=finder&object=Vega&gear=telrad')

  expect(html).toMatch(/id="print-object"[^>]*value="Vega"/)
  expect(html).toMatch(/<input type="radio" name="gear" checked="" value="telrad"\/>/)
})
