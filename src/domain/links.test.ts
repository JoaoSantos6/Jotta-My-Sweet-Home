import { expect, test } from 'vitest'
import { MemoryRepository } from '../adapters/storage/memory-repository'
import { HouseEditor } from '../application/house-editor'
import { findConflicts } from './conflicts'
import type { House } from './house'
import { contact, openSegments } from './links'
import { fits, freeStretches, innerRect, placeOpening } from './openings'
import { parseHouse } from './parse-house'
import { sampleHouse } from './sample-house'
import {
  addRoom, linkRooms, moveRoom, normalizeHouse, removeRoom, resizeRoom, unlinkRooms, updateOpening,
} from './structure'
import { wallSolids } from './solids'
import { computeWalls } from './walls'

const room = (house: House, id: string) => house.rooms.find((r) => r.id === id)!
// Sala (r1, 0..420 × 0..400) e Cozinha (r2, 420..700 × 0..240) se encostam em x=420, de 0 a 240.
const open = linkRooms(sampleHouse, 'r1', 'r2', 'open')
const wallsAt = (house: House, x: number) => computeWalls(house).filter((w) => !w.horizontal && w.at === x)

test('sem parede tira só o trecho do encontro, no 2D e no 3D, e dá para devolver', () => {
  expect(wallsAt(open, 420)).toEqual([{ horizontal: false, at: 420, start: 240, end: 400 }])
  expect(wallSolids(open).filter((w) => !w.horizontal && w.at === 420)).toHaveLength(1)
  expect(wallsAt(unlinkRooms(open, 'r2', 'r1'), 420)).toEqual(wallsAt(sampleHouse, 420))
})

test('só liga quem se encosta em 40 cm ou mais, sem sobreposição', () => {
  const at = (x: number, y: number) => ({ x, y, width: 100, depth: 100 })
  expect(contact(at(0, 0), at(100, 60))).toMatchObject({ start: 60, end: 100 })
  expect(contact(at(0, 0), at(100, 65))).toBeNull()
  expect(contact(at(0, 0), at(95, 0))).toBeNull()
  expect(linkRooms(sampleHouse, 'r2', 'r4', 'open')).toBe(sampleHouse)
})

test('arrastar um ligado move o grupo, e mover não cria nem desfaz ligação', () => {
  const moved = moveRoom(open, 'r2', { x: 620, y: 900 })
  expect(room(moved, 'r1')).toMatchObject({ x: 200, y: 900 })
  expect(room(moved, 'r2')).toMatchObject({ x: 620, y: 900 })
  expect(moved.links).toEqual(open.links)
  expect(moveRoom(sampleHouse, 'r1', { x: 0, y: 5 }).links).toBeUndefined()
})

test('o grupo gruda em quem está fora por qualquer borda', () => {
  // a borda direita da Cozinha (não a do cômodo arrastado) gruda no cômodo de fora
  const house: House = { ...open, rooms: [...open.rooms.slice(0, 2), { id: 'x', name: 'X', x: 2000, y: 0, width: 300, depth: 300 }] }
  expect(room(moveRoom(house, 'r1', { x: 1292, y: 0 }), 'r2')).toMatchObject({ x: 1720 })
})

test('redimensionar empurra os ligados; sem encontro, a ligação acaba', () => {
  const wider = resizeRoom(open, 'r1', { width: 500 })
  expect(room(wider, 'r2').x).toBe(500)
  expect(wider.links).toHaveLength(1)
  expect(room(wider, 'r3').x).toBe(420)
  expect(resizeRoom(open, 'r2', { depth: 30 }).links).toHaveLength(1)
  const apart = resizeRoom(linkRooms(sampleHouse, 'r2', 'r3', 'open'), 'r2', { width: 60 })
  expect(apart.links).toHaveLength(1)
  expect(removeRoom(open, 'r2').links).toEqual([])
  expect(wallsAt(removeRoom(open, 'r2'), 420)).not.toHaveLength(0)
})

test('portas do trecho saem, nenhuma entra ali e o móvel não gera aviso de parede', () => {
  // o2 é a porta da Cozinha na parede com a Sala
  expect(open.openings.some((o) => o.id === 'o2')).toBe(false)
  expect(placeOpening(open, 'door', { x: 420, y: 120 }, 20)).toHaveProperty('error')
  const sofa = { ...sampleHouse.furniture[0]!, id: 's', type: 'sofa', x: 420, y: 120, width: 100, depth: 60, rotation: 0 }
  expect(findConflicts({ ...sampleHouse, furniture: [sofa] }).get('s')).toEqual(['Atravessa uma parede'])
  expect(findConflicts({ ...open, furniture: [sofa] }).get('s')).toBeUndefined()
})

