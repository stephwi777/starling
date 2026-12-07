import { expect, test } from 'vitest'
import { fistsUp, minutes, nightLabel, notes, nowWords, passTime, quietLine, rowLabel, stepWords, steps, tip, tonightPass, until } from './passWords.js'



// HELPERS

const TZ = 'America/Chicago'
const MINUTE = 60 * 1000

function at(day, h, m, s = 0) {
  return new Date(Date.UTC(2026, 11, day, h + 6, m, s))
}

const NOW = at(3, 16, 5)

function pass(extra = {}) {
  const track = Array.from({ length: 29 }, (_, i) => ({ az: 292 - i * 6, alt: i <= 14 ? 10 + i * 2.7 : 48 - (i - 14) * 1.9 }))

  return {
    id: 'iss-1', station: 'iss', start: at(3, 18, 12, 10), peak: at(3, 18, 15, 20), end: at(3, 18, 18, 0),
    a: { az: 292, alt: 10 }, p: { az: 215, alt: 48, range: 560 }, e: { az: 125, alt: 22 },
    ends: 'fades', mag: -3.4, track, tail: [], cloudy: false,
    ...extra,
  }
}



// TIMES

test('pass times keep their minutes, with seconds in Advanced', () => {
  expect(passTime(at(3, 18, 12, 50), TZ)).toBe('6:12pm')
  expect(passTime(at(3, 18, 0), TZ)).toBe('6:00pm')
  expect(passTime(at(3, 18, 12, 10), TZ, true)).toBe('6:12:10pm')
})

test('stepping to another pass says which station and when, once, without the counter', () => {
  expect(stepWords(pass(), NOW, TZ)).toBe('ISS, Tonight at 6:12pm')
  expect(stepWords(pass({ station: 'tiangong', start: at(4, 17, 24) }), NOW, TZ)).toBe('Tiangong, Tomorrow night at 5:24pm')
})

test('nights are named from now', () => {
  expect(nightLabel(pass(), NOW, TZ)).toBe('Tonight')
  expect(nightLabel(pass({ start: at(4, 1, 30) }), NOW, TZ)).toBe('Tonight')
  expect(nightLabel(pass({ start: at(4, 5, 47) }), NOW, TZ)).toBe('Tomorrow morning')
  expect(nightLabel(pass({ start: at(4, 17, 24) }), NOW, TZ)).toBe('Tomorrow night')
  expect(nightLabel(pass({ start: at(6, 17, 40) }), NOW, TZ)).toBe('Sunday night')
  expect(nightLabel(pass({ start: at(7, 1, 30) }), NOW, TZ)).toBe('Sunday night')
  expect(nightLabel(pass({ start: at(9, 6, 36) }), NOW, TZ)).toBe('Wednesday morning')
})

test('how long until a pass', () => {
  expect(until(pass({ start: new Date(NOW.getTime() + 6 * MINUTE) }), NOW)).toBe('in 6 minutes')
  expect(until(pass({ start: new Date(NOW.getTime() + 70 * MINUTE) }), NOW)).toBe('in about an hour')
  expect(until(pass(), NOW)).toBe('in about 2 hours')
  expect(until(pass({ start: at(4, 17, 24) }), NOW)).toBe('in about a day')
  expect(until(pass({ start: at(6, 17, 40) }), NOW)).toBe('in 3 days')
  expect(until(pass({ start: new Date(NOW.getTime() + 20 * 1000) }), NOW)).toBe('in under a minute')
  expect(until(pass({ start: new Date(NOW.getTime() - 60 * 1000) }), NOW)).toBe('in under a minute')
})

test('fists and minutes', () => {
  expect(fistsUp(48)).toBe('5 fists')
  expect(fistsUp(9)).toBe('1 fist')
  expect(minutes(pass())).toBe('6 minutes')
  expect(minutes(pass({ end: new Date(at(3, 18, 12, 10).getTime() + 70 * 1000) }))).toBe('1 minute')
  expect(minutes(pass({ end: new Date(at(3, 18, 12, 10).getTime() + 21 * 1000) }))).toBe('Under a minute')
})



// STEPS

