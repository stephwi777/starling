import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import ConstellationCard from './ConstellationCard.jsx'
import { SKY_SHAPES } from '../../sky/catalog/sky.js'

const ORION = SKY_SHAPES.find(shape => shape.name === 'Orion')
const BIG_DIPPER = SKY_SHAPES.find(shape => shape.name === 'Big Dipper')
const TAURUS = SKY_SHAPES.find(shape => shape.name === 'Taurus')
const ANDROMEDA = SKY_SHAPES.find(shape => shape.name === 'Andromeda')

test('shows the name, hint and brightest stars', () => {
  const html = renderToStaticMarkup(<ConstellationCard constellation={ORION} />)
  expect(html).toContain('Orion')
  expect(html).toContain('Three stars in a row make the hunter’s belt.')
  expect(html).toContain('Rigel')
  expect(html).toContain('Betelgeuse')
})

test('an asterism still shows named stars, borrowed from its parent constellation', () => {
  const html = renderToStaticMarkup(<ConstellationCard constellation={BIG_DIPPER} />)
  expect(html).toContain('Alioth')
})

test('each star chip carries a tinted icon showing its star type', () => {
  const html = renderToStaticMarkup(<ConstellationCard constellation={ORION} />)
  const iconCount = html.split('class="sky-icon"').length - 1
  expect(iconCount).toBe(3)
})

test('a constellation with a sourced engraving shows that image instead of the icon', () => {
  const html = renderToStaticMarkup(<ConstellationCard constellation={TAURUS} />)
  expect(html).toContain('src="/constellations/taurus.jpg"')
  expect(html).toContain('Sidney Hall')
})

test('a constellation with no engraving yet falls back to the drawn icon', () => {
  const html = renderToStaticMarkup(<ConstellationCard constellation={ANDROMEDA} />)
  expect(html).not.toContain('<img')
})

test('while the month’s constellation loads, the card keeps its place with a calm placeholder', () => {
  const html = renderToStaticMarkup(<ConstellationCard constellation={null} />)
  expect(html).toContain('This month’s constellation')
  expect(html).toContain('class="learn-con-media"')
  expect(html).toContain('learn-apod-placeholder')
  expect(html).toContain('Getting this month’s constellation…')
})

test('if the month’s constellation can’t load, the card says so plainly', () => {
  const html = renderToStaticMarkup(<ConstellationCard constellation={null} failed />)
  expect(html).toContain('This month’s constellation')
  expect(html).toContain('Couldn’t load this month’s constellation right now.')
  expect(html).not.toContain('Getting')
})
