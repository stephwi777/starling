// SETTINGS

export const KINDS = {
  'international-dark-sky-reserve': 'reserve',
  'international-dark-sky-park': 'park',
  'international-dark-sky-sanctuary': 'sanctuary',
  'international-dark-sky-community': 'community',
  'urban-night-sky-place': 'urban',
}

const NAMED = { amp: '&', quot: '"', apos: '’', lt: '<', gt: '>', nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…' }
const NOT_WEBSITES = /^(mailto:|tel:)|\/\/([a-z0-9-]+\.)*(darksky\.org|box\.com|goo\.gl|google\.[a-z.]+|youtube\.com|facebook\.com)\//i
const MAX_ID = 80
const VAGUE = ['state', 'region', 'county', 'country', 'province', 'state_district']



// TEXT

function decode(text) {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, number) => String.fromCodePoint(Number(number)))
    .replace(/&([a-z]+);/gi, (whole, name) => NAMED[name.toLowerCase()] ?? whole)
}

function fold(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

function plain(html) {
  return decode(html.replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, ' ').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
}

function website(link) {
  const text = link.trim().split(/\s/)[0]

  if (/[@“”"'<>]/.test(text) || NOT_WEBSITES.test(text)) return null

  try {
    const url = new URL(text)
    return /^https?:$/.test(url.protocol) && /\.[a-z]{2,}$/i.test(url.hostname) ? text : null
  } catch {
    return null
  }
}

function section(html, label) {
  const start = html.search(new RegExp(`<h3[^>]*>\\s*${label}\\s*</h3>`, 'i'))

  if (start < 0) return ''

  const body = html.slice(start).replace(/^<h3[^>]*>[\s\S]*?<\/h3>/i, '')
  const end = body.search(/<h3/i)

  return end < 0 ? body : body.slice(0, end)
}



// FACTS

export function placeId(slug) {
  let text = slug

  try {
    text = decodeURIComponent(slug)
  } catch {
    text = slug
  }

  return fold(text).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, MAX_ID).replace(/-+$/, '')
}

export function nameKey(name) {
  return fold(decode(name))
    .replace(/urban night sky place/g, ' ')
    .replace(/international/g, ' ')
    .replace(/dark[ -]?sky (park|reserve|sanctuary|community|place)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function fromDarkSky(item, typeSlug) {
  const html = item.content?.rendered ?? ''
  const year = section(html, 'Designated').match(/\d{4}/)
  const address = plain(section(html, 'Address'))
  const links = [...html.matchAll(/href="([^"]+)"/gi)].map(match => decode(match[1]))

  return {
    id: placeId(item.slug),
    name: decode(item.title.rendered).replace(/\s+/g, ' ').trim(),
    kind: KINDS[typeSlug],
    year: year ? Number(year[0]) : null,
    address: address || null,
    website: links.map(website).find(Boolean) ?? null,
    darkSky: item.link,
  }
}



// POSITIONS

export function placePosition(place, { fixes, wikidata, found }) {
  const sources = [
    ['fix', fixes[place.id]],
    ['wikidata', wikidata.get(nameKey(place.name))],
    ['geocoder', found[place.id]],
  ].filter(([, source]) => source)
  const placed = sources.find(([, source]) => Number.isFinite(source.latitude) && Number.isFinite(source.longitude))

  if (!placed) return null

  const fill = key => [fixes[place.id], found[place.id], wikidata.get(nameKey(place.name))].find(source => source?.[key])?.[key] ?? null

  return { latitude: placed[1].latitude, longitude: placed[1].longitude, country: fill('country'), timeZone: fill('timeZone'), from: placed[0] }
}

export function isVague(level) {
  return VAGUE.includes(level)
}



// STEPS

export function restep(places, stepAt) {
  let changed = 0

  const next = places.map(place => {
    const step = stepAt(place.longitude, place.latitude)

    if (step !== place.step) changed++

    return { ...place, step }
  })

  return { places: next, changed }
}
