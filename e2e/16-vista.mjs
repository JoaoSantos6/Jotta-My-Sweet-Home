import { check, phone, touch } from './helpers.mjs'

const { browser, page, errors } = await phone()
const button = (name) => page.getByRole('button', { name, exact: true })
const saved = () => page.evaluate(() => localStorage.getItem('jotta-my-sweet-home:casa'))
const house = async () => JSON.parse(await saved())
const view = () => page.locator('.plan > g').getAttribute('transform')
const settle = () => page.waitForTimeout(200)
const screen = (x, y) =>
  page.locator('.plan > g').evaluate((g, [x, y]) => {
    const p = new DOMPoint(x, y).matrixTransform(g.getScreenCTM())
    return [p.x, p.y]
  }, [x, y])
/** Arrasta a partir de um ponto da casa; devolve se a vista se moveu. */
const drag = async (x, y, dx = 0, dy = 40) => {
  await settle()
  const before = await view()
  const [sx, sy] = await screen(x, y)
  await touch(page, [[[sx, sy], [sx + dx, sy + dy]]])
  return (await view()) !== before
}
const tap = async (x, y) => {
  await settle()
  await page.touchscreen.tap(...(await screen(x, y)))
  await settle()
}
const load = async (value) => {
  await page.evaluate((h) => localStorage.setItem('jotta-my-sweet-home:casa', JSON.stringify(h)), value)
  await page.reload()
}

const help = 'Toque para selecionar. Depois, arraste para mover.'
check(await page.getByText(help).isVisible(), 'móveis: texto de ajuda')
const base = {
  rooms: [
    { id: 'r1', name: 'Sala', x: 0, y: 0, width: 400, depth: 400 },
    { id: 'r2', name: 'Cozinha', x: 400, y: 0, width: 300, depth: 400 },
  ],
  openings: [
    { id: 'o1', kind: 'door', roomId: 'r1', side: 'left', offset: 100, width: 80 },
    { id: 'o2', kind: 'window', roomId: 'r1', side: 'top', offset: 100, width: 120 },
  ],
  furniture: [
    { id: 'm1', type: 'rug', name: 'Tapete', x: 200, y: 200, width: 200, depth: 150, height: 1, rotation: 0 },
    { id: 'm2', type: 'chair', name: 'Cadeira', x: 200, y: 200, width: 20, depth: 20, height: 90, rotation: 0 },
  ],
  links: [{ a: 'r1', b: 'r2', kind: 'open' }],
}
await load(base)
const untouched = await saved()

check(await drag(130, 160), 'móvel não selecionado: move a vista')
await button('Planta').click()
check(await page.getByText(help).isVisible(), 'planta: texto de ajuda')
for (const [name, x, y] of [['cômodo', 100, 320], ['porta', 0, 140], ['janela', 160, 0], ['linha', 400, 300]]) {
  await button('Enquadrar').click()
  check(await drag(x, y), `${name} não selecionado: move a vista`)
}
check((await saved()) === untouched, 'nada saiu do lugar')

// Selecionar e depois arrastar move, e um toque desfaz
for (const [name, x, y, dx, dy, moved] of [
  ['cômodo', 100, 320, 0, 60, (h) => h.rooms[0].y > 0],
  ['porta', 0, 140, 0, 60, (h) => h.openings[0].offset > 100],
  ['janela', 160, 0, 60, 0, (h) => h.openings[1].offset > 100],
]) {
  await load(base)
  await button('Planta').click()
  await button('Enquadrar').click()
  await tap(x, y)
  check(!(await drag(x, y, dx, dy)) && moved(await house()), `${name} selecionado: o arraste o move`)
  await button('Desfazer').click()
  check(!moved(await house()), `${name}: um toque desfaz`)
}

// Fora do selecionado: move a vista e mantém a seleção
await load(base)
await button('Planta').click()
await tap(100, 320)
check(await drag(550, 200), 'arraste fora do selecionado move a vista')
check((await page.getByLabel('Nome do cômodo').inputValue()) === 'Sala' && (await saved()) === untouched, 'seleção mantida')

// A linha selecionada continua com o painel aberto ao mover a vista
await button('Concluir').click()
await button('Enquadrar').click()
await tap(400, 300)
check((await drag(400, 300)) && (await page.getByRole('heading', { name: 'Sala e Cozinha: sem parede' }).isVisible()), 'linha selecionada: move a vista')

// Item por cima: o arraste move o selecionado; o toque escolhe o de cima
await load(base)
await tap(130, 160)
await page.getByRole('heading', { name: 'Tapete' }).waitFor()
await drag(200, 200, 0, 60)
let now = await house()
check(now.furniture[0].y > 200 && now.furniture[1].y === 200, 'arrasta o tapete mesmo com a cadeira por cima')
await load(base)
await tap(130, 160)
await tap(200, 200)
check(await page.getByRole('heading', { name: 'Cadeira' }).isVisible(), 'toque escolhe o de cima')

// Móvel pequeno na tela, com o zoom afastado: 20 px fora do centro ainda arrasta
await load(base)
await tap(200, 200)
for (let i = 0; i < 3; i++) await touch(page, [[[100, 250], [160, 250]], [[300, 250], [240, 250]]])
await settle()
const [cx, cy] = await screen(200, 200)
await touch(page, [[[cx + 20, cy], [cx + 60, cy]]])
now = await house()
check(now.furniture[1].x > 200 && now.furniture[0].x === 200, 'a 20 px do centro arrasta a cadeira')
check(errors.length === 0, `sem erros no console ${errors}`)
await browser.close()
