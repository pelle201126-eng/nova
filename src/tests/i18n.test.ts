import { readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { en } from '../lib/en'

it('har en engelsk översättning för varje text i gränssnittet', () => {
  const files = readdirSync('src', { recursive: true }).map(String).filter((f) => /\.tsx?$/.test(f) && !f.includes('tests'))
  const keys = new Set(files.flatMap((f) => [...readFileSync('src/' + f, 'utf8').matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1])))
  expect(keys.size).toBeGreaterThan(200)
  expect([...keys].filter((k) => !(k in en))).toEqual([])
})
