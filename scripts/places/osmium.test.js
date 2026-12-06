import { expect, test } from 'vitest'
import { REGION_NAMES, fetchList, geofabrikUrl, missingPlaces } from './osmium.mjs'



// REGIONS

test('the build covers the US, Canada, the UK, Ireland, Australia and New Zealand', () => {
  expect(REGION_NAMES).toEqual(['us', 'canada', 'great-britain', 'ireland', 'australia', 'new-zealand'])
})

test('each region downloads from its Geofabrik folder', () => {
  expect(geofabrikUrl('great-britain')).toBe('https://download.geofabrik.de/europe/great-britain/great-britain-latest.osm.pbf')
  expect(geofabrikUrl('ireland')).toBe('https://download.geofabrik.de/europe/ireland-and-northern-ireland/ireland-and-northern-ireland-latest.osm.pbf')
  expect(geofabrikUrl('australia')).toBe('https://download.geofabrik.de/australia-oceania/australia/australia-latest.osm.pbf')
  expect(geofabrikUrl('new-zealand')).toBe('https://download.geofabrik.de/australia-oceania/new-zealand/new-zealand-latest.osm.pbf')
  expect(geofabrikUrl('us')).toBe('https://download.geofabrik.de/north-america/us-latest.osm.pbf')
})



// FETCH

test('a plain run fetches every region', () => {
  expect(fetchList(REGION_NAMES, null)).toEqual(REGION_NAMES)
})

test('--fetch fetches only the regions asked for', () => {
  expect(fetchList(REGION_NAMES, 'great-britain,ireland')).toEqual(['great-britain', 'ireland'])
  expect(fetchList(REGION_NAMES, ' australia , new-zealand ')).toEqual(['australia', 'new-zealand'])
})

test('--fetch with no regions or one the build doesn’t cover stops before anything runs', () => {
  expect(() => fetchList(REGION_NAMES, undefined)).toThrow(/--fetch/)
  expect(() => fetchList(REGION_NAMES, '')).toThrow(/--fetch/)
  expect(() => fetchList(REGION_NAMES, 'uk')).toThrow(/uk/)
  expect(() => fetchList(['us'], 'canada')).toThrow(/canada/)
})

test('a region with no saved places file is named as missing', async () => {
  expect(await missingPlaces(['no-such-region'])).toEqual(['no-such-region'])
})
