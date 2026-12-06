import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import ObjectCard from './ObjectCard.jsx'
import LayersSheet from './LayersSheet.jsx'



// HELPERS

const none = () => {}
const layers = { lines: true, names: true, borders: false, planets: true, deep: true, milkyWay: true, grid: false, ground: false, labels: true }

const saturn = {
  title: 'Saturn',
  kind: 'Planet',
  hint: 'The ringed one.',
  icon: { kind: 'planet', name: 'Saturn' },
  rows: [
    { label: 'Where', lines: ['Southeast, three fists up'] },
    { label: 'Tonight', lines: ['Rises 6:12pm', 'Sets 4:40am'] },
    { label: 'Brightness', lines: ['Easy to see'] },
    { label: 'See it with', lines: ['Binoculars'] },
  ],
}

const advanced = { ...saturn, rows: [...saturn.rows, { label: 'RA / Dec', lines: ['22h 40m / -11.2°'] }] }

function card(facts) {
  return renderToStaticMarkup(<ObjectCard facts={facts} saved={false} onSave={none} onCenter={none} onClose={none} />)
}

function sheet(overrides = {}) {
  return renderToStaticMarkup(<LayersSheet layers={layers} onLayers={none} light="normal" onLight={none} onClose={none} {...overrides} />)
}




// CARD

test('the card lists Where before Tonight, and Advanced adds RA / Dec', () => {
  const html = card(saturn)

  expect(html).toContain('<dl')
  expect(html.indexOf('Where')).toBeLessThan(html.indexOf('Tonight'))
  expect(html).not.toContain('RA / Dec')
  expect(card(advanced)).toContain('RA / Dec')
})

test('the card has Center it, a Save button that says Saved when saved, and a close button', () => {
  const html = card(saturn)

  expect(html).toContain('Center it')
  expect(html).toContain('♡ Save')
  expect(html).toContain('aria-label="Close Saturn"')
  expect(renderToStaticMarkup(<ObjectCard facts={saturn} saved onSave={none} onCenter={none} onClose={none} />)).toContain('♥ Saved')
})

test('once saved, the card says where to find it again', () => {
  expect(card(saturn)).not.toContain('under Saved')
  expect(renderToStaticMarkup(<ObjectCard facts={saturn} saved onSave={none} onCenter={none} onClose={none} />)).toContain('Find it again in Find, under Saved.')
})



// LAYERS

test('the Ground tile is not pressed when the ground is off', () => {
  expect(sheet()).toMatch(/aria-pressed="false"[^>]*>(?:(?!<button).)*Ground/)
})

test('the tiles come in order and Layers has a close button', () => {
  const html = sheet()
  const order = ['Lines', 'Names', 'Borders', 'Planets', 'Deep sky', 'Milky Way', 'Grid', 'Ground', 'Labels', 'Red light'].map(name => html.indexOf(`>${name}<`))

  expect(order.every(index => index > 0)).toBe(true)
  expect([...order].sort((a, b) => a - b)).toEqual(order)
  expect(html).toContain('aria-label="Close Layers"')
})

test('Red light is pressed when the light is red', () => {
  expect(sheet({ light: 'red' })).toMatch(/aria-pressed="true"[^>]*>(?:(?!<button).)*Red light/)
})
