import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { usePlace } from '../place/usePlace.js'
import { useSettings } from '../settings/useSettings.js'
import { fromKey, keyOf, stepDate, todayOf } from '../sky/almanac/days.js'
import { readAddress, writeAddress } from '../sky/almanac/share.js'
import ToolTitle from '../components/tools/ToolTitle.jsx'
import AlmanacControls from '../components/almanac/AlmanacControls.jsx'
import DayView from '../components/almanac/DayView.jsx'
import MonthView from '../components/almanac/MonthView.jsx'
import PlacePicker from '../components/almanac/PlacePicker.jsx'
import YearView from '../components/almanac/YearView.jsx'
import '../components/almanac/Almanac.css'



// DATES

function daysBetween(a, b) {
  return Math.round((Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86400000)
}

function useNow() {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000)

    return () => clearInterval(timer)
  }, [])

  return now
}



// PAGE

function Almanac() {
  const { place: home } = usePlace()
  const { mode, setMode } = useSettings()
  const [params, setParams] = useSearchParams()
  const [picking, setPicking] = useState(false)
  const now = useNow()
  const search = params.toString()
  const homeKey = keyOf(todayOf(home.timeZone, new Date(now)))
  const picked = useMemo(() => readAddress(search, homeKey).place, [search, homeKey])
  const place = picked ?? home
  const todayKey = keyOf(todayOf(place.timeZone, new Date(now)))
  const today = fromKey(todayKey)
  const address = { ...readAddress(search, todayKey), place: picked }
  const { date: d, view, topic, planet } = address
  const details = mode === 'advanced'
  const ahead = daysBetween(today, d)

  function go(change) {
    setParams(writeAddress({ ...address, ...change }), { replace: true })
  }

  function openDay(day) {
    go({ date: day, view: 'day' })
    window.scrollTo({ top: 0 })
  }

  return (
    <main className="almanac">
      <title>Almanac | Starling</title>

      <div className="inner">
        <ToolTitle>Almanac</ToolTitle>
        <p className="lede">Every rise, set and twilight time, for any date and any place.</p>

        <AlmanacControls
          place={place}
          isHome={!address.place}
          d={d}
          view={view}
          details={details}
          onDate={date => go({ date })}
          onStep={n => go({ date: stepDate(d, view, n) })}
          onToday={() => go({ date: today })}
          onView={next => go({ view: next })}
          onDetails={on => setMode(on ? 'advanced' : 'hobbyist')}
          onChangePlace={() => setPicking(true)}
          onHome={() => go({ place: null })}
        />

        {view === 'day' && <DayView place={place} d={d} details={details} now={now} isHome={!address.place} soon={ahead >= 0 && ahead < 7} />}
        {view === 'month' && <MonthView place={place} d={d} details={details} topic={topic} planet={planet} today={todayKey} onTopic={next => go({ topic: next })} onPlanet={next => go({ planet: next })} onOpenDay={openDay} />}
        {view === 'year' && <YearView place={place} d={d} details={details} onPick={date => go({ date })} onOpenDay={openDay} />}
      </div>

      <PlacePicker open={picking} onPick={picked => go({ place: picked })} onClose={() => setPicking(false)} />
    </main>
  )
}

export default Almanac
