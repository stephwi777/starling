import { useEffect, useRef, useState } from 'react'
import { drawMoon } from './drawMoon.js'



// SETTINGS

const SHARP = 1.5
const QUICK = 0.6



// NIGHT COLOR

function readNight() {
  const hex = getComputedStyle(document.documentElement).getPropertyValue('--moon-dark').trim().replace('#', '')

  return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16))
}

function useNight() {
  const [night, setNight] = useState(readNight)

  useEffect(() => {
    const watcher = new MutationObserver(() => setNight(readNight()))

    watcher.observe(document.documentElement, { attributes: true })

    return () => watcher.disconnect()
  }, [])

  return night
}



// MOON CANVAS

function MoonCanvas({ maps, view, lightAll, zoom, pan, size, quick, label }) {
  const canvas = useRef(null)
  const night = useNight()

  useEffect(() => {
    if (!size) return

    const frame = requestAnimationFrame(() => {
      const scale = quick ? QUICK : Math.min(window.devicePixelRatio || 1, SHARP)
      const pixels = Math.round(size * scale)
      const context = canvas.current.getContext('2d')
      const picture = context.createImageData(pixels, pixels)

      canvas.current.width = pixels
      canvas.current.height = pixels
      drawMoon(picture.data, pixels, maps, view, { zoom, pan, lightAll, night })
      context.putImageData(picture, 0, 0)
    })

    return () => cancelAnimationFrame(frame)
  }, [maps, view, lightAll, zoom, pan, size, quick, night])

  return <canvas ref={canvas} className="moon-map-canvas" role="img" aria-label={label} />
}

export default MoonCanvas
