import { readFileSync, readdirSync } from 'node:fs'
import { expect, test } from 'vitest'



// HELPERS

const folder = new URL('./', import.meta.url)
const pages = readdirSync(folder).filter(name => name.endsWith('.jsx') && !name.includes('.test.'))
const source = name => readFileSync(new URL(name, folder), 'utf8')
const HOME = 'Starling | Stargazing guide for tonight’s sky'



// TESTS

test('every page sets its own browser-tab title', () => {
  for (const name of pages) expect(source(name), name).toMatch(/<title>/)
})

test('page titles read “Page name | Starling”', () => {
  const titles = pages.flatMap(name => [...source(name).matchAll(/<title>([^<{]+)<\/title>/g)].map(match => match[1]))

  for (const title of titles.filter(title => title !== HOME)) expect(title).toMatch(/^[A-Z][^|]* \| Starling$/)
})

test('Home and the site’s starting title match', () => {
  expect(source('Home.jsx')).toContain(`<title>${HOME}</title>`)
  expect(readFileSync(new URL('../../index.html', import.meta.url), 'utf8')).toContain(`<title>${HOME}</title>`)
})

test('Credits has a short tab title like About and Contact', () => {
  expect(source('Credits.jsx')).toContain('<title>Credits | Starling</title>')
})
