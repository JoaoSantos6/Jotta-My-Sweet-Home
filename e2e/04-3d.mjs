import { createServer } from 'vite'
import { check, phone, touch } from './helpers.mjs'

const { browser, page, errors } = await phone()
const button = (name) => page.getByRole('button', { name, exact: true })
const canvas = page.getByLabel('Casa em 3D')
const data = (name) => canvas.getAttribute(`data-${name}`).then(Number)

const loaded3d = () => page.evaluate(() => performance.getEntriesByType('resource').some((r) => /View3D/.test(r.name)))
await page.waitForLoadState('networkidle')
check(!(await loaded3d()), 'no 2D o Three.js não é baixado')

await button('Tapete').scrollIntoViewIfNeeded()
await button('Tapete').click()
await button('3D').click()
await canvas.waitFor()
check(await loaded3d(), 'o Three.js só é baixado ao abrir o 3D')
await page.waitForFunction(() => document.querySelector('canvas')?.dataset.distance > 1)
check((await data('furniture')) === 22 && (await data('rooms')) === 5, 'mostra a mesma casa, com o móvel recém-criado')
check((await page.locator('.panel input, .card').count()) === 0, 'no 3D não há edição')

const angle = await data('angle')
await touch(page, [[[120, 400], [260, 400]]])
check(Math.abs((await data('angle')) - angle) > 0.2, 'um dedo gira a câmera')
const distance = await data('distance')
await touch(page, [[[170, 400], [90, 400]], [[220, 400], [300, 400]]])
check((await data('distance')) < distance * 0.8, 'pinça aproxima')
await button('Enquadrar').click()
check(Math.abs((await data('distance')) - distance) < 0.01, 'enquadrar volta à casa toda')

await button('Desfazer').click()
check((await data('furniture')) === 21, 'desfazer atualiza o 3D')

for (let i = 0; i < 10; i++) {
  await button('2D').click()
  await page.locator('.plan').waitFor()
  await button('3D').click()
  await canvas.waitFor()
}
check((await page.locator('canvas').count()) === 1, 'alterna 10 vezes sem deixar cenas para trás')
const old = await canvas.elementHandle()
await button('2D').click()
await page.locator('.plan').waitFor()
check(await old.evaluate((el) => el.getContext('webgl2').isContextLost()), 'sair do 3D libera o contexto da placa de vídeo')
await page.setViewportSize({ width: 360, height: 640 })
check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'não rola para os lados em 360 px')
check(errors.length === 0, `sem erros no console ${errors}`)
await browser.close()

// Modo de desenvolvimento: o StrictMode monta a cena duas vezes, o que o build não faz.
const server = await createServer({ server: { port: 5400 }, logLevel: 'error' })
await server.listen()
const dev = await phone(390, 844, {}, server.resolvedUrls.local[0])
await dev.page.getByRole('button', { name: '3D', exact: true }).click()
await dev.page.waitForFunction(() => document.querySelector('canvas')?.dataset.distance > 1)
check(dev.errors.length === 0, `o 3D abre no modo de desenvolvimento ${dev.errors}`)
await dev.browser.close()
await server.close()
