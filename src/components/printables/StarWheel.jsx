import { useMemo } from 'react'
import { DEEP_SKY } from '../../sky/catalog/deepSky.js'
import { dateAngle, dateTicks, diskPoint, directionMarks, hourAngle, hourName, polar, standardOffset, wheelFrame, wheelRadius, wheelSizes, windowOutline } from '../../sky/print/wheel.js'
import { BrightnessKey, Ecliptic, Label, Lines, MilkyWay, Paper, SheetFooter, Stars, Symbol, Title, Words } from './sheetParts.jsx'
import { FAINT, INK, NAMED_STARS, NAMES, PRINT_STARS, SOFT, polyline, upright, useClip } from './sheetData.js'



// SETTINGS

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const HOURS = Array.from({ length: 57 }, (_, i) => -7 + i * 0.25)



// HELPERS

function useWheel(paper, place, year) {
  return useMemo(() => {
    const zone = standardOffset(place.timeZone, year)

    return {
      sizes: wheelSizes(paper),
      frame: wheelFrame(place.latitude),
      zone,
      ticks: dateTicks(place, year, zone.hours),
    }
  }, [paper, place, year])
}

function latitudeWords(latitude) {
  return `${Math.abs(latitude).toFixed(1)}° ${latitude >= 0 ? 'north' : 'south'}`
}



// DISK

