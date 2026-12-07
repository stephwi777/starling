import { useEffect, useRef, useState } from 'react'
import { DISK } from '../../sky/sun.js'
import SunScene from '../tools/SunScene.jsx'



// SETTINGS

const SETTLE = 150



// SUN PICTURE

function SunPicture({ src, ratio, kept, label, onStatus }) {
  const [shown, setShown] = useState(null)
  const [failedSrc, setFailedSrc] = useState(null)
  const seen = useRef(false)
  const status = shown?.src === src ? 'ok' : failedSrc === src ? (shown ? 'stale' : 'none') : 'loading'

  useEffect(() => {
    onStatus(status)
  }, [status, onStatus])

  useEffect(() => {
    const image = new Image()

    const timer = setTimeout(() => {
      image.onload = () => {
        seen.current = true
        setShown({ src, ratio, kept })
      }

      image.onerror = () => setFailedSrc(src)
      image.src = src
    }, seen.current ? SETTLE : 0)

    return () => {
      clearTimeout(timer)
      image.onload = image.onerror = null
      image.src = ''
    }
  }, [src, ratio, kept])

  if (status === 'none') {
    return (
      <div className="sun-today-missing" role="img" aria-label="NASA’s picture didn’t load.">
        <SunScene />
        <p>Couldn’t get NASA’s picture right now. Try again in a few minutes.</p>
      </div>
    )
  }

  return (
    <div className="sun-today-photo" role="img" aria-label={label}>
      {!shown && <p className="sun-today-wait">Getting NASA’s picture…</p>}
      {shown && <img src={shown.src} alt="" draggable={false} style={{ width: `${(DISK / shown.ratio) * 100}%` }} />}
    </div>
  )
}

export default SunPicture
