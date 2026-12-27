import { execSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { check, phone } from './helpers.mjs'

const house = (name) =>
  JSON.stringify({ rooms: [{ id: 'r1', name, x: 0, y: 0, width: 310, depth: 310 }], openings: [], furniture: [] })
const tools = (page) => {
  const button = (name) => page.getByRole('button', { name, exact: true })
  const status = () => page.locator('.panel [role=status]').textContent()
  const rooms = () => page.locator('.plan [data-room]').count()
  const paste = async (text) => {
    await page.getByLabel('Texto do backup').fill(text)
    await button('Restaurar').click()
  }
  return { button, status, rooms, paste }
}

// Site: o backup é um arquivo
{
  const { browser, page, errors } = await phone(360, 640)
  const { button, status, rooms, paste } = tools(page)
  await button('Backup').click()
  const [download] = await Promise.all([page.waitForEvent('download'), button('Baixar backup').click()])
  const saved = await readFile(await download.path(), 'utf8')
  check(download.suggestedFilename() === 'minha-casa.json' && JSON.parse(saved).rooms.length === 5, 'site: baixa o arquivo da casa')

  await paste('isso não é uma casa')
  check((await status()).includes('mantida') && (await rooms()) === 5, 'texto inválido mostra mensagem e mantém a casa')
  await paste(house('Colada'))
  check((await rooms()) === 1, 'site: restaura por texto colado')
  await button('Desfazer').click()
  check((await rooms()) === 5, 'restauração pode ser desfeita')

  const file = { name: 'casa.json', mimeType: 'application/json', buffer: Buffer.from(house('Do arquivo')) }
  await page.getByLabel('Arquivo de backup').setInputFiles(file)
  await page.waitForFunction(() => document.querySelectorAll('.plan [data-room]').length === 1)
  check(true, 'site: restaura por arquivo')
  await page.getByLabel('Arquivo de backup').setInputFiles({ ...file, buffer: Buffer.from('{') })
  await page.waitForFunction(() => document.querySelector('.panel [role=status]').textContent.includes('mantida'))
  check((await rooms()) === 1, 'arquivo inválido mantém a casa')
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'não rola para os lados em 360 px')
  await button('Concluir').click()
  check((await page.getByLabel('Texto do backup').count()) === 0, 'Concluir fecha o backup')
  check(errors.length === 0, `sem erros no console ${errors}`)
  await browser.close()
}

// Artifact: um arquivo HTML só, e o backup é copiado
execSync('npm run build:artifact --silent', { stdio: 'pipe' })
{
  const url = new URL('../dist-artifact/index.html', import.meta.url).href
  const { browser, context, page, errors } = await phone(390, 844, {}, url)
  const { button, status, rooms, paste } = tools(page)
  const extra = []
  page.on('request', (r) => !/^(data:|blob:)/.test(r.url()) && r.url() !== url && extra.push(r.url()))
  await page.reload()
  await button('3D').click()
  await page.waitForFunction(() => document.querySelector('canvas')?.dataset.distance > 1)
  check(extra.length === 0, `artifact: abre, inclusive o 3D, sem carregar outro arquivo ${extra}`)
  await button('2D').click()

  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await button('Backup').click()
  await button('Copiar backup').click()
  await page.waitForFunction(() => document.querySelector('.panel [role=status]').textContent.includes('Cópia feita'))
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  check(JSON.parse(copied).rooms.length === 5, 'artifact: copia o backup')

  await page.evaluate(() => (navigator.clipboard.writeText = () => Promise.reject(new Error('bloqueado'))))
  await button('Copiar backup').click()
  check((await page.getByLabel('Texto do backup').inputValue()) === copied, 'sem área de transferência, mostra o texto')

  await paste(house('Colada'))
  check((await rooms()) === 1, 'artifact: restaura por texto colado')
  await page.getByLabel('Arquivo de backup').setInputFiles({ name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(copied) })
  await page.waitForFunction(() => document.querySelectorAll('.plan [data-room]').length === 5)
  check((await status()).includes('restaurada'), 'artifact: restaura por arquivo')
  await paste(house('Guardada'))
  await page.reload()
  check((await rooms()) === 1, 'artifact: recarregar mantém a casa')
  check(errors.length === 0, `sem erros no console ${errors}`)
  await browser.close()
}
