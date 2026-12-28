import { check, phone, touch } from './helpers.mjs'

const { browser, page, errors } = await phone()
const button = (name) => page.getByRole('button', { name, exact: true })
const box = (id) => page.locator(`.plan [data-furniture=${id}]`).boundingBox()
const middle = (b) => [b.x + b.width / 2, b.y + b.height / 2]
const count = () => page.locator('.plan [data-furniture]').count()

const before = await count()
check((await page.locator('.conflict').count()) === 0, 'exemplo começa sem avisos')
let cards = 0
for (const category of ['Sala', 'Quarto', 'Cozinha', 'Banheiro', 'Escritório']) {
  await button(category).click()
  cards += await page.locator('.card').count()
}
check(cards >= 15, `catálogo com ${cards} móveis`)

await button('Banheiro').click()
await button('Box').click()
check((await count()) === before + 1, 'tocar no catálogo adiciona o móvel')
check(await page.getByRole('heading', { name: 'Box' }).isVisible(), 'móvel novo já vem selecionado')
const stage = await page.locator('.stage').boundingBox()
const placed = middle(await box('m22'))
check(Math.hypot(placed[0] - middle(stage)[0], placed[1] - middle(stage)[1]) < 30, 'móvel nasce no centro da área visível')
check((await page.locator('.warning').textContent()).length > 0, 'conflito aparece por escrito')
check((await page.locator('[data-furniture=m22].conflict').count()) === 1, 'conflito aparece destacado')
await button('Remover').click()
check((await count()) === before, 'remover apaga o móvel')

await page.locator('[data-furniture=m21]').tap()
await page.waitForTimeout(200)
const start = await box('m21')
const [x, y] = middle(start)
const position = async () => (await page.locator('[data-furniture=m21]').getAttribute('transform')).match(/-?[\d.]+/g).map(Number)
const scale = Number(await page.locator('.plan > g').getAttribute('data-scale'))
const from = await position()
await touch(page, [[[x, y], [x + 30, y + 40]]])
const to = await position()
// Em cm, com folga de meio encaixe.
check(
  Math.abs(to[0] - from[0] - 30 / scale) <= 2.6 && Math.abs(to[1] - from[1] - 40 / scale) <= 2.6,
  'o primeiro arraste segue o dedo, sem saltar',
)
await button('Desfazer').click()
check(String(await position()) === String(from), 'um toque em desfazer desfaz o arraste inteiro')
await button('Refazer').click()
check(String(await position()) === String(to), 'refazer devolve')

const transform = () => page.locator('[data-furniture=m21]').getAttribute('transform')
await button('Girar 90 graus').click()
await button('Girar 15 graus à direita').click()
check((await transform()).includes('rotate(105)'), 'gira 90° e 15°')

await page.getByLabel('Largura (cm)').fill('77')
await page.locator('.stage').tap({ position: { x: 5, y: 5 } })
check(await button('Sala').isVisible(), 'tocar no fundo tira a seleção')
await page.locator('[data-furniture=m21]').tap()
check((await page.getByLabel('Largura (cm)').inputValue()) === '77', 'medida digitada vale mesmo ao tocar fora')
await page.getByLabel('Largura (cm)').fill('123')
await page.getByLabel('Largura (cm)').press('Enter')
await page.getByLabel('Profund. (cm)').fill('')
await page.getByLabel('Profund. (cm)').press('Enter')
await page.getByLabel('Altura (cm)').fill('999')
await page.getByLabel('Altura (cm)').press('Enter')
const values = await page.locator('.field input').evaluateAll((els) => els.map((e) => e.value))
check(values.join() === '123,80,260', `medidas com limite e campo vazio mantido (${values})`)

await button('Duplicar').click()
check((await count()) === before + 1, 'duplicar cria outro')

const saved = await transform()
await page.reload()
check((await transform()) === saved && (await count()) === before + 1, 'recarregar mantém a casa')
check(errors.length === 0, `sem erros no console ${errors}`)
await browser.close()

const blocked = await phone(360, 640)
await blocked.page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('bloqueado') } }))
await blocked.page.reload()
check(await blocked.page.getByRole('alert').isVisible(), 'sem armazenamento, abre e avisa que não está salvando')
check(await blocked.page.evaluate(() => document.documentElement.scrollWidth <= 360), 'não rola para os lados em 360 px')
await blocked.browser.close()
