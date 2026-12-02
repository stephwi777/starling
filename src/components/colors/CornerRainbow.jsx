import { useEffect, useRef } from 'react'
import { arcPath, bands, swing } from './rainbowArcs.js'



// SETTINGS

const CX = 400
const CY = 560
const R = 600
const BAND = 11
const BOWS = ['--bow-red', '--bow-orange', '--bow-yellow', '--bow-green', '--bow-blue', '--bow-violet']



// BANDS

function Arcs({ r, band }) {
  return bands(r, band).map((radius, i) => (
    <path
      key={radius}
      className="bow-band"
      d={arcPath(CX, CY, radius)}
      fill="none"
      stroke={`var(${BOWS[i]})`}
      strokeWidth={band + 0.4}
      strokeLinecap="round"
      pathLength="1"
      strokeDasharray="1"
      style={{ animationDelay: `${0.3 + i * 0.12}s` }}
    />
  ))
}



// MOTION

function stopped() {
  return document.documentElement.classList.contains('still') || window.matchMedia('(prefers-reduced-motion: reduce)').matches
}



// CORNER RAINBOW

function CornerRainbow() {
  const box = useRef(null)

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      const { angle, opacity } = swing(stopped() ? 0 : window.scrollY)

      box.current?.style.setProperty('--swing', `${angle}deg`)
      box.current?.style.setProperty('opacity', opacity)
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="corner-bow" ref={box} aria-hidden="true">
      <svg viewBox="0 0 980 560">
        <mask id="colors-bow-mask" maskUnits="userSpaceOnUse" x={CX - R * 2} y={CY - R * 2} width={R * 4} height={R * 4}>
          <rect x={CX - R * 1.5} y={CY - R * 1.5} width={R * 3} height={R * 1.6} fill="url(#colors-bow-ends)" />
        </mask>

        <g className="bow-turn">
          <g mask="url(#colors-bow-mask)">
            <circle className="bow-later" cx={CX} cy={CY} r={R - BAND * 5.5} fill="url(#colors-bow-inside)" />
            <g className="bow-glow" opacity="0.45" filter="url(#colors-bow-glow)"><Arcs r={R + BAND * 0.5} band={BAND * 1.4} /></g>
            <g opacity="0.78" filter="url(#colors-bow-crisp)"><Arcs r={R} band={BAND} /></g>
          </g>
        </g>
      </svg>
    </div>
  )
}

export default CornerRainbow
