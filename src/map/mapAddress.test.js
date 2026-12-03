import { expect, test } from 'vitest'
import { startLayers } from './layers.js'
import { readMapAddress, writeMapAddress } from './mapAddress.js'



// READING

test('a view link opens there, with the zoom kept between 1 and 13', () => {
  expect(readMapAddress('?at=38.63,-90.2,9').at).toEqual({ lat: 38.63, lon: -90.2, zoom: 9 })
  expect(readMapAddress('?at=38.63,-90.2,20').at.zoom).toBe(13)
  expect(readMapAddress('?at=38.63,-90.2,0').at.zoom).toBe(1)
})

test('broken view links are ignored', () => {
  for (const at of ['abc', '95,0,4', '38,-200,4', '38,-90', '', '38,-90,4,5']) expect(readMapAddress(`?at=${at}`).at, at).toBeNull()
  expect(readMapAddress('').at).toBeNull()
})

test('layer links keep known layers that start off, once each, in menu order', () => {
  expect(readMapAddress('?layers=clouds,aurora,clouds,lasers,lights').layers).toEqual(['aurora', 'clouds'])
  expect(readMapAddress('').layers).toEqual([])
})

test('place ids are plain words with dashes, anything else is ignored', () => {
  expect(readMapAddress('?place=stacy-park').place).toBe('stacy-park')
  expect(readMapAddress('?place=%3Cscript%3E').place).toBeNull()
  expect(readMapAddress('').place).toBeNull()
})



// WRITING

test('the address lists only the layers turned on beyond the defaults, and the open place', () => {
  expect(writeMapAddress({ layers: startLayers([]), place: null })).toBe('')
  expect(writeMapAddress({ layers: startLayers(['roads']), place: 'stacy-park' })).toBe('?layers=roads&place=stacy-park')
})

test('the address never holds a view, so it can never hold home', () => {
  expect(writeMapAddress({ layers: startLayers(['roads', 'clouds']), place: null })).not.toContain('at=')
})
