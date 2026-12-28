import { check, phone, touch } from './helpers.mjs'

for (const [w, h] of [[390, 844], [360, 640]]) {
  const { browser, page, errors } = await phone(w, h)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('jotta-my-sweet-home:casa')))
  const dpad = () => page.locator('.dpad')
  const arrow = (name) => button(`Mover para ${name}`)
  const center = async (locator) => {
    const b = await locator.boundingBox()
    return [b.x + b.width / 2, b.y + b.height / 2]
  }

  check((await dpad().count()) === 0, `${w}: sem seleção não há setas`)
  await button('Planta').click()
  await button('Sala').click()
  check(await dpad().isVisible(), 'cômodo selecionado mostra as setas')
  await arrow('direita').tap()
  check((await saved()).rooms[0].x === 1, 'um toque anda 1 cm')
  await page.locator('.dpad .step').tap()
  await page.locator('.dpad .step').tap()
  await arrow('baixo').tap()
  check((await saved()).rooms[0].y === 10, 'passo de 10 cm')

  const boxes = await page.locator('.dpad button').evaluateAll((all) => all.map((b) => b.getBoundingClientRect().toJSON()))
  const toolbar = await page.locator('.tools').boundingBox()
  check(boxes.every((b) => b.width >= 44 && b.height >= 44 && b.top >= toolbar.y + toolbar.height), '44 px e sem cobrir os botões do alto')

  // Segurar repete, e volta com um toque
  const cdp = await page.context().newCDPSession(page)
  const [x, y] = await center(arrow('direita'))
  const before = (await saved()).rooms[0].x
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 0 }] })
  await page.waitForTimeout(1000)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const after = (await saved()).rooms[0].x
  check(after - before >= 20, `segurar anda vários passos (${after - before} cm)`)
  await page.waitForTimeout(400)
  check((await saved()).rooms[0].x === after, 'soltar para')
  await button('Desfazer').click()
  check((await saved()).rooms[0].x === before, 'um toque desfaz a segurada inteira')

  // Uma seta por vez: o segundo dedo é ignorado
  const [x2, y2] = await center(arrow('baixo'))
  const start = (await saved()).rooms[0]
  const one = { x, y, id: 0 }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [one] })
  await page.waitForTimeout(600)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [one, { x: x2, y: y2, id: 1 }] })
  await page.waitForTimeout(400)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const end = (await saved()).rooms[0]
  check(end.x > start.x && end.y === start.y, 'o segundo dedo não mistura direções')

  // O passo vale até fechar; somem com porta, colocação, Backup e 3D
  await button('+ Porta').click()
  check((await dpad().count()) === 0, 'colocando uma abertura não há setas')
  await button('Cancelar').click()
  check((await page.locator('.dpad .step').textContent()) === '10 cm', 'o passo se mantém')
  await button('Backup').click()
  check((await dpad().count()) === 0, 'com o Backup aberto não há setas')
  await button('Backup').click()
  await button('3D').click()
  check((await dpad().count()) === 0, 'no 3D não há setas')
  await button('2D').click()
  await button('Planta').click()
  await button('Concluir').click().catch(() => {})
  await button('Enquadrar').click()
  await page.locator('[data-opening=o6] .hit').tap()
  check((await dpad().count()) === 0, 'porta ou janela selecionada não tem setas')
  await button('Concluir').click()
  await button('Concluir').click()

  // Item sob as setas: a vista se desloca, sem mudar o zoom; o arraste continua valendo
  await button('Enquadrar').click()
  const scale = () => page.locator('.plan > g').getAttribute('data-scale')
  const zoom = await scale()
  await button('Escritório').click()
  // a tela muda de tamanho com o painel, e só então a vista se ajusta
  await page.waitForTimeout(200)
  const room = await center(page.locator('[data-room=r5]'))
  const pad = await dpad().boundingBox()
  check(!(room[0] > pad.x && room[1] > pad.y) && (await scale()) === zoom, 'o centro do item fica fora das setas')
  const x0 = (await saved()).rooms[4].x
  await touch(page, [[room, [room[0] - 60, room[1]]]])
  check((await saved()).rooms[4].x !== x0, 'o arraste com o dedo continua funcionando')

  await button('Móveis').click()
  await button('Enquadrar').click()
  await page.locator('[data-furniture=m21]').tap()
  await page.waitForTimeout(200)
  if (await dpad().count()) {
    const f = (await saved()).furniture
    await arrow('esquerda').tap()
    const g = (await saved()).furniture
    check(g.filter((m, i) => m.x === f[i].x - 10 && m.y === f[i].y).length === 1, 'móvel anda o passo')
  } else check(false, 'móvel selecionado mostra as setas')
  check(errors.length === 0, `sem erros no console ${errors}`)
  await page.screenshot({ path: process.env.SHOT_P ?? '/dev/null', type: 'png' })
  await browser.close()
}
