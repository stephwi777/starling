import { useMemo } from 'react'
import { domePoint, siderealDegrees, skyView, altAz } from '../../sky/print/projections.js'
import { bodiesAt, sameSkyTimes, spotWords, tonightPicks } from '../../sky/print/tonightList.js'
import { clock, dayName } from '../../sky/words.js'
import { Ecliptic, Label, Lines, MilkyWay, MoonPicture, Paper, SheetFooter, Stars, Symbol, Title } from './sheetParts.jsx'
import { FAINT, INK, NAMED_STARS, NAMES, PRINT_STARS, SOFT, useClip } from './sheetData.js'



// SETTINGS

const DIRECTIONS = [['North', 0], ['Northeast', 45], ['East', 90], ['Southeast', 135], ['South', 180], ['Southwest', 225], ['West', 270], ['Northwest', 315]]
const KIND_SYMBOL = { moon: 'moon', planet: 'planet', star: 'star', shape: 'star', galaxy: 'galaxy', cluster: 'cluster', globular: 'globular', nebula: 'nebula', planetary: 'planetary', double: 'star' }



// HELPERS

function whenWords(time, timeZone) {
  return `${dayName(time, timeZone)} · ${clock(time, timeZone)}`
}

function shortWhen(time, timeZone) {
  return `${new Intl.DateTimeFormat('en-US', { timeZone, month: 'long', day: 'numeric' }).format(time)} at ${clock(time, timeZone)}`
}



// FRONT

export function SkySheet({ paper, place, time, options, made }) {
  const clip = useClip()
  const { large, advanced } = options
  const radius = Math.min(paper.width - 100, 500) / 2
  const cx = paper.width / 2
  const cy = 112 + radius
  const sidereal = siderealDegrees(time, place.longitude)
  const view = skyView({ cx, cy, radius, sidereal, latitude: place.latitude })
  const loose = skyView({ cx, cy, radius, sidereal, latitude: place.latitude, loose: true })
  const bodies = useMemo(() => bodiesAt(place, time), [place, time])
  const limit = large ? 4.5 : 5
  const visible = bodies.filter(body => altAz(body.ra, body.dec, sidereal, place.latitude).alt > 0)

  return (
    <Paper paper={paper} label={`The sky over ${place.name}, ${whenWords(time, place.timeZone)}: a round map of the whole sky with the horizon at the edge.${visible.length ? ` Also up: ${visible.map(body => body.name).join(', ')}.` : ''}`}>
      <Title x={cx} y={50} size={24} anchor="middle">The sky tonight</Title>
      <text x={cx} y="68" textAnchor="middle" fontFamily="Nunito" fontSize="10" fontWeight="700" fill={INK}>{place.name} · {whenWords(time, place.timeZone)}</text>
      <text x={cx} y="83" textAnchor="middle" fontFamily="Nunito" fontSize="8.5" fill={INK}>Hold the map up and turn it so the direction you’re facing is at the bottom. The middle is straight overhead.</text>

      <defs>
        <clipPath id={clip}><circle cx={cx} cy={cy} r={radius} /></clipPath>
      </defs>

      <circle cx={cx} cy={cy} r={radius} fill="white" stroke={INK} strokeWidth="1.2" />
      <g clipPath={`url(#${clip})`}>
        <MilkyWay place={loose} />
        {advanced && [30, 60].map(alt => <circle key={alt} cx={cx} cy={cy} r={Math.hypot(...domePoint(0, 0, radius, alt, 0))} fill="none" stroke={FAINT} strokeWidth="0.5" strokeDasharray="1 2" />)}
        <Ecliptic place={view} />
        <Lines place={view} width={0.7} />
        <Stars stars={PRINT_STARS.filter(star => star.mag <= limit)} place={view} large={large} />
        {NAMES.filter(item => item.rank <= (large ? 1 : 2)).map(item => {
          const point = view(item.ra, item.dec)

          return point && Math.hypot(point[0] - cx, point[1] - cy) < radius - 26 && <Label key={item.name} x={point[0]} y={point[1]} size={large ? 10.5 : 8.6} anchor="middle">{item.name}</Label>
        })}
        {NAMED_STARS.filter(star => star.mag < 1.6).map(star => {
          const point = view(star.ra, star.dec)

          return point && <Label key={star.label} x={point[0] + 4} y={point[1] + 9} size={large ? 8.5 : 7} weight={400} italic>{star.label}</Label>
        })}
        {visible.map(body => {
          const point = view(body.ra, body.dec)

          return (
            <g key={body.name}>
              {body.name === 'Moon' ? <MoonPicture x={point[0]} y={point[1]} r={9} lit={body.lit} /> : <Symbol kind="planet" x={point[0]} y={point[1]} size={4} />}
              <Label x={point[0] + (body.name === 'Moon' ? 13 : 8)} y={point[1] + 4} size={large ? 11 : 9.5} weight={900}>{body.name}</Label>
            </g>
          )
        })}
        {advanced && [30, 60].map(alt => {
          const point = domePoint(cx, cy, radius, alt, 180)

          return <text key={alt} x={point[0] + 3} y={point[1] - 2} fontFamily="Nunito" fontSize="6" fill={SOFT}>{alt}°</text>
        })}
      </g>
      <g stroke={SOFT} strokeWidth="0.8">
        <line x1={cx - 5} x2={cx + 5} y1={cy} y2={cy} />
        <line x1={cx} x2={cx} y1={cy - 5} y2={cy + 5} />
      </g>

      {DIRECTIONS.map(([word, az]) => {
        const r = radius + 14
        const x = cx - r * Math.sin(az * Math.PI / 180)
        const y = cy - r * Math.cos(az * Math.PI / 180)
        const turn = az > 90 && az < 270 ? 180 - az : -az

        return <text key={word} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontFamily="Nunito" fontSize={az % 90 ? 8 : 10.5} fontWeight="900" fill={INK} transform={`rotate(${turn} ${x} ${y})`}>{word}</text>
      })}

      <g fontFamily="Nunito" fontSize="8" fill={INK} textAnchor="middle">
        <text x={cx} y={cy + radius + 46} fontWeight="800">This map also works for</text>
        <text x={cx} y={cy + radius + 59}>{sameSkyTimes(time).map(when => shortWhen(when, place.timeZone)).join(' · ')}</text>
        <text x={cx} y={cy + radius + 76} fill={SOFT}>The dotted line is the Sun’s path: planets are always near it.</text>
      </g>

      <SheetFooter paper={paper} what="Tonight’s sky, front" place={place} made={made} />
    </Paper>
  )
}



