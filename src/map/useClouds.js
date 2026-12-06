import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { loadFrames } from './cloudTimes.js'
import { CLOUD_PREFIX } from './cloudStyle.js'
import { cloudAnswer } from './cloudAnswer.js'
import { FAILED } from './cloudWords.js'
import { cloudScene, photosFailed, photosFor, photosFresh } from './cloudScene.js'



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
    if (!on || photosFresh(framesNow.current, placeKey, Date.now())) return

    const ask = new AbortController()

    loadFrames(home, { signal: ask.signal }).then(list => {
      if (ask.signal.aborted) return
      setLoaded({ list, loadedAt: list.length ? Date.now() : null, key: placeKey, failed: list.length === 0 })
      setWanted(Math.max(list.length - 1, 0))
      setCloudShown(list.length ? list.length - 1 : null)
      setCloudNow(Date.now())
    }, error => {
      if (ask.signal.aborted || error.name === 'AbortError') return
      setLoaded(known => photosFailed(known, placeKey))
    })

    return () => ask.abort()
  }, [on, placeKey, home])

  useEffect(() => {
    if (!on) return

    const timer = setInterval(() => setCloudNow(Date.now()), MINUTE)

    return () => clearInterval(timer)
  }, [on])

  useEffect(() => {
    if (!on || !home || !answerReady) return

    const ask = new AbortController()

    cloudAnswer({ home, places: placesNow.current, now: new Date(), signal: ask.signal }).then(found => {
      if (!ask.signal.aborted) setAnswer({ key: placeKey, found })
    }, error => {
      if (!ask.signal.aborted && error.name !== 'AbortError') setAnswer({ key: placeKey, found: { text: FAILED, rows: [] } })
    })

    return () => ask.abort()
  }, [on, placeKey, answerReady, home])

  useEffect(() => {
    if (!map || !scene || wanted === scene.shown) return

    const id = `${CLOUD_PREFIX}${wanted}`
    const check = () => {
      if (map.getSource(id) && map.isSourceLoaded(id)) setCloudShown(wanted)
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
    setCloudShown(last >= 0 ? last : null)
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
