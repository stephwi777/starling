import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import samples from '../../sky/photo/samples.json'
import { photoContents } from '../../sky/photo/contents.js'
import { altText } from '../../sky/photo/words.js'
import SkyIcon from '../sky-icons/SkyIcon.jsx'
import PhotoResult from './PhotoResult.jsx'



// HELPERS

const orion = samples.find((sample) => sample.id === 'orion')
const jupiter = samples.find((sample) => sample.id === 'jupiter')

function result(sample, props = {}) {
  return renderToStaticMarkup(
    <PhotoResult
      answer={sample.answer}
      photoUrl={`/photo-samples/${sample.file}.jpg`}
      taken={new Date(sample.taken)}
      observer={sample.observer}
      timeZone="America/Denver"
      advanced={false}
      onAgain={() => {}}
      isBright={() => true}
      {...props}
    />
  )
}

function featuredOf(html) {
  const start = html.indexOf('class="ph-feature"')

  return html.slice(start, html.indexOf('</div>', start))
}

function withoutIds(html) {
  return html.replace(/id="[^"]*"/g, 'id=""').replace(/url\(#[^)]*\)/g, 'url()')
}



// ORION

test('the summary line says how wide the photo is and what it is around', () => {
  expect(result(orion)).toContain('Your photo shows a patch of sky about 65° wide, around Orion.')
})

test('the groups come in order, with no Planets group when there are none', () => {
  const html = result(orion)
  const constellations = html.indexOf('<h3>Constellations</h3>')
  const stars = html.indexOf('<h3>Named stars</h3>')
  const treasures = html.indexOf('<h3>Sky treasures</h3>')

  expect(constellations).toBeGreaterThan(-1)
  expect(stars).toBeGreaterThan(constellations)
  expect(treasures).toBeGreaterThan(stars)
  expect(html).not.toContain('<h3>Planets</h3>')
})

test('an empty status line waits under Save picture to say if saving fails', () => {
  expect(result(orion)).toContain('<p class="ph-save-note" role="status"></p>')
})

test('the featured constellation shows its own figure, drawn in teal', () => {
  const featured = featuredOf(result(orion))

  expect(featured).toContain('<strong>Orion</strong>')
  expect(featured).toContain('class="sky-icon"')
  expect(featured).toContain('stroke="var(--teal)"')
})

test('the Lines switch starts on, and says so as a switch', () => {
  expect(result(orion)).toMatch(/<button[^>]*class="ph-switch"[^>]*role="switch"[^>]*aria-checked="true"/)
})

test('the photo’s alt text is written from what is in it', () => {
  const contents = photoContents({ ...orion.answer, taken: new Date(orion.taken), observer: orion.observer, isBright: () => true })

  expect(result(orion)).toContain(`alt="${altText(contents)}"`)
})

test('the credit line names astrometry.net', () => {
  expect(result(orion)).toContain('Star positions found by astrometry.net.')
})

test('the numbers show only in Advanced mode', () => {
  expect(result(orion)).not.toContain('Pixel scale')
  expect(result(orion, { advanced: true })).toContain('Pixel scale')
})

test('a photo with no time asks when it was taken', () => {
  expect(result(orion)).not.toContain('When did you take it?')
  expect(result(orion, { taken: null })).toContain('When did you take it?')
  expect(result(orion, { taken: null })).toContain('type="datetime-local"')
})

test('chips are buttons that say whether they are lit up', () => {
  expect(result(orion)).toMatch(/<button type="button" class="ph-chip con" aria-pressed="false">Orion<\/button>/)
})



// JUPITER

test('planets come first, and the featured card starts on Jupiter', () => {
  const html = result(jupiter)

  expect(html.indexOf('<h3>Planets</h3>')).toBeGreaterThan(-1)
  expect(html.indexOf('<h3>Planets</h3>')).toBeLessThan(html.indexOf('<h3>Constellations</h3>'))
  expect(featuredOf(html)).toContain('<strong>Jupiter</strong>')
})

test('the featured planet uses the same icon as the rest of Starling', () => {
  const icon = renderToStaticMarkup(<SkyIcon object={{ kind: 'planet', name: 'Jupiter' }} />)

  expect(withoutIds(featuredOf(result(jupiter)))).toContain(withoutIds(icon))
})

test('before the photo’s pixels are read, stars and planets are left out', () => {
  const html = result(jupiter, { isBright: undefined })

  expect(html).toContain('<h3>Constellations</h3>')
  expect(html).not.toContain('<h3>Planets</h3>')
  expect(html).not.toContain('<h3>Named stars</h3>')
  expect(html).not.toContain('ph-label named')
  expect(html).not.toContain('ph-label planet')
})
