import { BORDERS, ECLIPTIC, FAINT, INK, LINE, LINES, MILKY, SOFT_TYPE, WASH, insideRings, polyline, starRadius } from './sheetData.js'



// PAPER

export function Paper({ paper, label, children }) {
  return (
    <svg className="sheet" viewBox={`0 0 ${paper.width} ${paper.height}`} role="img" aria-label={label}>
      <rect width={paper.width} height={paper.height} fill="white" />
      {children}
    </svg>
  )
}

export function SheetFooter({ paper, what, place, made }) {
  const lat = `${Math.abs(place.latitude).toFixed(1)}°${place.latitude >= 0 ? 'N' : 'S'}`
  const lon = `${Math.abs(place.longitude).toFixed(1)}°${place.longitude >= 0 ? 'E' : 'W'}`

  return (
    <g fontFamily="Nunito" fontSize="7.5" fill={INK}>
      <line x1="34" x2={paper.width - 34} y1={paper.height - 34} y2={paper.height - 34} stroke={FAINT} strokeWidth="0.5" />
      <text x="34" y={paper.height - 22}>{what} · Made for {place.name}, {lat} {lon} · {made}</text>
      <text x={paper.width - 34} y={paper.height - 22} textAnchor="end" fontFamily="Fraunces" fontWeight="600" fontSize="9" style={SOFT_TYPE}>Starling</text>
    </g>
  )
}

export function Title({ x, y, size = 22, anchor = 'start', children }) {
  return <text x={x} y={y} textAnchor={anchor} fontFamily="Fraunces" fontSize={size} fontWeight="600" fill={INK} style={SOFT_TYPE}>{children}</text>
}

export function Words({ x, y, width, height, size = 9.5, children }) {
  return (
    <foreignObject x={x} y={y} width={width} height={height}>
      <div xmlns="http://www.w3.org/1999/xhtml" style={{ font: `400 ${size}px/1.45 Nunito`, color: INK }}>{children}</div>
    </foreignObject>
  )
}



// SKY MARKS

export function Stars({ stars, place, large = false, boost = 1 }) {
  return stars.map((star, i) => {
    const point = place(star.ra, star.dec)

    if (!point) return null

    return <circle key={i} cx={point[0].toFixed(1)} cy={point[1].toFixed(1)} r={(starRadius(star.mag, large) * boost).toFixed(2)} fill={INK} stroke="white" strokeWidth="0.55" />
  })
}

export function Lines({ place, width = 0.6 }) {
  return LINES.map((line, i) => {
    const points = line.map(([ra, dec]) => place(ra, dec))

    if (points.some(point => !point)) return null

    return <path key={i} d={polyline(points)} fill="none" stroke={LINE} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
  })
}

export function Borders({ place }) {
  return BORDERS.map((ring, i) => {
    const points = ring.map(([ra, dec]) => place(ra, dec))

    if (points.some(point => !point)) return null

    return <path key={i} d={polyline(points) + 'Z'} fill="none" stroke={FAINT} strokeWidth="0.6" strokeDasharray="3 2" />
  })
}

export function MilkyWay({ place }) {
  const rings = MILKY.map(ring => ring.map(([ra, dec]) => place(ra, dec)))

  if (rings.some(ring => ring.some(point => !point))) return null

  const test = place(305, 40)
  const flip = test && !insideRings(rings, test) ? 'M-5000 -5000H5000V5000H-5000Z ' : ''

  return <path d={flip + rings.map(ring => polyline(ring) + 'Z').join(' ')} fillRule="evenodd" fill={WASH} stroke={FAINT} strokeWidth="0.5" />
}

export function Ecliptic({ place }) {
  const points = ECLIPTIC.map(([ra, dec]) => place(ra, dec))
  const runs = points.reduce((all, point) => {
    if (point) all.at(-1).push(point)
    else if (all.at(-1).length) all.push([])

    return all
  }, [[]])

  return runs.filter(run => run.length > 1).map((run, i) => <path key={i} d={polyline(run)} fill="none" stroke={LINE} strokeWidth="1.3" strokeDasharray="0.1 3.4" strokeLinecap="round" />)
}

