import { check, phone, touch } from './helpers.mjs'

const { browser, page, errors } = await phone()
const scale = async () => Number(await page.locator('.plan > g').getAttribute('data-scale'))
const roomX = async () => (await page.locator('[data-room=r1]').boundingBox()).x

const labels = await page.locator('.labels').textContent()
for (const name of ['Sala', 'Cozinha', 'Banheiro', 'Quarto', 'Escritório']) check(labels.includes(name), `mostra ${name}`)
check(labels.includes('4,10 m × 3,90 m'), 'mostra o vão interno em metros')

const [sala, cozinha] = await Promise.all(['r1', 'r2'].map((id) => page.locator(`[data-room=${id}]`).boundingBox()))
check(Math.abs(sala.width / cozinha.width - 420 / 280) < 0.01, 'cômodos em escala')

const start = await scale()
await touch(page, [[[170, 400], [90, 400]], [[220, 400], [300, 400]]])
check((await scale()) > start * 2, 'pinça aproxima')

const x = await roomX()
await touch(page, [[[200, 400], [260, 400]]])
check(Math.abs((await roomX()) - x - 60) < 2, 'arrastar o fundo desloca')

await page.getByRole('button', { name: 'Enquadrar' }).click()
check(Math.abs((await scale()) - start) < 0.001, 'enquadrar volta a mostrar a casa toda')

await page.mouse.move(200, 400)
await page.mouse.wheel(0, -300)
await page.waitForFunction((s) => Number(document.querySelector('.plan > g').dataset.scale) > s, start)
check(true, 'roda do mouse aproxima')

await page.setViewportSize({ width: 360, height: 640 })
check(await page.evaluate(() => document.documentElement.scrollWidth <= 360), 'não rola para os lados em 360 px')
check(errors.length === 0, `sem erros no console ${errors}`)
await browser.close()
