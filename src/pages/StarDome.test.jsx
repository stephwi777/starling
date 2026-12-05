import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { PlaceContext } from '../place/usePlace.js'
import { SAMPLE_PLACE } from '../place/placeStorage.js'
import { SettingsContext } from '../settings/useSettings.js'
import ObjectCard from '../components/dome/ObjectCard.jsx'
import CompassSheet from '../components/dome/CompassSheet.jsx'
import StarDome, { FOLLOW_IN_DOME } from './StarDome.jsx'



// HELPERS

const none = () => {}
const ST_LOUIS = { ...SAMPLE_PLACE, name: 'St. Louis', region: 'Missouri', latitude: 38.63, longitude: -90.2, source: 'search' }

const sampleFacts = {
  title: 'Jupiter',
  kind: 'Planet',
  hint: 'The biggest planet.',
  icon: { kind: 'planet', name: 'Jupiter' },
  rows: [],
}

afterEach(() => vi.unstubAllGlobals())

function stubWindow({ coarse }) {
  const matchMedia = query => ({ matches: coarse && query === '(pointer: coarse)', addEventListener() {}, removeEventListener() {} })

  vi.stubGlobal('window', { matchMedia, innerWidth: 390, innerHeight: 844, DeviceOrientationEvent: function DeviceOrientationEvent() {} })
  vi.stubGlobal('matchMedia', matchMedia)
  vi.stubGlobal('innerWidth', 390)
  vi.stubGlobal('innerHeight', 844)
  vi.stubGlobal('document', { documentElement: { classList: { contains: () => false } } })
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '' }))
}

function drawPage(page) {
  const place = { place: ST_LOUIS, isSample: false, setPlace: none, openPicker: none }
  const settings = { mode: 'hobbyist', setMode: none, light: 'normal', setLight: none }

  return renderToStaticMarkup(
    <MemoryRouter initialEntries={['/tools/phone']}>
      <PlaceContext value={place}>
        <SettingsContext value={settings}>
          {page}
        </SettingsContext>
      </PlaceContext>
    </MemoryRouter>,
  )
}



// PHONE PAGE

test('the phone page opens on the Start step on a phone', () => {
  stubWindow({ coarse: true })

  const html = drawPage(<StarDome phone />)

  expect(html).toContain('Hold up your phone and see what you’re looking at!')
  expect(html).toContain('Near St. Louis')
  expect(html).toContain('<title>Phone sky view | Starling</title>')
})

test('the phone page on a computer shows the made-for-your-phone note', () => {
  stubWindow({ coarse: false })

  const html = drawPage(<StarDome phone />)

  expect(html).toContain('This one’s made for your phone.')
  expect(html).not.toContain('Hold up your phone')
})



// STAR DOME

test('the plain dome keeps Follow hidden until the phone checks are done, on a phone and a computer', () => {
  expect(FOLLOW_IN_DOME).toBe(false)

  stubWindow({ coarse: true })
  expect(drawPage(<StarDome />)).not.toContain('Follow my phone')

  stubWindow({ coarse: false })
  expect(drawPage(<StarDome />)).not.toContain('Follow my phone')
})

test('the plain dome keeps its own title and never shows the phone note', () => {
  stubWindow({ coarse: false })

  const html = drawPage(<StarDome />)

  expect(html).toContain('<title>Star dome | Starling</title>')
  expect(html).not.toContain('This one’s made for your phone.')
  expect(html).not.toContain('Hold up your phone')
})



// CARD

test('the card can say Find it', () => {
  expect(renderToStaticMarkup(<ObjectCard facts={sampleFacts} saved={false} onSave={none} onCenter={none} onClose={none} centerLabel="Find it" />)).toContain('>Find it<')
})

test('the card says Center it by default', () => {
  expect(renderToStaticMarkup(<ObjectCard facts={sampleFacts} saved={false} onSave={none} onCenter={none} onClose={none} />)).toContain('>Center it<')
})



// COMPASS SHEET

test('Line it up is only offered while following, so it can never catch plain-dome taps', () => {
  const sheet = following => renderToStaticMarkup(<CompassSheet open following={following} light="normal" onLineUp={none} onFollow={none} onLight={none} onClose={none} />)

  expect(sheet(true)).toContain('>Line it up</button>')
  expect(sheet(false)).not.toContain('Line it up')
  expect(sheet(false)).toContain('Stop following my phone')
})
