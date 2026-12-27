import { check, phone } from './helpers.mjs'

const KEY = 'jotta-my-sweet-home:casa'
const room = (id, name, x, y, inner) => ({ id, name, x, y, width: inner + 10, depth: inner + 10 })

const { browser, page, errors } = await phone(360, 640)
const button = (name) => page.getByRole('button', { name, exact: true })
const field = (label) => page.getByLabel(label)
const type = async (label, value) => {
  await field(label).fill(value)
  await field(label).press('Enter')
}
const load = async (house) => {
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [KEY, JSON.stringify(house)])
  await page.reload()
  await button('Planta').click()
}
const panelHeight = () => page.locator('.panel').evaluate((el) => el.getBoundingClientRect().height)

/** Botões e aberturas visíveis menores que 44 px. */
const small = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('button, .structure .hit')]
      .map((el) => [el, el.getBoundingClientRect()])
      .filter(([, b]) => b.width > 0 && (b.width < 43.5 || b.height < 43.5))
      .map(([el, b]) => `${el.textContent || el.getAttribute('class')} ${b.width}×${b.height}`),
  )
const smallFont = () =>
  page.evaluate(() => [...document.querySelectorAll('input')].filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16).length)

// Nome de uma letra não deixa o botão estreito
await load({ rooms: [room('r1', 'A', 0, 0, 300)], openings: [], furniture: [] })
check((await small()).length === 0, `nome de uma letra: toque de 44 px ${await small()}`)
await page.evaluate(() => localStorage.clear())
await page.reload()

// Vão interno
await button('Planta').click()
await button('Novo cômodo').click()
check((await field('Largura (cm)').inputValue()) === '300', 'cômodo novo mostra 300 cm por dentro')
await type('Largura (cm)', '280')
await type('Largura (cm)', '300')
check(Number(await page.locator('[data-room=r6]').getAttribute('width')) === 310, '300 por dentro guarda 310 de eixo a eixo')
await type('Profund. (cm)', '1')
check((await field('Profund. (cm)').inputValue()) === '50', 'mínimo de 50 cm por dentro')
await button('Enquadrar').click()
check((await small()).length === 0, `cômodo: toque de 44 px ${await small()}`)
check((await smallFont()) === 0, 'campos com fonte de 16 px ou mais')

// "+ Janela", canto interno e limite de largura
await type('Profund. (cm)', '300')
check((await page.locator('.labels').textContent()).includes('3,00 m × 3,00 m'), 'rótulo mostra o vão interno')
/** Depois de "+ Porta" ou "+ Janela": toca no meio da parede de cima do cômodo. */
const tapTopWall = async (id) => {
  const b = await page.locator(`[data-room=${id}]`).boundingBox()
  await page.touchscreen.tap(b.x + b.width / 2, b.y + 2)
}
const openings = () => page.locator('.plan [data-opening]').count()
const before = await openings()
await button('+ Janela').click()
await tapTopWall('r6')
check((await openings()) === before + 1, '"+ Janela" adiciona uma janela')
await type('Da esquerda (cm)', '0')
const door = page.locator(`[data-opening=o${before + 1}]`)
check((await door.getAttribute('transform')) === 'translate(705 0)' && (await field('Da esquerda (cm)').inputValue()) === '0', 'distância 0 encosta no canto por dentro')
await type('Largura (cm)', '9999')
check((await field('Largura (cm)').inputValue()) === '300', 'largura não passa do vão interno')
await button('Concluir').click()
await type('Largura (cm)', '200')
await page.locator('.row.scroll .soft').first().click()
check((await field('Largura (cm)').inputValue()) === '200', 'encolher o cômodo encolhe a abertura')
check((await small()).length === 0, `abertura: toque de 44 px ${await small()}`)

// Aviso longo não muda a altura do painel
const long = 'Sala de estar e jantar integradas'
await load({ rooms: [room('r1', long, 0, 0, 300), room('r2', `${long} 2`, 0, 0, 300)], openings: [], furniture: [] })
await button(long).click()
const withWarning = await panelHeight()
check(await page.locator('.warning').isVisible(), 'mostra o aviso de sobreposição')
await button('Remover').click()
await button(`${long} 2`).click()
check((await panelHeight()) === withWarning, 'aviso longo não muda a altura do painel')

