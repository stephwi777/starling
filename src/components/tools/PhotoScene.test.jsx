import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import PhotoScene from './PhotoScene.jsx'



// TILE

test('the tile shows a print with Orion traced and named, next to the plain Orion in the sky', () => {
  const html = renderToStaticMarkup(<PhotoScene />)

  expect(html).toContain('>Orion</text>')
  expect(html.match(/stroke="var\(--teal\)"/g)).toHaveLength(1)
  expect(html.match(/fill="var\(--star-orange\)"/g)).toHaveLength(2)
})

test('the tile uses theme colors only, so red light works', () => {
  const html = renderToStaticMarkup(<PhotoScene />)

  expect(html).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  expect(html).toContain('aria-hidden="true"')
})
