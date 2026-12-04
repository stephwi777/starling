import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { PlaceContext } from '../place/usePlace.js'
import { SAMPLE_PLACE } from '../place/placeStorage.js'
import { SettingsContext } from '../settings/useSettings.js'
import PhotoFinder from './PhotoFinder.jsx'



// HELPERS

function page() {
  const place = { place: SAMPLE_PLACE, isSample: true, setPlace: () => {}, openPicker: () => {} }
  const settings = { mode: 'hobbyist', setMode: () => {} }

  return renderToStaticMarkup(
    <MemoryRouter initialEntries={['/tools/photo']}>
      <PlaceContext value={place}>
        <SettingsContext value={settings}>
          <PhotoFinder />
        </SettingsContext>
      </PlaceContext>
    </MemoryRouter>,
  )
}



// PAGE

test('the page has the title, the back arrow and the Start screen', () => {
  const html = page()

  expect(html).toContain('Photo star finder')
  expect(html).toContain('Back to Sky tools')
  expect(html).toContain('Share a night photo and we’ll name what’s in it!')
  expect(html).toContain('No photo handy? Try one of ours')
})
