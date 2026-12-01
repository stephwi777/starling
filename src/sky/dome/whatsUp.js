import { wideCompass, fists } from '../words.js'
import { starItem } from './skyAt.js'
import { altAzOf } from './view.js'



// SETTINGS

const MIN_ALT = 3
const SHAPE_ALT = 10
const STAR_LIMIT = 1.6
const DAYLIGHT = -0.8



// WORDS

function whereOf(v) {
  const { alt, az } = altAzOf(v)
  const side = wideCompass(az)

  return { alt, text: `${side[0].toUpperCase()}${side.slice(1)}, ${fists(alt)}` }
}



// LIST

export function whatsUp(sky, timeZone, prepared) {
  const found = []

  sky.bodies.forEach(body => {
    if (body.item.name === 'Sun') return

    const spot = whereOf(body.v)

    if (spot.alt > MIN_ALT) found.push({ item: body.item, name: body.item.name, where: spot.text })
  })

  const daylight = sky.sun.alt > DAYLIGHT

  prepared.stars.mag.forEach((mag, i) => {
    if (daylight || mag >= STAR_LIMIT) return

    const spot = whereOf([sky.stars[i * 3], sky.stars[i * 3 + 1], sky.stars[i * 3 + 2]])

    if (spot.alt > MIN_ALT) {
      const item = starItem(prepared, i)

      found.push({ item, name: item.name, where: spot.text })
    }
  })

  const shapes = []

  sky.shapes.forEach(shape => {
    const spot = whereOf(shape.label)

    if (spot.alt > SHAPE_ALT) shapes.push({ item: shape.item, name: shape.item.name, where: spot.text, rank: shape.item.object.rank, alt: spot.alt })
  })

  shapes.sort((a, b) => a.rank - b.rank || b.alt - a.alt)

  return [
    ...found.sort((a, b) => a.item.mag - b.item.mag),
    ...shapes.map(({ item, name, where }) => ({ item, name, where })),
  ]
}
