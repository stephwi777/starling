import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import DomeScene from './DomeScene.jsx'



// TILE

test('the screen shows the striped Jupiter in teal corners over a thin horizon, with no hills or yellow badge', () => {
  const html = renderToStaticMarkup(<DomeScene />)

  expect(html).toContain('var(--jupiter-belt)')
  expect(html).toContain('stroke="var(--teal)"')
  expect(html).not.toContain('var(--snow)')
  expect(html).not.toContain('var(--beak)')
})
