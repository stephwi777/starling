import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import SpotView from './SpotView.jsx'



// HELPERS

const none = () => {}
const HOME = { name: 'St. Louis', country: 'US', latitude: 38.63, longitude: -90.2 }
const SPOT = { latitude: 37.83, longitude: -90.2 }
const view = props => renderToStaticMarkup(<SpotView spot={SPOT} home={HOME} clouds="Checking…" advanced={false} onBack={none} {...props} />)



// THIS SPOT

test('This spot shows its facts in words, with the safety note', () => {
  const html = view({ step: 7, clouds: 'Clear and dark from 7:12pm to 5:40am.', spot: { latitude: 38.63, longitude: -90.2 } })

  expect(html).toContain('<h2 id="spot-title">This spot</h2>')
  expect(html).toContain('aria-label="Back to all places"')
  expect(html).toContain('38.63° N, 90.20° W')
  expect(html).toContain('Bright · 7 of 9')
  expect(html).toContain('Not visible')
  expect(html).toContain('About 400')
  expect(html).toContain('Clear and dark from 7:12pm to 5:40am.')
  expect(html).toContain('Not a known place. Make sure it’s somewhere you’re allowed to be at night.')
  expect(html).not.toContain('mag/arcsec²')
})

test('the spot says how far it is from home', () => {
  expect(view({ step: 7 })).toContain('55 mi south of home')
})

test('while the step loads or fails, This spot says so instead of guessing', () => {
  expect(view({ step: undefined })).toContain('Checking…')
  expect(view({ step: null })).toContain('Couldn’t get light pollution right now.')
})

test('Advanced mode adds the brightness range; no home means no distance', () => {
  expect(view({ step: 7, advanced: true })).toContain('18.38–18.94 mag/arcsec² · about Bortle 7')
  expect(view({ step: 7, home: null })).not.toContain('of home')
})
