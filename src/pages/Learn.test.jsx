import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { LearnView } from './Learn.jsx'
import { SKY_SHAPES } from '../sky/catalog/sky.js'

const ORION = SKY_SHAPES.find(shape => shape.name === 'Orion')
const APOD = { date: '2026-12-05', title: 'Rho Ophiuchi', explanation: 'x', url: 'https://apod.nasa.gov/img.jpg', media_type: 'image' }

function page(props = {}) {
  return renderToStaticMarkup(<MemoryRouter><LearnView apod={APOD} status="ready" constellation={ORION} {...props} /></MemoryRouter>)
}

test('the page has its title and every section', () => {
  const html = page()
  expect(html).toContain('<h1>Learn</h1>')
  expect(html).toContain('Today’s picture')
  expect(html).toContain('This month’s constellation')
  expect(html).toContain('Guides')
  expect(html).toContain('More to explore')
})

test('it still renders before the constellation has loaded', () => {
  expect(() => page({ constellation: null })).not.toThrow()
})

test('a southern-hemisphere constellation renders the same as any other', () => {
  const scorpius = SKY_SHAPES.find(shape => shape.name === 'Scorpius')
  expect(page({ constellation: scorpius })).toContain('Scorpius')
})
