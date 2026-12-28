import { expect, test } from 'vitest'
import { MemoryRepository } from '../adapters/storage/memory-repository'
import { HouseEditor } from '../application/house-editor'
import type { House, Room } from './house'
import { openSegments } from './links'
import { sampleHouse } from './sample-house'
import { findRoomOverlaps, linkRooms, resizeGaps, resizeRoom } from './structure'

const room = (id: string, x: number, y: number, width = 200, depth = 200): Room => ({ id, name: id, x, y, width, depth })
const house = (rooms: Room[], ...links: [string, string][]): House => ({
  rooms, openings: [], furniture: [], links: links.map(([a, b]) => ({ a, b, kind: 'open' })),
})
const at = (h: House, id: string) => h.rooms.find((r) => r.id === id)!

test('cresce para o lado em que não há vizinho, sem mover o vizinho, nos quatro sentidos', () => {
  for (const links of [[], [['a', 'b']]] as [string, string][][]) {
    const grow = (dx: number, dy: number) =>
      resizeRoom(house([room('a', 0, 0), room('b', dx, dy)], ...links), 'a', dx ? { width: 300 } : { depth: 300 })
    expect([at(grow(200, 0), 'a').x, at(grow(200, 0), 'b').x]).toEqual([-100, 200])
    expect([at(grow(-200, 0), 'a').x, at(grow(-200, 0), 'b').x]).toEqual([0, -200])
    expect([at(grow(0, 200), 'a').y, at(grow(0, 200), 'b').y]).toEqual([-100, 200])
    expect([at(grow(0, -200), 'a').y, at(grow(0, -200), 'b').y]).toEqual([0, -200])
  }
})

test('com um vizinho de cada lado, cresce para a direita levando o dela; ao encolher ele acompanha', () => {
  const row = house([room('a', 0, 0), room('e', -200, 0), room('d', 200, 0)], ['a', 'e'], ['a', 'd'])
  const wider = resizeRoom(row, 'a', { width: 300 })
  expect([at(wider, 'a').x, at(wider, 'e').x, at(wider, 'd').x]).toEqual([0, -200, 300])
  expect(findRoomOverlaps(wider).size).toBe(0)
  expect(at(resizeRoom(row, 'a', { width: 100 }), 'd').x).toBe(100)
})

test('alargar o Quarto, com a Sala aberta para ele e para a Cozinha, mantém tudo ligado', () => {
  const start = linkRooms(linkRooms(sampleHouse, 'r1', 'r4', 'open'), 'r1', 'r2', 'open')
  const wider = resizeRoom(start, 'r4', { width: 420 })
  expect(openSegments(wider)).toHaveLength(2)
  expect(at(wider, 'r4').x).toBe(-100)
  expect(findRoomOverlaps(wider).size).toBe(0)
})

test('desempate 1: vence a borda que perde menos ligações', () => {
  // t só toca a ponta direita de a: encolher pela direita perderia a ligação
  const h = house([room('a', 0, 0), room('t', 150, -100, 100, 100)], ['a', 't'])
  const narrow = resizeRoom(h, 'a', { width: 100 })
  expect(at(narrow, 'a').x).toBe(100)
  expect(resizeGaps(h, narrow, 'a')).toEqual([])
})

test('desempate 2: depois, a que cria menos sobreposições, mesmo levando mais gente', () => {
  const h = house(
    [room('a', 0, 0), room('t', 0, -200), room('d', 200, -100), room('e', -200, 0), room('f', -400, 0)],
    ['a', 't'], ['e', 'f'],
  )
  const narrow = resizeRoom(h, 'a', { width: 100 })
  expect([at(narrow, 'a').x, at(narrow, 'e').x, at(narrow, 'f').x, at(narrow, 'd').x]).toEqual([100, -100, -300, 200])
})

test('desempate 3 e empate: menos pedaços levados e, se igual, direita ou baixo', () => {
  expect(at(resizeRoom(house([room('a', 0, 0), room('b', 200, 0)]), 'a', { width: 300 }), 'a').x).toBe(-100)
  const alone = resizeRoom(house([room('a', 0, 0)]), 'a', { width: 300, depth: 300 })
  expect([at(alone, 'a').x, at(alone, 'a').y]).toEqual([0, 0])
})

test('quando não há como manter a ligação, a medida vale e se sabe que parede voltou', () => {
  const h = house([room('a', 0, 0), room('t', 0, -100, 60, 100), room('u', 140, -100, 60, 100)], ['a', 't'], ['a', 'u'])
  const narrow = resizeRoom(h, 'a', { width: 70 })
  expect(at(narrow, 'a').width).toBe(70)
  expect(resizeGaps(h, narrow, 'a').map((g) => [g.a, g.b])).toEqual([['a', 'u']])
})

test('para a esquerda, as aberturas perpendiculares ficam no mesmo ponto e tudo é um passo do desfazer', async () => {
  const start: House = {
    ...house([room('a', 0, 0, 300), room('b', 300, 0)]),
    openings: [
      { id: 'o1', kind: 'door', roomId: 'a', side: 'top', offset: 100, width: 80 },
      { id: 'o2', kind: 'window', roomId: 'a', side: 'left', offset: 40, width: 80 },
    ],
  }
  const editor = await HouseEditor.open(new MemoryRepository(), start)
  const wider = editor.apply((h) => resizeRoom(h, 'a', { width: 400 }))
  expect(at(wider, 'a').x).toBe(-100)
  expect(wider.openings.map((o) => o.offset)).toEqual([200, 40])
  editor.undo()
  expect(editor.getState().house).toEqual(start)
  editor.redo()
  expect(editor.importText(editor.exportText())).toBe(true)
  expect(editor.getState().house).toEqual(wider)
})
