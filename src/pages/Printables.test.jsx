import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { PlaceContext } from '../place/usePlace.js'
import { SAMPLE_PLACE } from '../place/placeStorage.js'
import { SettingsContext } from '../settings/useSettings.js'
import Printables from './Printables.jsx'



// HELPERS

const TOKYO = { ...SAMPLE_PLACE, name: 'Tokyo', latitude: 35.68, longitude: 139.69, timeZone: 'Asia/Tokyo', country: 'JP' }

afterEach(() => {
  vi.useRealTimers()
})

function page(address, home = SAMPLE_PLACE) {
  const place = { place: home, isSample: true, setPlace: () => {}, openPicker: () => {} }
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



// TIME ZONE

test('the “Made” date on the page is the date at your place, not on your computer', () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-07T20:00:00Z'))

  expect(page('', TOKYO)).toContain('Made December 8, 2026')
  expect(page('', { ...TOKYO, timeZone: 'America/Chicago' })).toContain('Made December 7, 2026')
})

test('Tonight’s sky starts on tonight’s date at your place', () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-31T20:00:00Z'))

  expect(page('?chart=sky', TOKYO)).toContain('value="2027-01-01"')
})
