import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import PassesScene from './PassesScene.jsx'



// TILE

test('the tile is decorative, with the station resting on its dashed arc', () => {
  const html = renderToStaticMarkup(<PassesScene />)

  expect(html).toMatch(/^<svg[^>]*aria-hidden="true"/)
  expect(html).toContain('d="M30 128 Q150 14 270 112"')
  expect(html).toContain('<g class="passes-station">')
})
