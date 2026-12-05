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
    ['map', 'almanac', 'printables'],
    ['moon-map', 'sun'],
  ])
})



// TOOLS

test('every planned tool is listed once', () => {
  const ids = TOOLS.map(tool => tool.id)

  expect(ids).toHaveLength(12)
  expect(new Set(ids).size).toBe(12)
})

test('the Star dome is ready, with its own scene and page', () => {
  const dome = TOOLS.find(tool => tool.id === 'dome')

  expect(dome.ready).toBe(true)
  expect(dome.Scene).toBeTypeOf('function')
  expect(dome.to).toBe('/tools/dome')
})

test('the phone sky view points at its own page and has its scene, but waits to be ready', () => {
  const phone = TOOLS.find(tool => tool.id === 'phone')

  expect(phone.to).toBe('/tools/phone')
  expect(phone.Scene).toBeTypeOf('function')
  expect(phone.ready).toBe(false)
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

test('the sky map opens the Map page, and every other tool its own page', () => {
  expect(TOOLS.find(tool => tool.id === 'map').to).toBe('/map')
  expect(TOOLS.filter(tool => tool.id !== 'map').every(tool => tool.to === `/tools/${tool.id}`)).toBe(true)
})

test('the Sky map is ready, with its own scene', () => {
  const map = TOOLS.find(tool => tool.id === 'map')

  expect(map.ready).toBe(true)
  expect(map.Scene).toBeTypeOf('function')
  expect(map.to).toBe('/map')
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

test('Space station passes is ready, with its own scene', () => {
  const passes = TOOLS.find(tool => tool.id === 'passes')

  expect(passes.ready).toBe(true)
  expect(passes.Scene).toBeTypeOf('function')
  expect(passes.to).toBe('/tools/passes')
})

test('the Photo star finder is ready, with its own scene', () => {
  const photo = TOOLS.find(tool => tool.id === 'photo')

  expect(photo.ready).toBe(true)
  expect(photo.Scene).toBeTypeOf('function')
  expect(photo.to).toBe('/tools/photo')
})
