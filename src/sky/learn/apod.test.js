import { expect, test } from 'vitest'
import { APOD_FEED, fetchApod, plainText } from './apod.js'

const ENTRY = {
  date: '2026-12-05',
  title: 'MESSENGER&#039;s First Day',
  permalink: 'https://science.nasa.gov/image-article/apod-2011-october-8-messengers-first-day-2/',
  media_type: 'image',
  explanation: '<strong>Explanation:</strong> One solar day on a <a href="https://example.com">planet</a> is noon to noon.<br><br><strong>Tomorrow\'s picture: </strong>Sunday\'s Childe',
  credit: '<a href="http://www.nasa.gov/">NASA</a>/<a href="http://www.jhuapl.edu/">JHU APL</a> &amp; CIW',
  alt: 'Two maps of a hemisphere of Mercury.  One in black and white and one in color.',
  url: 'https://science.nasa.gov/image-article/apod-2011-october-8-messengers-first-day-2/',
  hdurl: 'https://assets.science.nasa.gov/dynamicimage/assets/science/cds/apod/apod/2026/december/mercury.jpg?w=1619&h=992&fit=clip',
}

function fetcher(body, ok = true) {
  const calls = []
  return { calls, fetch: async url => { calls.push(url); return { ok, status: 503, json: async () => body } } }
}

test('asks NASA’s science.nasa.gov feed for just the newest entry', async () => {
  const network = fetcher([ENTRY])
  await fetchApod(network.fetch)
  expect(network.calls).toEqual(['https://science.nasa.gov/wp-json/wp/v2/apod-basic?per_page=1'])
  expect(APOD_FEED).toBe(network.calls[0])
})

test('turns the feed entry into the plain fields the card shows', async () => {
  const apod = await fetchApod(fetcher([ENTRY]).fetch)
  expect(apod).toEqual({
    date: '2026-12-05',
    title: "MESSENGER's First Day",
    explanation: 'One solar day on a planet is noon to noon.',
    media_type: 'image',
    image: ENTRY.hdurl,
    alt: 'Two maps of a hemisphere of Mercury. One in black and white and one in color.',
    credit: 'NASA/JHU APL & CIW',
    page: ENTRY.permalink,
  })
})

test('falls back to the title when an entry has no description', async () => {
  const apod = await fetchApod(fetcher([{ ...ENTRY, alt: '' }]).fetch)
  expect(apod.alt).toBe("MESSENGER's First Day")
})

test('a failed request throws', async () => {
  await expect(fetchApod(fetcher(null, false).fetch)).rejects.toThrow('503')
})

test('an empty feed throws', async () => {
  await expect(fetchApod(fetcher([]).fetch)).rejects.toThrow()
})

test('plainText removes tags, decodes entities and tidies spaces', () => {
  expect(plainText('<em>Rho</em>&nbsp;Oph &amp; &#8217;s  &#x41;\n')).toBe('Rho Oph & ’s A')
  expect(plainText('&amp;lt;b&amp;gt;')).toBe('&lt;b&gt;')
  expect(plainText(undefined)).toBe('')
})
