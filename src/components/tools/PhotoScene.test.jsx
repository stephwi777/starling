import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import PhotoScene from './PhotoScene.jsx'



// TILE

test('the tile shows a print with a little house of stars traced in teal, and an arrow to a quiet list', () => {
  const html = renderToStaticMarkup(<PhotoScene />)

  expect(html).toContain('d="M69 78 L90 58 L111 78 L109 112 L71 112 Z M86 112 L86 97"')
  expect(html.match(/<circle[^>]*fill="var\(--star-warm\)"/g)).toHaveLength(1)
  expect(html).toContain('d="M158 100H180 M174 94L181 100L174 106"')
  expect(html).not.toContain('<text')
})

test('the tile uses theme colors only, so red light works', () => {
  const html = renderToStaticMarkup(<PhotoScene />)

  expect(html).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  expect(html).toContain('aria-hidden="true"')
})
