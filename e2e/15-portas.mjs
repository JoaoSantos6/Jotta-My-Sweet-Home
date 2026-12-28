import { check, phone } from './helpers.mjs'

const { browser, page, errors } = await phone(360, 640)
const button = (name) => page.getByRole('button', { name, exact: true })
const arc = (id) => page.locator(`[data-opening=${id}] path`).getAttribute('d')

await button('Planta').click()
await button('Enquadrar').click()
// o1 fica numa parede vertical; o4, numa horizontal
for (const id of ['o1', 'o4']) {
  await page.locator(`[data-opening=${id}] .hit`).tap()
  const seen = new Set([await arc(id)])
  for (const name of ['Trocar dobradiça', 'Abrir para fora', 'Trocar dobradiça']) {
    await button(name).click()
    seen.add(await arc(id))
  }
  check(seen.size === 4, `${id}: quatro posições diferentes no desenho`)
  const last = await arc(id)
  await button('Abrir para dentro').click()
  await button('Desfazer').click()
  check((await arc(id)) === last, `${id}: um toque desfaz`)
  const sizes = await page.getByRole('group', { name: 'Para onde a porta abre' }).locator('button').evaluateAll((all) =>
    all.map((b) => ({ h: b.getBoundingClientRect().height, cut: b.scrollWidth > b.clientWidth, icon: !!b.querySelector('svg') })))
  check(sizes.length === 2 && sizes.every((s) => s.h >= 44 && !s.cut && s.icon), `${id}: botões de 44 px, com ícone e sem corte`)
  await page.screenshot({ path: process.env.SHOT_PORTA ?? '/dev/null', type: 'png' })
  await button('Concluir').click()
  await button('Concluir').click()
  await button('Enquadrar').click()
}
await page.locator('[data-opening=o6] .hit').tap()
check((await button('Trocar dobradiça').count()) === 0, 'janela não tem botões de direção')
check(errors.length === 0, `sem erros no console ${errors}`)
await browser.close()

{
  const { browser, page, errors } = await phone(360, 640)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const openings = async () => (await page.evaluate(() => JSON.parse(localStorage.getItem('jotta-my-sweet-home:casa')))).openings
  const tap = async (x, y) => {
    const [sx, sy] = await page.locator('.plan > g').evaluate((g, [x, y]) => {
      const p = new DOMPoint(x, y).matrixTransform(g.getScreenCTM())
      return [p.x, p.y]
    }, [x, y])
    await page.touchscreen.tap(sx, sy)
  }
  await button('Planta').click()
  await button('+ Porta de correr').click()
  await page.getByRole('heading', { name: 'Toque na parede onde quer a porta de correr' }).waitFor()
  await page.waitForTimeout(200)
  await tap(500, 700)
  await page.getByRole('heading', { name: /^Porta de correr: / }).waitFor()
  const made = (await openings()).at(-1)
  check(made.sliding === true && made.width === 160, 'nasce de correr com 160 cm')
  const leaves = page.locator(`[data-opening=${made.id}] path`)
  const windowPath = await page.locator('[data-opening=o6] path').getAttribute('d')
  check((await leaves.getAttribute('class')) === 'leaves' && !(await leaves.getAttribute('d')).includes('A') && (await leaves.getAttribute('d')) !== windowPath, 'duas folhas, sem arco, diferente da janela')
  check((await button('Trocar dobradiça').count()) === 0, 'de correr não mostra os botões de direção')
  await page.waitForTimeout(200)
  await page.screenshot({ path: process.env.SHOT_CORRER ?? '/dev/null', type: 'png' })
  await button('De abrir').click()
  check((await openings()).at(-1).width === 160 && (await button('Trocar dobradiça').count()) === 1, 'vira de abrir com a mesma largura')
  await button('Desfazer').click()
  check((await openings()).at(-1).sliding === true, 'um toque desfaz a troca')
  await button('3D').click()
  await page.locator('.stage canvas').waitFor()
  await page.waitForTimeout(800)
  await page.screenshot({ path: process.env.SHOT_3D ?? '/dev/null', type: 'png' })
  check(errors.length === 0, `sem erros no console ${errors}`)
  await browser.close()
}