test('three steps in compass words and fists', () => {
  expect(steps(pass(), TZ, false)).toEqual([
    { kind: 'appear', time: '6:12pm', text: 'Appears low in the west-northwest' },
    { kind: 'peak', time: '6:15pm', text: 'Highest: about 5 fists up, in the southwest' },
    { kind: 'fades', time: '6:18pm', text: 'Fades out in the southeast, 2 fists up' },
  ])
  expect(steps(pass({ ends: 'sets', e: { az: 112, alt: 10 } }), TZ, false)[2].text).toBe('Sets in the east-southeast')
})

test('a pass coming out of Earth’s shadow appears partway up', () => {
  expect(steps(pass({ a: { az: 200, alt: 31 } }), TZ, false)[0].text).toBe('Appears about 3 fists up in the south-southwest')
  expect(steps(pass(), TZ, true, 'US')[1].text).toMatch(/, 348\u00a0mi away$/)
  expect(steps(pass(), TZ, true, 'FR')[1].text).toMatch(/, 560\u00a0km away$/)
})

test('Advanced steps have degrees, km and seconds', () => {
  const [appear, peak, end] = steps(pass(), TZ, true)

  expect(appear).toEqual({ kind: 'appear', time: '6:12:10pm', text: 'Appears 10° up at 292° (WNW)' })
  expect(peak.text).toBe('Highest: 48° up at 215° (SW), 560\u00a0km away')
  expect(end.text).toBe('Enters Earth’s shadow at 22°, 125° (SE)')
})



// NOTES AND TIPS

test('row notes', () => {
  expect(notes(pass())).toEqual([])
  expect(notes(pass({ station: 'hubble', p: { az: 180, alt: 18, range: 1200 }, cloudy: true }))).toEqual(['Harder to spot', 'Low', 'Clouds likely'])
})

test('one short tip for every pass', () => {
  const tips = [
    tip(pass()),
    tip(pass({ ends: 'sets' })),
    tip(pass({ p: { az: 300, alt: 16, range: 1100 } })),
    tip(pass({ station: 'hubble' })),
    tip(pass({ station: 'hubble', p: { az: 180, alt: 18, range: 1200 } })),
  ]

  expect(tips).toEqual([
    'It fades out partway across, as it enters Earth’s shadow.',
    'Step out a minute early and face the west-northwest.',
    'Low pass: find an open view to the west-northwest.',
    'Bonus catch: Hubble is smaller and fainter, so look closely.',
    'Bonus catch: Hubble is faint and low, so find an open view.',
  ])
  expect(tips.every(text => text.length <= 60)).toBe(true)
})

test('a row is one full sentence for screen readers', () => {
  expect(rowLabel(pass(), NOW, TZ)).toBe('Tonight, 6:12pm, ISS, brighter than any star, 5 fists up, 6 minutes')
  expect(rowLabel(pass({ cloudy: true }), NOW, TZ)).toBe('Tonight, 6:12pm, ISS, brighter than any star, 5 fists up, 6 minutes, clouds likely')
})

test('during a pass, says where to look right now', () => {
  expect(nowWords(pass(), at(3, 18, 15, 20))).toBe('Look about 5 fists up in the south-southwest')
  expect(nowWords(pass(), at(3, 18, 12, 20))).toBe('Look low in the west-northwest')
})



// UP TONIGHT

test('only a bright, high pass tonight goes on Tonight', () => {
  expect(tonightPass([pass()], NOW, TZ)).toEqual({ id: 'iss', station: 'ISS', time: '6:12pm', word: 'Very bright' })
  expect(tonightPass([pass({ mag: 0.5 })], NOW, TZ)).toBe(null)
  expect(tonightPass([pass({ p: { az: 215, alt: 18, range: 900 } })], NOW, TZ)).toBe(null)
  expect(tonightPass([pass({ start: at(4, 17, 24) })], NOW, TZ)).toBe(null)
  expect(tonightPass([pass({ mag: 0.5 }), pass({ id: 'iss-2', start: at(3, 19, 48) })], NOW, TZ).time).toBe('7:48pm')
})


test('the quiet line knows Tiangong’s and the ISS’s limits', () => {
  expect(quietLine(53.6, 'Hamburg')).toBe('Tiangong and Hubble never rise high enough to see from Hamburg.')
  expect(quietLine(69.6, 'Tromsø')).toBe('The ISS, Tiangong and Hubble never rise high enough to see from Tromsø.')
})
