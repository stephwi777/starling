import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { loadFrames } from './cloudTimes.js'
import { cloudId, cloudView, inCloudView } from './cloudStyle.js'
import { gapsVersion, photoHasGaps, watchGaps } from './cloudTiles.js'
import { cloudAnswer } from './cloudAnswer.js'
import { FAILED } from './cloudWords.js'
import { afterLoad, cloudScene, photosDue, photosFailed, photosFor, photosFresh } from './cloudScene.js'
import { useWake } from './useWake.js'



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
  const playingNow = useRef(playing)

  if (playedFor !== cloudKey) {
    setPlayedFor(cloudKey)
    setPreload(false)
    setPlaying(false)
  }

  useSyncExternalStore(watchGaps, gapsVersion, gapsVersion)

  const watchView = useCallback(heard => {
    if (!map) return () => {}

    map.on('moveend', heard)

    return () => map.off('moveend', heard)
  }, [map])

  const viewNow = useCallback(() => {
    if (!map) return null

    const bounds = map.getBounds()

    return cloudView({ west: bounds.getWest(), south: bounds.getSouth(), east: bounds.getEast(), north: bounds.getNorth() }, map.getZoom())
  }, [map])

  const view = useSyncExternalStore(watchView, viewNow, () => null)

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
    playingNow.current = playing
  }, [playing])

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

      const next = afterLoad({ before: photosFor(framesNow.current, placeKey).list, index: wantedNow.current, shown: shownNow.current, list, playing: playingNow.current })

      setLoaded({ list, loadedAt: Date.now(), key: placeKey, failed: false })
      setWanted(next.wanted)
      setCloudShown(next.shown)
      setPreload(next.preload)
      setCloudNow(Date.now())
    }, error => {
      if (ask.signal.aborted || error.name === 'AbortError') return
      setLoaded(known => photosFailed(known, placeKey))
    })

    return () => ask.abort()
  }, [on, placeKey, home, round])

  useWake(on ? placeKey : null, ({ now, hidden, hiddenFor }) => {
    const known = photosFor(framesNow.current, placeKey)

    setCloudNow(now)
    if (!hidden && photosDue({ newest: known.list.at(-1)?.time ?? null, askedAt: askedAt.current, failed: known.failed, now, hiddenFor })) setRound(count => count + 1)
  })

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
    gaps: scene ? photoHasGaps(scene.shownFrame, tile => inCloudView(tile, view)) : false,
    answer: answer.key === placeKey ? answer.found : null,
    now: cloudNow,
    restart,
    pickPhoto,
    playPhotos,
    pausePhotos,
  }
}
