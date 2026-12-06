import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { knownLinks, linkVerdict, needsGet, withoutDeadLinks } from './places/links.mjs'



// SETTINGS

const OSM = 'public/places/osm'
const CERTIFIED = 'src/map/places/certified.json'
const CACHE = '.cache/links.json'
const DEAD = 'scripts/places/dead-links.json'
const AGENT = 'Starling stargazing map builder (class project)'
const HOSTS_AT_ONCE = 24
const PAUSE = 1000
const TIMEOUT = 15000
const SAVE_EVERY = 200



// HELPERS

const wait = ms => new Promise(done => setTimeout(done, ms))

async function readJson(path, fallback) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch {
    return fallback
  }
}

function hostOf(url) {
  try {
    return new URL(url).hostname
  } catch {
    return null
  }
}



// ASKING

async function ask(url, method) {
  try {
    const answer = await fetch(url, { method, redirect: 'follow', headers: { 'user-agent': AGENT }, signal: AbortSignal.timeout(TIMEOUT) })

    await answer.body?.cancel()

    return { status: answer.status }
  } catch (error) {
    return { code: error.cause?.code ?? error.code ?? error.name }
  }
}

async function check(url) {
  const quick = await ask(url, 'HEAD')

  if (!needsGet(quick)) return quick

  await wait(PAUSE)

  return ask(url, 'GET')
}



// LINKS

async function allLinks() {
  const files = (await readdir(OSM)).filter(name => /^\d/.test(name))
  const links = new Set()

  for (const file of files) for (const place of (await readJson(`${OSM}/${file}`, { places: [] })).places) if (place.website) links.add(place.website)
  for (const place of await readJson(CERTIFIED, [])) if (place.website) links.add(place.website)

  return [...links]
}



// CHECKING

const cache = await readJson(CACHE, {})
const links = knownLinks(await allLinks(), await readJson(DEAD, []))
const todo = links.filter(url => !cache[url])
const byHost = new Map()
let done = 0

for (const url of todo) {
  const host = hostOf(url) ?? url

  byHost.set(host, [...(byHost.get(host) ?? []), url])
}

console.log(`${links.length.toLocaleString('en-US')} links, ${todo.length.toLocaleString('en-US')} to check on ${byHost.size.toLocaleString('en-US')} sites`)

const save = () => writeFile(CACHE, JSON.stringify(cache))

async function checkHost(urls) {
  for (const url of urls) {
    const answer = hostOf(url) ? await check(url) : { code: 'ENOTFOUND' }

    cache[url] = { ...answer, verdict: linkVerdict(answer) }
    done++

    if (done % SAVE_EVERY === 0) {
      await save()
      console.log(`checked ${done.toLocaleString('en-US')} of ${todo.length.toLocaleString('en-US')}`)
    }

    await wait(PAUSE)
  }
}

const queue = [...byHost.values()].sort((a, b) => b.length - a.length)

await mkdir('.cache', { recursive: true })
await Promise.all(Array.from({ length: HOSTS_AT_ONCE }, async () => {
  while (queue.length) await checkHost(queue.shift())
}))
await save()



// CONFIRMING

const firstDead = links.filter(url => cache[url]?.verdict === 'dead' && !cache[url].confirmed)

console.log(`confirming ${firstDead.length.toLocaleString('en-US')} dead links`)

for (const url of firstDead) {
  const answer = hostOf(url) ? await ask(url, 'GET') : { code: 'ENOTFOUND' }

  cache[url] = { ...answer, verdict: linkVerdict(answer), confirmed: true }
  await wait(PAUSE / 4)
}

await save()



// RESULTS

const dead = links.filter(url => cache[url]?.verdict === 'dead').sort()
const counts = links.reduce((all, url) => ({ ...all, [cache[url]?.verdict ?? 'unchecked']: (all[cache[url]?.verdict ?? 'unchecked'] ?? 0) + 1 }), {})

await writeFile(DEAD, `${JSON.stringify(dead, null, 2)}\n`)
await writeFile(CERTIFIED, `${JSON.stringify(withoutDeadLinks(await readJson(CERTIFIED, []), new Set(dead)), null, 2)}\n`)

console.log(JSON.stringify(counts))
