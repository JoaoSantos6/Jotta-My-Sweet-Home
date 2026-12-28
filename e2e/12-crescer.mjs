import { check, phone } from './helpers.mjs'

const { browser, page, errors } = await phone()
const button = (name) => page.getByRole('button', { name, exact: true })
const type = async (name, value) => {
  await page.getByLabel(name).fill(value)
  await page.getByLabel(name).press('Enter')
}
const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('jotta-my-sweet-home:casa')))
// A planta se ajusta um instante depois de o painel mudar de tamanho.
const view = async () => {
  await page.waitForTimeout(200)
  return page.locator('.plan > g').getAttribute('transform')
}
const load = async (house) => {
  await page.evaluate((h) => localStorage.setItem('jotta-my-sweet-home:casa', JSON.stringify(h)), house)
  await page.reload()
  await button('Planta').click()
}
const room = (id, name, x, y, width, depth) => ({ id, name, x, y, width, depth })

await load({ rooms: [room('r1', 'A', 0, 0, 310, 310), room('r2', 'B', 310, 0, 310, 310)], openings: [], furniture: [] })
await button('A').click()
const before = await view()
await type('Largura (cm)', '400')
check((await saved()).rooms[0].x === -100 && (await saved()).rooms[1].x === 310, 'cresce para o lado livre')
check((await view()) === before, 'a vista não se mexe')
await button('3D').click()
await page.locator('.stage canvas').waitFor()
await button('2D').click()

await load({
  rooms: [room('r1', 'A', 0, 0, 210, 210), room('r2', 'T', 0, -100, 60, 100), room('r3', 'U', 150, -100, 60, 100)],
  openings: [], furniture: [], links: [{ a: 'r1', b: 'r2', kind: 'open' }, { a: 'r1', b: 'r3', kind: 'open' }],
})
await button('A').click()
const still = await view()
await type('Largura (cm)', '60')
check(await page.getByText('A parede entre A e U voltou: os dois deixaram de se encostar.').isVisible(), 'avisa a parede que voltou')
check((await view()) === still, 'o aviso não muda o tamanho da planta')
await button('Desfazer').click()
check(!(await page.getByText('voltou').isVisible()), 'desfazer apaga o aviso')
check(errors.length === 0, `sem erros no console ${errors}`)
await browser.close()
