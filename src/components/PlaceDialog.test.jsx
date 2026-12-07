import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import PlaceDialog from './PlaceDialog.jsx'



// HELPERS

function ids(html, attribute) {
  return [...html.matchAll(new RegExp(`${attribute}="([^"]+)"`, 'g'))].map(match => match[1])
}



// TESTS

test('the place box asks where you are stargazing unless a page says otherwise', () => {
  const html = renderToStaticMarkup(<PlaceDialog open={false} onPick={() => {}} onClose={() => {}} />)

  expect(html).toContain('Where are you stargazing?')
  expect(html).toContain('Search for a place')
})

test('a page can give the place box its own heading and leave out “Use my current location”', () => {
  const html = renderToStaticMarkup(<PlaceDialog open={false} onPick={() => {}} onClose={() => {}} title="Show another place" lede="Only the Almanac changes." withDevice={false} />)

  expect(html).toContain('<h2')
  expect(html).toContain('Show another place')
  expect(html).toContain('Only the Almanac changes.')
  expect(html).not.toContain('Use my current location')
})

test('two place boxes on one page keep their headings and search fields apart for screen readers', () => {
  const html = renderToStaticMarkup(
    <>
      <PlaceDialog open={false} onPick={() => {}} onClose={() => {}} />
      <PlaceDialog open={false} onPick={() => {}} onClose={() => {}} title="Show another place" withDevice={false} />
    </>,
  )
  const named = ids(html, 'aria-labelledby')
  const fields = ids(html, 'for')

  expect(new Set(named).size).toBe(2)
  expect(new Set(fields).size).toBe(2)
  named.forEach(id => expect(ids(html, 'id')).toContain(id))
  fields.forEach(id => expect(ids(html, 'id')).toContain(id))
})
