import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import Contact from './Contact.jsx'



// HELPERS

const contactAt = address => renderToStaticMarkup(<MemoryRouter initialEntries={[address]}><Contact /></MemoryRouter>)



// TOPIC

test('Contact opens with Suggestion picked when linked with topic=suggestion', () => {
  expect(contactAt('/contact?topic=suggestion')).toMatch(/<option selected="">Suggestion or feedback<\/option>/)
})

test('Contact opens with no topic picked otherwise', () => {
  expect(contactAt('/contact')).toContain('<option value="" selected="">Choose a topic</option>')
  expect(contactAt('/contact?topic=other')).toContain('<option value="" selected="">Choose a topic</option>')
})
