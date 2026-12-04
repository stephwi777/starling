import { fieldOf } from './wcs.js'



// SETTINGS

const MOON_WIDTH = 0.52
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']

const NO_FILE = 'This browser can’t open that file. Try a JPEG or PNG, or save the photo as a JPEG first.'

export const FAIL_WORDS = {
  nomatch: 'We couldn’t match the stars in this one',
  timeout: 'We couldn’t match the stars in this one',
  busy: 'astrometry.net isn’t answering right now. Try again in a little while.',
  offline: 'You seem to be offline. Connect and try again.',
  notphoto: NO_FILE,
  big: NO_FILE,
  nokey: 'Starling’s photo helper needs an astrometry.net key. Add it to .env.local, then restart npm run dev.',
}



// LISTS AND NUMBERS

export function listWords(names) {
  if (names.length < 3) return names.join(' and ')

  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

export function fieldWords(value) {
  return value >= 10 ? `${value.toFixed(0)}°` : `${(value * 60).toFixed(0)}′`
}

export function hours(value) {
  const minutes = Math.round(value * 60) % 1440

  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

function numberWord(n) {
  return NUMBER_WORDS[n] ?? String(n)
}

function moonWords(width) {
  const moons = Math.round(width / MOON_WIDTH)

  if (moons < 1) return 'smaller than the full Moon'
  if (moons === 1) return 'about one full Moon across'

  return `about ${numberWord(moons)} full Moons across`
}



// SENTENCES

export function summary(contents, wcs) {
  const { width } = fieldOf(wcs)
  const size = contents.close
    ? `just ${width.toFixed(1)}° wide, ${moonWords(width)}`
    : `about ${Math.round(width / 5) * 5}° wide`
  const around = contents.main ?? (contents.deep[0] ? `the ${contents.deep[0].name}` : contents.host)

  return `Your photo shows a patch of sky ${size}, around ${around}.`
}

export function altText(contents) {
  const names = [
    ...contents.shapes.map((shape) => shape.name),
    ...contents.planets.map((planet) => planet.name),
    ...contents.deep.map((object) => object.name),
  ]

  if (!names.length) return 'Your photo of the night sky.'

  return `Your photo of the night sky, showing ${listWords(names.slice(0, 6))}.`
}
