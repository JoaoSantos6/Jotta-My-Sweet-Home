import { expect, test } from 'vitest'
import { catalog, categories } from './catalog'
import { findConflicts } from './conflicts'
import {
  addFurniture, duplicateFurniture, furnitureCorners, moveFurniture, removeFurniture, resizeFurniture, rotateFurniture,
} from './furniture'
import type { Furniture, House } from './house'
import { sampleHouse } from './sample-house'

const furniture = (over: Partial<Furniture>): Furniture => ({
  id: 'm1', type: 'desk', name: 'Mesa', x: 200, y: 200, width: 100, depth: 50, height: 75, rotation: 0, ...over,
})
const houseWith = (...items: Furniture[]): House => ({
  rooms: [
    { id: 'r1', name: 'A', x: 0, y: 0, width: 400, depth: 400 },
    { id: 'r2', name: 'B', x: 400, y: 0, width: 400, depth: 400 },
  ],
  openings: [],
  furniture: items,
})
const first = (house: House) => house.furniture[0]!

test('catálogo tem ao menos 15 móveis e cobre todas as categorias', () => {
  expect(catalog.length).toBeGreaterThanOrEqual(15)
  for (const category of categories) expect(catalog.some((i) => i.category === category), category).toBe(true)
  expect(new Set(catalog.map((i) => i.type)).size).toBe(catalog.length)
})

test('mover encaixa a borda do móvel de 5 em 5 cm', () => {
  const moved = first(moveFurniture(houseWith(furniture({ width: 75 })), 'm1', { x: 101, y: 63 }))
  expect(moved.x - 75 / 2).toBe(65)
  expect(moved.y - 50 / 2).toBe(40)
})

test('adicionar cria um móvel com id novo no ponto pedido', () => {
  const house = addFurniture(houseWith(furniture({})), catalog[0]!, { x: 300, y: 300 })
  expect(house.furniture.map((f) => f.id)).toEqual(['m1', 'm2'])
  expect(house.furniture[1]).toMatchObject({ x: 300, y: 300, type: 'sofa' })
})

test('girar dá a volta em 360°', () => {
  expect(first(rotateFurniture(houseWith(furniture({ rotation: 0 })), 'm1', -15)).rotation).toBe(345)
  expect(first(rotateFurniture(houseWith(furniture({ rotation: 270 })), 'm1', 90)).rotation).toBe(0)
})

test('girar 90° no sentido horário leva as costas para a direita', () => {
  const [backLeft, backRight] = furnitureCorners(furniture({ x: 0, y: 0, rotation: 90 }))
  expect(backLeft!.x).toBeCloseTo(25)
  expect(backRight!.x).toBeCloseTo(25)
  expect(backLeft!.y).toBeCloseTo(-50)
})

test('medidas do móvel respeitam os limites', () => {
  const resized = first(resizeFurniture(houseWith(furniture({})), 'm1', { width: 0, depth: 9999, height: 999 }))
  expect(resized).toMatchObject({ width: 5, depth: 1000, height: 260 })
})

test('duplicar cria uma cópia deslocada e remover apaga', () => {
  const two = duplicateFurniture(houseWith(furniture({})), 'm1')
  expect(two.furniture[1]).toMatchObject({ id: 'm2', x: 220, y: 220 })
  expect(removeFurniture(two, 'm1').furniture.map((f) => f.id)).toEqual(['m2'])
})

test('avisa os dois móveis quando batem, e considera a rotação', () => {
  const a = furniture({ id: 'm1', name: 'A', x: 200, y: 200 })
  const b = furniture({ id: 'm2', name: 'B', x: 200, y: 255 })
  expect(findConflicts(houseWith(a, b)).size).toBe(0)
  const conflicts = findConflicts(houseWith(a, { ...b, rotation: 90 }))
  expect(conflicts.get('m1')).toEqual(['Bate em: B'])
  expect(conflicts.get('m2')).toEqual(['Bate em: A'])
})

test('móveis só encostados não geram aviso, nem na parede', () => {
  const a = furniture({ id: 'm1', x: 55, y: 30 })
  const b = furniture({ id: 'm2', x: 155, y: 30 })
  expect(findConflicts(houseWith(a, b)).size).toBe(0)
})

test('avisa móvel que atravessa parede ou sai da casa', () => {
  expect(findConflicts(houseWith(furniture({ x: 400 }))).get('m1')).toEqual(['Atravessa uma parede'])
  expect(findConflicts(houseWith(furniture({ x: 0 }))).get('m1')).toEqual(['Sai da casa'])
})

test('tapete não conflita com móveis, mas avisa ao atravessar parede ou sair da casa', () => {
  const rug = furniture({ id: 'm2', type: 'rug' })
  expect(findConflicts(houseWith(furniture({}), rug)).size).toBe(0)
  expect(findConflicts(houseWith({ ...rug, x: 400 })).get('m2')).toEqual(['Atravessa uma parede'])
  expect(findConflicts(houseWith({ ...rug, x: 900 })).get('m2')).toEqual(['Sai da casa'])
})

test('casa de exemplo começa sem avisos', () => {
  expect([...findConflicts(sampleHouse)]).toEqual([])
})
