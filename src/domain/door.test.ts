import { expect, test } from 'vitest'
import { dragOpening, flipHinge, flipSwing } from './openings'
import { parseHouse } from './parse-house'
import { sampleHouse } from './sample-house'
import { updateOpening } from './structure'

const door = (house: typeof sampleHouse, id = 'o1') => house.openings.find((o) => o.id === id)!

test('dobradiça e sentido dão as quatro posições e voltam ao começo', () => {
  const hinge = flipHinge(sampleHouse, 'o1')
  const both = flipSwing(hinge, 'o1')
  expect(door(hinge)).toMatchObject({ hinge: 'end' })
  expect(door(both)).toMatchObject({ hinge: 'end', swing: 'out' })
  expect(flipSwing(flipHinge(both, 'o1'), 'o1')).toEqual(sampleHouse)
  expect(flipHinge(sampleHouse, 'o6')).toBe(sampleHouse)
})

test('arrastar a porta ou trocar o lado mantém as duas escolhas', () => {
  const house = flipSwing(flipHinge(sampleHouse, 'o1'), 'o1')
  expect(door(updateOpening(house, 'o1', { side: 'bottom' }))).toMatchObject({ side: 'bottom', hinge: 'end', swing: 'out' })
  expect(dragOpening(house, 'o1', { x: 200, y: 700 })!.opening).toMatchObject({ roomId: 'r4', hinge: 'end', swing: 'out' })
})

test('salvar e abrir mantém a direção; valor estranho em porta recusa e em janela é ignorado', () => {
  const house = flipSwing(flipHinge(sampleHouse, 'o1'), 'o1')
  expect(parseHouse(JSON.parse(JSON.stringify(house)))).toEqual(house)
  expect(parseHouse(JSON.parse(JSON.stringify(sampleHouse)))).toEqual(sampleHouse)
  const raw = (id: string, extra: object) => ({ ...sampleHouse, openings: sampleHouse.openings.map((o) => (o.id === id ? { ...o, ...extra } : o)) })
  expect(parseHouse(raw('o1', { hinge: 'start' }))).toBeNull()
  expect(parseHouse(raw('o1', { swing: true }))).toBeNull()
  expect(parseHouse(raw('o6', { hinge: 'x', swing: 'out' }))).toEqual(sampleHouse)
})
