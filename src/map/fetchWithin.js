// SETTINGS

export const WAIT_MS = 15000



// FETCH WITHIN A TIME LIMIT

export async function fetchWithin(url, read, { signal = null, wait = WAIT_MS } = {}) {
  const stop = new AbortController()
  const pass = () => stop.abort(signal.reason)
  const timer = setTimeout(() => stop.abort(new DOMException('The download took too long.', 'TimeoutError')), wait)

  if (signal?.aborted) pass()
  signal?.addEventListener('abort', pass, { once: true })

  try {
    return await read(await fetch(url, { signal: stop.signal }))
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', pass)
  }
}
