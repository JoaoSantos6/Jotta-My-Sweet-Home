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
const button = (name) => page.getByRole('button', { name, exact: true })
const data = (name) => page.getByLabel('Casa em 3D').getAttribute(`data-${name}`)
const list = async (name) => (await data(name)).split(',').map(Number)
const area = await page.locator('.stage').boundingBox()

/** Onde um ponto do piso (em metros) aparece na tela. */
const project = async ([x, z]) => {
  const m = await list('view')
  const at = (row) => m[row] * x + m[row + 8] * z + m[row + 12]
  const w = at(3)
  return [area.x + ((at(0) / w + 1) / 2) * area.width, area.y + ((1 - at(1) / w) / 2) * area.height]
}
const far = async ([x, z]) => {
  const [ex, ey, ez] = await list('eye')
  return Math.hypot(ex - x, ey, ez - z)
}
const pinch = ([x, y], from, to) => touch(page, [[[x - from, y], [x - to, y]], [[x + from, y], [x + to, y]]])
const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= 5
const kitchen = [9.25, 1.75]
const point = [9.6, 2.2]

const distance = await far(point)
const spot = await project(point)
await pinch(spot, 15, 40)
await pinch(spot, 15, 40)
check(near(await project(point), spot), `duas pinças mantêm o ponto entre os dedos (${await project(point)} ≈ ${spot})`)
check((await far(point)) < distance / 2, 'e chegam a menos da metade da distância')
for (let turn = 0; turn < 4; turn++) {
  await touch(page, [[[60, area.y + 450], [250, area.y + 450]]])
  const [x, y] = await project(kitchen)
  check(x >= area.x && x <= area.x + area.width && y >= area.y && y <= area.y + area.height, `giro ${turn + 1}: a cozinha continua na tela`)
}

await button('Casa toda').click()
await page.waitForTimeout(700)
const spread = await project(point)
const start = await far(point)
await pinch(spread, 60, 30)
check(near(await project(point), spread) && (await far(point)) > start * 1.3, 'fechar os dedos afasta mantendo o ponto')

await button('Cozinha').click()
await page.waitForTimeout(700)
const off = [8.3, 0.6]
const before = await project(off)
await pinch(before, 15, 35)
check(near(await project(off), before), 'com a Cozinha escolhida, o ponto entre os dedos também fica')
check((await button('Cozinha').getAttribute('aria-pressed')) === 'true', 'e a escolha não muda')

await button('Enquadrar').click()
const cursor = await project(off)
const wheelFrom = await far(off)
await page.mouse.move(...cursor)
await page.mouse.wheel(0, -300)
await page.waitForTimeout(200)
check(near(await project(off), cursor) && (await far(off)) < wheelFrom, 'a roda aproxima o ponto sob o cursor')

await button('Casa toda').click()
await page.waitForTimeout(700)
const still = await data('distance')
await touch(page, [[[120, area.y + 300], [220, area.y + 300]]])
check((await data('distance')) === still, 'um dedo gira sem mudar a distância')
const here = await project(kitchen)
await touch(page, [[[150, area.y + 280], [190, area.y + 320]], [[250, area.y + 280], [290, area.y + 320]]])
const there = await project(kitchen)
check(there[0] > here[0] + 10 && there[1] > here[1] + 10, 'dois dedos levam o desenho junto, como antes')
// Pinças repetidas na base do desenho, inclusive com a câmera quase deitada: nunca abaixo do piso
const low = [195, area.y + area.height - 40]
for (const tilt of [0, 3]) {
  await button('Casa toda').click()
  await page.waitForTimeout(700)
  for (let i = 0; i < tilt; i++) await touch(page, [[[195, area.y + 420], [195, area.y + 120]]])
  for (let i = 0; i < 5; i++) await pinch(low, 15, 40)
  check((await list('eye'))[1] > 0, `câmera acima do piso (${(await list('eye'))[1]} m)`)
}
check(errors.length === 0, `sem erros no console ${errors}`)
await browser.close()
