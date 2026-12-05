import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import GuideGrid from './GuideGrid.jsx'

function page() {
  return renderToStaticMarkup(<MemoryRouter><GuideGrid /></MemoryRouter>)
}

test('every guide title and text appears', () => {
  const html = page()
  expect(html).toContain('Learn 3 easy constellations')
  expect(html).toContain('Common sky myths')
})

test('guides are plain content, not links to other tools', () => {
  const html = page()
  const guides = html.slice(0, html.indexOf('More to explore'))
  expect(guides).not.toContain('<a ')
  expect(html).not.toContain('href="/tools/moon-map"')
  expect(html).not.toContain('href="/tools/printables"')
  expect(html).not.toContain('href="/map"')
})

test('points to top-tier educational astronomy sites', () => {
  const html = page()
  expect(html).toContain('href="https://science.nasa.gov"')
  expect(html).toContain('href="https://stardate.org"')
  expect(html).toContain('href="https://astrosociety.org"')
})

test('outbound links open in a new tab and are marked as leaving Starling', () => {
  const html = page()
  expect(html).toContain('target="_blank"')
  expect(html).toContain('rel="noopener noreferrer"')
  expect(html).toContain('↗')
  expect(html).toContain('opens in a new tab')
})
