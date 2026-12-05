import { expect, test } from 'vitest'
import { ICON_KEY, iconGroup, placeIcon } from './placeIcons.js'



// GROUPS

test('parks, reserves and sanctuaries share the star; towns get the house and city spots the buildings', () => {
  expect(['park', 'reserve', 'sanctuary'].map(iconGroup)).toEqual(['wild', 'wild', 'wild'])
  expect(iconGroup('community')).toBe('town')
  expect(iconGroup('urban')).toBe('city')
  expect(iconGroup('something new')).toBe('wild')
})

test('the three icons look different from each other', () => {
  const icons = ['park', 'community', 'urban'].map(placeIcon)

  expect(new Set(icons).size).toBe(3)
  expect(placeIcon('reserve')).toBe(placeIcon('park'))
})



// DRAWING

test('each icon is a dot with a dark picture inside, hidden from screen readers', () => {
  for (const kind of ['park', 'community', 'urban']) {
    expect(placeIcon(kind)).toMatch(/^<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1\.5 A10\.5 10\.5 0 1 1 11\.99 1\.5 Z" \/><path class="cut" d="M[^"]+Z" \/><\/svg>$/)
  }
})

test('the map key names each icon', () => {
  expect(ICON_KEY.map(({ group, name }) => [group, name])).toEqual([
    ['wild', 'Dark sky park, reserve or sanctuary'],
    ['town', 'Dark sky community'],
    ['city', 'Urban night sky place'],
  ])
})
