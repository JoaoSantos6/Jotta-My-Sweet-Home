import { check, phone, touch } from './helpers.mjs'

const KEY = 'jotta-my-sweet-home:casa'

async function open(width, height, house) {
  const session = await phone(width, height)
  const { page } = session
  if (house) {
    await page.evaluate(([k, h]) => localStorage.setItem(k, JSON.stringify(h)), [KEY, house])
    await page.reload()
  }
  const button = (name) => page.getByRole('button', { name, exact: true })
  const canvas = page.getByLabel('Casa em 3D')
  const data = (name) => canvas.getAttribute(`data-${name}`)
  const show3d = async () => {
    await button('3D').click()
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.distance > 1)
    await page.waitForTimeout(200)
  }
  const stage = () => page.locator('.stage').boundingBox()
  /** Onde um ponto da casa (cm; h é a altura) aparece na tela. */
  const project = async (x, y, h) => {
    const m = (await data('view')).split(',').map(Number)
    const area = await stage()
    const at = (row) => m[row] * (x / 100) + m[row + 4] * (h / 100) + m[row + 8] * (y / 100) + m[row + 12]
    return [area.x + ((at(0) / at(3) + 1) / 2) * area.width, area.y + ((1 - at(1) / at(3)) / 2) * area.height]
  }
  const camera = async () => [await data('eye'), await data('target')].join()
  const picked = () => data('picked')
  const tap = async (point) => {
    await page.touchscreen.tap(...point)
    await page.waitForTimeout(100)
  }
  return { ...session, button, data, show3d, stage, project, camera, picked, tap }
}

const s = await open(390, 844)
const { page, button, project, camera, picked, tap, stage } = s
await s.show3d()
const saved = await page.evaluate((k) => localStorage.getItem(k), KEY)
const size = await stage()
// Sofá da casa de exemplo (m2) e cama (m14)
const sofa = await project(50, 250, 45)
const bed = await project(100, 550, 55)
const before = await camera()
await tap(sofa)
check((await picked()) === 'm2' && (await page.getByRole('heading', { name: 'Sofá' }).isVisible()), 'tocar no sofá o escolhe e mostra o nome')
check((await camera()) === before, 'a câmera não mexe')
check((await page.evaluate((k) => localStorage.getItem(k), KEY)) === saved && (await button('Desfazer').isDisabled()), 'a casa e o desfazer não mudam')
check(!(await button('Casa toda').isVisible()) && JSON.stringify(await stage()) === JSON.stringify(size), 'o painel troca e o desenho não muda de tamanho')
await tap(bed)
check((await picked()) === 'm14', 'tocar em outro móvel troca a escolha')
await button('Concluir').click()
check((await picked()) === '' && (await button('Casa toda').getAttribute('aria-pressed')) === 'true', 'Concluir devolve a barra')

/** Gestos a partir do sofá que não podem escolher nada. */
const gestures = async () => {
  const [x, y] = await project(50, 250, 45)
  await touch(page, [[[x, y], [x + 9, y]]])
  await touch(page, [[[x, y], [x + 90, y + 20]]])
  await button('Enquadrar').click()
  await touch(page, [[[x - 10, y], [x - 50, y]], [[x + 10, y], [x + 50, y]]])
  await button('Enquadrar').click()
  await touch(page, [[[x, y], [x + 40, y + 40]], [[x + 60, y], [x + 100, y + 40]]])
  await button('Enquadrar').click()
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await page.waitForTimeout(700)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await touch(page, [[[x, y], [x, y]], [[x + 60, y], [x + 60, y]]], 1)
  await button('Enquadrar').click()
}
await gestures()
check((await picked()) === '', 'girar, pinçar, deslocar, arrastar 9 px, segurar e dois dedos não escolhem')
await tap(sofa)
await gestures()
check((await picked()) === 'm2', 'com um escolhido, os gestos e Enquadrar mantêm a escolha')
const [x, y] = sofa
await button('Concluir').click()
await touch(page, [[[x, y], [x + 6, y]]], 2)
check((await picked()) === 'm2' && (await camera()) === before, 'um tremor de 6 px ainda é toque e não gira a câmera')

// Segundo dedo fora do desenho também anula o toque
await button('Concluir').click()
await touch(page, [[sofa, sofa], [[195, 800], [195, 800]]], 1)
check((await picked()) === '', 'um segundo dedo no painel anula o toque')
await tap(sofa)

// Fora de qualquer móvel
await tap([20, size.y + size.height - 20])
check((await picked()) === '', 'tocar no fundo encerra a escolha')

// Toque durante o movimento só para a câmera
await button('Sala').click()
await page.waitForTimeout(80)
await page.touchscreen.tap(195, size.y + size.height / 2)
await page.waitForTimeout(500)
check((await picked()) === '' && (await s.data('moving')) === '', 'tocar durante o movimento apenas o interrompe')
await button('Sala').click()
await page.waitForTimeout(700)
await tap(await project(50, 250, 45))
await button('Concluir').click()
check((await button('Sala').getAttribute('aria-pressed')) === 'true', 'Concluir mantém o cômodo destacado')

await button('Backup').click()
await tap(await project(50, 250, 45))
check((await picked()) === '', 'com o backup aberto, o toque não escolhe')
await button('Backup').click()

await tap(await project(50, 250, 45))
await button('2D').click()
await page.locator('.plan').waitFor()
check((await page.locator('.furniture.selected').count()) === 0, 'a seleção do 2D não muda')
await s.show3d()
check((await picked()) === '', 'o 3D abre sem móvel escolhido')
check(s.errors.length === 0, `sem erros no console ${s.errors}`)
await s.browser.close()

// Desfazer a criação e refazer a remoção do escolhido
const u = await open(360, 640, { rooms: [{ id: 'r1', name: 'Sala', x: 0, y: 0, width: 400, depth: 400 }], openings: [], furniture: [] })
await u.button('Sofá').click()
await u.show3d()
const size360 = await u.stage()
await u.tap(await u.project(200, 200, 45))
check((await u.picked()) === 'm1' && JSON.stringify(await u.stage()) === JSON.stringify(size360), 'em 360 × 640 o desenho não muda de tamanho')
await u.button('Desfazer').click()
check((await u.picked()) === '' && (await u.button('Casa toda').isVisible()), 'desfazer a criação devolve a barra')
await u.button('Refazer').click()
await u.button('2D').click()
await u.button('Móveis').click().catch(() => {})
await u.page.locator('.furniture').first().click()
await u.button('Remover').click()
await u.button('Desfazer').click()
await u.show3d()
await u.tap(await u.project(200, 200, 45))
await u.button('Refazer').click()
check((await u.picked()) === '' && (await u.button('Casa toda').isVisible()), 'refazer a remoção devolve a barra')
await u.browser.close()

// Sem toque: o mouse segue a mesma regra
const m = await open(1000, 800)
await m.show3d()
const spot = await m.project(50, 250, 45)
await m.page.mouse.move(...spot)
await m.page.mouse.down()
await m.page.mouse.move(spot[0] + 60, spot[1], { steps: 5 })
await m.page.mouse.up()
check((await m.picked()) === '', 'arrastar com o mouse não escolhe')
await m.button('Enquadrar').click()
await m.page.mouse.click(...(await m.project(50, 250, 45)))
check((await m.picked()) === 'm2', 'clicar escolhe')
await m.browser.close()
