import { expect, test } from 'vitest'
import { houseBounds } from './house'
import type { House } from './house'
import { innerRect, placeOpening } from './openings'
import { parseHouse } from './parse-house'
import { sampleHouse } from './sample-house'
import {
  linkRooms, moveRoom, normalizeHouse, removeRoom, resizeRoom, splitRoom, unlinkRooms, updateOpening,
} from './structure'

const sizes = (house: House, skip: string) =>
  house.rooms.filter((r) => r.id !== skip).map((r) => [r.id, innerRect(r).width, innerRect(r).depth])
const room = (house: House, id: string) => house.rooms.find((r) => r.id === id)!
const open = linkRooms(sampleHouse, 'r1', 'r2', 'open')
const joined = linkRooms(sampleHouse, 'r1', 'r2', 'merged')

test('nenhuma operação muda a medida de outro cômodo', () => {
  const cases: [House, (h: House) => House, string][] = [
    [sampleHouse, (h) => linkRooms(h, 'r1', 'r2', 'open'), ''],
    [sampleHouse, (h) => linkRooms(h, 'r1', 'r2', 'merged'), ''],
    [open, (h) => unlinkRooms(h, 'r1', 'r2'), ''],
    [joined, (h) => splitRoom(h, 'r2'), ''],
    [open, (h) => moveRoom(h, 'r1', { x: -200, y: 0 }), ''],
    [open, (h) => removeRoom(h, 'r2'), ''],
    [open, (h) => resizeRoom(h, 'r2', { depth: 400 }), 'r2'],
  ]
  for (const [before, change, touched] of cases) {
    const after = change(before)
    const kept = new Set(after.rooms.map((r) => r.id))
    expect(sizes(after, touched)).toEqual(sizes(before, touched).filter(([id]) => kept.has(id as string)))
  }
})

test('a medida digitada é a mostrada, também com lado aberto', () => {
  const house = resizeRoom(open, 'r2', { width: 300 + 10 })
  expect(innerRect(room(house, 'r2')).width).toBe(300)
  expect(innerRect(room(resizeRoom(open, 'r2', { depth: 1 }), 'r2')).depth).toBe(50)
})

test('a distância de uma porta não muda ao abrir ou dividir a parede perpendicular', () => {
  const placed = placeOpening({ ...sampleHouse, openings: [] }, 'door', { x: 560, y: 0 }, 20)
  if ('error' in placed) throw new Error(placed.error)
  const linked = linkRooms(placed.house, 'r1', 'r2', 'open')
  expect(linked.openings).toEqual(placed.house.openings)
  expect(unlinkRooms(linked, 'r1', 'r2').openings).toEqual(placed.house.openings)
})

test('o vão total do cômodo de vários pedaços é a extensão do conjunto', () => {
  const bounds = houseBounds({ ...joined, rooms: joined.rooms.filter((r) => r.id === 'r1' || r.id === 'r2') })!
  expect(innerRect(bounds)).toMatchObject({ width: 690, depth: 390 })
})

test('casa salva pela SPEC-002, com porta no canto aberto, abre igual e só se ajusta ao ser editada', () => {
  // o2 da Cozinha fica na parede esquerda; aqui uma janela em cima começa na ponta aberta
  const saved: House = { ...open, openings: [{ id: 'o1', kind: 'window', roomId: 'r2', side: 'top', offset: 0, width: 120 }] }
  const loaded = normalizeHouse(parseHouse(JSON.parse(JSON.stringify(saved)))!)
  expect(loaded.links).toEqual(saved.links)
  expect(loaded.rooms).toEqual(saved.rooms)
  expect(loaded.openings).toEqual(saved.openings)
  expect(updateOpening(loaded, 'o1', { width: 100 }).openings[0]!.offset).toBeGreaterThanOrEqual(5)
})

test('redimensionar ao lado de um canto aberto mantém a abertura dentro do vão interno', () => {
  const house = resizeRoom(open, 'r2', { width: 115 })
  for (const o of house.openings.filter((o) => o.roomId === 'r2')) {
    expect(o.offset).toBeGreaterThanOrEqual(5)
    expect(o.offset + o.width).toBeLessThanOrEqual(110)
  }
})
