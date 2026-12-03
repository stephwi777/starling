import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { PlanetIcon } from '../sky-icons/planets.jsx'
import SolarModel from './SolarModel.jsx'
import { readFileSync } from 'node:fs'



// HELPERS

function draw(props) {
  const base = { time: Date.UTC(2026, 10, 26), view: { turn: 0, tilt: 28, zoom: 1 }, onView() {}, power: 0.4, real: false, pick: 'Earth', onPick() {}, label: 'x' }

  return renderToStaticMarkup(<SolarModel {...base} {...props} />)
}



// MODEL

test('the model is one labelled picture, and the planets inside are hidden from screen readers', () => {
  const html = draw({ label: 'Model of the solar system on Thursday, November 26, 2026.' })

  expect(html).toContain('role="img"')
  expect(html).toContain('aria-label="Model of the solar system on Thursday, November 26, 2026."')
  expect(html).toContain('tabindex="0"')
  expect(html).toMatch(/<g aria-hidden="true">/)
})

test('the picked planet gets a ring, and Earth has no extra "You are here" line', () => {
  const html = draw({ pick: 'Earth' })

  expect(html).not.toContain('You are here')
  expect(html).toContain('class="pick-ring"')
})

test('Pluto is drawn only with real distances', () => {
  expect(draw({ real: false })).not.toContain('data-pick="Pluto"')
  expect(draw({ real: true, power: 1 })).toContain('data-pick="Pluto"')
})



// LOOK

test('each orbit wears its planet’s color', () => {
  const html = draw({ real: true, power: 1 })

  expect(html).toContain('style="--orbit:var(--mars)"')
  expect(html).toContain('style="--orbit:var(--neptune)"')
  expect(html).toContain('style="--orbit:var(--pluto)"')
  expect(html.match(/--orbit:/g)).toHaveLength(9)
})

test('a faint asteroid belt of small dots sits between Mars and Jupiter', () => {
  expect(draw().match(/class="rock"/g)).toHaveLength(240)
})

test('a one-line hint says how to use the picture, hidden from screen readers since the label says it for keys', () => {
  const html = draw()

  expect(html).toMatch(/<p class="solar-hint" aria-hidden="true">Drag to turn · Scroll or pinch to zoom<\/p>/)
})

test('the scale note can sit inside the picture', () => {
  expect(draw({ children: <p className="note">Planets drawn much bigger than real.</p> })).toMatch(/<\/svg>.*Planets drawn much bigger than real/)
})



// FLYING

test('the Sun is one plain disc with a soft glow and no lighter patch', () => {
  expect(draw()).not.toContain('var(--moon)')
})

test('after flying to Jupiter, Jupiter sits in the middle of the picture, drawn bigger', () => {
  const html = draw({ fly: { from: null, to: 'Jupiter', k: 1, trip: 1 } })
  const [, x, y] = html.match(/translate\(([-\d.]+) ([-\d.]+)\)" data-pick="Jupiter"/)

  expect(Number(x)).toBeCloseTo(150)
  expect(Number(y)).toBeCloseTo(150)
  expect(Number(html.match(/data-pick="Jupiter".*?<g transform="scale\(([\d.]+)\)">/)[1])).toBeCloseTo(2)
})



// EARTH

test('Earth is the same drawing as the calendar’s, with its four continents', () => {
  const html = renderToStaticMarkup(<svg><PlanetIcon name="Earth" /></svg>)

  expect(html).toContain('var(--earth-sea)')
  expect(html.match(/var\(--earth-land\)/g)).toHaveLength(4)
})



// FOCUS

test('clicking the model to drag it shows no browser focus ring; keyboard focus keeps the yellow one', () => {
  const css = readFileSync(new URL('./SolarSystem.css', import.meta.url), 'utf8')

  expect(css).toMatch(/\.solar-model svg:focus \{\s*outline: none;/)
  expect(css).toMatch(/\.solar-model svg:focus-visible \{\s*outline: 3px solid var\(--beak\);/)
})



// PLANETS

test('with squeezed distances every planet is drawn, and the picture shows no names, since the card beside it names the pick', () => {
  const html = draw({ pick: 'Saturn' })

  for (const name of ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']) expect(html).toContain(`data-pick="${name}"`)
  expect(html).not.toContain('class="name')
})
