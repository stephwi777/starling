import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { FAIL_WORDS } from '../../sky/photo/words.js'
import PhotoAsk from './PhotoAsk.jsx'
import PhotoFail from './PhotoFail.jsx'
import PhotoStart from './PhotoStart.jsx'
import PhotoWait from './PhotoWait.jsx'



// HELPERS

const PHOTO = { url: 'blob:photo' }
const noop = () => {}



// START

test('Start without the helper has no file input and says why', () => {
  const html = renderToStaticMarkup(<PhotoStart helper={false} onChoose={noop} onSample={noop} />)

  expect(html).not.toContain('type="file"')
  expect(html).toContain('Sharing your own photo works when Starling runs on a computer with its photo helper.')
})

test('Start with the helper has a real image file input', () => {
  const html = renderToStaticMarkup(<PhotoStart helper onChoose={noop} onSample={noop} />)

  expect(html).toContain('type="file"')
  expect(html).toContain('accept="image/*"')
})

test('Start shows the three samples with their small pictures', () => {
  const html = renderToStaticMarkup(<PhotoStart helper onChoose={noop} onSample={noop} />)

  expect(html.match(/class="ph-sample"/g)).toHaveLength(3)
  expect(html).toContain('orion-dune-small.jpg')
})



// ASK

test('Ask has the two buttons', () => {
  const html = renderToStaticMarkup(<PhotoAsk photo={PHOTO} onSend={noop} onCancel={noop} />)

  expect(html).toContain('Find the stars')
  expect(html).toContain('Not now')
  expect(html).toContain('blob:photo')
})



// WAIT

test('Wait at step 1 shows a check, a dot and the waiting words', () => {
  const html = renderToStaticMarkup(<PhotoWait photo={PHOTO} step={1} onStop={noop} />)

  expect(html).toContain('✓')
  expect(html).toContain('●')
  expect(html).toContain('Waiting in line')
  expect(html).toContain('Stop looking')
})

test('Wait announces only the current step', () => {
  const html = renderToStaticMarkup(<PhotoWait photo={PHOTO} step={2} onStop={noop} />)

  expect(html).toMatch(/aria-live="polite"[^>]*>Matching star patterns</)
})



// FAIL

test('Fail shows the sentence for its reason', () => {
  const html = renderToStaticMarkup(<PhotoFail reason="busy" photo={null} onAgain={noop} />)

  expect(html).toContain('astrometry.net isn’t answering right now.')
  expect(html).toContain('Try another photo')
})

test('Fail for no match lists the usual causes', () => {
  const html = renderToStaticMarkup(<PhotoFail reason="nomatch" photo={PHOTO} onAgain={noop} />)

  expect(html).toContain(FAIL_WORDS.nomatch)
  expect(html).toContain('It happens a lot with night photos!')
  expect(html).toContain('Too few stars showed up')
})
