import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { PlaceContext } from '../place/usePlace.js'
import { SAMPLE_PLACE } from '../place/placeStorage.js'
import { SettingsContext } from '../settings/useSettings.js'
import ObjectCard from '../components/dome/ObjectCard.jsx'
import CompassSheet from '../components/dome/CompassSheet.jsx'
import StarDome from './StarDome.jsx'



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
    <MemoryRouter initialEntries={['/tools/dome']}>
      <PlaceContext value={place}>
        <SettingsContext value={settings}>
          {page}
        </SettingsContext>
      </PlaceContext>
    </MemoryRouter>,
  )
}



// ON A PHONE

test('on a phone the dome opens on the Start step, with Follow ready', () => {
  stubWindow({ coarse: true })

  const html = drawPage(<StarDome />)

  expect(html).toContain('Hold up your phone and see what you’re looking at!')
  expect(html).toContain('Near St. Louis')
  expect(html).toContain('<title>Star dome | Starling</title>')
})



// ON A COMPUTER

test('on a computer the dome has no Start step, no Follow and no phone note', () => {
  stubWindow({ coarse: false })

  const html = drawPage(<StarDome />)

  expect(html).not.toContain('Hold up your phone')
  expect(html).not.toContain('Follow my phone')
  expect(html).not.toContain('This one’s made for your phone.')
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
