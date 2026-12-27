import { check, phone } from './helpers.mjs'

const { browser, page, errors } = await phone()
const button = (name) => page.getByRole('button', { name, exact: true })
const openings = () => page.locator('.plan [data-opening]').count()
const tapAt = async (x, y) => {
  const [sx, sy] = await page.locator('.plan > g').evaluate((g, [x, y]) => {
    const p = new DOMPoint(x, y).matrixTransform(g.getScreenCTM())
    return [p.x, p.y]
  }, [x, y])
  await page.touchscreen.tap(sx, sy)
}

await button('Planta').click()
const before = await openings()
await button('+ Porta').click()
check(await page.getByRole('heading', { name: 'Toque na parede onde quer a porta' }).isVisible(), 'pede o toque sem escolher cômodo')
await button('Cancelar').click()
await tapAt(200, 400)
check((await openings()) === before, 'cancelar sai sem criar')

await button('+ Porta').click()
await tapAt(210, 200)
check((await openings()) === before && (await page.getByText('Toque em cima de uma parede.').isVisible()), 'longe de parede: explica e não cria')
await tapAt(210, 0)
check((await openings()) === before && (await page.getByText('Aqui não cabe').isVisible()), 'em cima de outra: explica e não cria')
await tapAt(160, 400)
check((await openings()) === before + 1, 'toque na parede cria a porta')
check(await page.locator('.plan [data-opening].selected').isVisible(), 'já nasce selecionada')
check((await page.getByLabel('Largura (cm)').inputValue()) === '80', 'porta com 80 cm')
await button('Desfazer').click()
check((await openings()) === before, 'um toque desfaz')
check(errors.length === 0, `sem erros no console ${errors}`)
await browser.close()
