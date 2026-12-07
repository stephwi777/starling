import { useMemo } from 'react'
import { DEEP_SKY } from '../../sky/catalog/deepSky.js'
import { angleBetween, circleRadius, finderView } from '../../sky/print/projections.js'
import { findHop, hopSteps } from '../../sky/print/starHop.js'
import { bestMonths, bestTonight, whereWords } from '../../sky/print/finder.js'
import { Borders, Label, Lines, MilkyWay, Paper, SheetFooter, Stars, Symbol, SymbolKey, Title, Words } from './sheetParts.jsx'
import { FAINT, INK, NAMES, PRINT_STARS, SOFT, polyline, useClip } from './sheetData.js'



// SETTINGS

const GEAR_CIRCLES = { eyes: [], binoculars: [7], finder: [5], telrad: [0.5, 2, 4] }
const GEAR_WORDS = { eyes: 'your eyes', binoculars: 'binoculars (7° circle)', finder: 'a finder scope (5° circle)', telrad: 'a Telrad (0.5°, 2° and 4° rings)' }
const CLOSE_FOV = 12



// HELPERS

function middle(a, b) {
  const toVector = point => [Math.cos(point.dec * Math.PI / 180) * Math.cos(point.ra * Math.PI / 180), Math.cos(point.dec * Math.PI / 180) * Math.sin(point.ra * Math.PI / 180), Math.sin(point.dec * Math.PI / 180)]
  const [x, y, z] = toVector(a).map((value, i) => value + toVector(b)[i])

  return { ra: (Math.atan2(y, x) * 180 / Math.PI + 360) % 360, dec: Math.atan2(z, Math.hypot(x, y)) * 180 / Math.PI }
}

function Grid({ place, step, raStep }) {
  const decs = []
  const ras = []

  for (let dec = -80; dec <= 80; dec += step) decs.push(Array.from({ length: 145 }, (_, i) => place(i * 2.5, dec)))
  for (let ra = 0; ra < 360; ra += raStep) ras.push(Array.from({ length: 71 }, (_, i) => place(ra, -87.5 + i * 2.5)))

  return [...decs, ...ras].map((points, i) => {
    const kept = points.filter(Boolean)

    return kept.length > 1 ? <path key={i} d={polyline(kept)} fill="none" stroke={FAINT} strokeWidth="0.45" strokeDasharray="1 2" /> : null
  })
}

function HopLine({ path, place }) {
  const points = path.map(node => place(node.ra, node.dec))

  if (points.some(point => !point)) return null

  const [end, before] = [points.at(-1), points.at(-2)]
  const angle = Math.atan2(end[1] - before[1], end[0] - before[0])
  const tip = [end[0] - Math.cos(angle) * 9, end[1] - Math.sin(angle) * 9]
  const wing = side => [tip[0] - Math.cos(angle + side * 0.5) * 6, tip[1] - Math.sin(angle + side * 0.5) * 6]

  return (
    <g fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      <path d={polyline([...points.slice(0, -1), tip])} strokeWidth="1.1" strokeDasharray="4 3" />
      <path d={polyline([wing(1), tip, wing(-1)])} strokeWidth="1.1" />
      <circle cx={points[0][0]} cy={points[0][1]} r="6" strokeWidth="0.9" />
    </g>
  )
}

function TargetMark({ target, place, perDegree, mirror }) {
  const point = place(target.ra, target.dec)

  if (!point) return null

  if (target.type === 'deep' && target.size && perDegree) {
    const rx = Math.max(3, perDegree * target.size[0] / 120)
    const ry = Math.max(2.5, perDegree * target.size[1] / 120)

    if (target.kind === 'galaxy' || target.kind === 'nebula') return <ellipse cx={point[0]} cy={point[1]} rx={rx} ry={ry} transform={`rotate(${mirror ? -55 : 55} ${point[0]} ${point[1]})`} fill="white" stroke={INK} strokeWidth="0.9" />

    return <Symbol kind={target.kind} x={point[0]} y={point[1]} size={rx} />
  }

  return <Symbol kind={target.type === 'star' ? 'star' : target.kind} x={point[0]} y={point[1]} size={6} />
}



// FINDER CHART

