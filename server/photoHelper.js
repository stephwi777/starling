import { createAstrometry } from './astrometry.js'



// SETTINGS

const MAX_BYTES = 6 * 1024 * 1024



// REQUESTS AND REPLIES

function reply(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(data))
}

async function readBody(req) {
  const chunks = []
  let size = 0

  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BYTES) return null
    chunks.push(chunk)
  }

  return Buffer.concat(chunks)
}

function hintOf(params) {
  const lower = Number(params.get('lower'))
  const upper = Number(params.get('upper'))

  if (!params.get('lower') || !params.get('upper') || !Number.isFinite(lower) || !Number.isFinite(upper)) return null

  return { lower, upper }
}



// ROUTES

function route(astrometry, key) {
  return async (req, res, next) => {
    const url = new URL(req.url, 'http://localhost')

    if (req.method === 'POST' && url.pathname === '/send') {
      if (req.headers['content-type'] !== 'image/jpeg') return reply(res, 415, { reason: 'notjpeg' })

      const body = await readBody(req)

      if (!body) return reply(res, 413, { reason: 'big' })
      if (!key) return reply(res, 503, { reason: 'nokey' })

      try {
        const ticket = await astrometry.send(new Uint8Array(body), hintOf(url.searchParams))
        return reply(res, 200, { ticket })
      } catch {
        return reply(res, 502, { reason: 'busy' })
      }
    }

    if (req.method === 'GET' && url.pathname === '/check') {
      try {
        return reply(res, 200, await astrometry.check(url.searchParams.get('ticket')))
      } catch (error) {
        if (error.message === 'unknown') return reply(res, 404, { reason: 'unknown' })
        return reply(res, 502, { reason: 'busy' })
      }
    }

    next()
  }
}

export function handler(astrometry, key) {
  const run = route(astrometry, key)

  return async (req, res, next) => {
    try {
      await run(req, res, next)
    } catch {
      if (!res.headersSent) reply(res, 502, { reason: 'busy' })
    }
  }
}



// PLUGIN

export function photoHelper({ key }) {
  return {
    name: 'photo-helper',
    apply: 'serve',
    configureServer(server) {
      const astrometry = createAstrometry({ key, fetch })
      server.middlewares.use(`${server.config.base}photo-helper`, handler(astrometry, key))
    },
  }
}
