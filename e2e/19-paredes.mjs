import { check, phone, touch } from './helpers.mjs'

const room = (id, name, x, y, width, depth) => ({ id, name, x, y, width, depth })
const house = {
  rooms: [room('r1', 'Quarto', 0, 0, 350, 350), room('r2', 'Sala', 350, 0, 450, 350), room('r3', 'Cozinha', 800, 0, 250, 350)],
  openings: [], furniture: [],
}
const { browser, page, errors } = await phone()
await page.evaluate((h) => localStorage.setItem('jotta-my-sweet-home:casa', JSON.stringify(h)), house)
await page.reload()
await page.getByRole('button', { name: '3D', exact: true }).click()
await page.waitForFunction(() => document.querySelector('canvas')?.dataset.distance > 1)
const hidden = async () => (await page.getByLabel('Casa em 3D').getAttribute('data-hidden'))?.split(',') ?? null
check((await hidden()) === null, 'na casa toda vale a regra de sempre')
await page.getByRole('button', { name: 'Cozinha', exact: true }).click()
await page.waitForTimeout(60)
await page.waitForFunction(() => document.querySelector('canvas').dataset.moving === '')
const area = await page.locator('.stage').boundingBox()
const turn = () => touch(page, [[[150, area.y + 300], [210, area.y + 300]]])
const seen = []
for (let i = 0; i < 24; i++) {
  seen.push((await hidden()).includes('v800'))
  await turn()
}
const first = seen.indexOf(true)
check(first >= 0, 'girando, a parede entre Sala e Cozinha vira contorno')
check(seen.slice(first).includes(false), 'e volta ao continuar girando')
await page.getByRole('button', { name: 'Casa toda', exact: true }).click()
await page.waitForTimeout(60)
await page.waitForFunction(() => document.querySelector('canvas').dataset.moving === '')
check((await hidden()) === null, 'Casa toda volta à regra de sempre')
check(errors.length === 0, `sem erros no console ${errors}`)
await browser.close()
