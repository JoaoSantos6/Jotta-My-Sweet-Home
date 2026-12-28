import { check, phone, touch } from './helpers.mjs'

for (const scheme of ['light', 'dark']) {
  const { browser, page, errors } = await phone(360, 640, { colorScheme: scheme })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const row = () => page.locator('.links button').allTextContents()
  const links = async () => (await page.evaluate(() => JSON.parse(localStorage.getItem('jotta-my-sweet-home:casa')))).links ?? []
  const screen = (x, y) =>
    page.locator('.plan > g').evaluate((g, [x, y]) => {
      const p = new DOMPoint(x, y).matrixTransform(g.getScreenCTM())
      return [p.x, p.y]
    }, [x, y])
  const tap = async (x, y) => page.touchscreen.tap(...(await screen(x, y)))

  await button('Planta').click()
  await button('Sala').click()
  check((await row()).join() === 'Abrir para Cozinha,Juntar com Cozinha,Abrir para Banheiro,Juntar com Banheiro,Abrir para Quarto,Juntar com Quarto,Abrir para Escritório,Juntar com Escritório', `${scheme}: vizinho com parede: abrir e juntar`)
  check((await page.locator('.links button svg').count()) === 8, 'cada botão tem ícone')
  await button('Abrir para Cozinha').click()
  check((await row())[0] === 'Dividir de Cozinha' && !(await row()).includes('Abrir para Cozinha'), 'vizinho aberto: dividir vem primeiro')

  const ratio = await page.locator('.split').first().evaluate((el) => {
    const lum = (c) => {
      const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const s = getComputedStyle(el)
    const [hi, lo] = [lum(s.color), lum(s.backgroundColor)].sort((a, b) => b - a)
    return { ratio: (hi + 0.05) / (lo + 0.05), background: s.backgroundColor, others: getComputedStyle(el.parentElement.querySelector('button:not(.split)')).backgroundColor }
  })
  check(ratio.ratio >= 4.5 && ratio.background !== ratio.others, `destaque com contraste ${ratio.ratio.toFixed(1)}`)
  const sizes = await page.locator('.links button').evaluateAll((all) => all.map((b) => b.getBoundingClientRect().height))
  check(sizes.every((h) => h >= 44) && (await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)), '360 px: 44 px e sem rolagem lateral')

  await button('Concluir').click()
  await button('Enquadrar').click()
  await tap(420, 190)
  check(await page.getByRole('heading', { name: 'Sala e Cozinha: sem parede' }).isVisible(), 'tocar na linha tracejada abre o painel')
  await button('Concluir').click()
  check((await links()).length === 1 && (await button('Novo cômodo').isVisible()), 'concluir só fecha')
  await button('Enquadrar').click()
  await tap(420, 190)
  await button('Dividir').click()
  check((await links()).length === 0 && (await page.getByLabel('Nome do cômodo').inputValue()) === 'Sala', 'dividir devolve a parede e seleciona o primeiro')
  await button('Desfazer').click()
  check((await links()).length === 1, 'um toque desfaz')
  await button('Concluir').click()
  await button('Enquadrar').click()
  await tap(420, 190)
  await button('Juntar').click()
  check((await links())[0].kind === 'merged' && (await page.getByLabel('Nome do cômodo').inputValue()) === 'Sala', 'juntar pelo painel da linha')
  check((await row())[0] === 'Separar este pedaço', 'pedaço composto: separar em destaque')
  await button('Desfazer').click()
  check((await links())[0].kind === 'open', 'um toque desfaz o juntar')

  // Com o cômodo selecionado, arrastar a partir da linha o move (SPEC-004)
  await button('Concluir').click()
  await button('Sala').click()
  await button('Enquadrar').click()
  await page.waitForTimeout(200)
  const before = await page.locator('[data-room=r1]').getAttribute('x')
  await touch(page, [[await screen(421, 190), await screen(421, -110)]])
  check((await page.locator('[data-room=r1]').getAttribute('x')) === before && (await page.locator('[data-room=r2]').getAttribute('y')) !== '0', 'arrastar da linha move o cômodo')
  check(errors.length === 0, `sem erros no console ${errors}`)
  await page.screenshot({ path: process.env.SHOT_D ?? '/dev/null', type: 'png' })
  await browser.close()
}
