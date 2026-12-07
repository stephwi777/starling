import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { usePlace } from '../place/usePlace.js'
import { useSettings } from '../settings/useSettings.js'
import { useNow } from '../sky/useNow.js'
import { localNoon, localParts } from '../sky/night.js'
import { findTarget, suggestTarget } from '../sky/print/finder.js'
import { PAPERS, guessPaper } from '../sky/print/paper.js'
import { readChoices, writeChoices } from '../sky/print/share.js'
import { findHop, hopSteps } from '../sky/print/starHop.js'
import PressButton from '../components/ui/PressButton.jsx'
import ToolTitle from '../components/tools/ToolTitle.jsx'
import ChartPicture from '../components/printables/ChartPicture.jsx'
import PageViewer from '../components/printables/PageViewer.jsx'
import PrintSettings from '../components/printables/PrintSettings.jsx'
import { StarDisk, WheelCover, WheelSteps } from '../components/printables/StarWheel.jsx'
import { FinderChart } from '../components/printables/FinderChart.jsx'
import { SkySheet, SkyListSheet } from '../components/printables/SkySheet.jsx'
import { PRINT_STARS } from '../components/printables/sheetData.js'
import './Printables.css'



// CHARTS

const CHARTS = [
  { id: 'wheel', name: 'Star wheel', line: 'Turn it to any night of the year.', note: '3 pages · card stock works best' },
  { id: 'finder', name: 'Finder chart', line: 'Find one object, step by step.', note: '1 page' },
  { id: 'sky', name: 'Tonight’s sky', line: 'The whole sky for one night.', note: '2 pages · print on both sides if you like' },
]

const HOUR = 60 * 60 * 1000



// HELPERS

function dateText(date, timeZone) {
  const { year, month, day } = localParts(date, timeZone)

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function skyTime(dateString, hour, timeZone) {
  const [year, month, day] = dateString.split('-').map(Number)
  const noon = localNoon(year, month, day, timeZone)

  return new Date(noon.getTime() + (hour < 12 ? hour + 12 : hour - 12) * HOUR)
}

function madeWords(date, timeZone) {
  return `Made ${new Intl.DateTimeFormat('en-US', { timeZone, month: 'long', day: 'numeric', year: 'numeric' }).format(date)}`
}



// PAGE

function Printables() {
  const { place, isSample, openPicker } = usePlace()
  const { mode } = useSettings()
  const [params, setParams] = useSearchParams()
  const now = useNow()
  const advanced = mode === 'advanced'
  const [paperId, setPaperId] = useState(() => guessPaper(navigator.language))
  const tonight = dateText(now, place.timeZone)
  const suggested = useMemo(() => suggestTarget(place, skyTime(tonight, 12, place.timeZone)).label, [place, tonight])
  const search = params.toString()
  const choices = useMemo(() => readChoices(search), [search])
  const skyDate = choices.skyDate ?? tonight
  const options = { ...choices, paper: paperId, object: choices.object ?? suggested, skyDate }
  const paper = PAPERS[paperId]
  const chart = options.chart
  const made = madeWords(now, place.timeZone)
  const sheetOptions = { ...options, advanced, year: localParts(now, place.timeZone).year }

  function set({ paper: nextPaper, ...change }) {
    if (nextPaper) setPaperId(nextPaper)
    if (Object.keys(change).length) setParams(writeChoices({ ...choices, ...change }, tonight), { replace: true })
  }
  const found = findTarget(options.object)
  const [lastTarget, setLastTarget] = useState(found)
  const [viewing, setViewing] = useState(null)
  const target = found ?? lastTarget
  const time = useMemo(() => skyTime(skyDate, choices.skyHour, place.timeZone), [skyDate, choices.skyHour, place.timeZone])

  if (found && found !== lastTarget) setLastTarget(found)

  const steps = useMemo(() => {
    if (!target || target.type === 'constellation' || target.mag <= 1.5) return []

    const hop = findHop(target, [...PRINT_STARS, target])

    return hop ? hopSteps(hop, target, { mirror: advanced && choices.mirror, advanced }) : []
  }, [target, advanced, choices.mirror])

  const shared = { paper, place, options: sheetOptions, made }
  const sheets = {
    wheel: [
      ['The disk', <StarDisk key="disk" {...shared} />],
      ['The cover', <WheelCover key="cover" {...shared} />],
      ['Building it', <WheelSteps key="steps" {...shared} />],
    ],
    finder: target ? [[target.name, <FinderChart key="finder" {...shared} target={target} now={now} />]] : [],
    sky: [
      ['The map', <SkySheet key="map" {...shared} time={time} />],
      ['What to look for', <SkyListSheet key="list" {...shared} time={time} />],
    ],
  }[chart]

  return (
    <main className="printables">
      <title>Printable charts | Starling</title>
      <style>{`@page { size: ${paper.page}; margin: 0; }`}</style>

      <div className="printables-inner">
        <header className="printables-head">
          <ToolTitle>Printable charts</ToolTitle>
          <p>Star wheels and finder charts to print and take outside.</p>
        </header>



        {/* CHART CHOICE */}

        <fieldset className="chart-choices">
          <legend className="visually-hidden">Choose a chart</legend>
          {CHARTS.map(item => (
            <label key={item.id} className="chart-choice" data-chosen={chart === item.id}>
              <input type="radio" name="chart" value={item.id} checked={chart === item.id} onChange={() => set({ chart: item.id })} />
              <span className="chart-well"><ChartPicture id={item.id} /></span>
              <span className="chart-words">
                <b>{item.name}</b>
                <span>{item.line}</span>
              </span>
              <span className="chart-check" aria-hidden="true">✓</span>
            </label>
          ))}
        </fieldset>



        {/* WORKSPACE */}

        <div className="print-workspace">
          <PrintSettings chart={chart} options={sheetOptions} set={set} place={place} isSample={isSample} openPicker={openPicker} advanced={advanced} targetMissing={chart === 'finder' && !found} />

          <section className="card print-preview" aria-labelledby="print-preview-title">
            <h2 id="print-preview-title">What you’ll print</h2>

            <div className="print-pages" data-paper={paper.id}>
              {sheets.map(([title, sheet], i) => (
                <figure key={title} className="print-page">
                  <button type="button" className="print-zoom" aria-label={`Show ${title.toLowerCase()} larger`} onClick={() => setViewing({ title, sheet })}>{sheet}</button>
                  <figcaption>{sheets.length > 1 ? `${i + 1}. ` : ''}{title}</figcaption>
                </figure>
              ))}
            </div>

            <p className="print-note">{CHARTS.find(item => item.id === chart).note} · print at “Actual size” · tap or click a page to see it larger</p>

            <div className="print-actions">
              <PressButton onClick={() => window.print()}>Print</PressButton>
              <details className="print-pdf">
                <summary>How to save as a PDF</summary>
                <p>Press Print, then pick <b>Save as PDF</b> as the printer. On a Mac it’s the PDF button at the bottom. On Windows, choose “Microsoft Print to PDF”. On a phone, tap Print, then Share.</p>
              </details>
            </div>

            {chart === 'finder' && steps.length > 0 && (
              <div className="print-steps">
                <h3>How to get there</h3>
                <ol>
                  {steps.map(step => <li key={step}>{step}</li>)}
                </ol>
              </div>
            )}
          </section>
        </div>
      </div>

      <PageViewer page={viewing} onClose={() => setViewing(null)} />
    </main>
  )
}

export default Printables
