import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import Shelf from './Shelf.jsx'
import { SHELF } from './shelfList.js'

const html = renderToStaticMarkup(<Shelf />)
const groups = html.split('<section').slice(1)



// SHELF

test('every group gets a heading and all three of its picks', () => {
  SHELF.forEach((group, index) => {
    expect(groups[index]).toContain(`<h2>${group.title}</h2>`)
    for (const pick of group.picks) expect(groups[index]).toContain(`href="${pick.href}"`)
  })
})

test('the first pick of each group is the featured tile, with the group’s scene', () => {
  SHELF.forEach((group, index) => {
    const feature = groups[index].slice(groups[index].indexOf('learn-shelf-feature'), groups[index].indexOf('learn-shelf-list'))

    expect(feature).toContain('<svg')
    expect(feature).toContain(`href="${group.picks[0].href}"`)
  })
})

test('the featured tile switches sides every other group', () => {
  expect(groups.map(group => group.slice(0, group.indexOf('>')).includes('flip'))).toEqual([false, true, false, true])
})

test('every pick opens in a new tab and says it leaves Starling', () => {
  const links = html.match(/<a [^>]*>/g)

  expect(links).toHaveLength(12)
  for (const link of links) {
    expect(link).toContain('target="_blank"')
    expect(link).toContain('rel="noopener noreferrer"')
  }

  expect(html.split('opens in a new tab').length - 1).toBe(12)
  expect(html.split(' ↗').length - 1).toBe(12)
})

test('every pick shows its reason and its tag', () => {
  for (const pick of SHELF.flatMap(group => group.picks)) {
    expect(html).toContain(pick.line)
    expect(html).toContain(`<span class="learn-shelf-tag">${pick.tag}</span>`)
  }
})
