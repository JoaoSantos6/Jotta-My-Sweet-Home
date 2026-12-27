import { expect, test } from 'vitest'
import { formatMeters, houseBounds } from './house'
import type { House } from './house'
import { sampleHouse } from './sample-house'
import { computeWalls, placeOpenings } from './walls'

const twoRooms: House = {
  rooms: [
    { id: 'r1', name: 'A', x: 0, y: 0, width: 300, depth: 200 },
    { id: 'r2', name: 'B', x: 300, y: 0, width: 200, depth: 200 },
  ],
  openings: [{ id: 'o1', kind: 'door', roomId: 'r2', side: 'left', offset: 50, width: 80 }],
  furniture: [],
}

test('borda compartilhada por dois cômodos gera uma única parede', () => {
  const walls = computeWalls(twoRooms)
  expect(walls.filter((w) => !w.horizontal && w.at === 300)).toHaveLength(1)
  expect(walls).toHaveLength(5)
})

test('bordas alinhadas em sequência viram uma parede contínua', () => {
  expect(computeWalls(twoRooms)).toContainEqual({ horizontal: true, at: 0, start: 0, end: 500 })
})

test('abertura fica sobre a parede do lado escolhido', () => {
  expect(placeOpenings(twoRooms)[0]).toMatchObject({ horizontal: false, at: 300, start: 50, end: 130 })
})

test('limites da casa envolvem todos os cômodos; casa vazia não tem limites', () => {
  expect(houseBounds(sampleHouse)).toEqual({ x: 0, y: 0, width: 700, depth: 700 })
  expect(houseBounds({ ...sampleHouse, rooms: [] })).toBeNull()
})

test('medidas aparecem em metros com vírgula', () => {
  expect(formatMeters(350)).toBe('3,50 m')
})
