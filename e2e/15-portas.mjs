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
