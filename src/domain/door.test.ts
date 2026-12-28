import { expect, test } from 'vitest'
import { MemoryRepository } from '../adapters/storage/memory-repository'
import { HouseEditor } from '../application/house-editor'
import { dragOpening, flipHinge, flipSwing, placeOpening, setSliding } from './openings'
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

const wall = { rooms: [{ id: 'r1', name: 'A', x: 0, y: 0, width: 300, depth: 300 }], openings: [], furniture: [] }

test('a porta de correr nasce com 160 cm, encolhe para caber e exige 40 cm', () => {
  const placed = placeOpening(wall, 'sliding', { x: 150, y: 0 }, 20)
  if ('error' in placed) throw new Error(placed.error)
  expect(placed.house.openings[0]).toMatchObject({ kind: 'door', sliding: true, width: 160 })
  const narrow = placeOpening({ ...wall, rooms: [{ ...wall.rooms[0]!, width: 100 }] }, 'sliding', { x: 50, y: 0 }, 20)
  expect('house' in narrow && narrow.house.openings[0]!.width).toBe(90)
  expect(placeOpening({ ...wall, rooms: [{ ...wall.rooms[0]!, width: 45 }] }, 'sliding', { x: 20, y: 0 }, 20)).toHaveProperty('error')
})

test('trocar o tipo mantém largura, posição e direção; salvar e abrir mantém o tipo', () => {
  const turned = flipSwing(flipHinge(sampleHouse, 'o1'), 'o1')
  const slid = setSliding(turned, 'o1', true)
  expect(door(slid)).toEqual({ ...door(turned), sliding: true })
  expect(setSliding(slid, 'o1', false)).toEqual(turned)
  expect(setSliding(slid, 'o1', true)).toBe(slid)
  expect(setSliding(sampleHouse, 'o6', true)).toBe(sampleHouse)
  expect(parseHouse(JSON.parse(JSON.stringify(slid)))).toEqual(slid)
  const raw = { ...sampleHouse, openings: [{ ...door(sampleHouse), sliding: false }] }
  expect(parseHouse(raw)).toBeNull()
})

test('cada troca ou criação é um passo do desfazer', async () => {
  const editor = await HouseEditor.open(new MemoryRepository(), sampleHouse)
  editor.apply((h) => setSliding(h, 'o1', true))
  editor.undo()
  expect(editor.getState().house).toEqual(sampleHouse)
  const placed = placeOpening(sampleHouse, 'sliding', { x: 500, y: 700 }, 20)
  if ('error' in placed) throw new Error(placed.error)
  editor.apply(() => placed.house)
  editor.undo()
  expect(editor.getState().house).toEqual(sampleHouse)
})
