import { expect, test } from 'vitest'
import { knownLinks, linkVerdict, needsGet, withoutDeadLinks } from './links.mjs'



// VERDICTS

test('a page that loads, even after redirects, is fine', () => {
  expect(linkVerdict({ status: 200 })).toBe('ok')
  expect(linkVerdict({ status: 204 })).toBe('ok')
})

test('only page not found, page gone, or an address that no longer exists counts as dead', () => {
  expect(linkVerdict({ status: 404 })).toBe('dead')
  expect(linkVerdict({ status: 410 })).toBe('dead')
  expect(linkVerdict({ code: 'ENOTFOUND' })).toBe('dead')
  expect(linkVerdict({ code: 'ECONNREFUSED' })).toBe('dead')
})

test('blocked, busy, slow or badly certified sites are unsure, so their links stay', () => {
  for (const each of [{ status: 403 }, { status: 429 }, { status: 500 }, { status: 503 }, { code: 'UND_ERR_CONNECT_TIMEOUT' }, { code: 'CERT_HAS_EXPIRED' }, { code: 'EAI_AGAIN' }, {}]) {
    expect(linkVerdict(each)).toBe('unsure')
  }
})

test('anything but a clear yes from a quick check is asked again in full, since some sites answer quick checks wrongly', () => {
  expect(needsGet({ status: 200 })).toBe(false)
  for (const each of [{ status: 404 }, { status: 405 }, { status: 403 }, { code: 'ECONNRESET' }]) expect(needsGet(each)).toBe(true)
})



// DROPPING

test('a link found dead before is checked again from the cache, even once the built places no longer carry it', () => {
  expect(knownLinks(['https://fine.org', 'https://new.org'], ['https://gone.org', 'https://fine.org'])).toEqual(['https://fine.org', 'https://new.org', 'https://gone.org'])
})

test('a place with a dead website loses only its website, so it links to OpenStreetMap or DarkSky instead', () => {
  const places = [{ id: 'a', name: 'A', website: 'https://gone.org' }, { id: 'b', name: 'B', website: 'https://fine.org' }, { id: 'c', name: 'C' }]

  expect(withoutDeadLinks(places, new Set(['https://gone.org']))).toEqual([{ id: 'a', name: 'A' }, places[1], places[2]])
})
