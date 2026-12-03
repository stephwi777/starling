import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import ToolTitle, { goesBack } from './ToolTitle.jsx'



// HELPERS

function draw() {
  return renderToStaticMarkup(<MemoryRouter><ToolTitle>Moon map</ToolTitle></MemoryRouter>)
}



// BACK ARROW

test('the title has a named arrow back to Sky tools before it', () => {
  const html = draw()

  const link = html.match(/<a [^>]*>/)[0]

  expect(link).toContain('href="/tools"')
  expect(link).toContain('aria-label="Back to Sky tools"')
  expect(html.indexOf('Back to Sky tools')).toBeLessThan(html.indexOf('<h1>Moon map</h1>'))
})

test('the arrow goes back in history only when the visitor came from Sky tools', () => {
  expect(goesBack('/tools')).toBe(true)
  expect(goesBack('/')).toBe(false)
  expect(goesBack(null)).toBe(false)
})
