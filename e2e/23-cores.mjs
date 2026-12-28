import { check, phone, touch } from './helpers.mjs'

const KEY = 'jotta-my-sweet-home:casa'

for (const [width, height] of [[390, 844], [360, 640]]) {
  const { browser, page, errors } = await phone(width, height)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const data = (name) => page.getByLabel('Casa em 3D').getAttribute(`data-${name}`)
  const stage = () => page.locator('.stage').boundingBox()
  const tone = async (id) => (await data('tones')).split(',').find((t) => t.startsWith(`${id}=`)).split('=')[1]
  const color = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null')?.furniture.find((f) => f.id === 'm2').color, KEY)
  const plan = () => page.locator('.plan').innerHTML()
  const show3d = async () => {
    await button('3D').click()
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.distance > 1)
    await page.waitForTimeout(200)
  }
  const pickSofa = async () => {
    const m = (await data('view')).split(',').map(Number)
    const area = await stage()
    const at = (row) => m[row] * 0.5 + m[row + 4] * 0.45 + m[row + 8] * 2.5 + m[row + 12]
    await page.touchscreen.tap(area.x + ((at(0) / at(3) + 1) / 2) * area.width, area.y + ((1 - at(1) / at(3)) / 2) * area.height)
    await page.waitForTimeout(100)
  }

  await page.waitForTimeout(300)
  const flat = await plan()
  await show3d()
  const size = await stage()
  await pickSofa()
  const row = page.getByRole('group', { name: 'Cor do móvel' })
  const names = await row.locator('button').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label')))
  check(names.join() === 'Original,Branco,Bege,Cinza,Grafite,Preto,Madeira clara,Madeira escura,Azul,Verde,Mostarda,Terracota,Vinho,Rosa', `Original e as 13 cores (${width})`)
  const sizes = await row.locator('button').evaluateAll((all) => all.map((b) => [b.offsetWidth, b.offsetHeight]))
  check(sizes.every(([w, h]) => w >= 44 && h >= 44), 'botões de 44 × 44 px')
  check((await button('Original').getAttribute('aria-pressed')) === 'true' && (await button('Original').textContent()) === '✓' && (await page.getByText('Cor: Original').isVisible()), 'a atual tem marca e nome')
  const others = (await data('tones')).split(',').filter((t) => !t.startsWith('m2='))
  const camera = await data('eye')

  // Rolar a fileira não troca a cor
  const box = await row.boundingBox()
  await touch(page, [[[box.x + box.width - 30, box.y + box.height / 2], [box.x + 30, box.y + box.height / 2]]])
  await page.waitForTimeout(400)
  check((await row.evaluate((el) => el.scrollLeft)) > 0 && (await color()) === undefined && (await tone('m2')) === '5f86c9', 'rolar não troca a cor')

  await button('Verde').click()
  check((await tone('m2')) === '5e8f6b' && (await color()) === 'green' && (await page.getByText('Cor: Verde').isVisible()), 'o sofá fica verde e a cor é salva')
  check((await data('tones')).split(',').filter((t) => !t.startsWith('m2=')).join() === others.join(), 'só o sofá muda')
  check((await data('eye')) === camera && (await data('picked')) === 'm2', 'câmera parada e painel aberto')
  check(JSON.stringify(await stage()) === JSON.stringify(size), 'o desenho não muda de tamanho')

  await button('Verde').click()
  await button('Rosa').click()
  await button('Desfazer').click()
  check((await color()) === 'green', 'cada troca é um passo; repetir a atual não cria outro')
  await button('Desfazer').click()
  check((await color()) === undefined && (await button('Desfazer').isDisabled()), 'o primeiro desfazer volta à original')
  await button('Refazer').click()
  await button('Original').click()
  check((await color()) === undefined && (await tone('m2')) === '5f86c9', 'Original volta ao tom de antes')

  await button('Vinho').click()
  await page.reload()
  await page.waitForTimeout(300)
  check((await color()) === 'wine' && (await plan()) === flat, 'recarregar mantém a cor e o 2D fica igual')
  await show3d()
  check((await tone('m2')) === 'a83a44', 'o 3D abre com a cor')
  await pickSofa()
  const chosen = await button('Vinho').boundingBox()
  check(chosen.x >= -1 && chosen.x + chosen.width <= width + 1, 'a cor atual está visível ao abrir')
  if (process.env.SHOT_CORES) await page.screenshot({ path: `${process.env.SHOT_CORES}${width}.png` })
  check(errors.length === 0, `sem erros no console ${errors}`)
  await browser.close()
}
