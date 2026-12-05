import { answerOf } from '../src/sky/photo/answer.js'



// SETTINGS

const SITE = 'https://nova.astrometry.net'
const API = SITE + '/api'
const REFERER = { Referer: API + '/login' }
const TIMEOUT = 10 * 60 * 1000



// ASTROMETRY

export function createAstrometry({ key, fetch, now = Date.now }) {
  const sent = new Map()
  let session = null

  async function logIn() {
    const body = new URLSearchParams({ 'request-json': JSON.stringify({ apikey: key }) })
    const reply = await (await fetch(API + '/login', { method: 'POST', body })).json()

    if (reply.status !== 'success') throw new Error('login')
    session = reply.session
  }

  async function upload(bytes, hint) {
    const settings = {
      session,
      publicly_visible: 'n',
      allow_commercial_use: 'n',
      allow_modifications: 'n',
    }

    if (hint) {
      Object.assign(settings, {
        scale_units: 'degwidth',
        scale_type: 'ul',
        scale_lower: hint.lower,
        scale_upper: hint.upper,
      })
    }

    const body = new FormData()
    body.append('request-json', JSON.stringify(settings))
    body.append('file', new Blob([bytes], { type: 'image/jpeg' }), 'photo.jpg')

    return (await fetch(API + '/upload', { method: 'POST', body })).json()
  }

  async function send(bytes, hint) {
    if (!session) await logIn()

    let reply = await upload(bytes, hint)

    if (reply.status !== 'success') {
      await logIn()
      reply = await upload(bytes, hint)
    }

    if (reply.status !== 'success') throw new Error('upload')

    const ticket = String(reply.subid)
    sent.set(ticket, now())

    return ticket
  }

  async function get(url) {
    const reply = await fetch(url, { headers: REFERER })

    if (!reply.ok) throw new Error('astrometry')

    return reply
  }

  async function getJson(path) {
    return (await get(API + path)).json()
  }

  async function answer(job) {
    const wcsBytes = new Uint8Array(await (await get(SITE + '/wcs_file/' + job)).arrayBuffer())
    const annotations = await getJson('/jobs/' + job + '/annotations/')
    const calibration = await getJson('/jobs/' + job + '/calibration/')
    const result = answerOf(wcsBytes, annotations, calibration)

    if (!Number.isFinite(result.wcs.width) || !Number.isFinite(result.wcs.crval[0])) throw new Error('astrometry')

    return result
  }

  async function check(ticket) {
    if (!sent.has(ticket)) throw new Error('unknown')

    const submission = await getJson('/submissions/' + ticket)
    const job = submission.jobs.find((id) => id)
    const late = now() - sent.get(ticket) > TIMEOUT

    if (!job) return late ? { step: 'failed', reason: 'timeout' } : { step: 'waiting' }

    const { status } = await getJson('/jobs/' + job)

    if (status === 'success') return { step: 'done', answer: await answer(job) }
    if (status === 'failure') return { step: 'failed', reason: 'nomatch' }

    return late ? { step: 'failed', reason: 'timeout' } : { step: 'matching' }
  }

  return { send, check }
}
