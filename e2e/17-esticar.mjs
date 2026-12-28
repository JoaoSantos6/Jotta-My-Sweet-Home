import { check, phone } from './helpers.mjs'

const { browser, page, errors } = await phone(360, 640)
const button = (name) => page.getByRole('button', { name, exact: true })
const house = () => page.evaluate(() => JSON.parse(localStorage.getItem('jotta-my-sweet-home:casa')))
const view = async () => {
  await page.waitForTimeout(200)
  return [await page.locator('.plan > g').getAttribute('transform'), JSON.stringify(await page.locator('.stage').boundingBox())].join()
}
const type = async (name, value) => {
  await page.getByLabel(name).fill(value)
  await page.getByLabel(name).press('Enter')
}
const load = async (value) => {
  await page.evaluate((h) => localStorage.setItem('jotta-my-sweet-home:casa', JSON.stringify(h)), value)
  await page.reload()
  await button('Planta').click()
}
const room = (id, name, x, y, width, depth) => ({ id, name, x, y, width, depth })
const open = (a, b) => ({ a, b, kind: 'open' })
const stretch = page.getByRole('button', { name: /^Esticar / })

await load({
  rooms: [
    room('a', 'A', 0, 0, 300, 300), room('b', 'B', 300, 0, 250, 300), room('c', 'C', 550, 0, 300, 200), room('d', 'D', 0, 300, 200, 300),
    room('e', 'E', 200, 300, 400, 150), room('f', 'F', 600, 300, 250, 300), room('g', 'G', 200, 450, 400, 150), room('h', 'H', 550, 200, 300, 100),
  ],
  openings: [], furniture: [],
})
await button('E').click()
const still = await view()
await type('Largura (cm)', '440')
const count = await stretch.count()
check(count > 0, `oferece esticar (${count})`)
check((await view()) === still, 'a vista e o tamanho da planta não mudam')
const sizes = await stretch.evaluateAll((all) => all.map((b) => ({ h: b.getBoundingClientRect().height, svg: !!b.querySelector('svg') })))
check(sizes.every((s) => s.h >= 44 && s.svg), 'botões de 44 px com ícone')
await page.screenshot({ path: process.env.SHOT_ESTICAR ?? '/dev/null', type: 'png' })
// Trocar a seleção e voltar mantém
await button('Concluir').click()
await button('E').click()
check((await stretch.count()) === count, 'continuam depois de trocar a seleção')
const before = await house()
await stretch.first().click()
check((await stretch.count()) === count - 1 && JSON.stringify(await house()) !== JSON.stringify(before), 'esticar resolve um par')
check((await view()) === still, 'esticar não muda a vista')
await button('Desfazer').click()
check(JSON.stringify(await house()) === JSON.stringify(before) && (await stretch.count()) === 0, 'um toque desfaz o esticar e apaga os avisos')
await button('Desfazer').click()
check((await house()).rooms[4].width === 400, 'outro toque desfaz a medida')

// Dois pares de uma vez: esticar um mantém o outro, e tudo se lê em 360 × 640
await load({"rooms":[{"id":"r1","name":"N1","x":0,"y":0,"width":300,"depth":250,"lead":true},{"id":"r2","name":"N2","x":0,"y":250,"width":250,"depth":100},{"id":"r3","name":"N3","x":90,"y":350,"width":400,"depth":100},{"id":"r4","name":"N4","x":-10,"y":350,"width":100,"depth":150},{"id":"r5","name":"N5","x":300,"y":-60,"width":400,"depth":100}],"openings":[{"id":"o0","kind":"window","roomId":"r1","side":"left","offset":29,"width":120},{"id":"o1","kind":"door","roomId":"r2","side":"left","offset":0,"width":95},{"id":"o2","kind":"door","roomId":"r4","side":"right","offset":5,"width":90},{"id":"o4","kind":"door","roomId":"r5","side":"right","offset":5,"width":90},{"id":"o6","kind":"window","roomId":"r3","side":"top","offset":16,"width":110},{"id":"o7","kind":"window","roomId":"r4","side":"top","offset":15,"width":80}],"furniture":[],"links":[{"a":"r1","b":"r5","kind":"merged"},{"a":"r2","b":"r1","kind":"open"}]})
await page.getByRole('button', { name: /^N1/ }).click()
await type('Profund. (cm)', '230')
check((await stretch.count()) === 2, `dois pares, dois botões (${await stretch.count()})`)
const panel = page.locator('.status .returned')
const phrases = panel.locator('span.warning')
check((await phrases.count()) === 2, 'uma frase para cada par')
for (const item of [...(await stretch.all()), ...(await phrases.all())]) {
  await item.scrollIntoViewIfNeeded()
  const [box, area] = [await item.boundingBox(), await panel.boundingBox()]
  check(box.y >= area.y - 1 && box.y + box.height <= area.y + area.height + 1 && box.x >= 0 && box.x + box.width <= 360, 'botão ou frase inteiros, rolando se preciso')
}
check((await stretch.evaluateAll((all) => all.map((b) => b.getBoundingClientRect().height))).every((h) => h >= 44), 'os dois com 44 px')
await page.screenshot({ path: process.env.SHOT_DOIS ?? '/dev/null', type: 'png' })
const remaining = await phrases.nth(1).textContent()
await stretch.first().click()
// Quem estica no par que sobrou pode mudar: o primeiro cômodo agora ocupa parte do caminho.
check((await stretch.count()) === 1 && (await phrases.count()) === 1 && (await phrases.first().textContent()) === remaining, 'esticar um mantém o outro')

// Sem solução: frase e caminho de volta
await load({
  rooms: [room('r1', 'A', 0, 0, 210, 210), room('r2', 'T', 0, -100, 60, 100), room('r3', 'U', 150, -100, 60, 100)],
  openings: [], furniture: [], links: [open('r1', 'r2'), open('r1', 'r3')],
})
await button('A').click()
await type('Largura (cm)', '60')
check(await page.getByText('A parede entre A e U voltou: os dois deixaram de se encostar.').isVisible(), 'frase da parede que voltou')
check((await stretch.count()) === 0 && (await page.getByText('Não há como encostar sem mexer em outro cômodo.').isVisible()), 'sem botão, diz para desfazer')
check(errors.length === 0, `sem erros no console ${errors}`)
await browser.close()
