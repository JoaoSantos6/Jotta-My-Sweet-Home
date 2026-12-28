import { expect, test } from 'vitest'
import type { House, Room } from '../../domain/house'
import { boxOf, roomEntries } from './rooms'

const room = (id: string, x: number, y: number): Room => ({ id, name: id.toUpperCase(), x, y, width: 200, depth: 200 })

test('pedaços juntados são um item só, na posição do primeiro; abertos continuam separados', () => {
  const house: House = {
    rooms: [room('a', 0, 0), room('b', 200, 0), { ...room('c', 0, 200), depth: 300 }, room('d', 200, 200)],
    openings: [],
    furniture: [],
    links: [{ a: 'a', b: 'c', kind: 'merged' }, { a: 'b', b: 'd', kind: 'open' }],
  }
  expect(roomEntries(house).map((e) => e.name)).toEqual(['C', 'B', 'D'])
  expect(boxOf(house, 'a')).toEqual({ x: 0, y: 0, width: 200, depth: 500 })
  expect(boxOf(house, 'z')).toBeNull()
  expect(boxOf(house, null)).toBeNull()
})