export function StarDisk({ paper, place, options, made }) {
  const clip = useClip()
  const { sizes, frame, ticks } = useWheel(paper, place, options.year)
  const { large, advanced } = options
  const blank = options.disk === 'blank'
  const treasures = options.disk === 'treasures'
  const limit = large ? 4.5 : 5
  const edge = frame.lowest - 3
  const inSky = (ra, dec) => (frame.south ? -dec : dec) >= edge
  const place2 = (ra, dec) => (inSky(ra, dec) ? diskPoint(sizes, frame, ra, dec) : null)
  const loose = (ra, dec) => diskPoint(sizes, frame, ra, dec)
  const stars = PRINT_STARS.filter(star => star.mag <= limit)
  const named = NAMED_STARS.filter(star => star.mag <= (large ? 1.3 : 1.6) && inSky(star.ra, star.dec))
  const labelSize = (large ? 1.3 : 1) * 7.2 * Math.max(0.9, sizes.scale)
  const what = blank ? 'Stars only: connect them into your own constellations!' : treasures ? 'Binocular treasures are marked with small symbols.' : 'Constellations and their brightest stars.'

  return (
    <Paper paper={paper} label={`Star wheel disk for ${place.name}: ${stars.length} stars, with the months around the edge. ${what}`}>
      <Title x={sizes.cx} y={40} size={17} anchor="middle">Star wheel · the disk</Title>
      <text x={sizes.cx} y="55" textAnchor="middle" fontFamily="Nunito" fontSize="8.5" fill={INK}>Cut along the outer circle. {what}</text>

      <defs>
        <clipPath id={clip}><circle cx={sizes.cx} cy={sizes.cy} r={sizes.stars} /></clipPath>
      </defs>

      <circle cx={sizes.cx} cy={sizes.cy} r={sizes.disk} fill="white" stroke={INK} strokeWidth="0.9" />
      <circle cx={sizes.cx} cy={sizes.cy} r={sizes.stars + 2} fill="none" stroke={INK} strokeWidth="0.5" />

      <g clipPath={`url(#${clip})`}>
        {!blank && <MilkyWay place={loose} />}
        {advanced && [60, 30, 0, -30].map(dec => <circle key={dec} cx={sizes.cx} cy={sizes.cy} r={wheelRadius(sizes, frame, frame.south ? -dec : dec)} fill="none" stroke={FAINT} strokeWidth="0.5" strokeDasharray="1 2" />)}
        {!blank && <Ecliptic place={place2} />}
        {!blank && <Lines place={place2} />}
        <Stars stars={stars} place={place2} large={large} />
        {treasures && DEEP_SKY.filter(item => item.gear <= 2 && item.mag <= 7 && inSky(item.ra * 15, item.dec)).map(item => {
          const point = diskPoint(sizes, frame, item.ra * 15, item.dec)

          return (
            <g key={item.id}>
              <Symbol kind={item.kind} x={point[0]} y={point[1]} size={3} />
              <Label x={point[0] + 4.5} y={point[1] - 3} size={5.6}>{item.id}</Label>
            </g>
          )
        })}
        {!blank && NAMES.filter(item => inSky(item.ra, item.dec + (frame.south ? -4 : 4)) && (large ? item.rank === 1 : item.rank <= 2)).map(item => {
          const point = diskPoint(sizes, frame, item.ra, item.dec)

          return <Label key={item.name} x={point[0]} y={point[1]} size={labelSize} anchor="middle">{item.name}</Label>
        })}
        {!blank && named.map(star => {
          const point = diskPoint(sizes, frame, star.ra, star.dec)

          return <Label key={star.label} x={point[0] + 3.5} y={point[1] + 7} size={labelSize * 0.8} weight={400} italic>{star.label}</Label>
        })}
      </g>

      {advanced && Array.from({ length: 24 }, (_, hour) => {
        const point = diskPoint(sizes, frame, hour * 15, frame.south ? -(frame.lowest + 1.5) : frame.lowest + 1.5)

        return <text key={hour} x={point[0]} y={point[1]} textAnchor="middle" dominantBaseline="central" fontFamily="Nunito" fontSize="5" fill={SOFT}>{hour}h</text>
      })}

      {ticks.map(tick => {
        const angle = dateAngle(frame, tick.ra)
        const long = tick.day === 1
        const mid = tick.day % 5 === 0
        const inner = sizes.cover + 2
        const a = polar(sizes, inner, angle)
        const b = polar(sizes, inner + (long ? 16 : mid ? 7 : 4) * sizes.scale, angle)
        const t = polar(sizes, inner + 11.5 * sizes.scale, angle)

        return (
          <g key={`${tick.month}-${tick.day}`}>
            <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={long ? 0.8 : 0.45} />
            {mid && !long && <text x={t[0]} y={t[1]} textAnchor="middle" dominantBaseline="central" fontFamily="Nunito" fontSize="5.4" fill={INK} transform={`rotate(${upright(angle)} ${t[0]} ${t[1]})`}>{tick.day}</text>}
          </g>
        )
      })}
      {MONTHS.map((month, i) => {
        const tick = ticks.find(item => item.month === i && item.day === 15)
        const angle = dateAngle(frame, tick.ra)
        const t = polar(sizes, sizes.disk - 10 * sizes.scale, angle)

        return <text key={month} x={t[0]} y={t[1]} textAnchor="middle" dominantBaseline="central" fontFamily="Nunito" fontSize={(large ? 10 : 8.6) * sizes.scale} fontWeight="800" fill={INK} transform={`rotate(${upright(angle)} ${t[0]} ${t[1]})`}>{month}</text>
      })}

      <circle cx={sizes.cx} cy={sizes.cy} r="2.2" fill="white" stroke={INK} strokeWidth="0.8" />
      <Label x={sizes.cx + 5} y={sizes.cy - 5} size={6} weight={400}>Push the fastener through here</Label>

      <BrightnessKey x={34} y={sizes.cy + sizes.disk + 34} large={large} note={blank ? 'Bigger dots are brighter stars.' : 'Bigger dots are brighter stars. The pale band is the Milky Way. The dotted line is the Sun’s path: planets wander along it.'} />

      <SheetFooter paper={paper} what="Star wheel, page 1 of 3" place={place} made={made} />
    </Paper>
  )
}



// COVER

