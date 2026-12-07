import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import ApodCard from './ApodCard.jsx'

const IMAGE = { date: '2026-12-05', title: 'Rho Ophiuchi', explanation: 'A nearby star-forming cloud.', media_type: 'image', image: 'https://assets.science.nasa.gov/rho.jpg', alt: 'Colorful dust clouds around bright stars.', credit: 'J. Doe', page: 'https://science.nasa.gov/image-article/apod-rho/' }
const VIDEO = { date: '2026-12-05', title: 'A Night-Sky Timelapse', explanation: 'Stars wheel overhead.', media_type: 'video', image: 'https://assets.science.nasa.gov/first_frame.jpg', alt: 'A Night-Sky Timelapse', credit: '', page: 'https://science.nasa.gov/image-article/apod-timelapse/' }

test('shows the picture, title, explanation, date and credit', () => {
  const html = renderToStaticMarkup(<ApodCard apod={IMAGE} status="ready" />)
  expect(html).toContain('Rho Ophiuchi')
  expect(html).toContain('A nearby star-forming cloud.')
  expect(html).toContain('src="https://assets.science.nasa.gov/rho.jpg"')
  expect(html).toContain('alt="Colorful dust clouds around bright stars."')
  expect(html).toContain('Dec 5, 2026')
  expect(html).toContain('Image credit: J. Doe')
})

test('the read-more link is always present and marked as leaving Starling, even with no credit', () => {
  const html = renderToStaticMarkup(<ApodCard apod={VIDEO} status="ready" />)
  expect(html).toContain('href="https://science.nasa.gov/image-article/apod-timelapse/"')
  expect(html).toContain('target="_blank"')
  expect(html).toContain('rel="noopener noreferrer"')
  expect(html).toContain('↗')
  expect(html).toContain('opens in a new tab')
  expect(html).not.toContain('credit:')
})

test('the explanation is shortened by its own class and followed by a read-more link', () => {
  const html = renderToStaticMarkup(<ApodCard apod={IMAGE} status="ready" />)
  expect(html).toContain('<p class="learn-apod-text">A nearby star-forming cloud.</p>')
  expect(html).toContain('Read more on NASA')
  expect(html.indexOf('learn-apod-text')).toBeLessThan(html.indexOf('Read more on NASA'))
})

test('a video shows its first frame instead of the placeholder, but is not embedded', () => {
  const html = renderToStaticMarkup(<ApodCard apod={VIDEO} status="ready" />)
  expect(html).not.toContain('<iframe')
  expect(html).not.toContain('learn-apod-placeholder')
  expect(html).toContain('src="https://assets.science.nasa.gov/first_frame.jpg"')
  expect(html).toContain('alt="A Night-Sky Timelapse"')
})

test('a video says so in its date line, link and credit', () => {
  const html = renderToStaticMarkup(<ApodCard apod={{ ...VIDEO, credit: 'J. Doe' }} status="ready" />)
  expect(html).toContain('Dec 5, 2026 · NASA · Video')
  expect(html).toContain('Watch the video on NASA')
  expect(html).toContain('Video credit: J. Doe')
})

test('an entry with no picture at all keeps the placeholder', () => {
  const html = renderToStaticMarkup(<ApodCard apod={{ ...IMAGE, image: '' }} status="ready" />)
  expect(html).toContain('learn-apod-placeholder')
})

test('loading shows a quiet placeholder, not broken markup', () => {
  expect(renderToStaticMarkup(<ApodCard apod={null} status="loading" />)).toContain('Getting today’s picture')
})

test('a failed request gets a friendly message, not an error', () => {
  const html = renderToStaticMarkup(<ApodCard apod={null} status="failed" />)
  expect(html).toContain('Couldn’t get today’s picture right now. Try again in a few minutes.')
})

test('a failed request still shows a placeholder image, keeping the card the same size', () => {
  const html = renderToStaticMarkup(<ApodCard apod={null} status="failed" />)
  expect(html).toContain('learn-apod-media')
  expect(html).toContain('learn-apod-placeholder')
})
