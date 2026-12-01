import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import ObjectCard from './ObjectCard.jsx'
import LayersSheet from './LayersSheet.jsx'
import GearPicker, { telescopeReady } from './GearPicker.jsx'
import { GEAR_PRESETS } from '../../sky/dome/gear.js'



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
  return renderToStaticMarkup(<LayersSheet layers={layers} onLayers={none} gearOn={false} onGear={none} light="normal" onLight={none} onClose={none} {...overrides} />)
}

function picker(chosenId) {
  return renderToStaticMarkup(<GearPicker setups={GEAR_PRESETS} chosenId={chosenId} onChoose={none} onAddTelescope={none} onClose={none} />)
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



// LAYERS

test('the Ground tile is not pressed when the ground is off', () => {
  expect(sheet()).toMatch(/aria-pressed="false"[^>]*>(?:(?!<button).)*Ground/)
})

test('the tiles come in order and Layers has a close button', () => {
  const html = sheet()
  const order = ['Lines', 'Names', 'Borders', 'Planets', 'Deep sky', 'Milky Way', 'Grid', 'Ground', 'Labels', 'My gear', 'Red light'].map(name => html.indexOf(`>${name}<`))

  expect(order.every(index => index > 0)).toBe(true)
  expect([...order].sort((a, b) => a - b)).toEqual(order)
  expect(html).toContain('aria-label="Close Layers"')
})

test('Red light is pressed when the light is red', () => {
  expect(sheet({ light: 'red' })).toMatch(/aria-pressed="true"[^>]*>(?:(?!<button).)*Red light/)
})



// GEAR

test('the picker lists No circle first and marks the chosen setup', () => {
  const html = picker('b1050')

  expect(html).toContain('role="radiogroup"')
  expect(html.indexOf('No circle')).toBeLessThan(html.indexOf('Binoculars 7×35'))
  expect(html).toMatch(/aria-checked="true"[^>]*>(?:(?!<button).)*Binoculars 10×50/)
  expect(html).toContain('aria-label="Close My gear"')
})

test('with nothing chosen, No circle is the checked one', () => {
  expect(picker(null)).toMatch(/aria-checked="true"[^>]*>(?:(?!<button).)*No circle/)
})



// READY

test('Save is ready only when all three are numbers above 0', () => {
  expect(telescopeReady({ focal: '1200', eyepiece: '25', apparent: '52' })).toBe(true)
  expect(telescopeReady({ focal: 1200, eyepiece: 25, apparent: 52 })).toBe(true)
  expect(telescopeReady({ focal: '', eyepiece: '25', apparent: '52' })).toBe(false)
  expect(telescopeReady({ focal: '1200', eyepiece: '  ', apparent: '52' })).toBe(false)
  expect(telescopeReady({ focal: '0', eyepiece: '25', apparent: '52' })).toBe(false)
  expect(telescopeReady({ focal: '1200', eyepiece: '-25', apparent: '52' })).toBe(false)
  expect(telescopeReady({ focal: 'abc', eyepiece: '25', apparent: '52' })).toBe(false)
  expect(telescopeReady({ focal: '1200', eyepiece: '25', apparent: 'Infinity' })).toBe(false)
})



test('only the chosen gear radio is a tab stop, so arrow keys move between them', () => {
  const html = renderToStaticMarkup(<GearPicker setups={GEAR_PRESETS} chosenId="b1050" onChoose={() => {}} onAddTelescope={() => {}} onClose={() => {}} />)
  const stops = [...html.matchAll(/role="radio"[^>]*>/g)].map(match => match[0])

  expect(stops.filter(tag => tag.includes('tabindex="0"'))).toHaveLength(1)
  expect(stops.find(tag => tag.includes('tabindex="0"'))).toContain('aria-checked="true"')
  expect(stops.filter(tag => tag.includes('tabindex="-1"'))).toHaveLength(stops.length - 1)
})
