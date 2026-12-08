import { useEffect, useId, useRef, useState } from 'react'
import { shortCompass } from '../../sky/words.js'
import { passTime } from '../../sky/passes/passWords.js'
import { frame } from './pathFrame.js'
import { useMotion } from './useMotion.js'



// SETTINGS

const RAD = Math.PI / 180
const STARS = [[0.12, 0.1, 1.4], [0.27, 0.32, 1], [0.41, 0.08, 1.2], [0.55, 0.4, 0.9], [0.68, 0.15, 1.5], [0.83, 0.3, 1], [0.93, 0.07, 1.2], [0.2, 0.6, 0.9], [0.75, 0.62, 1], [0.48, 0.7, 0.8]]

function line(points) {
  return points.map((point, i) => `${i ? 'L' : 'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ')
}

function apart(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y) > 34
}



// GROUND

export function Hills({ width, ground }) {
  const far = `M0 ${ground - 12} C ${width * 0.18} ${ground - 26}, ${width * 0.32} ${ground - 4}, ${width * 0.5} ${ground - 16} S ${width * 0.82} ${ground - 26}, ${width} ${ground - 10} V ${ground + 60} H0 Z`
  const near = `M0 ${ground + 4} C ${width * 0.22} ${ground - 14}, ${width * 0.4} ${ground + 12}, ${width * 0.62} ${ground - 4} S ${width * 0.9} ${ground + 8}, ${width} ${ground - 6} V ${ground + 60} H0 Z`

  return (
    <g>
      <path d={far} fill="var(--far-hills)" />
      <path d={near} fill="var(--snow)" />
    </g>
  )
}

export function Pine({ x, y, size = 1 }) {
  return <path d={`M${x} ${y - 30 * size} L${x + 9 * size} ${y - 12 * size} H${x + 5 * size} L${x + 12 * size} ${y} H${x - 12 * size} L${x - 5 * size} ${y - 12 * size} H${x - 9 * size} Z`} fill="var(--ink)" />
}



// MARKS

function Marks({ start, peak, end, ends, times }) {
  return (
    <g>
      <circle cx={start.x} cy={start.y} r="6" fill="var(--zenith)" stroke="var(--frost)" strokeWidth="2.5" />
      <circle cx={peak.x} cy={peak.y} r="13" fill="var(--bronze)" opacity="0.25" />
      <circle cx={peak.x} cy={peak.y} r="7" fill="var(--bronze)" />
      {ends === 'fades'
        ? <g><circle cx={end.x} cy={end.y} r="6" fill="var(--frost)" opacity="0.55" /><circle cx={end.x} cy={end.y} r="10" fill="none" stroke="var(--frost)" strokeWidth="1.5" strokeDasharray="2 3" opacity="0.6" /></g>
        : <circle cx={end.x} cy={end.y} r="6" fill="var(--frost)" />}
      <g className="path-times">
        {apart(start, peak) && <text x={start.x} y={start.y - 14} textAnchor="middle">{times[0]}</text>}
        <text x={peak.x} y={peak.y - 20} textAnchor="middle">{times[1]}</text>
        {apart(end, peak) && <text x={end.x} y={end.y - 16} textAnchor="middle">{times[2]}</text>}
      </g>
    </g>
  )
}

function Arrows({ drawn }) {
  return [7, 21].map(i => {
    const a = drawn[i]
    const b = drawn[i + 1]
    const turn = Math.atan2(b.y - a.y, b.x - a.x) / RAD

    return <path key={i} d="M-6 -6 L3 0 L-6 6" transform={`translate(${a.x} ${a.y}) rotate(${turn})`} fill="none" stroke="var(--frost)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  })
}

function Glider({ d }) {
  return (
    <g>
      <circle r="10" fill="var(--bronze)" opacity="0">
        <animateMotion dur="3.6s" path={d} fill="freeze" begin="0.4s" />
        <animate attributeName="opacity" values="0;0.35;0.35;0" keyTimes="0;0.08;0.9;1" dur="3.6s" begin="0.4s" fill="freeze" />
      </circle>
      <circle r="4.5" fill="var(--bronze)" opacity="0">
        <animateMotion dur="3.6s" path={d} fill="freeze" begin="0.4s" />
        <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.08;0.9;1" dur="3.6s" begin="0.4s" fill="freeze" />
      </circle>
    </g>
  )
}

export function ShadowNote({ end, toward, left, width }) {
  const way = toward.x < end.x ? -1 : 1
  const x = end.x + way * 16
  const room = way < 0 ? x - left : width - 10 - x

  if (room < 106) return null

  return <text className="path-note" x={x} y={end.y + 4} textAnchor={way < 0 ? 'end' : 'start'}>into Earth’s shadow</text>
}



// DRAWING

function Drawing({ pass, timeZone, measured }) {
  const motion = useMotion()
  const clip = useId()
  const sky = useId()
  const shape = frame(pass, measured)
  const { width, height, ground, left, drawn, shadow, rise, letters, top, x, y } = shape
  const peak = drawn.reduce((best, point) => (point.y < best.y ? point : best), drawn[0])
  const d = line(drawn)
  const fists = []

  for (let alt = 10; alt < top; alt += 10) fists.push(alt)

  return (
    <svg className="path-view" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <clipPath id={clip}><rect width={width} height={height} rx="22" /></clipPath>
      <linearGradient id={sky} x1="0" y1="0" x2="0" y2={ground} gradientUnits="userSpaceOnUse">
        <stop offset="0.2" stopColor="var(--zenith)" />
        <stop offset="0.6" stopColor="var(--high)" />
        <stop offset="1" stopColor="var(--horizon)" />
      </linearGradient>
      <g clipPath={`url(#${clip})`}>
        <rect width={width} height={height} fill={`url(#${sky})`} />
        {STARS.map(([sx, sy, r]) => <circle key={`${sx}-${sy}`} cx={sx * width} cy={sy * ground * 0.8} r={r} fill="var(--frost)" opacity="0.5" />)}
      </g>
      {fists.map(alt => (
        <g key={alt}>
          <line x1={left} x2={width - 10} y1={y(alt)} y2={y(alt)} stroke="var(--raised)" strokeWidth="1.5" strokeDasharray={alt % 30 ? '2 7' : 'none'} />
          <text className="path-fist" x={left - 10} y={y(alt) + 4} textAnchor="end">{alt / 10}</text>
        </g>
      ))}
      <text className="path-fist" x="14" y="20">fists</text>
      <path d={`M${rise.x} ${rise.y} L${drawn[0].x} ${drawn[0].y}`} stroke="var(--mist)" strokeWidth="2" strokeDasharray="3 6" opacity="0.5" fill="none" />
      {shadow.length > 0 && <path d={line(shadow)} stroke="var(--mist)" strokeWidth="2" strokeDasharray="3 6" opacity="0.5" fill="none" />}
      <path d={d} stroke="var(--frost)" strokeWidth="9" opacity="0.1" fill="none" strokeLinecap="round" />
      <path d={d} stroke="var(--frost)" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Arrows drawn={drawn} />
      <Marks start={drawn[0]} peak={peak} end={drawn.at(-1)} ends={pass.ends} times={[passTime(pass.start, timeZone), passTime(pass.peak, timeZone), passTime(pass.end, timeZone)]} />
      {motion && <Glider key={pass.id} d={d} />}
      <g clipPath={`url(#${clip})`}>
        <Hills width={width} ground={ground} />
      </g>
      <Pine x={peak.x - 6} y={ground + 2} />
      <Pine x={peak.x + 14} y={ground + 6} size={0.7} />
      {letters.map(az => <text key={az} className={az % 45 === 0 ? 'path-compass main' : 'path-compass'} x={x(az)} y={ground + 40} textAnchor="middle">{shortCompass(((az % 360) + 360) % 360)}</text>)}
      {shadow.length > 1 && <ShadowNote end={drawn.at(-1)} toward={shadow.at(-1)} left={left} width={width} />}
    </svg>
  )
}



// PASS PATH

function PassPath({ pass, timeZone }) {
  const ref = useRef(null)
  const [measured, setMeasured] = useState(640)

  useEffect(() => {
    const watcher = new ResizeObserver(([entry]) => setMeasured(entry.contentRect.width))

    watcher.observe(ref.current)
    return () => watcher.disconnect()
  }, [])

  return <div ref={ref}><Drawing pass={pass} timeZone={timeZone} measured={measured} /></div>
}

export default PassPath
