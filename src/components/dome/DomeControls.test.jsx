import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import DomeControls, { nextTurn } from './DomeControls.jsx'



// HELPERS

const none = () => {}
const binoculars = { id: 'b1050', name: 'Binoculars 10×50', kind: 'binoculars', power: 10, field: 6.5 }

function draw(overrides = {}) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <DomeControls layout="full" view={{ az: 180, alt: 40, fov: 90 }} time="9:40pm" timeLine={null} narrow gear={null} onFind={none} onLayers={none} onList={none} onTurn={none} onTime={none} onGear={none} {...overrides} />
    </MemoryRouter>,
  )
}



// TITLE

test('the title pill links back to Sky tools before the Star dome heading', () => {
  const html = draw()
  const link = html.match(/<a [^>]*>/)[0]

  expect(link).toContain('href="/tools"')
  expect(link).toContain('aria-label="Back to Sky tools"')
  expect(html).toContain('<h1>Star dome</h1>')
})



// BUTTONS

test('a phone gets a named search button, Layers and the What’s up list', () => {
  const html = draw()

  expect(html).toContain('aria-label="Find something"')
  expect(html).toContain('aria-label="Layers"')
  expect(html).toContain('aria-label="What’s up list"')
  expect(html).not.toContain('Find a planet, star or shape')
})

test('a computer gets the search pill and a Facing pill', () => {
  const html = draw({ narrow: false })

  expect(html).toContain('Find a planet, star or shape')
  expect(html).not.toContain('aria-label="Find something"')
  expect(html).toContain('Facing S')
})

test('the compass names the direction in words', () => {
  expect(draw()).toContain('Facing south. Turn to the next direction')
})

test('the compass letters sit in their own span, hidden below 360px so only the dial shows', () => {
  const css = readFileSync(new URL('../../pages/StarDome.css', import.meta.url), 'utf8')
  const small = css.slice(css.indexOf('@media (max-width: 359px)'))

  expect(draw()).toContain('<span class="dome-compass-word">S</span>')
  expect(draw({ narrow: false })).toContain('<span class="dome-compass-word">Facing S</span>')
  expect(css).toContain('@media (max-width: 359px)')
  expect(small).toMatch(/\.dome-compass-word \{\s*display: none;/)
})

test('tapping the compass turns to the next of N, E, S and W that changes the facing word', () => {
  expect(nextTurn(0)).toBe(90)
  expect(nextTurn(140)).toBe(180)
  expect(nextTurn(170)).toBe(270)
  expect(nextTurn(180)).toBe(270)
  expect(nextTurn(300)).toBe(0)
})



// TIME

test('the time pill shows the time with no Now line', () => {
  const html = draw()

  expect(html).toContain('9:40pm')
  expect(html).not.toContain('Now')
})

test('the time pill says Tonight when the dome isn’t showing right now', () => {
  expect(draw({ timeLine: 'Tonight' })).toContain('Tonight')
})



// GEAR

test('the gear pill shows the chosen setup and its field', () => {
  expect(draw({ gear: binoculars })).toContain('Binoculars 10×50 · 6.5°')
})

test('no gear pill shows without gear', () => {
  expect(draw()).not.toContain(' · ')
})
