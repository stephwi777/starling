import { expect, test } from 'vitest'
import { lightTileUrl, readTileUrl } from './lightUrls.js'



// ADDRESSES

test('tile addresses carry the view and the light, so red light gets new tiles', () => {
  expect(lightTileUrl('night', 'normal')).toBe('starling-lights://night/{z}/{x}/{y}?light=normal')
  expect(lightTileUrl('steps', 'red')).toBe('starling-lights://steps/{z}/{x}/{y}?light=red')
  expect(readTileUrl('starling-lights://steps/7/30/48?light=red')).toEqual({ kind: 'steps', z: 7, x: 30, y: 48, light: 'red' })
})
