import { describe, expect, it } from 'vitest'
import { handler } from './photoHelper.js'



// FAKE REQUEST AND RESPONSE

function request(method, url, body = Buffer.alloc(0), type = 'image/jpeg') {
  return {
    method,
    url,
    headers: { 'content-type': type },
    async *[Symbol.asyncIterator]() {
      yield body
    },
  }
}

function response() {
  const res = {
    statusCode: 200,
    headers: {},
    body: '',
    setHeader(name, value) {
      res.headers[name] = value
    },
    end(text) {
      res.body = text
    },
  }

  return res
}

async function run(astrometry, key, req) {
  const res = response()
  await handler(astrometry, key)(req, res, () => {
    res.passedOn = true
  })

  return res
}

const working = {
  send: async () => '123',
  check: async () => ({ step: 'matching' }),
}

const broken = {
  send: async () => {
    throw new Error('down')
  },
  check: async () => {
    throw new Error('down')
  },
}



// SEND ROUTE

describe('send route', () => {
  it('refuses anything that is not a JPEG', async () => {
    let sent = false
    const astrometry = {
      send: async () => {
        sent = true
        return '1'
      },
    }

    for (const type of ['text/plain', 'multipart/form-data; boundary=x', null]) {
      const res = await run(astrometry, 'k', request('POST', '/send', Buffer.alloc(10), type))

      expect(res.statusCode).toBe(415)
      expect(JSON.parse(res.body)).toEqual({ reason: 'notjpeg' })
    }

    expect(sent).toBe(false)
  })

  it('refuses a body over 6 MB', async () => {
    const res = await run(working, 'k', request('POST', '/send', Buffer.alloc(7 * 1024 * 1024)))

    expect(res.statusCode).toBe(413)
    expect(JSON.parse(res.body)).toEqual({ reason: 'big' })
  })

  it('answers nokey when there is no key', async () => {
    const res = await run(working, '', request('POST', '/send', Buffer.alloc(10)))

    expect(res.statusCode).toBe(503)
    expect(JSON.parse(res.body)).toEqual({ reason: 'nokey' })
  })

  it('answers busy when astrometry.net fails', async () => {
    const res = await run(broken, 'k', request('POST', '/send', Buffer.alloc(10)))

    expect(res.statusCode).toBe(502)
    expect(JSON.parse(res.body)).toEqual({ reason: 'busy' })
  })

  it('returns the ticket and passes the scale hint on', async () => {
    let seen
    const astrometry = {
      send: async (bytes, hint) => {
        seen = { length: bytes.length, hint }
        return '123'
      },
    }

    const res = await run(astrometry, 'k', request('POST', '/send?lower=34&upper=91', Buffer.alloc(10)))

    expect(res.statusCode).toBe(200)
    expect(JSON.parse(res.body)).toEqual({ ticket: '123' })
    expect(seen).toEqual({ length: 10, hint: { lower: 34, upper: 91 } })
  })

  it('sends no hint when the numbers are missing', async () => {
    let seen = 'unset'
    const astrometry = {
      send: async (bytes, hint) => {
        seen = hint
        return '1'
      },
    }

    await run(astrometry, 'k', request('POST', '/send', Buffer.alloc(10)))
    expect(seen).toBeNull()
  })
})



// CHECK ROUTE

describe('check route', () => {
  it('passes the status through', async () => {
    const res = await run(working, 'k', request('GET', '/check?ticket=123'))

    expect(res.statusCode).toBe(200)
    expect(JSON.parse(res.body)).toEqual({ step: 'matching' })
  })

  it('answers 404 for an unknown ticket', async () => {
    const astrometry = {
      check: async () => {
        throw new Error('unknown')
      },
    }

    const res = await run(astrometry, 'k', request('GET', '/check?ticket=x'))

    expect(res.statusCode).toBe(404)
    expect(JSON.parse(res.body)).toEqual({ reason: 'unknown' })
  })

  it('answers busy when astrometry.net fails', async () => {
    const res = await run(broken, 'k', request('GET', '/check?ticket=1'))

    expect(res.statusCode).toBe(502)
    expect(JSON.parse(res.body)).toEqual({ reason: 'busy' })
  })
})



// DROPPED UPLOADS

describe('dropped uploads', () => {
  it('does not reject when the browser disconnects mid-upload', async () => {
    const req = {
      method: 'POST',
      url: '/send',
      headers: { 'content-type': 'image/jpeg' },
      async *[Symbol.asyncIterator]() {
        yield Buffer.alloc(10)
        throw new Error('aborted')
      },
    }

    const res = await run(working, 'k', req)
    expect(res.statusCode).toBe(502)
  })

  it('does not reject on a badly formed address', async () => {
    const res = await run(working, 'k', request('GET', 'http://['))
    expect(res.statusCode).toBe(502)
  })
})



// OTHER REQUESTS

describe('other requests', () => {
  it('passes them on', async () => {
    const res = await run(working, 'k', request('GET', '/elsewhere'))
    expect(res.passedOn).toBe(true)
  })
})