// BACK

export function SkyListSheet({ paper, place, time, options, made }) {
  const picks = useMemo(() => tonightPicks(place, time), [place, time])
  const left = 40
  const usable = paper.width - left * 2
  const lit = useMemo(() => bodiesAt(place, time)[0].lit, [place, time])
  const tops = picks.groups.reduce((all, group) => [...all, all.at(-1) + 48 + group.items.length * 46], [112])

  return (
    <Paper paper={paper} label={`What to look for from ${place.name} at ${clock(time, place.timeZone)}. ${picks.groups.map(group => `${group.title}: ${group.items.map(item => `${item.name}, ${spotWords(item).where}, ${spotWords(item).height}`).join('; ')}`).join('. ')}.`}>
      <Title x={left} y={56}>What to look for tonight</Title>
      <text x={left} y="76" fontFamily="Nunito" fontSize="9.5" fill={INK}>From {place.name} at {clock(time, place.timeZone)}. “Fists up” means how many fists, held at arm’s length, from the horizon.</text>
      {picks.light && <text x={left} y="92" fontFamily="Nunito" fontSize="9.5" fontWeight="800" fill={INK}>It’s still light at this time, so try a later hour for the best view.</text>}

      {picks.groups.map((group, index) => {
        const top = tops[index]

        return (
          <g key={group.title} transform={`translate(${left} ${top})`}>
            <Title x={0} y={0} size={15}>{group.title}</Title>
            {group.items.map((item, i) => {
              const spot = spotWords(item, options.advanced)
              const hint = item.hint.length > 95 ? `${item.hint.slice(0, item.hint.lastIndexOf(' ', 92))}…` : item.hint

              return (
                <g key={item.name} transform={`translate(0 ${16 + i * 46})`}>
                  <rect width={usable} height="40" rx="10" fill="#f1f0f7" />
                  <g transform="translate(22 20)">
                    {item.type === 'moon' ? <MoonPicture x={0} y={0} r={8} lit={lit} /> : <Symbol kind={KIND_SYMBOL[item.type] ?? 'star'} x={0} y={0} size={item.type === 'planet' ? 5 : 6} />}
                  </g>
                  <text x="44" y="16" fontFamily="Nunito" fontSize="10.5" fontWeight="900" fill={INK}>{item.name}</text>
                  <text x="44" y="30" fontFamily="Nunito" fontSize="9" fill={INK}>{hint}</text>
                  <text x={usable - 14} y="16" textAnchor="end" fontFamily="Nunito" fontSize="8.5" fontWeight="800" fill={INK}>{spot.where}</text>
                  <text x={usable - 14} y="30" textAnchor="end" fontFamily="Nunito" fontSize="8.5" fill={INK}>{spot.height}</text>
                </g>
              )
            })}
          </g>
        )
      })}

      <SheetFooter paper={paper} what="Tonight’s sky, back" place={place} made={made} />
    </Paper>
  )
}
