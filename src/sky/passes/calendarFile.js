import { STATIONS } from './orbitStore.js'
import { steps } from './passWords.js'



// EVENT

function stamp(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
}

function escape(text) {
  return text.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

export function passEvent(pass, timeZone, now = new Date()) {
  const station = STATIONS.find(each => each.id === pass.station)
  const start = new Date(pass.start.getTime() - 5 * 60 * 1000)
  const text = steps(pass, timeZone, false).map(step => escape(`${step.time} ${step.text}`)).join('\\n')

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Starling//Passes//EN',
    'BEGIN:VEVENT',
    `UID:starling-${pass.id}@starling`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(pass.end)}`,
    `SUMMARY:Watch ${station.long} fly over`,
    `DESCRIPTION:${text}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT10M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Head outside soon!',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}



// DOWNLOAD

export function downloadPass(pass, timeZone) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([passEvent(pass, timeZone)], { type: 'text/calendar' }))

  link.href = url
  link.download = `starling-${pass.station}-pass.ics`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
