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

test('the three tool-linking guides are real links', () => {
  const html = page()
  expect(html).toContain('href="/tools/moon-map"')
  expect(html).toContain('href="/tools/printables"')
  expect(html).toContain('href="/map"')
})

test('outbound links open in a new tab and are marked as leaving Starling', () => {
  const html = page()
  expect(html).toContain('href="https://earthsky.org"')
  expect(html).toContain('target="_blank"')
  expect(html).toContain('rel="noopener noreferrer"')
  expect(html).toContain('↗')
  expect(html).toContain('opens in a new tab')
})

test('a tool-linking guide says where it goes, a plain guide just says Guide', () => {
  const html = page()
  expect(html).toContain('Opens the Moon map')
  expect(html).toContain('Opens Printables')
  expect(html).toContain('Opens the Map')
  expect(html).toContain('>Guide<')
})
