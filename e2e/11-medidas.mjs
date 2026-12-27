import { check, phone } from './helpers.mjs'

const { browser, page, errors } = await phone()
const button = (name) => page.getByRole('button', { name, exact: true })
const field = (name) => page.getByLabel(name)
const type = async (name, value) => {
  await field(name).fill(value)
  await field(name).press('Enter')
}
const labels = () => page.locator('.labels').textContent()

await button('Planta').click()
await button('Sala').click()
await page.getByRole('button', { name: /^(Sem parede com|Abrir para) Cozinha$/ }).click()
await button('Concluir').click()
await button('Cozinha').click()
await type('Profund. (cm)', '390')
await button('Concluir').click()
await button('Sala').click()
check((await field('Largura (cm)').inputValue()) === '410' && (await field('Profund. (cm)').inputValue()) === '390', 'a Sala continua 410 × 390')
check((await labels()).includes('4,10 m × 3,90 m'), 'o rótulo também')
await page.getByRole('button', { name: 'Juntar com Cozinha', exact: true }).click()
check(await page.getByText('Vão total: 6,90 m × 5,50 m', { exact: true }).isVisible(), 'mostra o vão total (a Cozinha cresceu para cima, o lado livre)')
check(errors.length === 0, `sem erros no console ${errors}`)
await browser.close()
