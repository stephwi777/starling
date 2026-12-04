import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createAstrometry } from './astrometry.js'



// FAKE FETCH

const wcsFile = readFileSync('src/sky/photo/test-data/orion-dune.wcs.fits')

const calibration = { ra: 83, dec: -5, radius: 40, pixscale: 60, orientation: 10, parity: 1 }

function reply(data) {
  return {
    ok: true,
    json: async () => data,
    arrayBuffer: async () => data,
  }
}

function fakeFetch(options = {}) {
  const { uploads = [{ status: 'success', subid: 123 }], jobs = [77], jobStatus = 'success', wcs = wcsFile } = options
  const calls = []
  let uploadCount = 0

  async function fetch(url, init = {}) {
    calls.push({ url, init })

    if (url.endsWith('/api/login')) return reply({ status: 'success', session: 'abc' })
    if (url.endsWith('/api/upload')) return reply(uploads[Math.min(uploadCount++, uploads.length - 1)])
    if (url.includes('/api/submissions/')) return reply({ jobs })
    if (url.endsWith('/annotations/')) return reply({ annotations: [] })
    if (url.endsWith('/calibration/')) return reply(calibration)
    if (url.includes('/api/jobs/')) return reply({ status: jobStatus })
    if (url.includes('/wcs_file/')) return reply(wcs.buffer.slice(wcs.byteOffset, wcs.byteOffset + wcs.byteLength))

    throw new Error('unexpected ' + url)
  }

  return { fetch, calls }
}

function uploadJson(calls) {
  return JSON.parse(calls.filter((call) => call.url.endsWith('/api/upload')).at(-1).init.body.get('request-json'))
}

const photo = new Uint8Array([1, 2, 3])



// SEND

describe('send', () => {
  it('logs in once for two sends', async () => {
    const { fetch, calls } = fakeFetch()
    const astrometry = createAstrometry({ key: 'k', fetch })

    await astrometry.send(photo, null)
    await astrometry.send(photo, null)

    expect(calls.filter((call) => call.url.endsWith('/api/login'))).toHaveLength(1)
    expect(calls.filter((call) => call.url.endsWith('/api/upload'))).toHaveLength(2)
  })

  it('keeps the photo private and adds the scale hint', async () => {
    const { fetch, calls } = fakeFetch()
    const astrometry = createAstrometry({ key: 'k', fetch })

    const ticket = await astrometry.send(photo, { lower: 34, upper: 91 })

    expect(ticket).toBe('123')
    expect(uploadJson(calls)).toEqual({
      session: 'abc',
      publicly_visible: 'n',
      allow_commercial_use: 'n',
      allow_modifications: 'n',
      scale_units: 'degwidth',
      scale_type: 'ul',
      scale_lower: 34,
      scale_upper: 91,
    })
  })

  it('leaves out the scale fields without a hint', async () => {
    const { fetch, calls } = fakeFetch()
    await createAstrometry({ key: 'k', fetch }).send(photo, null)

    expect(uploadJson(calls).scale_lower).toBeUndefined()
    expect(uploadJson(calls).scale_units).toBeUndefined()
  })

  it('sends the picture as photo.jpg', async () => {
    const { fetch, calls } = fakeFetch()
    await createAstrometry({ key: 'k', fetch }).send(photo, null)

    const file = calls.find((call) => call.url.endsWith('/api/upload')).init.body.get('file')
    expect(file.name).toBe('photo.jpg')
    expect(file.type).toBe('image/jpeg')
  })

  it('logs in again exactly once when the session is bad', async () => {
    const { fetch, calls } = fakeFetch({
      uploads: [{ status: 'error', errormessage: 'no session' }, { status: 'success', subid: 9 }],
    })

    const ticket = await createAstrometry({ key: 'k', fetch }).send(photo, null)

    expect(ticket).toBe('9')
    expect(calls.filter((call) => call.url.endsWith('/api/login'))).toHaveLength(2)
  })

  it('gives up when the second try also fails', async () => {
    const { fetch, calls } = fakeFetch({ uploads: [{ status: 'error', errormessage: 'no session' }] })

    await expect(createAstrometry({ key: 'k', fetch }).send(photo, null)).rejects.toThrow()
    expect(calls.filter((call) => call.url.endsWith('/api/login'))).toHaveLength(2)
  })
})



// CHECK

describe('check', () => {
  async function started(options, now = () => 0) {
    const { fetch, calls } = fakeFetch(options)
    const astrometry = createAstrometry({ key: 'k', fetch, now })
    const ticket = await astrometry.send(photo, null)

    return { astrometry, ticket, calls }
  }

  it('waits while there is no job', async () => {
    const empty = await started({ jobs: [] })
    expect(await empty.astrometry.check(empty.ticket)).toEqual({ step: 'waiting' })

    const nothing = await started({ jobs: [null] })
    expect(await nothing.astrometry.check(nothing.ticket)).toEqual({ step: 'waiting' })
  })

  it('is matching while the job is solving', async () => {
    const { astrometry, ticket } = await started({ jobStatus: 'solving' })
    expect(await astrometry.check(ticket)).toEqual({ step: 'matching' })
  })

  it('returns the answer on success, sending the Referer on every GET', async () => {
    const { astrometry, ticket, calls } = await started({})
    const status = await astrometry.check(ticket)

    expect(status.step).toBe('done')
    expect(status.answer.wcs.width).toBe(2000)
    expect(status.answer.calibration.pixscale).toBe(60)

    const gets = calls.filter((call) => !call.init.method || call.init.method === 'GET')
    expect(gets.length).toBeGreaterThan(3)
    gets.forEach((call) => expect(call.init.headers.Referer).toBe('https://nova.astrometry.net/api/login'))
  })

  it('says nomatch when the job fails', async () => {
    const { astrometry, ticket } = await started({ jobStatus: 'failure' })
    expect(await astrometry.check(ticket)).toEqual({ step: 'failed', reason: 'nomatch' })
  })

  it('times out after ten minutes', async () => {
    let time = 0
    const { astrometry, ticket } = await started({ jobStatus: 'solving' }, () => time)

    time = 601000
    expect(await astrometry.check(ticket)).toEqual({ step: 'failed', reason: 'timeout' })
  })

  it('rejects an unknown ticket', async () => {
    const { astrometry } = await started({})
    await expect(astrometry.check('nope')).rejects.toThrow('unknown')
  })

  it('treats an unreadable answer file as an astrometry.net error', async () => {
    const { astrometry, ticket } = await started({ wcs: new Uint8Array(2880) })
    await expect(astrometry.check(ticket)).rejects.toThrow()
  })
})
