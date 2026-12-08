import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import AnswerCard from './AnswerCard.jsx'
import { BestBets, DrivingCard, HowToLook } from './SideCards.jsx'



// HELPERS

const KC = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago' }

function answer(block, overhead, isSample = false) {
  return renderToStaticMarkup(
    <AnswerCard block={{ night: 'Tonight', time: '9pm', ...block }} place={KC} isSample={isSample} eyes={{ level: 0, reason: 'far', km: 1300 }} camera={{ level: 1, reason: null }} hemisphere={1} cloud={10} overhead={overhead} />
  )
}



// ANSWER

test('the answer names the time and place and says both rows in words', () => {
  const html = answer({ isNow: false }, 0)

  expect(html).toContain('Tonight at 9pm from Kansas City')
  expect(html).toContain('With your eyes')
  expect(html).toContain('Unlikely')
  expect(html).toContain('The aurora would need to reach about 1,300\u00a0km farther south.')
  expect(html).toContain('With a phone camera')
  expect(html).toContain('Possible')
})

test('NOAA’s own percentage shows only for now, under the ring', () => {
  expect(answer({ isNow: true }, 32)).toContain('NOAA: about 32% chance of aurora overhead right now.')
  expect(answer({ isNow: true }, 32)).toContain('Right now from Kansas City')
  expect(answer({ isNow: false }, 32)).not.toContain('NOAA:')
  expect(answer({ isNow: true }, 2)).not.toContain('NOAA:')
})

test('a sample place says so', () => {
  expect(answer({ isNow: true }, 0, true)).toContain('(sample)')
})



// SIDE CARDS

test('best bets explain an empty list in words', () => {
  expect(renderToStaticMarkup(<BestBets bets={[]} block={{ isNow: true }} />)).toContain('It’s daytime at all the aurora towns right now.')
  expect(renderToStaticMarkup(<BestBets bets={[{ name: 'Tromsø', country: 'Norway', strength: 1, sky: 10 }]} block={{ isNow: false, time: '9pm' }} />)).toContain('The aurora is quiet near all of them then.')
})

test('the Sun link shows only once The Sun today is ready', () => {
  const draw = sunReady => renderToStaticMarkup(<MemoryRouter><DrivingCard sentence="No storms expected in the next 3 days. The Sun’s been fairly calm." advanced={false} data={{ kpNow: 2, minuteKp: 0, speed: 320, bz: -3 }} sunReady={sunReady} /></MemoryRouter>)

  expect(draw(true)).toContain('See what’s happening on the Sun')
  expect(draw(false)).not.toContain('See what’s happening on the Sun')
  expect(draw(true)).not.toContain('Solar wind')
})

test('how to look faces the right pole', () => {
  expect(renderToStaticMarkup(<HowToLook hemisphere={-1} />)).toContain('face south')
})

test('a future time is marked as an estimate', () => {
  expect(answer({ isNow: false }, 0)).toContain('Estimate')
  expect(answer({ isNow: true }, 0)).not.toContain('Estimate')
})
