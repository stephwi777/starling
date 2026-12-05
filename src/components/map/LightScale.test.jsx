import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { STEPS } from '../../map/darkScale.js'
import { NIGHT_STOPS, STEP_COLORS } from '../../map/lightSteps.js'
import LightScale from './LightScale.jsx'



// NIGHT LIGHTS

test('the Night lights scale names what it shows, from dark to brightest lights', () => {
  const html = renderToStaticMarkup(<LightScale view="night" />)

  expect(html).toContain('Night lights seen from space')
  expect(html).toContain('Dark')
  expect(html).toContain('Brightest lights')
  expect(html).toContain(NIGHT_STOPS[0])
})



// DARKNESS STEPS

test('the Darkness steps scale lists all 9 steps in words, with the colors seen on the map', () => {
  const html = renderToStaticMarkup(<LightScale view="steps" />)

  expect(html.match(/<li/g)).toHaveLength(9)
  for (const s of STEPS) expect(html).toContain(`${s.step}<span class="visually-hidden"> ${s.word}</span>`)
  expect(html).toContain(STEP_COLORS[9])
  expect(html).not.toContain('Estimated')
  expect(html).not.toContain('map-scale-note')
})
