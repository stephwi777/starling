// SETTINGS

export const WAIT_MS = 15000



// FETCH WITHIN A TIME LIMIT

export async function fetchWithin(url, read, { signal = null, wait = WAIT_MS, fetcher = globalThis.fetch, init = {} } = {}) {
  const stop = new AbortController()
  const pass = () => stop.abort(signal.reason)
  const timer = setTimeout(() => stop.abort(new DOMException('The download took too long.', 'TimeoutError')), wait)

  if (signal?.aborted) pass()
  signal?.addEventListener('abort', pass, { once: true })

  try {
    return await read(await fetcher(url, { ...init, signal: stop.signal }))
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', pass)
  }
}

export function fetchJson(url, options) {
  return fetchWithin(url, response => {
    if (!response.ok) throw new Error(`${url} answered ${response.status}`)

    return response.json()
  }, options)
}
