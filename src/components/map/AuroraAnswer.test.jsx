import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import AuroraAnswer from './AuroraAnswer.jsx'
import ListView from './ListView.jsx'



// HELPERS

const none = () => {}
const draw = line => renderToStaticMarkup(<MemoryRouter><AuroraAnswer line={line} /></MemoryRouter>)
const drawList = props => renderToStaticMarkup(
  <MemoryRouter>
    <ListView isSample={false} placeName="St. Louis" home={{ name: 'St. Louis', country: 'US', latitude: 38.63, longitude: -90.2 }} homeStep={8} places={[]} onSetPlace={none} onTown={none} onPlace={none} onChoose={none} {...props} />
  </MemoryRouter>,
)



// AURORA ANSWER

test('the line shows its heading, sentence, tool link and note', () => {
  const html = draw({ text: 'Aurora possible right now, low in the northern sky.' })
  expect(html).toContain('<h3>Aurora tonight</h3>')
  expect(html).toContain('<p class="map-answer">Aurora possible right now, low in the northern sky.</p>')
  expect(html).toMatch(/<a href="\/tools\/aurora"[^>]*>Open the Aurora tool<\/a>/)
  expect(html).toContain('<small>Starling’s estimate from NOAA’s forecast.</small>')
})

test('the Your sky box shows the aurora above the clouds', () => {
  const html = drawList({ aurora: { text: 'Aurora likely right now.' }, clouds: null })
  expect(html.indexOf('Aurora tonight')).toBeGreaterThan(html.indexOf('8 of 9'))
  expect(html.indexOf('Aurora tonight')).toBeLessThan(html.indexOf('Clouds tonight'))
})

test('the line eases in only when it arrives after the box is showing, not each time the list comes back', () => {
  expect(draw({ text: 'Aurora likely right now.' })).not.toContain('data-arriving')
  expect(renderToStaticMarkup(<MemoryRouter><AuroraAnswer line={{ text: 'Aurora likely right now.' }} arriving /></MemoryRouter>)).toContain('data-arriving="true"')
  expect(drawList({ aurora: { text: 'Aurora likely right now.' } })).not.toContain('data-arriving')
})

test('no aurora line, no aurora heading', () => {
  expect(drawList({ aurora: null })).not.toContain('Aurora tonight')
})

test('the sample place never shows it', () => {
  expect(drawList({ isSample: true, aurora: { text: 'Aurora likely right now.' } })).not.toContain('Aurora tonight')
})