test('abertura que fica sem parede no redimensionamento é removida e volta com o desfazer', async () => {
  const placed = placeOpening({ ...open, openings: [] }, 'door', { x: 420, y: 330 }, 20)
  if ('error' in placed) throw new Error(placed.error)
  const editor = await HouseEditor.open(new MemoryRepository(), placed.house)
  // a Cozinha cresce até o fim da Sala: a parede que sobrava some
  expect(editor.apply((h) => resizeRoom(h, 'r2', { depth: 400 })).openings).toEqual([])
  editor.undo()
  expect(editor.getState().house).toEqual(placed.house)
})

test('largura máxima é o maior trecho de parede, e lado sem parede não desconta 5 cm', () => {
  expect(updateOpening({ ...open, openings: [{ id: 'd', kind: 'door', roomId: 'r1', side: 'right', offset: 300, width: 60 }] }, 'd', { width: 999 }).openings[0])
    .toMatchObject({ width: 150, offset: 245 })
  expect(innerRect(sampleHouse, room(sampleHouse, 'r2'))).toMatchObject({ width: 270, depth: 230 })
  expect(innerRect(open, room(open, 'r2'))).toMatchObject({ x: 420, width: 275, depth: 230 })
  expect(innerRect(open, room(open, 'r1'))).toMatchObject({ width: 410, depth: 390 })
})

test('casa antiga abre igual, e casa com ligação é salva, exportada e importada igual', async () => {
  expect(normalizeHouse(sampleHouse)).toEqual(sampleHouse)
  expect(parseHouse(JSON.parse(JSON.stringify(sampleHouse)))).toEqual(sampleHouse)
  expect(normalizeHouse(open)).toEqual(open)
  const editor = await HouseEditor.open(new MemoryRepository(), sampleHouse)
  editor.apply(() => open)
  expect(editor.importText(editor.exportText())).toBe(true)
  expect(editor.getState().house).toEqual(open)
  expect(openSegments(editor.getState().house)).toHaveLength(1)
})

test('tirar e devolver a parede podem ser desfeitos e refeitos', async () => {
  for (const [start, change] of [[sampleHouse, () => open], [open, (h: House) => unlinkRooms(h, 'r1', 'r2')]] as const) {
    const editor = await HouseEditor.open(new MemoryRepository(), start)
    const changed = editor.apply(change)
    editor.undo()
    expect(editor.getState().house).toEqual(start)
    editor.redo()
    expect(editor.getState().house).toEqual(changed)
  }
})

/** Nenhuma abertura fora de parede, sobre outra ou atravessada por parede. */
function expectClean(house: House) {
  for (const o of house.openings) {
    const others = { ...house, openings: house.openings.filter((x) => x.id !== o.id) }
    const free = freeStretches(others, room(house, o.roomId), o.side)
    expect(fits(free, o.offset, o.width), `${o.id} em ${o.side} ${o.offset}+${o.width}`).toBe(true)
  }
}

const put = (house: House, kind: 'door' | 'window', x: number, y: number) => {
  const result = placeOpening(house, kind, { x, y }, 20)
  if ('error' in result) throw new Error(result.error)
  return result.house
}

test('ligar não mexe nas portas e janelas de fora do encontro', () => {
  expect(open.openings).toEqual(sampleHouse.openings.filter((o) => o.id !== 'o2'))
})

test('redimensionar não deixa duas aberturas no mesmo lugar', () => {
  const clear = { ...sampleHouse, openings: sampleHouse.openings.filter((o) => o.id !== 'o3') }
  const house = put(put(linkRooms(clear, 'r1', 'r2', 'open'), 'door', 420, 280), 'window', 420, 370)
  expectClean(house)
  expectClean(resizeRoom(house, 'r2', { depth: 340 }))
})

test('devolver a parede ou remover o vizinho não deixa abertura sobreposta nem atravessada', () => {
  const overlapping = put(linkRooms(sampleHouse, 'r3', 'r2', 'open'), 'door', 420, 240)
  const crossing = put({ ...linkRooms(sampleHouse, 'r2', 'r3', 'open'), openings: [] }, 'window', 420, 240)
  for (const house of [overlapping, crossing]) {
    expectClean(unlinkRooms(house, 'r2', 'r3'))
    expectClean(removeRoom(house, 'r3'))
    expectClean(removeRoom(house, 'r2'))
  }
})

test('depois de criar ou mover cômodos, a casa com ligação reabre como foi salva', () => {
  const houses = [addRoom(open), moveRoom(open, 'r1', { x: -75, y: 10 }), addRoom(unlinkRooms(open, 'r1', 'r2'))]
  for (const house of houses) expect(normalizeHouse(house)).toEqual(house)
})
