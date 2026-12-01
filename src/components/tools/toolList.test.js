import { expect, test } from 'vitest'
import { TOOL_GROUPS, TOOLS } from './toolList.js'



// GROUPS

test('tools sit in four groups of similar tools, most used first', () => {
  expect(TOOL_GROUPS.map(group => group.title)).toEqual(['Find your way around the sky', 'Catch something special', 'Plan your night out', 'Look closer'])
})

test('each group lists its tools from most to least used', () => {
  expect(TOOL_GROUPS.map(group => group.tools.map(tool => tool.id))).toEqual([
    ['dome', 'phone', 'photo', 'solar-system'],
    ['passes', 'aurora', 'sky-colors'],
    ['map', 'satellite', 'almanac', 'printables'],
    ['moon-map', 'sun'],
  ])
})



// TOOLS

test('every planned tool is listed once', () => {
  const ids = TOOLS.map(tool => tool.id)

  expect(ids).toHaveLength(13)
  expect(new Set(ids).size).toBe(13)
})

test('printable charts is the first ready tool, with its own scene', () => {
  const ready = TOOLS.filter(tool => tool.ready)

  expect(ready[0].id).toBe('printables')
  expect(ready[0].Scene).toBeTypeOf('function')
})

test('the Moon map is ready, with its own scene', () => {
  const moonMap = TOOLS.find(tool => tool.id === 'moon-map')

  expect(moonMap.ready).toBe(true)
  expect(moonMap.Scene).toBeTypeOf('function')
})

test('The Sun today is ready, with its own scene', () => {
  const sun = TOOLS.find(tool => tool.id === 'sun')

  expect(sun.ready).toBe(true)
  expect(sun.Scene).toBeTypeOf('function')
})

test('the sky map and cloud satellite open the Map page, and every other tool its own page', () => {
  expect(TOOLS.find(tool => tool.id === 'map').to).toBe('/map')
  expect(TOOLS.find(tool => tool.id === 'satellite').to).toBe('/map?layer=clouds')
  expect(TOOLS.filter(tool => !['map', 'satellite'].includes(tool.id)).every(tool => tool.to === `/tools/${tool.id}`)).toBe(true)
})
