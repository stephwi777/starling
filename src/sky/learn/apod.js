// SETTINGS

export const APOD_FEED = 'https://science.nasa.gov/wp-json/wp/v2/apod-basic?per_page=1'

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }



// TEXT

export function plainText(html = '') {
  return html
    .replace(/<(br|\/p)[^>]*>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match)
    .replace(/\s+/g, ' ')
    .trim()
}

function explanationText(html = '') {
  const withoutTeaser = html.split(/<strong>\s*Tomorrow/i)[0]

  return plainText(withoutTeaser).replace(/^Explanation:\s*/i, '')
}



// LOADING

function fromFeed(entry) {
  const title = plainText(entry.title)

  return {
    date: entry.date,
    title,
    explanation: explanationText(entry.explanation),
    media_type: entry.media_type,
    image: entry.hdurl,
    alt: plainText(entry.alt) || title,
    credit: plainText(entry.credit || entry.copyright),
    page: entry.permalink,
  }
}

export async function fetchApod(fetcher = fetch) {
  const response = await fetcher(APOD_FEED)

  if (!response.ok) throw new Error(`APOD request failed with ${response.status}`)

  const [newest] = await response.json()

  if (!newest) throw new Error('APOD feed was empty')

  return fromFeed(newest)
}
