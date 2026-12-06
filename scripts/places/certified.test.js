import { expect, test } from 'vitest'
import { KINDS, fromDarkSky, isVague, nameKey, placeId, placePosition, restep } from './certified.mjs'



// HELPERS

const stacyItem = {
  slug: 'stacy-park-urban-night-sky-place',
  title: { rendered: 'Stacy Park' },
  link: 'https://darksky.org/places/stacy-park-urban-night-sky-place/',
  content: {
    rendered: [
      '<h3 class="idsp">Designated</h3>\n<p>2021</p>',
      '<h3 class="idsp">Category</h3>\n<p>Urban Night Sky Place</p>',
      '<p><a href="https://darksky.org/our-work/conservation/idsp/finder/" target="_blank" rel="noopener"><img src="x.jpg" alt="" /></a></p>',
      '<h3 class="idsp">Address</h3>\n<p class="font_7"><span>9750 Old Bonhomme Rd.<br />\nOlivette, MO 63132<br />\n<a href="https://goo.gl/maps/DC1oEN9WRadgEd6g7">Google Maps</a></span></p>',
      '<h3 class="idsp">Contact</h3>\n<p><a href="mailto:someone@example.com">Someone</a><br />\n<a href="https://www.olivetteparksandrec.com/stacy-park.html" target="_blank">Website</a></p>',
      '<h3 class="idsp">Documents</h3>\n<p><a href="https://darksky.box.com/s/xxlges7k7imcv2y9xlwx771set2k6vb0">Application</a></p>',
    ].join('\n'),
  },
}



// FACTS

test('a DarkSky place becomes plain facts, with no description copied', () => {
  const place = fromDarkSky(stacyItem, 'urban-night-sky-place')

  expect(place).toEqual({
    id: 'stacy-park-urban-night-sky-place',
    name: 'Stacy Park',
    kind: 'urban',
    year: 2021,
    address: '9750 Old Bonhomme Rd. Olivette, MO 63132',
    website: 'https://www.olivetteparksandrec.com/stacy-park.html',
    darkSky: 'https://darksky.org/places/stacy-park-urban-night-sky-place/',
  })
})

test('names lose their HTML entities and ids stay link-safe', () => {
  expect(fromDarkSky({ ...stacyItem, title: { rendered: 'Parc national du Mont-M&#233;gantic &#8211; R&#233;serve' } }, 'international-dark-sky-reserve').name).toBe('Parc national du Mont-Mégantic – Réserve')
  expect(placeId('mont-m%c3%a9gantic-reserve')).toBe('mont-megantic-reserve')
  expect(placeId('a'.repeat(120))).toHaveLength(80)
})

test('only the five certified kinds count; approved lodging does not', () => {
  expect(Object.keys(KINDS).sort()).toEqual(['international-dark-sky-community', 'international-dark-sky-park', 'international-dark-sky-reserve', 'international-dark-sky-sanctuary', 'urban-night-sky-place'])
})

test('names match across sources without the certification words', () => {
  expect(nameKey('Big Bend National Park International Dark Sky Park')).toBe(nameKey('Big Bend National Park'))
  expect(nameKey('Parc du Mont-Mégantic')).toBe('parc du mont megantic')
})



// POSITIONS

test('a hand fix beats Wikidata, which beats the geocoder; no position means left out', () => {
  const place = { id: 'stacy-park-urban-night-sky-place', name: 'Stacy Park' }
  const wikidata = new Map([['stacy park', { latitude: 38.6708, longitude: -90.3922, country: 'US' }]])
  const found = { 'stacy-park-urban-night-sky-place': { latitude: 38.67, longitude: -90.39, country: 'US', timeZone: 'America/Chicago' } }
  const fixes = { 'stacy-park-urban-night-sky-place': { latitude: 38.671, longitude: -90.393 } }

  expect(placePosition(place, { fixes, wikidata, found })).toEqual({ latitude: 38.671, longitude: -90.393, country: 'US', timeZone: 'America/Chicago', from: 'fix' })
  expect(placePosition(place, { fixes: {}, wikidata, found }).from).toBe('wikidata')
  expect(placePosition(place, { fixes: {}, wikidata: new Map(), found }).from).toBe('geocoder')
  expect(placePosition(place, { fixes: {}, wikidata: new Map(), found: {} })).toBeNull()
})

test('broken links on DarkSky’s pages never become a place’s website', () => {
  const withLinks = (...links) => ({ ...stacyItem, content: { rendered: links.map(link => `<a href="${link}">x</a>`).join('') } })

  expect(fromDarkSky(withLinks('http://“eleanor@example.com”', 'http://“mailto:someone@nps.gov', 'http://the-town-becomes-a-community'), 'urban-night-sky-place').website).toBeNull()
  expect(fromDarkSky(withLinks('https://www.visitogden.com/directory/north-fork-park/ target='), 'urban-night-sky-place').website).toBe('https://www.visitogden.com/directory/north-fork-park/')
})

test('a geocoder answer that is only a region’s middle is flagged for a person to check', () => {
  expect(['state', 'region', 'county', 'country', 'province', 'state_district'].every(isVague)).toBe(true)
  expect(['park', 'village', 'town', 'island', 'nature_reserve', undefined].some(isVague)).toBe(false)
})



// RESTEP

test('restep gives every place a new step, keeping every other field and the order', () => {
  const places = [
    { id: 'b', name: 'B', latitude: 10, longitude: 20, step: 3 },
    { id: 'a', name: 'A', latitude: -5, longitude: 7, step: 2 },
    { id: 'c', name: 'C', latitude: 1, longitude: 2, step: 4 },
  ]
  const { places: next, changed } = restep(places, (lon, lat) => (lat === 1 ? 4 : lat + 1))

  expect(next.map(place => place.id)).toEqual(['b', 'a', 'c'])
  expect(next.map(place => place.step)).toEqual([11, -4, 4])
  expect(next[0]).toEqual({ id: 'b', name: 'B', latitude: 10, longitude: 20, step: 11 })
  expect(changed).toBe(2)
  expect(places[0].step).toBe(3)
})
