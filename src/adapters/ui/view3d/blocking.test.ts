import { expect, test } from 'vitest'
import { fitDistance, M, OPENING } from './camera'
import { blocksFloor } from '../../../domain/blocking'
import type { Point } from '../../../domain/furniture'
import type { House, Rect } from '../../../domain/house'
import { sampleHouse } from '../../../domain/sample-house'
import { computeWalls } from '../../../domain/walls'
import type { Wall } from '../../../domain/walls'

/** Conta direta, ponto a ponto, para conferir a regra. */
function crosses(wall: Wall, eye: Point, p: Point) {
  const [eu, ev, pu, pv] = wall.horizontal ? [eye.x, eye.y, p.x, p.y] : [eye.y, eye.x, p.y, p.x]
  if ((ev - wall.at) * (pv - wall.at) >= 0) return false
  const u = eu + ((pu - eu) * (wall.at - ev)) / (pv - ev)
  return u > wall.start && u < wall.end
}

function anyRay(wall: Wall, eye: Point, floor: Rect, step: number) {
  for (let x = floor.x + 8; x <= floor.x + floor.width - 8; x += step) {
    for (let y = floor.y + 8; y <= floor.y + floor.depth - 8; y += step) {
      if (crosses(wall, eye, { x, y })) return true
    }
  }
  return false
}

/** 16 direções, na distância do enquadramento (celular) e na metade dela, com a inclinação da abertura. */
const eyes = (room: Rect) =>
  Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8).flatMap((theta) => {
    const lens = { fov: 45, aspect: 390 / 500 }
    const fit = fitDistance(room, { phi: OPENING.phi, theta }, lens, 62 / 500, { min: 1, max: 200 })
    const far = (fit * Math.sin(OPENING.phi)) / M
    return [far, far / 2].map((d) => ({ x: room.x + room.width / 2 + d * Math.sin(theta), y: room.y + room.depth / 2 + d * Math.cos(theta) }))
  })

test('nenhuma parede em pé tampa o piso, e toda escondida tampa algum ponto dele', () => {
  const walls = computeWalls(sampleHouse)
  for (const room of sampleHouse.rooms) {
    for (const eye of eyes(room)) {
      for (const wall of walls) {
        const where = `${room.name} ${JSON.stringify(wall)} de ${Math.round(eye.x)},${Math.round(eye.y)}`
        if (blocksFloor(wall, eye, [room])) {
          // Só se aceita a que tampe uma faixa estreita demais para a grade de 1 cm.
          expect(anyRay(wall, eye, room, 1) || anyRay(wall, eye, room, 0.1), where).toBe(true)
        } else {
          expect(anyRay(wall, eye, room, 5), where).toBe(false)
        }
      }
    }
  }
}, 60_000)

test('com a câmera dentro de um cômodo de um pedaço, nenhuma parede dele some', () => {
  const walls = computeWalls(sampleHouse)
  for (const room of sampleHouse.rooms) {
    for (const eye of [{ x: room.x + 20, y: room.y + 20 }, { x: room.x + room.width / 2, y: room.y + room.depth - 15 }]) {
      expect(walls.filter((w) => blocksFloor(w, eye, [room]))).toEqual([])
    }
  }
})

test('num cômodo em L, some a parede que tampa o outro pedaço', () => {
  const house: House = {
    rooms: [{ id: 'a', name: 'a', x: 0, y: 0, width: 400, depth: 200 }, { id: 'b', name: 'b', x: 0, y: 200, width: 200, depth: 200 }],
    openings: [],
    furniture: [],
    links: [{ a: 'a', b: 'b', kind: 'merged' }],
  }
  const hidden = computeWalls(house).filter((w) => blocksFloor(w, { x: 100, y: 350 }, house.rooms))
  // A parede direita de `b` e o trecho de baixo de `a` estão no caminho até o pedaço de cima.
  expect(hidden).toEqual([
    { horizontal: false, at: 200, start: 200, end: 400 },
    { horizontal: true, at: 200, start: 200, end: 400 },
  ])
})
