import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { PlaceContext } from '../place/usePlace.js'
import { SAMPLE_PLACE } from '../place/placeStorage.js'
import { SettingsContext } from '../settings/useSettings.js'
import Header from './Header.jsx'
import Footer from './Footer.jsx'
import About from '../pages/About.jsx'



// HELPERS

const place = { place: SAMPLE_PLACE, isSample: true, openPicker: () => {} }
const settings = { mode: 'simple', light: 'normal', still: false, setMode: () => {}, setLight: () => {}, setStill: () => {} }

function draw(element) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <SettingsContext value={settings}>
        <PlaceContext value={place}>{element}</PlaceContext>
      </SettingsContext>
    </MemoryRouter>,
  )
}

function links(html, part) {
  const block = html.match(new RegExp(`<${part}[\\s\\S]*?</${part}>`))[0]

  return [...block.matchAll(/<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(([, to, name]) => ({ to, name }))
}



// TESTS

test('the footer’s Explore links use the same names as the header menu', () => {
  const menu = links(draw(<Header />), 'nav')
  const footer = links(draw(<Footer />), 'ul')

  expect(footer).toEqual(menu)
})

test('the About page lists every section in the header menu', () => {
  const menu = links(draw(<Header />), 'nav')
  const about = links(draw(<About />), 'ul')

  expect(about).toEqual(menu)
})
