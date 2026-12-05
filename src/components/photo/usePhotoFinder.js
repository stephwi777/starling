import { useCallback, useEffect, useReducer, useRef } from 'react'
import samples from '../../sky/photo/samples.json'
import { START, afterCheck, photoReducer } from '../../sky/photo/flow.js'
import { readExif, widthHint } from '../../sky/photo/exif.js'
import { shrinkPhoto } from '../../sky/photo/shrink.js'



// SETTINGS

const HELPER = `${import.meta.env.BASE_URL}photo-helper/`
const CHECK_EVERY = 5000



// HELPER CALLS

async function askHelper(url, options) {
  let response

  try {
    response = await fetch(url, options)
  } catch (error) {
    throw new Error(error instanceof TypeError ? 'offline' : 'busy')
  }

  const body = (await response.json().catch(() => null)) ?? {}

  return { ok: response.ok, status: response.status, body }
}

function missed(error) {
  return { ok: false, status: 0, body: { reason: error.message } }
}

function sendUrl(exif) {
  const hint = widthHint(exif.focal35)

  if (!hint) return `${HELPER}send`

  return `${HELPER}send?lower=${hint.lower}&upper=${hint.upper}`
}



// HOOK

export function usePhotoFinder() {
  const [state, dispatch] = useReducer(photoReducer, START)
  const run = useRef(0)
  const timer = useRef(null)

  const stopWaiting = useCallback(() => {
    run.current += 1
    clearTimeout(timer.current)
  }, [])

  const choose = useCallback(async (file) => {
    stopWaiting()
    const mine = run.current

    try {
      const exif = readExif(await file.arrayBuffer())
      const shrunk = await shrinkPhoto(file)

      if (run.current !== mine) return

      dispatch({ type: 'choose', photo: { url: URL.createObjectURL(file), ...shrunk, exif } })
    } catch {
      if (run.current === mine) dispatch({ type: 'fail', reason: 'notphoto' })
    }
  }, [stopWaiting])

  const send = useCallback(async () => {
    if (!state.photo) return

    stopWaiting()
    const mine = run.current
    const isMine = () => run.current === mine

    dispatch({ type: 'send' })

    const url = sendUrl(state.photo.exif)

    function fail(reason) {
      if (isMine()) dispatch({ type: 'fail', reason })
    }

    async function check(ticket, misses) {
      const reply = await askHelper(`${HELPER}check?ticket=${encodeURIComponent(ticket)}`).catch(missed)

      if (!isMine()) return

      const next = afterCheck(reply, ticket, misses)

      if (next.action) dispatch(next.action)
      if (next.misses !== undefined) timer.current = setTimeout(() => check(ticket, next.misses), CHECK_EVERY)
    }

    try {
      const { ok, body } = await askHelper(url, { method: 'POST', body: state.photo.blob })

      if (!isMine()) return
      if (!ok) return fail(body.reason ?? 'busy')

      dispatch({ type: 'ticket', ticket: body.ticket })
      timer.current = setTimeout(() => check(body.ticket, 0), CHECK_EVERY)
    } catch (error) {
      fail(error.message === 'offline' ? 'offline' : 'busy')
    }
  }, [state.photo, stopWaiting])

  const cancel = useCallback(() => {
    stopWaiting()
    dispatch({ type: 'cancel' })
  }, [stopWaiting])

  const stop = useCallback(() => {
    stopWaiting()
    dispatch({ type: 'stop' })
  }, [stopWaiting])

  const again = useCallback(() => {
    stopWaiting()
    dispatch({ type: 'again' })
  }, [stopWaiting])

  const openSample = useCallback((id) => {
    stopWaiting()
    dispatch({ type: 'sample', sample: samples.find((sample) => sample.id === id) })
  }, [stopWaiting])

  const url = state.photo?.url

  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [url])

  useEffect(() => stopWaiting, [stopWaiting])

  return { state, choose, send, cancel, stop, again, openSample }
}
