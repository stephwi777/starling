import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { loadFrames } from './cloudTimes.js'
import { cloudId } from './cloudStyle.js'
import { cloudAnswer } from './cloudAnswer.js'
import { FAILED } from './cloudWords.js'
import { FRESH_MS, cloudScene, keptPhoto, photosFailed, photosFor, photosFresh, shouldRefresh, shownAfterLoad } from './cloudScene.js'



// SETTINGS

const MINUTE = 60 * 1000



// CLOUDS

export function useClouds({ on, home, placeKey, light, map, places, answerReady }) {
  const [cloudReach, setCloudReach] = useState('near')
  const reach = home ? cloudReach : 'world'
  const [loaded, setLoaded] = useState({ list: [], loadedAt: null, key: null, failed: false })
  const frames = photosFor(loaded, placeKey)
  const framesNow = useRef(loaded)
  const placesNow = useRef(places)
  const [wanted, setWanted] = useState(0)
  const [cloudShown, setCloudShown] = useState(null)
  const [preload, setPreload] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [answer, setAnswer] = useState({ key: null, found: null })
  const [cloudNow, setCloudNow] = useState(() => Date.now())
  const cloudKey = `${reach} ${light}`
  const [playedFor, setPlayedFor] = useState(cloudKey)
  const [round, setRound] = useState(0)
  const roundSeen = useRef(0)
  const askedAt = useRef(0)
  const wantedNow = useRef(wanted)
  const shownNow = useRef(null)

  if (playedFor !== cloudKey) {
    setPlayedFor(cloudKey)
    setPreload(false)
    setPlaying(false)
  }

  const scene = useMemo(() => cloudScene({ on, frames: frames.list, wanted, shown: cloudShown, preload, home, reach, light }), [on, frames.list, wanted, cloudShown, preload, home, reach, light])

  useEffect(() => {
    placesNow.current = places
  }, [places])

  useEffect(() => {
    framesNow.current = loaded
  }, [loaded])

  useEffect(() => {
    wantedNow.current = wanted
  }, [wanted])

  useEffect(() => {
    shownNow.current = scene?.shownFrame ?? null
  }, [scene])

  useEffect(() => {
    const forced = round !== roundSeen.current

    if (!on || (!forced && photosFresh(framesNow.current, placeKey, Date.now()))) return

    const ask = new AbortController()

    roundSeen.current = round
    askedAt.current = Date.now()

    loadFrames(home, { signal: ask.signal }).then(list => {
      if (ask.signal.aborted) return
      if (!list.length) {
        setLoaded(known => photosFailed(known, placeKey))
        return
      }

      const before = photosFor(framesNow.current, placeKey).list
      const index = keptPhoto({ before, index: wantedNow.current, list })

      setLoaded({ list, loadedAt: Date.now(), key: placeKey, failed: false })
      setWanted(index)
      setCloudShown(shownAfterLoad({ before, shown: shownNow.current, wanted: list[index] }))
      setCloudNow(Date.now())
    }, error => {
      if (ask.signal.aborted || error.name === 'AbortError') return
      setLoaded(known => photosFailed(known, placeKey))
    })

    return () => ask.abort()
  }, [on, placeKey, home, round])

  useEffect(() => {
    if (!on) return

    let hiddenAt = document.hidden ? Date.now() : null

    const check = hiddenFor => {
      const now = Date.now()
      const newest = photosFor(framesNow.current, placeKey).list.at(-1)?.time ?? null
      const waited = now - askedAt.current >= FRESH_MS

      setCloudNow(now)
      if (shouldRefresh({ newest: waited ? newest : null, now, hiddenFor })) setRound(count => count + 1)
    }

    const tick = () => {
      if (document.hidden) setCloudNow(Date.now())
      else check(0)
    }

    const wake = () => {
      if (document.hidden) {
        hiddenAt = Date.now()
        return
      }

      const hiddenFor = hiddenAt === null ? 0 : Date.now() - hiddenAt

      hiddenAt = null
      check(hiddenFor)
    }

    const timer = setInterval(tick, MINUTE)

    document.addEventListener('visibilitychange', wake)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [on, placeKey])

  useEffect(() => {
    if (!on || !home || !answerReady) return

    const ask = new AbortController()

    cloudAnswer({ home, places: placesNow.current, now: new Date(), signal: ask.signal }).then(found => {
      if (!ask.signal.aborted) setAnswer({ key: placeKey, found })
    }, error => {
      if (!ask.signal.aborted && error.name !== 'AbortError') setAnswer({ key: placeKey, found: { text: FAILED, rows: [] } })
    })

    return () => ask.abort()
  }, [on, placeKey, answerReady, home, round])

  useEffect(() => {
    const frame = scene?.frames[wanted]

    if (!map || !frame || cloudId(frame) === cloudId(scene.shownFrame)) return

    const id = cloudId(frame)
    const check = () => {
      if (map.getSource(id) && map.isSourceLoaded(id)) setCloudShown(frame)
    }

    check()
    map.on('sourcedata', check)

    return () => map.off('sourcedata', check)
  }, [map, scene, wanted])

  function restart() {
    const last = frames.list.length - 1

    setPlaying(false)
    setPreload(false)
    setCloudNow(Date.now())
    setAnswer({ key: null, found: null })
    setLoaded(known => ({ ...known, failed: false }))
    setWanted(Math.max(last, 0))
    setCloudShown(frames.list[last] ?? null)
  }

  const pickPhoto = useCallback(index => {
    setWanted(index)
    setPreload(true)
  }, [])

  const playPhotos = useCallback(() => {
    setPreload(true)
    setPlaying(true)
  }, [])

  const pausePhotos = useCallback(() => setPlaying(false), [])

  return {
    reach,
    cloudReach,
    setCloudReach,
    frames,
    wanted,
    scene,
    playing,
    setPlaying,
    answer: answer.key === placeKey ? answer.found : null,
    now: cloudNow,
    restart,
    pickPhoto,
    playPhotos,
    pausePhotos,
  }
}
