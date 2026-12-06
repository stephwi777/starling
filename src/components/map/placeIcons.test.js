import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { ICON_KEY, iconGroup, placeIcon, placeShape } from './placeIcons.js'



// HELPERS

const CSS = readFileSync(new URL('../../pages/SkyMap.css', import.meta.url), 'utf8')

function outer(icon) {
  return icon.match(/<path d="([^"]+)"/)[1]
}

function fillOf(group) {
  const rule = CSS.match(new RegExp(`([^}]*\\.shape-${group}\\b[^{]*)\\{([^}]*)\\}`))

  return rule?.[2].match(/fill:\s*([^;]+);/)?.[1].trim() ?? 'var(--teal)'
}



// GROUPS

test('parks, reserves and sanctuaries share the star; towns get the house and city spots the buildings', () => {
  expect(['park', 'reserve', 'sanctuary'].map(iconGroup)).toEqual(['wild', 'wild', 'wild'])
  expect(iconGroup('community')).toBe('town')
  expect(iconGroup('urban')).toBe('city')
  expect(iconGroup('something new')).toBe('wild')
})

test('parks, forests and nature reserves share the tree; campgrounds, viewpoints and observatories get their own', () => {
  expect(['national-park', 'state-park', 'provincial-park', 'local-park', 'reserve-area', 'forest'].map(iconGroup)).toEqual(Array(6).fill('outdoors'))
  expect(iconGroup('campground')).toBe('camp')
  expect(iconGroup('viewpoint')).toBe('view')
  expect(['observatory', 'planetarium'].map(iconGroup)).toEqual(['dome', 'dome'])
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

test('parks, campgrounds, viewpoints and observatories have a shape of their own, not the certified dot', () => {
  const dot = outer(placeIcon('park'))

  for (const kind of ['state-park', 'campground', 'viewpoint', 'observatory']) {
    expect(outer(placeIcon(kind))).not.toBe(dot)
  }
})

test('each new icon names its group on the svg, hidden from screen readers', () => {
  expect(placeIcon('forest')).toMatch(/^<svg class="shape-outdoors" viewBox="0 0 24 24" aria-hidden="true">/)
  expect(placeIcon('campground')).toContain('class="shape-camp"')
  expect(placeIcon('viewpoint')).toContain('class="shape-view"')
  expect(placeIcon('planetarium')).toContain('class="shape-dome"')
})

test('a protected landscape wears the outdoors shape like other parks', () => {
  expect(placeIcon('landscape')).toBe(placeIcon('forest'))
})

test('campgrounds, viewpoints and parks each get a different picture', () => {
  const icons = ['local-park', 'campground', 'viewpoint'].map(placeIcon)

  expect(new Set(icons).size).toBe(3)
})



// COLORS

test('parks, campgrounds and viewpoints are lilac and observatories bronze', () => {
  expect(['outdoors', 'camp', 'view'].map(fillOf)).toEqual(['var(--lilac)', 'var(--lilac)', 'var(--lilac)'])
  expect(fillOf('dome')).toBe('var(--bronze)')
})

test('in red light, where every color turns red, no two groups share both a shape and a color', () => {
  const looks = [['wild', 'park'], ['outdoors', 'forest'], ['camp', 'campground'], ['view', 'viewpoint'], ['dome', 'observatory']].map(([group, kind]) => `${outer(placeIcon(kind))}|${placeIcon(kind).match(/class="cut"[^>]*d="([^"]+)"/)[1]}|${fillOf(group)}`)

  expect(new Set(looks).size).toBe(looks.length)
  expect(outer(placeIcon('observatory'))).not.toBe(outer(placeIcon('forest')))
})



// KEY

test('the map key names each icon', () => {
  expect(ICON_KEY.map(({ group, name }) => [group, name])).toEqual([
    ['wild', 'Dark sky park, reserve or sanctuary'],
    ['town', 'Dark sky community'],
    ['city', 'Urban night sky place'],
    ['outdoors', 'Park, forest or nature reserve'],
    ['camp', 'Campground'],
    ['view', 'Viewpoint'],
    ['dome', 'Observatory or planetarium'],
  ])
})

test('the observatory key line belongs to the observatories layer, the rest to places', () => {
  expect(ICON_KEY.map(({ layer }) => layer)).toEqual(['places', 'places', 'places', 'places', 'places', 'places', 'observatories'])
})



// SHAPES

test('a place’s shape gives the same outline and picture its marker draws', () => {
  for (const kind of ['park', 'forest', 'observatory']) {
    const { outer: edge, cut, transform } = placeShape(kind)
    const icon = placeIcon(kind)

    expect(outer(icon)).toBe(edge)
    expect(icon).toContain(`class="cut" d="${cut}"`)
    if (transform) expect(icon).toContain(`transform="${transform}"`)
  }

  expect(placeShape('park').transform).toBeNull()
})
