import { check, phone, touch } from './helpers.mjs'

const room = (id, name, x, y, width, depth) => ({ id, name, x, y, width, depth })
const house = {
  rooms: [room('r1', 'Quarto', 0, 0, 350, 350), room('r2', 'Sala', 350, 0, 450, 350), room('r3', 'Cozinha', 800, 0, 250, 350)],
  openings: [], furniture: [],
}
const KEY = 'jotta-my-sweet-home:casa'

async function open(width, height, value, options) {
  const session = await phone(width, height, options)
  const { page } = session
  await page.evaluate(([k, h]) => localStorage.setItem(k, JSON.stringify(h)), [KEY, value])
  await page.reload()
  await page.getByRole('button', { name: '3D', exact: true }).click()
  await page.waitForFunction(() => document.querySelector('canvas')?.dataset.distance > 1)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const canvas = page.getByLabel('Casa em 3D')
  const data = (name) => canvas.getAttribute(`data-${name}`)
  const list = async (name) => (await data(name)).split(',').map(Number)
  const settled = () => page.waitForFunction(() => document.querySelector('canvas').dataset.moving === '')
  const choose = async (name) => {
    await button(name).click()
    await page.waitForTimeout(60)
    await settled()
  }
  const stage = async () => page.locator('.stage').boundingBox()
  const inFreeArea = async () => {
    const [x0, y0, x1, y1] = await list('box')
    const area = await stage()
    const tools = await page.locator('.tools').boundingBox()
    return x0 >= -1 && x1 <= area.width + 1 && y1 <= area.height + 1 && y0 >= tools.y + tools.height - area.y - 1
  }
  // Ponto do desenho, medido a partir do alto dele.
  const at = async (x, y) => {
    const area = await stage()
    return [x, area.y + y]
  }
  return { ...session, button, data, list, settled, choose, stage, inFreeArea, at }
}
const pressed = (page) => page.locator('[aria-label="Cômodos"] [aria-pressed="true"]').textContent()

for (const [width, height] of [[390, 844], [360, 640]]) {
  const s = await open(width, height, house)
  await s.choose('Cozinha')
  check(await s.inFreeArea(), `a cozinha inteira na área livre em ${width} × ${height} (${await s.data('box')})`)
  await s.browser.close()
}

const s = await open(390, 844, house)
const { page, button, data, list, choose, stage, at } = s
check((await page.locator('[aria-label="Cômodos"] button').allTextContents()).join() === 'Casa toda,Quarto,Sala,Cozinha', 'um botão por cômodo, na ordem da lista')
check(await page.getByText('Escolha um cômodo para ver de perto.').isVisible(), 'texto de ajuda')
check((await pressed(page)) === 'Casa toda', 'abre na casa toda')
const start = { angle: +(await data('angle')), distance: +(await data('distance')), polar: +(await data('polar')), target: await data('target') }
const saved = await page.evaluate((k) => localStorage.getItem(k), KEY)
const box = await stage()

// Gira antes, para conferir que a direção é mantida
await touch(page, [[await at(120, 300), await at(220, 300)]])
const turned = +(await data('angle'))
// Medido dentro da página, do toque até a câmera parar
const took = await page.evaluate(() => new Promise((done) => {
  const canvas = document.querySelector('canvas')
  const began = performance.now()
  const watch = () => (canvas.dataset.moving === '' && canvas.dataset.frames ? done(Math.round(performance.now() - began)) : requestAnimationFrame(watch))
  ;[...document.querySelectorAll('button')].find((b) => b.textContent === 'Cozinha').click()
  requestAnimationFrame(watch)
}))
check(took >= 300 && took <= 600 && +(await data('frames')) > 3, `vai até lá em cerca de 0,4 s (${took} ms)`)
check(Math.abs((await data('angle')) - turned) <= 0.01 && Math.abs((await data('polar')) - start.polar) <= 0.01, 'mantém a direção e volta à inclinação inicial')
check((await data('target')) === '9.25,1.75', `gira em volta da cozinha (${await data('target')})`)
const near = +(await data('distance'))

for (let turn = 0; turn < 4; turn++) {
  await touch(page, [[await at(60, 300), await at(250, 300)]])
  const [x, y] = await list('center')
  check(x >= 0 && x <= box.width && y >= 0 && y <= box.height, `giro ${turn + 1}: a cozinha continua na tela`)
}
await button('Enquadrar').click()
const framed = +(await data('distance'))
await touch(page, [[await at(170, 300), await at(90, 300)], [await at(220, 300), await at(300, 300)]])
check(Math.abs((await data('distance')) - framed) > framed * 0.1, 'a pinça saiu do enquadramento')
await button('Enquadrar').click()
check((await data('target')) === '9.25,1.75' && Math.abs((await data('distance')) - framed) < framed * 0.01 && (await s.inFreeArea()), 'Enquadrar volta a centralizar o escolhido')

