import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import DomeControls, { nextTurn } from './DomeControls.jsx'



// HELPERS

const none = () => {}
const binoculars = { id: 'b1050', name: 'Binoculars 10×50', kind: 'binoculars', power: 10, field: 6.5 }

function draw(overrides = {}) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <DomeControls layout="full" view={{ az: 180, alt: 40, fov: 90 }} time="9:40pm" timeLine={null} narrow gear={null} onFind={none} onLayers={none} onList={none} onTurn={none} onTime={none} onGear={none} {...overrides} />
    </MemoryRouter>,
  )
}



// TITLE

test('the title pill links back to Sky tools before the Star dome heading', () => {
  const html = draw()
  const link = html.match(/<a [^>]*>/)[0]

  expect(link).toContain('href="/tools"')
  expect(link).toContain('aria-label="Back to Sky tools"')
  expect(html).toContain('<h1>Star dome</h1>')
})



// BUTTONS

test('a phone gets a named search button, Layers and the What’s up list', () => {
  const html = draw()

  expect(html).toContain('aria-label="Find something"')
  expect(html).toContain('aria-label="Layers"')
  expect(html).toContain('aria-label="What’s up list"')
  expect(html).not.toContain('Find a planet, star or shape')
})

test('a computer gets the search pill and a Facing pill', () => {
  const html = draw({ narrow: false })

  expect(html).toContain('Find a planet, star or shape')
  expect(html).not.toContain('aria-label="Find something"')
  expect(html).toContain('Facing S')
})

test('the compass names the direction in words', () => {
  expect(draw()).toContain('Facing south. Turn to the next direction')
})

test('the compass letters sit in their own span, hidden below 360px so only the dial shows', () => {
  const css = readFileSync(new URL('../../pages/StarDome.css', import.meta.url), 'utf8')
  const small = css.slice(css.indexOf('@media (max-width: 359px)'))

  expect(draw()).toContain('<span class="dome-compass-word">S</span>')
  expect(draw({ narrow: false })).toContain('<span class="dome-compass-word">Facing S</span>')
  expect(css).toContain('@media (max-width: 359px)')
  expect(small).toMatch(/\.dome-compass-word \{\s*display: none;/)
})

test('tapping the compass turns to the next of N, E, S and W that changes the facing word', () => {
  expect(nextTurn(0)).toBe(90)
  expect(nextTurn(140)).toBe(180)
  expect(nextTurn(170)).toBe(270)
  expect(nextTurn(180)).toBe(270)
  expect(nextTurn(300)).toBe(0)
})



// TIME

test('the time pill shows the time with no Now line', () => {
  const html = draw()

  expect(html).toContain('9:40pm')
  expect(html).not.toContain('Now')
})

test('the time pill says Tonight when the dome isn’t showing right now', () => {
  expect(draw({ timeLine: 'Tonight' })).toContain('Tonight')
})



// GEAR

test('the gear pill shows the chosen setup and its field', () => {
  expect(draw({ gear: binoculars })).toContain('Binoculars 10×50 · 6.5°')
})

test('no gear pill shows without gear', () => {
  expect(draw()).not.toContain(' · ')
})



// FOLLOWING

const followed = { layout: 'following', canFollow: true, following: true, badge: { shaky: false }, onFollow: none, onBadge: none }

test('following shows only Find, In view now, the badge and the Following pill', () => {
  const html = draw(followed)

  expect(html).toContain('aria-label="Follow my phone" aria-pressed="true"')
  expect(html).toContain('>Following<')
  expect(html).toContain('aria-label="In view now list"')
  expect(html).toContain('>Find<')
  expect(html).toContain('aria-label="Compass is steady. Tap for help"')
  expect(html).toContain('Compass</button>')
  expect(html).not.toContain('Layers')
  expect(html).not.toContain('change the time')
  expect(html).not.toContain('dome-compass')
})

test('a shaky compass says so in words', () => {
  const html = draw({ ...followed, badge: { shaky: true } })

  expect(html).toContain('Compass shaky')
  expect(html).toContain('aria-label="Compass shaky. Tap for help"')
})

test('the full dome on a phone offers Follow first; computers see it too when it can follow, never otherwise', () => {
  const phone = draw({ canFollow: true, following: false, onFollow: none })

  expect(phone).toContain('aria-pressed="false"')
  expect(phone).toContain('>Follow<')
  expect(phone.indexOf('Follow my phone')).toBeLessThan(phone.indexOf('Find something'))
  expect(draw({ canFollow: true, following: false, onFollow: none, narrow: false })).toContain('Follow my phone')
  expect(draw({ canFollow: false })).not.toContain('Follow my phone')
})

test('the following pill and badge are styled with theme colors', () => {
  const css = readFileSync(new URL('../../pages/StarDome.css', import.meta.url), 'utf8')

  expect(css).toMatch(/\.dome-follow\[aria-pressed="true"\]:hover \{[^}]*var\(--teal\)[^}]*var\(--ink\)/)
  expect(css).toContain('.dome-badge')
})

test('with the Follow pill showing, the title can shrink to its back circle on narrow phones', () => {
  const css = readFileSync(new URL('../../pages/StarDome.css', import.meta.url), 'utf8')

  expect(draw({ canFollow: true, following: false, onFollow: none })).toContain('dome-title dome-title-short')
  expect(draw({ ...followed })).toContain('dome-title dome-title-short')
  expect(draw()).not.toContain('dome-title-short')
  expect(draw({ canFollow: true, layout: 'start' })).not.toContain('dome-title-short')
  expect(draw({ canFollow: true })).toContain('<h1>Star dome</h1>')
  expect(css).toMatch(/@media \(max-width: 419px\) \{[^@]*\.dome-title-short h1 \{[^}]*clip-path: inset\(50%\)/)
})
