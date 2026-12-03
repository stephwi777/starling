import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import SolarSystemScene from './SolarSystemScene.jsx'



// TILE

test('the tile’s Sun has rays and no glow, and Earth is the calendar’s', () => {
  const html = renderToStaticMarkup(<SolarSystemScene />)

  expect(html).not.toContain('radialGradient')
  expect(html.match(/stroke-linecap="round"/g)).toHaveLength(1)
  expect(html.match(/var\(--earth-land\)/g)).toHaveLength(4)
})
