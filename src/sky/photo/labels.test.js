import { describe, expect, it } from 'vitest'
import { fitLabels } from './labels.js'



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
})
