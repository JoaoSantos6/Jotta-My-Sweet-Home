import { Object3D, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { catalog } from '../../../domain/catalog'
import { furnitureCorners } from '../../../domain/furniture'
import type { Furniture } from '../../../domain/house'
import { sampleHouse } from '../../../domain/sample-house'
import { furnitureParts } from './furniture-parts'
import { placeFurniture } from './scene'

test('no 3D, os cantos do móvel caem no mesmo lugar do 2D, em qualquer giro', () => {
  for (const base of sampleHouse.furniture) {
    for (const rotation of [0, 15, 90, 200]) {
      const f = { ...base, rotation }
      const object = new Object3D()
      placeFurniture(object, f)
      object.updateMatrixWorld()
      const local = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const
      furnitureCorners(f).forEach((corner, i) => {
        const [sx, sy] = local[i]!
        const world = object.localToWorld(new Vector3((sx * f.width) / 200, 0, (sy * f.depth) / 200))
        expect(world.x * 100).toBeCloseTo(corner.x)
        expect(world.z * 100).toBeCloseTo(corner.y)
      })
    }
  }
})

test('as peças de cada móvel preenchem exatamente as medidas dele', () => {
  for (const item of catalog) {
    const f: Furniture = { ...item, id: 'm1', x: 0, y: 0, rotation: 0 }
    const parts = furnitureParts(f)
    const extent = (low: (p: (typeof parts)[number]) => number, size: 'width' | 'depth' | 'height') => [
      Math.min(...parts.map(low)),
      Math.max(...parts.map((p) => low(p) + p[size])),
    ]
    const close = (actual: number[], expected: number[]) => actual.forEach((v, i) => expect(v, item.type).toBeCloseTo(expected[i]!))
    close(extent((p) => p.x - p.width / 2, 'width'), [-f.width / 2, f.width / 2])
    close(extent((p) => p.y - p.depth / 2, 'depth'), [-f.depth / 2, f.depth / 2])
    close(extent((p) => p.bottom, 'height'), [0, f.height])
  }
})
