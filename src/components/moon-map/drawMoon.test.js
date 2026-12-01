import { expect, test } from 'vitest'
import { moonView } from '../../sky/moonMap.js'
import { drawMoon } from './drawMoon.js'



// HELPERS

const KC = { latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago', country: 'US' }
const SIZE = 80
const NIGHT = [48, 44, 96]

function flat(width, height, value) {
  return { width, height, data: new Uint8ClampedArray(width * height * 4).fill(value) }
}

const MAPS = { color: flat(64, 32, 180), height: flat(32, 16, 128) }

function draw(iso, lightAll = false) {
  const date = new Date(iso)
  const out = new Uint8ClampedArray(SIZE * SIZE * 4)

  drawMoon(out, SIZE, MAPS, moonView(date, date, KC), { zoom: 1, pan: { x: 0, y: 0 }, lightAll, night: NIGHT })

  return out
}

function litShare(out) {
  let disk = 0
  let lit = 0

  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] < 255) continue

    disk++
    if (out[i] > 120) lit++
  }

  return lit / disk
}



// LIGHT

test('half the face is lit at first quarter', () => {
  expect(Math.abs(litShare(draw('2026-12-17T05:42:00Z')) - 0.5)).toBeLessThan(0.05)
})

test('nearly all the face is lit at full Moon', () => {
  expect(litShare(draw('2026-11-24T14:53:00Z'))).toBeGreaterThan(0.95)
})

test('lighting the whole Moon lights every pixel', () => {
  expect(litShare(draw('2026-12-08T18:00:00Z', true))).toBe(1)
})



// EDGE

test('outside the disk stays clear and the rim is soft', () => {
  const out = draw('2026-11-24T14:53:00Z')
  const corner = 3
  const rimRow = SIZE / 2
  const alphas = []

  for (let x = 0; x < SIZE; x++) alphas.push(out[(rimRow * SIZE + x) * 4 + 3])

  expect(out[corner]).toBe(0)
  expect(alphas.some(a => a > 0 && a < 255)).toBe(true)
})
