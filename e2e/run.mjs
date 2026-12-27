// Roda todos os roteiros ao mesmo tempo; termina com erro se algum falhar.
import { spawn } from 'node:child_process'
import { readdirSync } from 'node:fs'

const dir = new URL('./', import.meta.url)
const run = (file) =>
  new Promise((resolve) => {
    let output = ''
    const child = spawn(process.execPath, [new URL(file, dir).pathname])
    child.stdout.on('data', (d) => (output += d))
    child.stderr.on('data', (d) => (output += d))
    child.on('close', (code) => {
      console.log(`# ${file}: ${code === 0 ? 'passou' : 'FALHOU'}\n${output}`)
      resolve(code)
    })
  })

const codes = await Promise.all(readdirSync(dir).filter((f) => /^\d.*\.mjs$/.test(f)).map(run))
process.exit(codes.some((code) => code !== 0) ? 1 : 0)
