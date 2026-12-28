import { expect, test } from 'vitest'
import { nudgeFurniture } from './furniture'
import { sampleHouse } from './sample-house'
import { linkRooms, nudgeRoom } from './structure'

test('a seta move exatamente o passo, na direção da tela, mesmo com o móvel girado', () => {
  const house = { ...sampleHouse, furniture: [{ ...sampleHouse.furniture[0]!, id: 'm', x: 102, y: 57, rotation: 15 }] }
  expect(nudgeFurniture(house, 'm', 1, 0).furniture[0]).toMatchObject({ x: 103, y: 57, rotation: 15 })
  expect(nudgeFurniture(house, 'm', 0, -10).furniture[0]).toMatchObject({ x: 102, y: 47 })
})

test('mover um cômodo pela seta leva o grupo ligado, sem encaixe nem ímã', () => {
  const open = linkRooms(sampleHouse, 'r1', 'r2', 'open')
  const moved = nudgeRoom(open, 'r2', 1, 0)
  expect(moved.rooms.map((r) => r.x)).toEqual([1, 421, 420, 0, 320])
  expect(moved.links).toEqual(open.links)
})