export function Label({ x, y, size = 8, weight = 800, italic = false, anchor = 'start', children }) {
  return <text x={x} y={y} textAnchor={anchor} fontFamily="Nunito" fontSize={size} fontWeight={weight} fontStyle={italic ? 'italic' : undefined} fill={INK} stroke="white" strokeWidth={size / 4} paintOrder="stroke">{children}</text>
}



// SYMBOLS

export function Symbol({ kind, x, y, size = 5, angle = -30 }) {
  const common = { fill: 'white', stroke: INK, strokeWidth: 0.7 }

  if (kind === 'galaxy') return <ellipse cx={x} cy={y} rx={size * 1.3} ry={size * 0.6} transform={`rotate(${angle} ${x} ${y})`} {...common} />
  if (kind === 'cluster') return <circle cx={x} cy={y} r={size} {...common} strokeDasharray="1.2 1.2" />
  if (kind === 'nebula') return <rect x={x - size * 0.85} y={y - size * 0.85} width={size * 1.7} height={size * 1.7} {...common} />
  if (kind === 'globular') return (
    <g>
      <circle cx={x} cy={y} r={size} {...common} />
      <path d={`M${x - size} ${y}H${x + size}M${x} ${y - size}V${y + size}`} stroke={INK} strokeWidth="0.6" />
    </g>
  )
  if (kind === 'planetary') return (
    <g>
      <circle cx={x} cy={y} r={size * 0.6} {...common} />
      <path d={`M${x - size * 1.2} ${y}H${x - size * 0.6}M${x + size * 0.6} ${y}H${x + size * 1.2}M${x} ${y - size * 1.2}V${y - size * 0.6}M${x} ${y + size * 0.6}V${y + size * 1.2}`} stroke={INK} strokeWidth="0.6" />
    </g>
  )
  if (kind === 'planet') return (
    <g>
      <circle cx={x} cy={y} r={size} fill="white" stroke={INK} strokeWidth="1.4" />
      <circle cx={x} cy={y} r={size * 0.35} fill={INK} />
    </g>
  )

  return <circle cx={x} cy={y} r={size * 0.6} fill={INK} stroke="white" strokeWidth="0.6" />
}

const SYMBOL_KEY = [['galaxy', 'Galaxy'], ['cluster', 'Star cluster'], ['globular', 'Ball of stars'], ['nebula', 'Glowing cloud'], ['planetary', 'Dying star’s shell']]

export function SymbolKey({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`} fontFamily="Nunito" fontSize="7.5" fill={INK}>
      <text fontWeight="800" fontSize="8.5">Symbols</text>
      {SYMBOL_KEY.map(([kind, word], i) => (
        <g key={kind} transform={`translate(${i * 98} 18)`}>
          <Symbol kind={kind} x={6} y={-3} size={4.5} />
          <text x="16">{word}</text>
        </g>
      ))}
    </g>
  )
}

export function BrightnessKey({ x, y, large = false, note }) {
  return (
    <g transform={`translate(${x} ${y})`} fontFamily="Nunito" fill={INK}>
      <text fontSize="9" fontWeight="800">Star brightness</text>
      {[0, 1, 2, 3, 4, 5].map((mag, i) => (
        <g key={mag} transform={`translate(${i * 26} 14)`}>
          <circle cx="4" cy="0" r={starRadius(mag, large)} fill={INK} />
          <text x="10" y="3" fontSize="7">{mag}</text>
        </g>
      ))}
      {note && <text y="34" fontSize="7.5">{note}</text>}
    </g>
  )
}

export function MoonPicture({ x, y, r, lit }) {
  const bulge = r * (2 * lit - 1)

  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={FAINT} stroke={INK} strokeWidth="0.7" />
      <path d={`M${x} ${y - r}A${r} ${r} 0 0 0 ${x} ${y + r}A${Math.abs(bulge)} ${r} 0 0 ${bulge > 0 ? 0 : 1} ${x} ${y - r}Z`} fill="white" stroke={INK} strokeWidth="0.5" />
    </g>
  )
}
