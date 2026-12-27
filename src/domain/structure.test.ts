import { expect, test } from 'vitest'
import { MemoryRepository } from '../adapters/storage/memory-repository'
import { HouseEditor } from '../application/house-editor'
import type { House } from './house'
import { sampleHouse } from './sample-house'
import { placeOpenings } from './walls'
import {
  addOpening, addRoom, emptyHouse, findRoomOverlaps, moveRoom, removeOpening, removeRoom, renameRoom, resizeRoom, updateOpening,
} from './structure'

const room = (house: House, id: string) => house.rooms.find((r) => r.id === id)!
const opening = (house: House, id: string) => house.openings.find((o) => o.id === id)!

test('cômodo novo nasce ao lado da casa, sem sobrepor; em casa vazia, na origem', () => {
  const house = addRoom(sampleHouse)
  expect(room(house, 'r6')).toMatchObject({ x: 700, y: 0, width: 300, depth: 300 })
  expect(findRoomOverlaps(house).size).toBe(0)
  expect(room(addRoom(emptyHouse), 'r1')).toMatchObject({ x: 0, y: 0 })
})

test('renomear ignora nome vazio', () => {
  expect(room(renameRoom(sampleHouse, 'r1', '  Estar '), 'r1').name).toBe('Estar')
  expect(renameRoom(sampleHouse, 'r1', '   ')).toBe(sampleHouse)
})

test('mover encaixa de 5 em 5 cm e gruda na borda do vizinho', () => {
  const house = addRoom(sampleHouse)
  expect(room(moveRoom(house, 'r6', { x: 1003, y: 52 }), 'r6')).toMatchObject({ x: 1005, y: 50 })
  expect(room(moveRoom(house, 'r6', { x: 709, y: 233 }), 'r6')).toMatchObject({ x: 700, y: 240 })
})

test('medidas do cômodo respeitam os limites', () => {
  expect(room(resizeRoom(sampleHouse, 'r1', { width: 1, depth: 99999 }), 'r1')).toMatchObject({ width: 50, depth: 3000 })
})

test('encolher o cômodo mantém a abertura dentro da parede', () => {
  const house = resizeRoom(sampleHouse, 'r1', { width: 150 })
  expect(opening(house, 'o6')).toMatchObject({ width: 150, offset: 0 })
  expect(opening(resizeRoom(sampleHouse, 'r1', { width: 250 }), 'o6')).toMatchObject({ width: 180, offset: 70 })
})

test('abertura nunca passa do tamanho da parede ao mudar lado, distância ou largura', () => {
  const house = addOpening(sampleHouse, 'r3', 'window')
  const id = house.openings.at(-1)!.id
  expect(opening(updateOpening(house, id, { offset: 9999 }), id)).toMatchObject({ offset: 160, width: 120 })
  expect(opening(updateOpening(house, id, { width: 9999 }), id)).toMatchObject({ offset: 0, width: 280 })
  expect(opening(updateOpening(house, id, { side: 'left', width: 200 }), id)).toMatchObject({ offset: 0, width: 160 })
  expect(opening(updateOpening(house, id, { width: 1, offset: -5 }), id)).toMatchObject({ offset: 0, width: 40 })
})

test('aberturas novas não caem em cima de outras, nem das do cômodo vizinho', () => {
  let house = sampleHouse
  for (let i = 0; i < 6; i++) house = addOpening(house, 'r1', 'door')
  const placed = placeOpenings(house)
  expect(placed).toHaveLength(sampleHouse.openings.length + 6)
  placed.forEach((a, i) => {
    for (const b of placed.slice(i + 1)) {
      const sameWall = a.horizontal === b.horizontal && a.at === b.at
      expect(sameWall && a.start < b.end && b.start < a.end, `${a.opening.id} e ${b.opening.id}`).toBe(false)
    }
  })
})

test('remover o cômodo remove suas portas e janelas, e os móveis continuam', () => {
  const house = removeRoom(sampleHouse, 'r1')
  expect(house.openings.some((o) => o.roomId === 'r1')).toBe(false)
  expect(house.openings.length).toBeGreaterThan(0)
  expect(house.furniture).toEqual(sampleHouse.furniture)
})

test('cômodos sobrepostos são permitidos e geram aviso nos dois; encostados não', () => {
  expect(findRoomOverlaps(sampleHouse).size).toBe(0)
  const overlaps = findRoomOverlaps(moveRoom(sampleHouse, 'r2', { x: 300, y: 0 }))
  expect(overlaps.get('r2')).toEqual(['Sala'])
  expect(overlaps.get('r1')).toEqual(['Cozinha'])
})

test('toda operação da planta pode ser desfeita e refeita', async () => {
  const operations: ((h: House) => House)[] = [
    addRoom,
    (h) => renameRoom(h, 'r1', 'Estar'),
    (h) => moveRoom(h, 'r1', { x: -200, y: -200 }),
    (h) => resizeRoom(h, 'r1', { width: 500 }),
    (h) => removeRoom(h, 'r1'),
    (h) => addOpening(h, 'r1', 'door'),
    (h) => updateOpening(h, 'o1', { side: 'bottom' }),
    (h) => removeOpening(h, 'o1'),
    () => emptyHouse,
  ]
  for (const operation of operations) {
    const editor = await HouseEditor.open(new MemoryRepository(), sampleHouse)
    const changed = editor.apply(operation)
    expect(changed).not.toEqual(sampleHouse)
    editor.undo()
    expect(editor.getState().house).toEqual(sampleHouse)
    editor.redo()
    expect(editor.getState().house).toEqual(changed)
  }
})
