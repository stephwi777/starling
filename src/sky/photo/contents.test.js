import { describe, expect, it } from 'vitest'
import samples from './samples.json'
import { photoContents } from './contents.js'

const always = () => true

function contentsOf(id, changes = {}) {
  const sample = samples.find((item) => item.id === id)

  return photoContents({
    wcs: sample.answer.wcs,
    annotations: sample.answer.annotations,
    taken: new Date(sample.taken),
    observer: sample.observer,
    isBright: always,
    ...changes,
  })
}

describe('photoContents for the Orion photo', () => {
  const contents = contentsOf('orion')

  it('finds the main constellation and its neighbors', () => {
    const ids = contents.shapes.map((shape) => shape.id)

    expect(contents.main).toBe('Orion')
    expect(ids).toContain('Taurus')
    expect(ids).toContain('Lepus')
    expect(contents.close).toBe(false)
  })

  it('places named stars in photo pixels', () => {
    const betelgeuse = contents.stars.find((star) => star.id === 'Betelgeuse')

    expect(Math.hypot(betelgeuse.point.x - 769.57, betelgeuse.point.y - 166.41)).toBeLessThan(1)
    expect(contents.stars.map((star) => star.id)).toContain('Rigel')
  })

  it('finds sky treasures', () => {
    const ids = contents.deep.map((object) => object.id)

    expect(ids).toContain('M42')
    expect(ids).toContain('M45')
  })

  it('leaves out stars that are not bright in the picture', () => {
    const betelgeuse = contentsOf('orion').stars.find((star) => star.id === 'Betelgeuse').point
    const dim = (x, y) => Math.hypot(x - betelgeuse.x, y - betelgeuse.y) > 10
    const stars = contentsOf('orion', { isBright: dim }).stars

    expect(stars.map((star) => star.id)).not.toContain('Betelgeuse')
  })
})

describe('photoContents for the Jupiter photo', () => {
  it('finds Jupiter and names Sagittarius', () => {
    const contents = contentsOf('jupiter')

    expect(contents.main).toBe('Sagittarius')
    expect(contents.planets[0].id).toBe('Jupiter')
    expect(Math.hypot(contents.planets[0].point.x - 1065.9, contents.planets[0].point.y - 599.5)).toBeLessThan(2)
    expect(contents.featured).toBe('Jupiter')
    expect(contents.planets.map((planet) => planet.id)).not.toContain('Mars')
  })

  it('leaves out a planet that is not bright in the picture', () => {
    const away = (x, y) => Math.hypot(x - 902.3, y - 662.9) > 10
    const contents = contentsOf('jupiter', { isBright: away })

    expect(contents.planets.map((planet) => planet.id)).not.toContain('Saturn')
  })

  it('has no planets without a time', () => {
    const contents = contentsOf('jupiter', { taken: null })

    expect(contents.planets).toEqual([])
    expect(contents.featured).toBe('Sagittarius')
  })
})

describe('photoContents for the Pleiades photo', () => {
  const contents = contentsOf('pleiades')

  it('is a close-up in Taurus with no constellation lines', () => {
    expect(contents.close).toBe(true)
    expect(contents.host).toBe('Taurus')
    expect(contents.shapes).toEqual([])
    expect(contents.featured).toBe('M45')
  })

  it('names the sisters', () => {
    const names = contents.stars.map((star) => star.name)

    expect(names).toContain('Electra')
    expect(names).toContain('Merope')
    expect(names).toContain('Alcyone')
  })

  it('uses Starling\'s own entry for stars it has, even faint ones', () => {
    const electra = contents.stars.find((star) => star.name === 'Electra')

    expect(electra.hint).not.toBe('A star with its own name, in your photo.')
  })

  it('drops an annotation-only star that is not bright in the picture', () => {
    const merope = contents.stars.find((star) => star.name === 'Merope').point
    const away = (x, y) => Math.hypot(x - merope.x, y - merope.y) > 10
    const names = contentsOf('pleiades', { isBright: away }).stars.map((star) => star.name)

    expect(names).not.toContain('Merope')
    expect(names).toContain('Alcyone')
  })

  it('adds clouds Starling does not have', () => {
    expect(contents.deep.map((object) => object.id)).toContain('NGC 1432')
  })
})
