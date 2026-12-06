import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import PhoneScene from './PhoneScene.jsx'



// TILE

test('the whole phone shows the striped Jupiter in teal corners, with no hills or yellow ring', () => {
  const html = renderToStaticMarkup(<PhoneScene />)

  expect(html).toContain('var(--jupiter-belt)')
  expect(html).toContain('stroke="var(--teal)"')
  expect(html).not.toContain('var(--beak)')
  expect(html).not.toContain('var(--snow)')
})