export function WheelCover({ paper, place, options, made }) {
  const { sizes, frame, zone } = useWheel(paper, place, options.year)
  const { large } = options
  const opening = polyline(windowOutline(sizes, frame)) + 'Z'
  const top = wheelRadius(sizes, frame, 90 - frame.latitude)
  const zenith = polar(sizes, wheelRadius(sizes, frame, frame.latitude), -90)
  const low = Math.max(0, Math.abs(place.latitude) - 4.5).toFixed(0)
  const high = Math.min(90, Math.abs(place.latitude) + 4.5).toFixed(0)
  const side = place.latitude >= 0 ? 'north' : 'south'
  const ruler = paper.ruler

  return (
    <Paper paper={paper} label={`Star wheel cover for ${place.name}: an oval window shaped like the horizon at ${latitudeWords(place.latitude)}, with the hours from 5 pm to 7 am along the top.`}>
      <Title x={sizes.cx} y={40} size={17} anchor="middle">Star wheel · the cover</Title>
      <text x={sizes.cx} y="55" textAnchor="middle" fontFamily="Nunito" fontSize="8.5" fill={INK}>Cut along the solid circle, then cut out the shaded window. Keep the thin strip in the middle.</text>

      <circle cx={sizes.cx} cy={sizes.cy} r={sizes.cover} fill="white" stroke={INK} strokeWidth="1" />
      <path d={opening} fill="#e6e5ef" stroke={INK} strokeWidth="0.8" strokeDasharray="4 2.5" />
      <rect x={sizes.cx - 5} y={sizes.cy - top + 1} width="10" height={top - 1} fill="white" stroke={INK} strokeWidth="0.6" strokeDasharray="4 2.5" />
      <rect x={sizes.cx - 4.6} y={sizes.cy - top - 1} width="9.2" height={top} fill="white" />
      <circle cx={sizes.cx} cy={sizes.cy} r="10" fill="white" stroke={INK} strokeWidth="0.6" strokeDasharray="4 2.5" />
      <rect x={sizes.cx - 4.6} y={sizes.cy - 12} width="9.2" height="10" fill="white" />
      <circle cx={sizes.cx} cy={sizes.cy} r="2.2" fill="white" stroke={INK} strokeWidth="0.8" />
      {!frame.south && <text x={sizes.cx} y={sizes.cy + 6.5} textAnchor="middle" fontFamily="Nunito" fontSize="3.6" fill={INK}>Polaris</text>}

      <text x={sizes.cx} y={sizes.cy + 60} textAnchor="middle" fontFamily="Nunito" fontSize="9" fontWeight="800" fill={SOFT}>Cut out this window</text>
      <text x={sizes.cx} y={sizes.cy + 72} textAnchor="middle" fontFamily="Nunito" fontSize="7.5" fill={SOFT}>Its edge is your horizon.</text>

      <g stroke={SOFT} strokeWidth="0.8">
        <line x1={zenith[0] - 5} x2={zenith[0] + 5} y1={zenith[1]} y2={zenith[1]} />
        <line x1={zenith[0]} x2={zenith[0]} y1={zenith[1] - 5} y2={zenith[1] + 5} />
      </g>
      <text x={zenith[0] + 7} y={zenith[1] + 3} fontFamily="Nunito" fontSize="7" fill={SOFT}>Straight overhead</text>

      {directionMarks(frame).map((mark, i) => {
        const push = i === 0 ? 9 : i === 2 ? 9 : 10
        const point = polar(sizes, wheelRadius(sizes, frame, mark.dec) + push, -90 + mark.hourAngle)
        const turn = i === 1 ? -90 : i === 3 ? 90 : 0

        return <text key={mark.word} x={point[0]} y={point[1]} textAnchor="middle" dominantBaseline="central" fontFamily="Nunito" fontSize={large ? 10.5 : 8.5} fontWeight="900" fill={INK} transform={turn ? `rotate(${turn} ${point[0]} ${point[1]})` : undefined}>{mark.word}</text>
      })}

      {HOURS.map(hours => {
        const angle = hourAngle(frame, hours)
        const whole = Number.isInteger(hours)
        const half = Math.abs(hours % 1) === 0.5
        const a = polar(sizes, sizes.cover, angle)
        const b = polar(sizes, sizes.cover - (whole ? 9 : half ? 6 : 3.5), angle)

        return <line key={hours} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={whole ? 0.9 : 0.45} />
      })}
      {HOURS.filter(Number.isInteger).map(hours => {
        const angle = hourAngle(frame, hours)
        const t = polar(sizes, sizes.cover - 17, angle)

        return <text key={hours} x={t[0]} y={t[1]} textAnchor="middle" dominantBaseline="central" fontFamily="Nunito" fontSize={(hours === 0 ? 8.4 : 8.8) * (large ? 1.2 : 1)} fontWeight="800" fill={INK} transform={`rotate(${upright(angle)} ${t[0]} ${t[1]})`}>{hourName(hours)}</text>
      })}

      <g fontFamily="Nunito" fill={INK} textAnchor="middle">
        <Title x={sizes.cx} y={sizes.cy - top - 92} size={15} anchor="middle">Star wheel for {place.name}</Title>
        <text x={sizes.cx} y={sizes.cy - top - 78} fontSize="7.5">Made for {latitudeWords(place.latitude)}. Good from about {low}° to {high}° {side}.</text>
        <text x={sizes.cx} y={sizes.cy - top - 58} fontSize="8.2" fontWeight="700">1. Turn the disk until tonight’s date meets the time.</text>
        <text x={sizes.cx} y={sizes.cy - top - 46} fontSize="8.2" fontWeight="700">2. Hold it up, with the way you face at the bottom.</text>
        {zone.summerTime && <text x={sizes.cx} y={sizes.cy - top - 28} fontSize="6.8">Clocks set ahead for summer? Use the hour before your clock’s.</text>}
      </g>

      <g transform={`translate(34 ${sizes.cy + sizes.disk + 30})`} fontFamily="Nunito" fill={INK}>
        <text fontSize="9" fontWeight="800">Check the size before you cut</text>
        <line x1="0" x2={ruler.length} y1="14" y2="14" stroke={INK} strokeWidth="1.2" />
        {[0, 0.25, 0.5, 0.75, 1].map(part => <line key={part} x1={ruler.length * part} x2={ruler.length * part} y1="9" y2="19" stroke={INK} strokeWidth="0.8" />)}
        <text y="31" fontSize="7.5">This line should be {ruler.words} long. If it isn’t, print again at “Actual size”.</text>
      </g>

      <SheetFooter paper={paper} what="Star wheel, page 2 of 3" place={place} made={made} />
    </Paper>
  )
}



