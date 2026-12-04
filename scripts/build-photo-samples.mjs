import { readFileSync, writeFileSync } from 'node:fs'
import { answerOf } from '../src/sky/photo/answer.js'
import { takenAt } from '../src/sky/photo/exif.js'



// SETTINGS

const RAW = new URL('../data/raw/photo-samples/', import.meta.url)
const OUT = new URL('../src/sky/photo/samples.json', import.meta.url)

const SAMPLES = [
  {
    id: 'orion',
    file: 'orion-dune',
    title: 'Orion over a dune',
    observer: { latitude: 37.73, longitude: -105.51 },
    timeZone: 'America/Denver',
    taken: '2022:03:18 23:14:00',
  },
  {
    id: 'jupiter',
    file: 'jupiter-queen-valley',
    title: 'Jupiter and the Milky Way',
    observer: { latitude: 33.95, longitude: -116.16 },
    timeZone: 'America/Los_Angeles',
    taken: '2020:07:20 21:54:13',
  },
  {
    id: 'pleiades',
    file: 'pleiades-rahn',
    title: 'The Pleiades up close',
    observer: { latitude: 32.84, longitude: -83.63 },
    timeZone: 'America/New_York',
    taken: '2019:09:30 21:52:00',
  },
]



// MAIN CONTENT

const sources = JSON.parse(readFileSync(new URL('sources.json', RAW), 'utf8'))

const result = SAMPLES.map((sample) => {
  const source = sources[`${sample.file}.jpg`]
  const json = JSON.parse(readFileSync(new URL(`solved/${sample.file}.json`, RAW), 'utf8'))
  const wcsBytes = new Uint8Array(readFileSync(new URL(`solved/${sample.file}.wcs.fits`, RAW)))
  const taken = takenAt({ taken: sample.taken, offset: null }, sample.timeZone)

  return {
    id: sample.id,
    file: sample.file,
    title: sample.title,
    credit: { author: source.author, license: source.license, page: source.page },
    taken: taken.toISOString(),
    observer: sample.observer,
    answer: answerOf(wcsBytes, json.annotations, json.info.calibration),
  }
})

writeFileSync(OUT, JSON.stringify(result, null, 1) + '\n')

for (const sample of result) {
  console.log(`wrote ${sample.id}: ${sample.answer.annotations.length} annotations, taken ${sample.taken}`)
}
