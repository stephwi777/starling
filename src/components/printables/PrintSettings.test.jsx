import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import PrintSettings from './PrintSettings.jsx'



// HELPERS

const none = () => {}
const OPTIONS = { paper: 'letter', disk: 'constellations', large: false }

function wheel(latitude) {
  return renderToStaticMarkup(<PrintSettings chart="wheel" options={OPTIONS} set={none} place={{ name: 'Here', latitude }} openPicker={none} advanced={false} targetMissing={false} />)
}



// NEAR THE EQUATOR

test('near the equator the wheel says which edge is stretched and points to other charts, with no promise', () => {
  const north = wheel(10)

  expect(north).toContain('Near the equator, one wheel can’t show the whole sky well, so the southern edge gets stretched. For that part of the sky, try Tonight’s sky or a finder chart.')
  expect(north).not.toContain('on its way')
  expect(wheel(-12)).toContain('so the northern edge gets stretched')
})

test('away from the equator there is no note', () => {
  expect(wheel(39)).not.toContain('print-note')
  expect(wheel(-34)).not.toContain('print-note')
})



// PLACE

test('the short Change button tells screen readers it changes your location', () => {
  expect(wheel(39)).toContain('aria-label="Change location"')
})
