import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { rename, rm, stat } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'



// SETTINGS

export const CACHE = '.cache/osm'

const GEOFABRIK = 'https://download.geofabrik.de'
const REGIONS = {
  us: 'north-america/us',
  canada: 'north-america/canada',
  'great-britain': 'europe/great-britain/great-britain',
  ireland: 'europe/ireland-and-northern-ireland/ireland-and-northern-ireland',
  australia: 'australia-oceania/australia/australia',
  'new-zealand': 'australia-oceania/new-zealand/new-zealand',
}
export const REGION_NAMES = Object.keys(REGIONS)
const MB = 1024 * 1024
const REPORT_EVERY = 100 * MB

const TAGS = [
  'nwr/boundary=national_park,protected_area',
  'nwr/leisure=nature_reserve,park',
  'nwr/tourism=camp_site,viewpoint',
  'nwr/man_made=observatory',
  'nwr/amenity=planetarium',
]



// FILES

export function files(region) {
  return {
    full: `${CACHE}/${region}-latest.osm.pbf`,
    cut: `${CACHE}/${region}-places.osm.pbf`,
    places: `${CACHE}/${region}-places.geojsonseq`,
  }
}

async function size(file) {
  try {
    return (await stat(file)).size
  } catch {
    return null
  }
}

export async function missingPlaces(regions) {
  const missing = []

  for (const region of regions) if ((await size(files(region).places)) === null) missing.push(region)

  return missing
}

async function md5Of(file) {
  const hash = createHash('md5')

  await pipeline(createReadStream(file), hash)

  return hash.digest('hex')
}



// FETCH

export function fetchList(regions, asked) {
  if (asked === null) return regions

  const names = (asked ?? '').split(',').map(name => name.trim()).filter(Boolean)
  const unknown = names.filter(name => !regions.includes(name))

  if (!names.length || unknown.length) throw new Error(`--fetch needs a comma list from ${regions.join(', ')}${unknown.length ? `, not ${unknown.join(', ')}` : ''}`)

  return names
}



// DOWNLOAD

export function geofabrikUrl(region) {
  return `${GEOFABRIK}/${REGIONS[region]}-latest.osm.pbf`
}

async function expectedMd5(region) {
  const response = await fetch(`${geofabrikUrl(region)}.md5`)

  if (!response.ok) throw new Error(`md5 for ${region}: HTTP ${response.status}`)

  return (await response.text()).trim().split(/\s+/)[0]
}

async function fetchFrom(region, file, start) {
  const response = await fetch(geofabrikUrl(region), { headers: start ? { Range: `bytes=${start}-` } : {} })

  if (!response.ok) throw new Error(`${region}: HTTP ${response.status}`)

  const total = start + Number(response.headers.get('content-length') ?? 0)
  let got = start
  let next = start + REPORT_EVERY
  const counted = Readable.fromWeb(response.body).on('data', chunk => {
    got += chunk.length
    if (got < next) return
    next += REPORT_EVERY
    console.log(`${region}: ${Math.round(got / MB)} of ${Math.round(total / MB)} MB`)
  })

  await pipeline(counted, createWriteStream(file, { flags: start ? 'a' : 'w' }))
}

export async function download(region) {
  const { full } = files(region)

  if (!REGIONS[region]) {
    if ((await size(full)) === null) throw new Error(`No ${full}, and ${region} isn’t a Geofabrik region`)
    return
  }

  const wanted = await expectedMd5(region)
  const have = await size(full)

  if (have !== null && (await md5Of(full)) === wanted) return

  const part = `${full}.part`

  if (have !== null) await rename(full, part)

  console.log(`${region}: downloading from Geofabrik`)
  await fetchFrom(region, part, (await size(part)) ?? 0)

  if ((await md5Of(part)) !== wanted) {
    await rm(part)
    throw new Error(`${region}: the download doesn’t match Geofabrik’s md5. Run again to start over.`)
  }

  await rename(part, full)
}



// OSMIUM

function osmium(args) {
  return new Promise((resolve, reject) => {
    const child = spawn('osmium', args, { stdio: ['ignore', 'inherit', 'inherit'] })

    child.on('error', reject)
    child.on('close', code => (code === 0 ? resolve() : reject(new Error(`osmium ${args[0]} stopped with code ${code}`))))
  })
}

export async function cutDown(region) {
  const { full, cut } = files(region)

  await osmium(['tags-filter', full, ...TAGS, '-o', cut, '--overwrite'])
}

export async function exportPlaces(region) {
  const { cut, places } = files(region)

  await osmium(['export', cut, '-f', 'geojsonseq', '-a', 'type,id', '--geometry-types=point,polygon', '-o', places, '--overwrite'])
}
