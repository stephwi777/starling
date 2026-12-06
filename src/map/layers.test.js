import { expect, test } from 'vitest'
import { LAYERS, readyLayers, startLayers } from './layers.js'



// LAYERS

test('light pollution is ready and starts on', () => {
  expect(readyLayers().map(layer => layer.id)).toEqual(['lights', 'roads', 'places', 'observatories', 'clouds'])
  expect(startLayers([]).lights).toBe(true)
})

test('a link turns layers on over the defaults', () => {
  expect(startLayers(['roads'])).toEqual({ lights: true, roads: true, places: true, observatories: true, clouds: false })
})

test('there is no Aurora layer; the aurora is a line in the Your sky box', () => {
  expect(LAYERS.some(layer => layer.id === 'aurora')).toBe(false)
})

test('Stargazing places is a ready layer, on at the start', () => {
  expect(LAYERS.find(layer => layer.id === 'places')).toMatchObject({ on: true, ready: true })
})



// CLOUDS

test('the Clouds switch is ready', () => {
  expect(readyLayers().some(layer => layer.id === 'clouds')).toBe(true)
})