// STEPS

const BUILD_STEPS = [
  ['Print at actual size', 'Print pages 1 and 2 on card stock at “Actual size” (not “Fit to page”). Plain paper works too: glue it onto a cereal box.'],
  ['Cut out the disk', 'Cut around the outer circle of page 1. Poke a small hole in the center dot with a pencil.'],
  ['Cut out the cover', 'Cut around the circle on page 2, then cut out the shaded window. Leave the thin strip that holds the center dot.'],
  ['Join them', 'Put the cover on top of the disk. Push a paper fastener through both center dots and open its legs at the back.'],
  ['Turn it to tonight', 'Turn the disk until tonight’s date lines up with the time on the cover. The window now shows tonight’s sky.'],
]

const OUTSIDE_TIPS = [
  'Face any direction and hold the wheel above your head, with that direction’s name at the bottom.',
  'Stars near the bottom edge of the window are low in the sky in front of you. The cross is straight overhead.',
  'Read it with a red flashlight so your eyes stay used to the dark. Nothing on the wheel is printed in red.',
  'Turn the disk a little each hour: the stars rise in the east and slide west, just like the real sky.',
]

function StepPicture({ step }) {
  const disk = <circle cx="40" cy="40" r="30" fill="white" stroke={INK} strokeWidth="1.2" />
  const scissors = (
    <g transform="translate(58 10) rotate(30)" stroke={INK} strokeWidth="1.2" fill="none">
      <circle cx="-4" cy="10" r="3.4" />
      <circle cx="4" cy="10" r="3.4" />
      <path d="M-2.5 7L4 -8M2.5 7L-4 -8" />
    </g>
  )

  if (step === 1) return (
    <g>
      <rect x="18" y="8" width="44" height="58" rx="2" fill="white" stroke={INK} strokeWidth="1.2" />
      <path d="M26 20h28M26 28h28M26 36h20" stroke={FAINT} strokeWidth="2" />
      <path d="M18 72h44M18 68v8M62 68v8" stroke={INK} strokeWidth="1.2" />
    </g>
  )
  if (step === 2) return <g>{disk}{scissors}<circle cx="40" cy="40" r="1.6" fill={INK} /></g>
  if (step === 3) return (
    <g>
      <circle cx="40" cy="40" r="26" fill="white" stroke={INK} strokeWidth="1.2" />
      <path d="M24 38c4-14 28-14 32 0c0 14-6 24-16 24s-16-10-16-24z" fill="#e6e5ef" stroke={INK} strokeWidth="1" strokeDasharray="3 2" />
      <rect x="38" y="24" width="4" height="16" fill="white" stroke={INK} strokeWidth="0.6" />
      {scissors}
    </g>
  )
  if (step === 4) return (
    <g>
      {disk}
      <circle cx="40" cy="40" r="24" fill="white" stroke={INK} strokeWidth="1" />
      <circle cx="40" cy="40" r="3.6" fill={INK} />
      <path d="M40 40l-9 16M40 40l9 16" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
    </g>
  )

  return (
    <g>
      {disk}
      <circle cx="40" cy="40" r="24" fill="white" stroke={INK} strokeWidth="1" />
      <path d="M22 18a30 30 0 0 1 36 0" fill="none" stroke={INK} strokeWidth="1.4" />
      <path d="M52 15l6 3-5 4" fill="none" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
    </g>
  )
}

