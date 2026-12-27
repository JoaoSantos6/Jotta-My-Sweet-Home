import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const BROWSER = /\b(window|document|localStorage|navigator)\b/
const COMMENTS = /\/\*[\s\S]*?\*\/|\/\/.*$/gm

function sources(layer: string) {
  const dir = new URL(`./${layer}/`, import.meta.url)
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.includes('.test.'))
    .map((file) => ({ file: `${layer}/${file}`, code: readFileSync(new URL(file, dir), 'utf8').replace(COMMENTS, '') }))
}

const importsOf = (code: string) =>
  [...code.matchAll(/(?:from\s+|import\s+|import\()\s*['"]([^'"]+)['"]/g)].map((m) => m[1] ?? '')

test('domínio só importa o próprio domínio', () => {
  for (const { file, code } of sources('domain')) {
    for (const path of importsOf(code)) expect(path, file).toMatch(/^\.\/[\w-]+$/)
  }
})

test('aplicação só importa a si mesma e o domínio', () => {
  for (const { file, code } of sources('application')) {
    for (const path of importsOf(code)) expect(path, file).toMatch(/^(\.\/|\.\.\/domain\/)[\w-]+$/)
  }
})

test('núcleo não usa nada do navegador', () => {
  for (const { file, code } of [...sources('domain'), ...sources('application')]) {
    expect(code.replace(/'[^'\n]*'/g, "''"), file).not.toMatch(BROWSER)
  }
})
