import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import ApodCard from './ApodCard.jsx'

const IMAGE = { date: '2026-12-05', title: 'Rho Ophiuchi', explanation: 'A nearby star-forming cloud.', media_type: 'image', image: 'https://assets.science.nasa.gov/rho.jpg', alt: 'Colorful dust clouds around bright stars.', credit: 'J. Doe', page: 'https://science.nasa.gov/image-article/apod-rho/' }
const VIDEO = { date: '2026-12-05', title: 'A Night-Sky Timelapse', explanation: 'Stars wheel overhead.', media_type: 'video', image: 'https://assets.science.nasa.gov/first_frame.jpg', alt: '', credit: '', page: 'https://science.nasa.gov/image-article/apod-timelapse/' }

test('shows the picture, title, explanation, date and credit', () => {
  const html = renderToStaticMarkup(<ApodCard apod={IMAGE} status="ready" />)
  expect(html).toContain('Rho Ophiuchi')
  expect(html).toContain('A nearby star-forming cloud.')
  expect(html).toContain('src="https://assets.science.nasa.gov/rho.jpg"')
  expect(html).toContain('alt="Colorful dust clouds around bright stars."')
  expect(html).toContain('Dec 5, 2026')
  expect(html).toContain('Image credit: J. Doe')
})

test('the APOD credit link is always present and marked as leaving Starling, even with no copyright holder', () => {
  const html = renderToStaticMarkup(<ApodCard apod={VIDEO} status="ready" />)
  expect(html).toContain('href="https://science.nasa.gov/image-article/apod-timelapse/"')
  expect(html).not.toContain('Image credit')
  expect(html).toContain('target="_blank"')
  expect(html).toContain('rel="noopener noreferrer"')
  expect(html).toContain('↗')
  expect(html).toContain('opens in a new tab')
})

test('a video does not get embedded, just linked out', () => {
  const html = renderToStaticMarkup(<ApodCard apod={VIDEO} status="ready" />)
  expect(html).not.toContain('<iframe')
  expect(html).not.toContain('<img')
  expect(html).toContain('A Night-Sky Timelapse')
})

test('loading shows a quiet placeholder, not broken markup', () => {
  expect(renderToStaticMarkup(<ApodCard apod={null} status="loading" />)).toContain('Loading today’s picture')
})

test('a failed request gets a friendly message, not an error', () => {
  const html = renderToStaticMarkup(<ApodCard apod={null} status="failed" />)
  expect(html).toContain('Couldn’t reach today’s picture right now.')
})

test('a failed request still shows a placeholder image, keeping the card the same size', () => {
  const html = renderToStaticMarkup(<ApodCard apod={null} status="failed" />)
  expect(html).toContain('learn-apod-media')
  expect(html).toContain('learn-apod-placeholder')
})