export function WheelSteps({ paper, place, made }) {
  const left = 40
  const usable = paper.width - left * 2

  return (
    <Paper paper={paper} label={`How to build and use the star wheel. ${BUILD_STEPS.map(([title, words], i) => `Step ${i + 1}, ${title}: ${words}`).join(' ')} Using it outside: ${OUTSIDE_TIPS.join(' ')}`}>
      <Title x={left} y={56}>Build your star wheel</Title>
      <text x={left} y="74" fontFamily="Nunito" fontSize="9.5" fill={INK}>You’ll need scissors, one paper fastener (a brad), and about 15 minutes.</text>

      {BUILD_STEPS.map(([title, words], i) => (
        <g key={title} transform={`translate(${left} ${98 + i * 88})`}>
          <svg x="0" y="0" width="80" height="80" viewBox="0 0 80 80" overflow="visible"><StepPicture step={i + 1} /></svg>
          <circle cx="104" cy="16" r="11" fill={INK} />
          <text x="104" y="20" textAnchor="middle" fontFamily="Nunito" fontSize="11" fontWeight="900" fill="white">{i + 1}</text>
          <text x="124" y="20" fontFamily="Nunito" fontSize="12" fontWeight="800" fill={INK}>{title}</text>
          <Words x={124} y={28} width={usable - 124} height={50}>{words}</Words>
        </g>
      ))}

      <g transform={`translate(${left} ${98 + 5 * 88 + 6})`}>
        <rect width={usable} height="150" rx="14" fill="#f1f0f7" />
        <Title x={18} y={28} size={15}>Using it outside</Title>
        {OUTSIDE_TIPS.map((line, i) => <Words key={i} x={18} y={40 + i * 26} width={usable - 36} height={26}>• {line}</Words>)}
      </g>

      <SheetFooter paper={paper} what="Star wheel, page 3 of 3" place={place} made={made} />
    </Paper>
  )
}
