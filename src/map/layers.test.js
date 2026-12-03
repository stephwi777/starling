import { expect, test } from 'vitest'
import { readyLayers, startLayers } from './layers.js'



// LAYERS

test('light pollution is ready and starts on', () => {
  expect(readyLayers().map(layer => layer.id)).toEqual(['lights', 'roads'])
  expect(startLayers([]).lights).toBe(true)
})

test('a link turns layers on over the defaults', () => {
  expect(startLayers(['roads'])).toEqual({ lights: true, roads: true, places: true, observatories: true, aurora: false, clouds: false })
})
