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

test('the Star dome is ready, with its own scene and page', () => {
  const dome = TOOLS.find(tool => tool.id === 'dome')

  expect(dome.ready).toBe(true)
  expect(dome.Scene).toBeTypeOf('function')
  expect(dome.to).toBe('/tools/dome')
})

test('printable charts is ready, with its own scene', () => {
  const printables = TOOLS.find(tool => tool.id === 'printables')

  expect(printables.ready).toBe(true)
  expect(printables.Scene).toBeTypeOf('function')
})

test('the Aurora tool is ready, with its own scene', () => {
  const aurora = TOOLS.find(tool => tool.id === 'aurora')

  expect(aurora.ready).toBe(true)
  expect(aurora.Scene).toBeTypeOf('function')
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

test('Sky colors is ready, with its own scene', () => {
  const colors = TOOLS.find(tool => tool.id === 'sky-colors')

  expect(colors.ready).toBe(true)
  expect(colors.Scene).toBeTypeOf('function')
  expect(colors.to).toBe('/tools/sky-colors')
})

test('the Solar system view is ready, with its own scene', () => {
  const solar = TOOLS.find(tool => tool.id === 'solar-system')

  expect(solar.ready).toBe(true)
  expect(solar.Scene).toBeTypeOf('function')
  expect(solar.to).toBe('/tools/solar-system')
})

test('the Photo star finder is ready, with its own scene', () => {
  const photo = TOOLS.find(tool => tool.id === 'photo')

  expect(photo.ready).toBe(true)
  expect(photo.Scene).toBeTypeOf('function')
  expect(photo.to).toBe('/tools/photo')
})