export function FinderChart({ paper, place, target, options, made, now }) {
  const clip = useClip()
  const { gear, large, advanced } = options
  const mirror = advanced && options.mirror
  const constellation = target.type === 'constellation'
  const left = 34
  const usable = paper.width - left * 2

  const plan = useMemo(() => {
    const goal = { ...target }
    const hop = constellation || target.mag <= 1.5 ? null : findHop(goal, [...PRINT_STARS, goal])
    const start = hop?.start ?? goal
    const center = hop ? middle(start, goal) : goal
    const fov = Math.min(90, Math.max(constellation ? 55 : 42, (hop ? angleBetween(start, goal) : 0) * 1.5 + 18))

    return { goal, hop, center, fov, best: bestTonight(target, place, now), months: bestMonths(target, place, options.year) }
  }, [target, place, now, options.year, constellation])

  const { goal, hop, center, fov, best, months } = plan
  const wide = { x: left, y: 104, w: usable, h: constellation ? 470 : 300 }
  const close = { x: left, y: 420, w: 262, h: 262 }
  const wideView = finderView({ center, fov, box: wide, mirror })
  const wideLoose = finderView({ center, fov, box: wide, mirror, loose: true })
  const closeView = finderView({ center: goal, fov: CLOSE_FOV, box: close, mirror })
  const closeLoose = finderView({ center: goal, fov: CLOSE_FOV, box: close, mirror, loose: true })
  const perDegree = circleRadius(CLOSE_FOV, close.w, 1) * 2
  const boxHalf = circleRadius(fov, wide.w, CLOSE_FOV / 2) * 2
  const targetWide = wideView(goal.ra, goal.dec)
  const targetClose = closeView(goal.ra, goal.dec)
  const steps = constellation ? [] : hop ? hopSteps(hop, goal, { mirror, advanced }) : [`${goal.name} is one of the brightest stars in the sky. Look for it ${best ? whereWords(best, place.timeZone, advanced) : 'when it’s up'}.`]
  const hopLabels = new Set(hop ? hop.path.slice(0, -1).map(node => node.label).filter(Boolean) : [])
  const wideStars = PRINT_STARS.filter(star => star.mag <= (large ? 4.5 : 5))
  const wideNamed = PRINT_STARS.filter(star => star.label && (hopLabels.has(star.label) || (star.mag < 2.6 && !/^[α-ω]/.test(star.label))))
  const closeNamed = PRINT_STARS.filter(star => star.label && star.mag < 4.8)
  const circles = GEAR_CIRCLES[gear]
  const whereLine = best ? `Where to look tonight: ${whereWords(best, place.timeZone, advanced)}.` : 'Not up in the dark tonight.'
  const textX = close.x + close.w + 22
  const label = `Finder chart for ${goal.label} from ${place.name}. ${whereLine} ${steps.map((step, i) => `Step ${i + 1}: ${step}`).join(' ')} ${goal.hint} ${months}`

  return (
    <Paper paper={paper} label={label}>
      <Title x={left} y={52} size={24}>{goal.name}{goal.type === 'deep' && goal.name !== goal.id ? <tspan fontSize="15"> ({goal.id})</tspan> : null}</Title>
      <text x={left} y="70" fontFamily="Nunito" fontSize="9.5" fill={INK}>{goal.hint} Finder chart for {GEAR_WORDS[gear]}.</text>
      <text x={left} y="90" fontFamily="Nunito" fontSize="10.5" fontWeight="800" fill={INK}>{whereLine}</text>

      <defs>
        <clipPath id={`${clip}w`}><rect x={wide.x} y={wide.y} width={wide.w} height={wide.h} rx="10" /></clipPath>
        <clipPath id={`${clip}c`}><rect x={close.x} y={close.y} width={close.w} height={close.h} rx="10" /></clipPath>
      </defs>

      <g clipPath={`url(#${clip}w)`}>
        <MilkyWay place={wideLoose} />
        {advanced && <Grid place={wideLoose} step={10} raStep={15} />}
        {advanced && <Borders place={wideLoose} />}
        <Lines place={wideLoose} width={0.7} />
        <Stars stars={wideStars} place={wideView} boost={large ? 1.7 : 1.45} />
        {hop && !hop.direct && <HopLine path={hop.path} place={wideView} />}
        {NAMES.map(item => {
          const point = wideView(item.ra, item.dec)

          return point && <Label key={item.name} x={point[0]} y={point[1]} size={large ? 12 : 10} anchor="middle">{item.name}</Label>
        })}
        {wideNamed.map(star => {
          const point = wideView(star.ra, star.dec)

          return point && <Label key={star.label} x={point[0] + 6} y={point[1] + 10} size={large ? 9 : 7.5} weight={hopLabels.has(star.label) ? 800 : 400} italic>{star.label}</Label>
        })}
        {!constellation && targetWide && (
          <g>
            <rect x={targetWide[0] - boxHalf} y={targetWide[1] - boxHalf} width={boxHalf * 2} height={boxHalf * 2} fill="none" stroke={INK} strokeWidth="0.8" strokeDasharray="3 2" />
            <TargetMark target={goal} place={wideView} mirror={mirror} />
            <Label x={targetWide[0]} y={targetWide[1] + boxHalf + 11} size={8} weight={900} anchor="middle">{goal.name} · close up below</Label>
          </g>
        )}
      </g>
      <rect x={wide.x} y={wide.y} width={wide.w} height={wide.h} rx="10" fill="none" stroke={INK} strokeWidth="0.8" />
      <g fontFamily="Nunito" fontSize="7.5" fontWeight="800" fill={INK}>
        <text x={wide.x + wide.w / 2} y={wide.y + 12} textAnchor="middle">North</text>
        <text x={mirror ? wide.x + wide.w - 8 : wide.x + 8} y={wide.y + wide.h / 2} textAnchor={mirror ? 'end' : 'start'}>East</text>
        <text x={mirror ? wide.x + 8 : wide.x + wide.w - 8} y={wide.y + wide.h / 2} textAnchor={mirror ? 'start' : 'end'}>West</text>
        <text x={wide.x + 10} y={wide.y + wide.h - 9} fontWeight="400">Where to look · about {Math.round(fov)}° of sky{hop && !hop.direct ? ' · dashed arrow: the star-hop' : ''}{mirror ? ' · mirror image' : ''}{advanced ? ' · grid every 1h and 10°' : ''}</text>
      </g>

      {!constellation && (
        <g>
          <g clipPath={`url(#${clip}c)`}>
            {advanced && <Grid place={closeLoose} step={2} raStep={2.5} />}
            <Lines place={closeLoose} width={0.7} />
            <Stars stars={PRINT_STARS} place={closeView} boost={1.9} />
            {DEEP_SKY.filter(item => item.id !== goal.id && angleBetween({ ra: item.ra * 15, dec: item.dec }, goal) < CLOSE_FOV).map(item => {
              const point = closeView(item.ra * 15, item.dec)

              return point && (
                <g key={item.id}>
                  <TargetMark target={{ ...item, ra: item.ra * 15, type: 'deep' }} place={closeView} perDegree={perDegree} mirror={mirror} />
                  <Label x={point[0] + 6} y={point[1] - 5} size={7}>{item.id}</Label>
                </g>
              )
            })}
            <TargetMark target={goal} place={closeView} perDegree={perDegree} mirror={mirror} />
            {targetClose && <Label x={targetClose[0] + 10} y={targetClose[1] + 3} size={9} weight={900}>{goal.type === 'deep' ? goal.id : goal.name}</Label>}
            {closeNamed.map(star => {
              const point = closeView(star.ra, star.dec)

              return point && <Label key={star.label} x={point[0] + 6} y={point[1] + 3} size={8} weight={400} italic>{star.label}{advanced ? ` ${star.mag.toFixed(1)}` : ''}</Label>
            })}
            {targetClose && circles.map(degrees => <circle key={degrees} cx={targetClose[0]} cy={targetClose[1]} r={circleRadius(CLOSE_FOV, close.w, degrees)} fill="none" stroke={INK} strokeWidth="0.9" strokeDasharray={gear === 'telrad' ? undefined : '5 3'} />)}
          </g>
          <rect x={close.x} y={close.y} width={close.w} height={close.h} rx="10" fill="none" stroke={INK} strokeWidth="0.8" />
          <g fontFamily="Nunito" fontSize="7.5" fill={INK}>
            <text x={close.x + 10} y={close.y + 16}>Close up · {CLOSE_FOV}° · stars to magnitude 6{mirror ? ' · mirror image' : ''}</text>
            <line x1={close.x + close.w - 10 - perDegree * 5} x2={close.x + close.w - 10} y1={close.y + close.h - 22} y2={close.y + close.h - 22} stroke={INK} strokeWidth="1.2" />
            <text x={close.x + close.w - 10} y={close.y + close.h - 10} textAnchor="end">5°, about three fingers</text>
          </g>
        </g>
      )}

      <Words x={constellation ? left : textX} y={constellation ? wide.y + wide.h + 16 : close.y - 4} width={constellation ? usable : paper.width - left - textX} height={constellation ? 140 : close.h + 10} size={9.2}>
        {steps.length > 0 && (
          <>
            <p style={{ margin: '0 0 6px', font: '600 14px Fraunces', fontVariationSettings: "'SOFT' 100" }}>How to get there</p>
            <ol style={{ margin: 0, padding: 0, listStyle: 'none' }}>
              {steps.map((step, i) => <li key={step} style={{ marginBottom: 4 }}><b>{i + 1}.</b> {step}</li>)}
            </ol>
          </>
        )}
        <p style={{ margin: '8px 0 2px', font: '600 12px Fraunces', fontVariationSettings: "'SOFT' 100" }}>{constellation ? 'What to look for' : 'What you’ll see'}</p>
        <p style={{ margin: 0 }}>{goal.hint}</p>
        <p style={{ margin: '8px 0 2px', font: '600 12px Fraunces', fontVariationSettings: "'SOFT' 100" }}>Best time</p>
        <p style={{ margin: 0 }}>{months}</p>
      </Words>

      {!constellation && <SymbolKey x={left} y={close.y + close.h + 26} />}
      {advanced && <text x={left} y={paper.height - 48} fontFamily="Nunito" fontSize="7.5" fill={SOFT}>Numbers after star names are magnitudes: smaller numbers are brighter stars.</text>}

      <SheetFooter paper={paper} what="Finder chart" place={place} made={made} />
    </Paper>
  )
}
