import { chromium } from 'playwright-core'

export const BASE = process.env.BASE_URL ?? 'http://localhost:4173/'

/** Abre o app em tela de celular com toque; falha se houver erro no console. */
export async function phone(width = 390, height = 844, options = {}, url = BASE) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, ...options })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(url)
  return { browser, context, page, errors }
}

/** Toque real, com um ou dois dedos, pelo protocolo do Chromium. */
export async function touch(page, paths, steps = 8) {
  const cdp = await page.context().newCDPSession(page)
  const at = (t) => paths.map(([a, b], id) => ({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, id }))
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) })
  for (let i = 1; i <= steps; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i / steps) })
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

export function check(condition, message) {
  if (!condition) throw new Error(`FALHOU: ${message}`)
  console.log(`ok - ${message}`)
}
