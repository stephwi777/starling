import { expect, test } from 'vitest'
import { frame } from './pathFrame.js'
import { findPasses } from '../../sky/passes/passSearch.js'
import saved from '../../sky/passes/fixtures/orbits.json'



// HELPERS

const KANSAS_CITY = { latitude: 39.1, longitude: -94.58 }
const PASSES = findPasses(saved, KANSAS_CITY, new Date(saved.fetchedAt), 10)

function overhead() {
  const track = Array.from({ length: 29 }, (_, i) => {
    const u = i / 28

    return { az: u < 0.5 ? 300 + u * 2 * 58 : (u - 0.5) * 2 * 122, alt: 10 + 76 * Math.sin(u * Math.PI) }
  })

  return { a: track[0], p: { ...track[14], range: 420 }, e: track.at(-1), ends: 'sets', track, tail: [] }
}

function inside(shape, point) {
  return point.x >= shape.left && point.x <= shape.width - 10 && point.y >= 0 && point.y <= shape.ground
}



// SIZE

test('the drawing is 0.6 as tall as wide, within 330 to 680 wide', () => {
  expect(frame(PASSES[0], 200).width).toBe(330)
  expect(frame(PASSES[0], 900).width).toBe(680)
  expect(frame(PASSES[0], 500)).toMatchObject({ width: 500, height: 300, ground: 236 })
})



// PATH

test('every real pass sits inside the sky, above the ground', () => {
  for (const pass of PASSES) {
    const shape = frame(pass, 560)

    expect(shape.drawn).toHaveLength(29)
    expect(shape.drawn.every(point => inside(shape, point))).toBe(true)
  }
})

test('an overhead pass stays under one full turn, with each compass letter once', () => {
  const shape = frame(overhead(), 560)
  const names = shape.letters.map(az => ((az % 360) + 360) % 360)

  expect(shape.hi - shape.lo).toBeLessThan(360)
  expect(new Set(names).size).toBe(names.length)
  expect([shape.drawn[0], shape.drawn[14], shape.drawn.at(-1)].every(point => inside(shape, point))).toBe(true)
})

test('compass letters every 45° on narrow drawings and 22.5° on wide ones', () => {
  const narrow = frame(PASSES[0], 400).letters
  const wide = frame(PASSES[0], 600).letters

  expect(narrow.every(az => az % 45 === 0)).toBe(true)
  expect(wide.some(az => az % 45 !== 0)).toBe(true)
})

test('a fading pass carries its shadow tail', () => {
  const fading = PASSES.find(pass => pass.ends === 'fades')
  const shape = frame(fading, 560)

  expect(shape.shadow.length).toBe(fading.tail.length + 1)
  expect(shape.shadow[0]).toEqual(shape.drawn.at(-1))
})
