import { useMemo, useState } from 'react'
import { feature } from 'topojson-client'
import world from 'world-atlas/land-110m.json'
import { usePlace } from '../place/usePlace.js'
import { useSettings } from '../settings/useSettings.js'
import { estimateGrid, ringAt, valueAt } from '../sky/auroraGrid.js'
import { viewLines } from '../sky/auroraLines.js'
import { bestBets, cloudAt } from '../sky/auroraPlaces.js'
import { darkSpan, firstBlock, hourWord, makeBlocks, moonTonight, stormSentence, sunAltitude } from '../sky/auroraTimes.js'
import { judge, lookWay } from '../sky/auroraWords.js'
import { useAuroraData } from '../sky/useAuroraData.js'
import { TOOLS } from '../components/tools/toolList.js'
import Card from '../components/ui/Card.jsx'
import ToolTitle from '../components/tools/ToolTitle.jsx'
import AnswerCard from '../components/aurora/AnswerCard.jsx'
import AuroraGlobe, { WaitingGlobe } from '../components/aurora/AuroraGlobe.jsx'
import { globeHeading } from '../components/aurora/globeView.js'
import TimeStrip from '../components/aurora/TimeStrip.jsx'
import { BestBets, DrivingCard, HowToLook, PlaceTonight } from '../components/aurora/SideCards.jsx'
import '../components/aurora/Aurora.css'



// SETTINGS

const LAND = feature(world, world.objects.land)
const HOUR = 60 * 60 * 1000



// PAGE

function AuroraView({ data }) {
  const { place, isSample } = usePlace()
  const { mode } = useSettings()
  const advanced = mode === 'advanced'
  const hemisphere = place.latitude >= 0 ? 1 : -1
  const blocks = useMemo(() => makeBlocks(data.kpRows, data.now, data.kpNow, place), [data, place])
  const [picked, setPicked] = useState(null)
  const opening = firstBlock(blocks, data.now, place)
  const chosen = blocks.find(block => block.id === picked) ?? blocks.find(block => block.id === opening) ?? blocks[0]

  const grid = useMemo(() => (chosen.isNow ? data.grid : estimateGrid(data.grid, chosen.kp - data.kpNow, (chosen.mid - data.forecastTime) / HOUR)), [chosen, data])
  const lines = useMemo(() => viewLines(grid, hemisphere), [grid, hemisphere])
  const span = useMemo(() => darkSpan(place, data.now), [place, data])
  const moon = useMemo(() => moonTonight(place, span, data.now), [place, span, data])

  const cloud = cloudAt(data.weather?.[0] ?? null, chosen.mid)
  const alt = sunAltitude(chosen.mid, place.latitude, place.longitude)
  const darkComing = span.begin !== null || span.allDark
  const eyes = judge(place.latitude, lines.eyesAt(place.longitude), alt, cloud, darkComing)
  const camera = judge(place.latitude, lines.cameraAt(place.longitude), alt, cloud, darkComing)
  const way = lookWay(place.latitude, ringAt(grid, place.longitude, hemisphere), hemisphere)
  const overhead = valueAt(grid, place.longitude, place.latitude)
  const bets = bestBets(grid, chosen.mid, hemisphere, data.weather)
  const sunReady = TOOLS.find(tool => tool.id === 'sun')?.ready ?? false

  return (
    <main className="aurora-page">
      <title>Aurora | Starling</title>

      <div className="inner">
        <ToolTitle>Aurora</ToolTitle>
        <p className="aurora-line">Could you catch an aurora tonight?</p>



        {/* ANSWER AND GLOBE */}

        <div className="aurora-main">
          <AnswerCard block={chosen} place={place} isSample={isSample} eyes={eyes} camera={camera} hemisphere={hemisphere} cloud={cloud} way={way} overhead={overhead} />

          <Card labelledBy="aurora-globe" className="aurora-globe-card">
            <h2 id="aurora-globe">{globeHeading(chosen)}</h2>
            <AuroraGlobe grid={grid} place={place} land={LAND} estimate={!chosen.isNow} mid={chosen.mid} advanced={advanced} updated={hourWord(data.forecastTime, place.timeZone)}>
              <TimeStrip blocks={blocks} chosen={chosen.id} choose={setPicked} advanced={advanced} timeZone={place.timeZone} />
            </AuroraGlobe>
          </Card>

          <PlaceTonight place={place} span={span} moon={moon} cloud={cloud} block={chosen} />
        </div>



        {/* MORE */}

        <div className="aurora-more">
          <BestBets bets={bets} block={chosen} />
          <DrivingCard sentence={stormSentence(data.kpRows, data.now, place.timeZone)} advanced={advanced} data={data} country={place.country} sunReady={sunReady} />
          <HowToLook hemisphere={hemisphere} />
        </div>

        <p className="aurora-credit">Aurora forecast: NOAA SWPC. Coastlines: Natural Earth. Clouds: Open-Meteo. Future rings, the eyes and camera lines and the answers are Starling’s own estimates, not NOAA’s.</p>
      </div>
    </main>
  )
}



// LOADING

function AuroraTool() {
  const { place } = usePlace()
  const { data, error } = useAuroraData(place)

  if (data) return <AuroraView data={data} />

  return (
    <main className="aurora-page">
      <title>Aurora | Starling</title>
      <div className="inner">
        <ToolTitle>Aurora</ToolTitle>
        <p className="aurora-line">Could you catch an aurora tonight?</p>

        {error ? (
          <p className="aurora-line" role="status">Couldn’t get NOAA’s aurora forecast right now. Try again in a few minutes.</p>
        ) : (
          <WaitingGlobe place={place} land={LAND}>Getting NOAA’s aurora forecast…</WaitingGlobe>
        )}
      </div>
    </main>
  )
}

export default AuroraTool
