import { check, phone, touch } from './helpers.mjs'

const { browser, page, errors } = await phone()
const button = (name) => page.getByRole('button', { name, exact: true })
const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('jotta-my-sweet-home:casa')))
const opening = async (id) => (await saved())?.openings.find((o) => o.id === id)

/** Ponto da casa, em cm, convertido para a tela. */
const screen = (x, y) =>
  page.locator('.plan > g').evaluate((g, [x, y]) => {
    const p = new DOMPoint(x, y).matrixTransform(g.getScreenCTM())
    return [p.x, p.y]
  }, [x, y])
const center = async (locator) => {
  const b = await locator.boundingBox()
  return [b.x + b.width / 2, b.y + b.height / 2]
}

await button('Planta').click()
// A planta se ajusta um instante depois de o painel mudar de tamanho.
await page.waitForTimeout(200)
const door = () => page.locator('[data-opening=o1] .hit')

await door().tap()
await page.waitForTimeout(200)
await touch(page, [[await center(door()), await screen(500, 700)]])
check((await opening('o1')).roomId === 'r5' && (await opening('o1')).side === 'bottom', 'porta passa para a parede de outro cômodo')
await button('Desfazer').click()
check((await opening('o1')).roomId === 'r1', 'um toque em desfazer volta o arraste inteiro')
await button('Refazer').click()
check((await opening('o1')).roomId === 'r5', 'refazer repete')
await page.reload()
await button('Planta').click()
check((await opening('o1')).roomId === 'r5', 'mantém ao recarregar')
await page.evaluate(() => localStorage.clear())
await page.reload()
await button('Planta').click()
await page.waitForTimeout(200)

// Solta em cima da janela da Sala: volta para onde estava
await door().tap()
await page.waitForTimeout(200)
await touch(page, [[await center(door()), await screen(0, 150)]])
const placed = await opening('o1')
await touch(page, [[await center(door()), await screen(200, 0)]])
const after = await opening('o1')
check(placed.offset === 110 && after.side === 'left' && after.offset === 110, 'onde não cabe, volta para o lugar')

// Durante o arraste: amarela e com a distância no painel
const from = await center(door())
const to = await screen(0, 300)
const cdp = await page.context().newCDPSession(page)
const at = ([x, y]) => [{ x, y, id: 0 }]
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(from) })
await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(to) })
await page.waitForFunction(() => document.querySelector('[data-opening=o1].selected'))
const live = await page.getByLabel('De cima (cm)').inputValue()
check(live === '255', `painel mostra a distância durante o arraste (${live})`)
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
check((await opening('o1')).offset === 260, 'solta onde o painel mostrava')

// Fora da área de toque da abertura, o arraste move o cômodo selecionado
await button('Concluir').click()
await button('Concluir').click()
await button('Sala').click()
await page.waitForTimeout(200)
const before = (await saved()).rooms[0]
await touch(page, [[await screen(210, 200), await screen(210, 260)]])
check((await saved()).rooms[0].y === before.y + 60, 'longe da porta, o arraste move o cômodo')
check(errors.length === 0, `sem erros no console ${errors}`)
await browser.close()
