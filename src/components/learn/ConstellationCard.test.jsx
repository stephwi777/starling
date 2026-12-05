import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import ConstellationCard from './ConstellationCard.jsx'
import { SKY_SHAPES } from '../../sky/catalog/sky.js'

const ORION = SKY_SHAPES.find(shape => shape.name === 'Orion')
const BIG_DIPPER = SKY_SHAPES.find(shape => shape.name === 'Big Dipper')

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

test('nothing renders before the month’s constellation has loaded', () => {
  expect(renderToStaticMarkup(<ConstellationCard constellation={null} />)).toBe('')
})
