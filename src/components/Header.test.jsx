import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { PlaceContext } from '../place/usePlace.js'
import { SAMPLE_PLACE } from '../place/placeStorage.js'
import Header from './Header.jsx'
import { PIN_PATH } from './ui/pinPath.js'



// HELPERS

const css = readFileSync(new URL('./Header.css', import.meta.url), 'utf8')

function header(path) {
  const place = { place: SAMPLE_PLACE, isSample: true, openPicker: () => {} }

  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <PlaceContext value={place}>
        <Header />
      </PlaceContext>
    </MemoryRouter>,
  )
}



// TESTS

test('header menu styles only apply inside the header', () => {
  const bare = css.split('\n').filter(line => /^\s*nav\b/.test(line))
  expect(bare).toEqual([])
})

test('the header turns into the slim map bar only on the map', () => {
  expect(header('/map')).toContain('class="header on-map"')
  expect(header('/tonight')).toContain('class="header"')
})

test('the map bar slides with a transition that reduced motion turns off', () => {
  expect(css).toMatch(/\.header\.on-map \.bar\s*{[^}]*max-width/)
  expect(css).toMatch(/\.bar\s*{[^}]*transition/)
  expect(css).toMatch(/prefers-reduced-motion[\s\S]*\.bar/)
})

test('the location button draws the shared location pin', () => {
  expect(header('/')).toContain(`<path d="${PIN_PATH}"`)
})