// Gestos no desenho não trocam de cômodo
const p = await at(195, 250)
await page.touchscreen.tap(...p)
await page.touchscreen.tap(...p)
const cdp = await page.context().newCDPSession(page)
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p[0], y: p[1] }] })
await page.waitForTimeout(1000)
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
await touch(page, [[await at(100, 300), await at(280, 350)]])
await touch(page, [[await at(170, 300), await at(90, 300)], [await at(220, 300), await at(300, 300)]])
check((await pressed(page)) === 'Cozinha', 'tocar, segurar, girar e pinçar não trocam de cômodo')

await choose('Casa toda')
check(Math.abs((await data('angle')) - start.angle) <= 0.01 && Math.abs((await data('distance')) - start.distance) <= 0.01, 'Casa toda volta à vista de abertura')
check((await page.evaluate((k) => localStorage.getItem(k), KEY)) === saved && (await button('Desfazer').isDisabled()), 'não muda a casa nem o desfazer')
check(JSON.stringify(await stage()) === JSON.stringify(box), 'o desenho não muda de tamanho')

// Interromper e trocar no meio do caminho
await button('Cozinha').click()
await page.waitForTimeout(100)
await page.touchscreen.tap(...p)
const stopped = +(await data('distance'))
await page.waitForTimeout(500)
check((await data('moving')) === '' && +(await data('distance')) === stopped && stopped > near * 1.05, `um dedo interrompe o movimento (${stopped})`)
await button('Cozinha').click()
await page.waitForTimeout(100)
await choose('Quarto')
check((await data('target')) === '1.75,1.75', 'outra escolha no meio do caminho termina na segunda')

await button('Backup').click()
await button('Backup').click()
check((await pressed(page)) === 'Quarto', 'o backup mantém a escolha')
await button('2D').click()
await page.locator('.plan').waitFor()
await button('3D').click()
await page.waitForFunction(() => document.querySelector('canvas')?.dataset.distance > 1)
check((await pressed(page)) === 'Casa toda', 'voltar do 2D abre na casa toda')
check(s.errors.length === 0, `sem erros no console ${s.errors}`)
await s.browser.close()

// Menos movimento: chega de uma vez
const calm = await open(390, 844, house, { reducedMotion: 'reduce' })
await calm.button('Cozinha').click()
check((await calm.data('frames')) === null && (await calm.data('target')) === '9.25,1.75', 'sem quadros intermediários')
await calm.browser.close()

// Barra cheia, cômodo composto e desfazer
const many = {
  rooms: Array.from({ length: 8 }, (_, i) => room(`r${i + 1}`, `Cômodo ${i + 1}`, i * 250, 0, 250, 300)),
  openings: [], furniture: [], links: [{ a: 'r1', b: 'r2', kind: 'merged' }],
}
const m = await open(360, 640, many)
const bar = m.page.locator('[aria-label="Cômodos"] .row.scroll')
check((await m.page.locator('[aria-label="Cômodos"] button').count()) === 8, 'pedaços juntados têm um botão só')
check((await m.page.locator('[aria-label="Cômodos"] button').evaluateAll((all) => all.map((b) => b.getBoundingClientRect().height))).every((h) => h >= 44), 'botões de 44 px')
check(await bar.evaluate((el) => el.scrollWidth > el.clientWidth && document.documentElement.scrollWidth <= innerWidth), 'a barra rola, a página não')
const scrollBox = await bar.boundingBox()
await touch(m.page, [[[300, scrollBox.y + 22], [60, scrollBox.y + 22]]])
await m.page.waitForTimeout(400)
check((await pressed(m.page)) === 'Casa toda' && (await bar.evaluate((el) => el.scrollLeft)) > 0, 'rolar a barra não aciona botão')
await m.choose('Cômodo 8')
const chosen = await m.page.locator('[aria-label="Cômodos"] [aria-pressed="true"]').boundingBox()
check(chosen.x >= -1 && chosen.x + chosen.width <= 361, 'o escolhido fica visível')
await m.browser.close()

// Desfazer: mudar medida mantém a escolha; remover o cômodo volta à casa toda
const u = await open(390, 844, house)
await u.button('2D').click()
await u.button('Planta').click()
await u.button('Novo cômodo').click()
await u.page.getByLabel('Largura (cm)').fill('420')
await u.page.getByLabel('Largura (cm)').press('Enter')
await u.button('3D').click()
await u.page.waitForFunction(() => document.querySelector('canvas')?.dataset.distance > 1)
const added = (await u.page.locator('[aria-label="Cômodos"] button').allTextContents()).at(-1)
await u.choose(added)
const camera = [await u.data('distance'), await u.data('target')].join()
await u.button('Desfazer').click()
check((await pressed(u.page)) === added && [await u.data('distance'), await u.data('target')].join() === camera, 'desfazer uma medida mantém escolha e câmera')
await u.button('Desfazer').click()
check((await pressed(u.page)) === 'Casa toda' && [await u.data('distance'), await u.data('target')].join() === camera, 'remover o escolhido destaca a casa toda sem mover a câmera')
await u.browser.close()

const empty = await open(390, 844, { rooms: [], openings: [], furniture: [] })
check((await empty.page.locator('[aria-label="Cômodos"] button').allTextContents()).join() === 'Casa toda' && empty.errors.length === 0, 'sem cômodos, só Casa toda e nenhum erro')
await empty.browser.close()
