import { describe, expect, it } from 'vitest'
import samples from './samples.json'
import { photoContents } from './contents.js'
import { LABEL_KINDS, fitLabels, savedSpot } from './labels.js'



// LABELS

const label = (id, kind, x, y, rank = 1) => ({ id, kind, text: id, point: { x, y }, rank })

describe('fitLabels', () => {
  it('keeps two labels at the same point by moving the second', () => {
    const placed = fitLabels([label('Vega', 'named', 1000, 500), label('Deneb', 'named', 1000, 500, 2)], 1000, 2000, 1000)

    expect(placed.size).toBe(2)
    expect(placed.get('Deneb')).not.toEqual(placed.get('Vega'))
    expect(placed.get('Deneb').left).toBeLessThan(placed.get('Vega').left)
  })

  it('flips a label at the right edge to the left', () => {
    const placed = fitLabels([label('Vega', 'named', 1990, 500)], 1000, 2000, 1000)

    expect(placed.get('Vega').left).toBeLessThan(99.5 - 1.6)
  })

  it('places each label beside its own point and drops the crowded one', () => {
    const placed = fitLabels([label('Alnitak', 'named', 100, 100, 1), label('Alnilam', 'named', 120, 100, 2), label('Mintaka', 'named', 140, 100, 3)], 1000, 1000, 1000)
    const width = 'Alnitak'.length * 13 * 0.46 + 4

    expect([...placed.keys()]).toEqual(['Alnitak', 'Alnilam'])
    expect(placed.get('Alnitak').left * 10).toBeCloseTo(116)
    expect(placed.get('Alnilam').left * 10 + width).toBeCloseTo(104)
  })

  it('centers constellation labels', () => {
    const placed = fitLabels([label('Orion', 'con', 1000, 500)], 1000, 2000, 1000)
    const textWidth = 'Orion'.length * 14 * 0.46 + 4

    expect(placed.get('Orion').left).toBeCloseTo(((500 - textWidth / 2) / 1000) * 100)
  })

  it('anchors each label at the side it was placed on', () => {
    const placed = fitLabels([label('Vega', 'named', 1000, 500), label('Deneb', 'named', 1000, 500, 2), label('Orion', 'con', 1000, 800)], 1000, 2000, 1000)

    expect(placed.get('Vega')).toMatchObject({ x: 51.6, align: 'left' })
    expect(placed.get('Deneb')).toMatchObject({ x: 48.4, align: 'right' })
    expect(placed.get('Orion')).toMatchObject({ x: 50, align: 'center' })
  })
})



// SAVED PICTURE

describe('savedSpot', () => {
  it('grows the gap and the text with the picture', () => {
    const spot = { left: 51.6, top: 50, size: 13, x: 51.6, align: 'left' }

    expect(savedSpot(spot, 4000, 2000, 1000)).toEqual({ x: 2064, y: 1000, size: 52, align: 'left' })
  })

  it('ends a left-side label one gap before its star', () => {
    const placed = fitLabels([label('Vega', 'named', 1000, 500), label('Deneb', 'named', 1000, 500, 2)], 800, 2000, 1000)
    const saved = savedSpot(placed.get('Deneb'), 4000, 2000, 800)

    expect(saved.align).toBe('right')
    expect(saved.x).toBeCloseTo(2000 - 16 * (4000 / 800))
  })

  it('centers a constellation name on its point', () => {
    const placed = fitLabels([label('Orion', 'con', 1000, 500)], 1000, 2000, 1000)

    expect(savedSpot(placed.get('Orion'), 3000, 1500, 1000)).toMatchObject({ x: 1500, y: 750, align: 'center' })
  })
})



// LABEL KINDS

describe('label kinds', () => {
  it('has a size, weight and color for every kind the samples make', () => {
    for (const sample of samples) {
      const contents = photoContents({
        wcs: sample.answer.wcs,
        annotations: sample.answer.annotations,
        taken: new Date(sample.taken),
        observer: sample.observer,
        isBright: () => true,
      })

      for (const { kind } of contents.labels) {
        expect(LABEL_KINDS[kind]).toMatchObject({ size: expect.any(Number), weight: expect.any(Number), color: expect.any(String) })
      }

      expect(fitLabels(contents.labels, 900, sample.answer.wcs.width, sample.answer.wcs.height).size).toBeGreaterThan(0)
    }
  })
})
