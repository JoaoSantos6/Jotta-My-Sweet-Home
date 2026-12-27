import { expect, test } from 'vitest'
import type { House, Opening } from './house'
import { wallSolids } from './solids'

const houseWith = (...openings: Opening[]): House => ({
  rooms: [{ id: 'r1', name: 'A', x: 0, y: 0, width: 300, depth: 200 }],
  openings,
  furniture: [],
})
const door: Opening = { id: 'o1', kind: 'door', roomId: 'r1', side: 'top', offset: 50, width: 80 }
const top = (house: House) => wallSolids(house).find((w) => w.horizontal && w.at === 0)!.solids

test('parede sem abertura é um bloco inteiro de 260 cm', () => {
  expect(top(houseWith())).toEqual([{ x: -5, y: -5, width: 310, depth: 10, bottom: 0, height: 260 }])
})

test('porta abre vão do chão até 210 cm, com parede acima', () => {
  expect(top(houseWith(door))).toEqual([
    { x: -5, y: -5, width: 55, depth: 10, bottom: 0, height: 260 },
    { x: 50, y: -5, width: 80, depth: 10, bottom: 210, height: 50 },
    { x: 130, y: -5, width: 175, depth: 10, bottom: 0, height: 260 },
  ])
})

test('janela tem parede abaixo (peitoril de 100 cm) e acima (a partir de 210 cm)', () => {
  const middle = top(houseWith({ ...door, kind: 'window' })).filter((s) => s.x === 50)
  expect(middle.map(({ bottom, height }) => ({ bottom, height }))).toEqual([
    { bottom: 0, height: 100 },
    { bottom: 210, height: 50 },
  ])
})

test('aberturas sobrepostas não geram blocos repetidos', () => {
  const solids = top(houseWith(door, { ...door, id: 'o2', kind: 'window', offset: 90, width: 100 }))
  const width = solids.filter((s) => s.bottom + s.height === 260).reduce((sum, s) => sum + s.width, 0)
  expect(width).toBe(310)
})
