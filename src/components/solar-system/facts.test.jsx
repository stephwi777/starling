import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import PlanetFacts from './PlanetFacts.jsx'
import PlanetList from './PlanetList.jsx'



// HELPERS

const today = Date.UTC(2026, 10, 26)

function facts(props) {
  return renderToStaticMarkup(<MemoryRouter><PlanetFacts name="Earth" time={today} {...props} /></MemoryRouter>)
}

function list(props) {
  return renderToStaticMarkup(<PlanetList time={today} real={false} pick="Earth" onPick={() => {}} {...props} />)
}



// FACTS CARD

test('the facts card never talks over Play', () => {
  expect(facts({ name: 'Jupiter' })).not.toContain('aria-live')
})

test('Jupiter’s card says how far, how long its year is, and links to tonight', () => {
  const html = facts({ name: 'Jupiter', time: Date.UTC(2026, 10, 26) })

  expect(html).toContain('About 5 times as far out as Earth')
  expect(html).toContain('Lasts 12 Earth years')
  expect(html).toContain('href="/tonight/up"')
})

test('Earth’s card says home instead and has no tonight link', () => {
  const html = facts({ name: 'Earth' })

  expect(html).toContain('Home!')
  expect(html).not.toContain('Look for it tonight')
})



// LIST

test('the list marks the picked planet and shows Pluto only with real distances', () => {
  expect(list({ pick: 'Mars', real: false })).toMatch(/aria-pressed="true"[^>]*>(?:(?!<\/button>).)*Mars/)
  expect(list({ real: false })).not.toContain('Pluto')
  expect(list({ real: true })).toContain('Pluto (dwarf planet)')
})

test('every list row has one short line: how far from the Sun, with no "You are here"', () => {
  const html = list({ real: true })

  expect(html).not.toContain('You are here')
  expect(html).toMatch(/Earth<\/strong><small>1[45]\d million\u00a0km from the Sun<\/small>/)
  expect(html).toMatch(/Jupiter<\/strong><small>[\d.]+ million\u00a0km from the Sun<\/small>/)
})
