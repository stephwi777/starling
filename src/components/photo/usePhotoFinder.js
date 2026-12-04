import { useCallback, useEffect, useReducer, useRef } from 'react'
import samples from '../../sky/photo/samples.json'
import { START, photoReducer } from '../../sky/photo/flow.js'
import { readExif, widthHint } from '../../sky/photo/exif.js'
import { shrinkPhoto } from '../../sky/photo/shrink.js'



// SETTINGS

const HELPER = `${import.meta.env.BASE_URL}photo-helper/`
const CHECK_EVERY = 5000
const STEPS = { waiting: 1, matching: 2 }
const DONE_TITLE = 'Found your stars! | Starling'



// HELPER CALLS

async function askHelper(url, options) {
  const response = await fetch(url, options)
  const body = await response.json().catch(() => ({}))

  return { ok: response.ok, body }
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
    try {
      const exif = readExif(await file.arrayBuffer())
      const shrunk = await shrinkPhoto(file)

      dispatch({ type: 'choose', photo: { url: URL.createObjectURL(file), ...shrunk, exif } })
    } catch {
      dispatch({ type: 'fail', reason: 'notphoto' })
    }
  }, [])

  const send = useCallback(async () => {
    stopWaiting()
    const mine = run.current
    const isMine = () => run.current === mine

    dispatch({ type: 'send' })

    function fail(reason) {
      if (isMine()) dispatch({ type: 'fail', reason })
    }

    async function check(ticket) {
      try {
        const { ok, body } = await askHelper(`${HELPER}check?ticket=${encodeURIComponent(ticket)}`)

        if (!isMine()) return
        if (!ok) return fail('busy')
        if (body.step === 'done') return dispatch({ type: 'done', ticket, answer: body.answer })
        if (body.step === 'failed') return fail(body.reason)

        dispatch({ type: 'progress', ticket, step: STEPS[body.step] ?? 1 })
        timer.current = setTimeout(() => check(ticket), CHECK_EVERY)
      } catch (error) {
        fail(error instanceof TypeError ? 'offline' : 'busy')
      }
    }

    try {
      const { ok, body } = await askHelper(sendUrl(state.photo.exif), { method: 'POST', body: state.photo.blob })

      if (!isMine()) return
      if (!ok) return fail(body.reason ?? 'busy')

      dispatch({ type: 'ticket', ticket: body.ticket })
      timer.current = setTimeout(() => check(body.ticket), CHECK_EVERY)
    } catch (error) {
      fail(error instanceof TypeError ? 'offline' : 'busy')
    }
  }, [state.photo, stopWaiting])

  const cancel = useCallback(() => dispatch({ type: 'cancel' }), [])

  const stop = useCallback(() => {
    stopWaiting()
    dispatch({ type: 'stop' })
  }, [stopWaiting])

  const again = useCallback(() => {
    stopWaiting()
    dispatch({ type: 'again' })
  }, [stopWaiting])

  const openSample = useCallback((id) => {
    dispatch({ type: 'sample', sample: samples.find((sample) => sample.id === id) })
  }, [])

  const url = state.photo?.url

  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [url])

  useEffect(() => stopWaiting, [stopWaiting])

  useEffect(() => {
    if (state.screen !== 'result') return

    const before = document.title
    document.title = DONE_TITLE

    return () => {
      document.title = before
    }
  }, [state.screen])

  return { state, choose, send, cancel, stop, again, openSample }
}
