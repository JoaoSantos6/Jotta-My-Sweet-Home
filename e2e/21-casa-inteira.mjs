import { check, phone, touch } from './helpers.mjs'

const room = (id, name, x, y, width, depth) => ({ id, name, x, y, width, depth })
const house = (rooms) => ({ rooms, openings: [], furniture: [] })
const cases = {
  exemplo: null,
  'comprida (10,5 × 3,5)': house([room('a', 'A', 0, 0, 800, 350), room('b', 'B', 800, 0, 250, 350)]),
  'funda (3,5 × 10,5)': house([room('a', 'A', 0, 0, 350, 800), room('b', 'B', 0, 800, 350, 250)]),
}

for (const [width, height] of [[390, 844], [360, 640]]) {
  for (const [name, value] of Object.entries(cases)) {
    const { browser, page, errors } = await phone(width, height)
    if (value) {
      await page.evaluate((h) => localStorage.setItem('jotta-my-sweet-home:casa', JSON.stringify(h)), value)
      await page.reload()
    }
    const button = (n) => page.getByRole('button', { name: n, exact: true })
    await button('3D').click()
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.distance > 1)
    await page.waitForTimeout(200)
    const data = (n) => page.getByLabel('Casa em 3D').getAttribute(`data-${n}`)
    const inside = async () => {
      const [x0, y0, x1, y1] = (await data('box')).split(',').map(Number)
      const area = await page.locator('.stage').boundingBox()
      const tools = await page.locator('.tools').boundingBox()
      return x0 >= -1 && x1 <= area.width + 1 && y1 <= area.height + 1 && y0 >= tools.y + tools.height - area.y - 1
    }
    check(await inside(), `casa ${name} inteira ao abrir, em ${width} × ${height}`)
    const view = [await data('distance'), await data('angle'), await data('target'), await data('box')].join(' ')
    const same = async () => [await data('distance'), await data('angle'), await data('target'), await data('box')].join(' ') === view
    const area = await page.locator('.stage').boundingBox()
    const y = area.y + area.height / 2
    for (const go of ['Enquadrar', 'Casa toda']) {
      await touch(page, [[[100, y], [220, y]]])
      await touch(page, [[[150, y], [90, y]], [[210, y], [270, y]]])
      await touch(page, [[[150, y], [190, y + 30]], [[250, y], [290, y + 30]]])
      check(!(await same()), `os gestos mudaram a vista antes de ${go}`)
      await button(go).click()
      await page.waitForTimeout(700)
      check(await same(), `${go} volta à mesma vista (${name})`)
    }
    check(errors.length === 0, `sem erros no console ${errors}`)
    await browser.close()
  }
}
