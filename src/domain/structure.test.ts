import { placeOpening } from './openings'
import { expect, test } from 'vitest'
import { MemoryRepository } from '../adapters/storage/memory-repository'
import { HouseEditor } from '../application/house-editor'
import type { House, Opening } from './house'
import { sampleHouse } from './sample-house'
import { placeOpenings } from './walls'
import {
  addRoom, emptyHouse, findRoomOverlaps, moveRoom, normalizeHouse, removeOpening, removeRoom, renameRoom, resizeRoom, updateOpening,
} from './structure'

const room = (house: House, id: string) => house.rooms.find((r) => r.id === id)!
const opening = (house: House, id: string) => house.openings.find((o) => o.id === id)!

/** Toca no ponto para criar a abertura; falha o teste se não couber. */
function add(house: House, kind: Opening['kind'], x: number, y: number): House {
  const result = placeOpening(house, kind, { x, y }, 20)
  if ('error' in result) throw new Error(result.error)
  return result.house
}

test('cômodo novo nasce ao lado da casa, sem sobrepor; em casa vazia, na origem', () => {
  const house = addRoom(sampleHouse)
  expect(room(house, 'r6')).toMatchObject({ x: 700, y: 0, width: 310, depth: 310 })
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

test('os limites do cômodo valem para o vão interno', () => {
  expect(room(resizeRoom(sampleHouse, 'r1', { width: 1, depth: 99999 }), 'r1')).toMatchObject({ width: 60, depth: 3010 })
})

test('encolher o cômodo mantém a abertura dentro do vão interno', () => {
  const house = resizeRoom(sampleHouse, 'r1', { width: 150 })
  expect(opening(house, 'o6')).toMatchObject({ width: 140, offset: 5 })
  // SPEC-003: a Sala encolhe pela esquerda, que está livre; a janela fica no ponto da casa enquanto couber
  expect(opening(resizeRoom(sampleHouse, 'r1', { width: 250 }), 'o6')).toMatchObject({ width: 180, offset: 5 })
})

test('abertura nunca passa do vão interno ao mudar lado, distância ou largura', () => {
  // Sem as outras aberturas, para medir só o limite das paredes.
  const house = add({ ...sampleHouse, openings: [] }, 'window', 560, 250)
  const id = house.openings.at(-1)!.id
  expect(opening(updateOpening(house, id, { offset: 9999 }), id)).toMatchObject({ offset: 155, width: 120 })
  expect(opening(updateOpening(house, id, { width: 9999 }), id)).toMatchObject({ offset: 5, width: 270 })
  expect(opening(updateOpening(house, id, { side: 'left', width: 200 }), id)).toMatchObject({ offset: 5, width: 150 })
  expect(opening(updateOpening(house, id, { width: 1, offset: -5 }), id)).toMatchObject({ offset: 5, width: 40 })
})

test('casa salva com medida fora dos limites é ajustada ao abrir', () => {
  const old = {
    ...sampleHouse,
    openings: [{ id: 'o1', kind: 'door' as const, roomId: 'r1', side: 'top' as const, offset: 0, width: 420 }],
  }
  expect(opening(normalizeHouse(old), 'o1')).toMatchObject({ offset: 5, width: 410 })
  expect(normalizeHouse(sampleHouse)).toEqual(sampleHouse)
})

test('aberturas novas não caem em cima de outras, nem das do cômodo vizinho', () => {
  let house = sampleHouse
  const taps = [[50, 395], [140, 395], [5, 200], [5, 320], [50, 5], [415, 200]] as const
  for (const [x, y] of taps) house = add(house, 'door', x, y)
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
    (h) => add(h, 'door', 200, 395),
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