// Rótulo dentro de um cômodo de 100 × 100 cm, sozinho e com a casa inteira enquadrada
const inside = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('.labels text')].every((text) => {
      const t = text.getBoundingClientRect()
      const floors = [...document.querySelectorAll('.floor')].map((f) => f.getBoundingClientRect())
      return floors.some((f) => t.left >= f.left && t.right <= f.right && t.top >= f.top && t.bottom <= f.bottom)
    }),
  )
await load({ rooms: [room('r1', 'Despensa da área de serviço', 0, 0, 100)], openings: [], furniture: [] })
check((await page.locator('.labels text').count()) === 1 && (await inside()), 'rótulo não passa da borda do cômodo de 1 × 1 m')
await load({ rooms: [room('r1', 'Despensa da área de serviço', 0, 0, 100), room('r2', 'Sala', 110, 0, 600)], openings: [], furniture: [] })
check(await inside(), 'com um cômodo grande ao lado, os rótulos continuam dentro')

await load({ rooms: [room('r1', 'WWWWWWWWWWWWWWWW', 0, 0, 100)], openings: [], furniture: [] })
const clipped = await page.locator('.labels svg').first().evaluate((svg) => {
  const floor = document.querySelector('.floor')
  const at = (el, name) => Number(el.getAttribute(name))
  return (
    getComputedStyle(svg).overflow === 'hidden' &&
    at(svg, 'x') >= at(floor, 'x') &&
    at(svg, 'x') + at(svg, 'width') <= at(floor, 'x') + at(floor, 'width')
  )
})
check(clipped, 'nome com letras largas é recortado na borda')

// Tema escuro com contraste
await page.evaluate(() => localStorage.clear())
await page.emulateMedia({ colorScheme: 'dark' })
await page.reload()
const lowContrast = () =>
  page.evaluate(() => {
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const rgba = (color) => {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      return [...context.getImageData(0, 0, 1, 1).data]
    }
    const light = (color) => {
      const [r, g, b] = rgba(color).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const background = (el) => {
      for (; el; el = el.parentElement) {
        const color = getComputedStyle(el).backgroundColor
        if (rgba(color)[3] > 0) return color
      }
      return '#fff'
    }
    const ratio = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)
    const bad = [...document.querySelectorAll('h1, h2, p, button, span, input')]
      .filter((el) => el.checkVisibility() && !el.closest(':disabled') && (el.value || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())))
      .filter((el) => ratio(getComputedStyle(el).color, background(el)) < 4.5)
      .map((el) => el.textContent || el.value)
    // Rótulos da planta: texto sobre o piso.
    const ink = getComputedStyle(document.querySelector('.labels')).fill
    for (const floor of document.querySelectorAll('.floor')) {
      if (ratio(ink, getComputedStyle(floor).fill) < 4.5) bad.push(`rótulos sobre ${floor.getAttribute('class')}`)
    }
    return bad
  })
check(await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches), 'aparelho em tema escuro')
check((await page.evaluate(() => getComputedStyle(document.body).backgroundColor)) === 'rgb(13, 27, 51)', 'app abre escuro')
check((await lowContrast()).length === 0, `móveis: contraste 4,5:1 ${await lowContrast()}`)
await button('Planta').click()
check((await lowContrast()).length === 0, `planta: contraste 4,5:1 ${await lowContrast()}`)
await button('Sala').click()
check((await lowContrast()).length === 0, `cômodo: contraste 4,5:1 ${await lowContrast()}`)

await load({ rooms: [room('r1', 'Sala', 0, 0, 300), room('r2', 'Quarto', 100, 0, 300)], openings: [], furniture: [] })
check((await lowContrast()).length === 0, `sobreposição: contraste 4,5:1 ${await lowContrast()}`)
await page.evaluate(() => localStorage.clear())
await page.reload()

// Botões não cobrem aberturas com a casa enquadrada em 360 × 640
const covered = await page.evaluate(() =>
  [...document.querySelectorAll('.plan [data-opening] .hit')].filter((hit) => {
    const b = hit.getBoundingClientRect()
    return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest('button, .switch')
  }).length,
)
check(covered === 0, 'botões não cobrem aberturas')
check(errors.length === 0, `sem erros no console ${errors}`)
await browser.close()
