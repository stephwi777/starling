import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { LearnView } from './Learn.jsx'
import { SKY_SHAPES } from '../sky/catalog/sky.js'

const ORION = SKY_SHAPES.find(shape => shape.name === 'Orion')
const APOD = { date: '2026-12-05', title: 'Rho Ophiuchi', explanation: 'x', media_type: 'image', image: 'https://assets.science.nasa.gov/rho.jpg', alt: '', credit: '', page: 'https://science.nasa.gov/image-article/apod-rho/' }

function page(props = {}) {
  return renderToStaticMarkup(<MemoryRouter><LearnView apod={APOD} status="ready" constellation={ORION} {...props} /></MemoryRouter>)
}

test('the page has its title and every section', () => {
  const html = page()
  expect(html).toContain('<h1>Learn</h1>')
  expect(html).toContain('Today’s picture')
  expect(html).toContain('This month’s constellation')
  expect(html).toContain('Play with space')
  expect(html).toContain('Read and watch')
  expect(html).not.toContain('More to explore')
})

test('the title and lede sit in the same column as the cards', () => {
  expect(page()).toContain('<div class="learn-head"><h1>Learn</h1>')
})

test('it still renders before the constellation has loaded', () => {
  expect(() => page({ constellation: null })).not.toThrow()
})

test('a constellation that failed to load says so instead of vanishing', () => {
  expect(page({ constellation: null, constellationFailed: true })).toContain('Couldn’t load this month’s constellation right now.')
})

test('a southern-hemisphere constellation renders the same as any other', () => {
  const scorpius = SKY_SHAPES.find(shape => shape.name === 'Scorpius')
  expect(page({ constellation: scorpius })).toContain('Scorpius')
})
