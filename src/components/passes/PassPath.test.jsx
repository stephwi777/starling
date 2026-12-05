import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import PassPath, { ShadowNote } from './PassPath.jsx'
import { passTime } from '../../sky/passes/passWords.js'
import { findPasses } from '../../sky/passes/passSearch.js'
import saved from '../../sky/passes/fixtures/orbits.json'



// HELPERS

const TZ = 'America/Chicago'
const PASSES = findPasses(saved, { latitude: 39.1, longitude: -94.58 }, new Date(saved.fetchedAt), 10)



// DRAWING

test('the drawing is hidden from screen readers, with a gold highest point', () => {
  const html = renderToStaticMarkup(<PassPath pass={PASSES[0]} timeZone={TZ} />)

  expect(html).toMatch(/^<div[^>]*><svg[^>]*aria-hidden="true"/)
  expect(html).toContain('fill="var(--bronze)"')
})

test('the three dots are labeled with the pass times', () => {
  const pass = PASSES[0]
  const html = renderToStaticMarkup(<PassPath pass={pass} timeZone={TZ} />)

  for (const date of [pass.start, pass.peak, pass.end]) expect(html).toContain(`>${passTime(date, TZ)}</text>`)
})



// SHADOW NOTE

test('the shadow note shows only where it fits beside the fading dot', () => {
  const roomy = renderToStaticMarkup(<svg><ShadowNote end={{ x: 300, y: 80 }} toward={{ x: 280, y: 100 }} left={46} width={640} /></svg>)
  const cramped = renderToStaticMarkup(<svg><ShadowNote end={{ x: 140, y: 80 }} toward={{ x: 120, y: 100 }} left={46} width={640} /></svg>)

  expect(roomy).toContain('into Earth’s shadow')
  expect(roomy).toContain('text-anchor="end"')
  expect(cramped).not.toContain('into Earth’s shadow')
})
