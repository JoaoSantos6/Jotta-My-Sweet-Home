import { PerspectiveCamera, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { corners, fitDistance, floorCenter, OPENING } from './camera'

test('a câmera do cômodo é a mais próxima em que piso e paredes cabem abaixo dos botões', () => {
  const lens = { fov: 45, aspect: 390 / 500 }
  const top = 62 / 500
  for (const box of [{ x: 800, y: 0, width: 250, depth: 350 }, { x: 0, y: 0, width: 1050, depth: 350 }, { x: 0, y: 0, width: 120, depth: 900 }, { x: 0, y: 0, width: 700, depth: 700 }, { x: 0, y: 0, width: 350, depth: 1050 }]) {
    for (let theta = 0; theta < 6.2; theta += 0.7) {
      const distance = fitDistance(box, { phi: OPENING.phi, theta }, lens, top, { min: 1, max: 200 })
      const inside = (d: number) => {
        const camera = new PerspectiveCamera(lens.fov, lens.aspect, 0.1, 500)
        camera.position.copy(floorCenter(box)).add(new Vector3().setFromSphericalCoords(d, OPENING.phi, theta))
        camera.lookAt(floorCenter(box))
        camera.updateMatrixWorld()
        return corners(box).every((c) => {
          const p = c.project(camera)
          return Math.abs(p.x) <= 1.0001 && p.y >= -1.0001 && p.y <= 1 - 2 * top + 0.0001
        })
      }
      expect(inside(distance)).toBe(true)
      expect(inside(distance * 0.95)).toBe(false)
    }
  }
})

test('os limites do zoom valem mais que o enquadramento', () => {
  const lens = { fov: 45, aspect: 1 }
  expect(fitDistance({ x: 0, y: 0, width: 50, depth: 50 }, OPENING, lens, 0.1, { min: 20, max: 200 })).toBeCloseTo(20)
  expect(fitDistance({ x: 0, y: 0, width: 90000, depth: 90000 }, OPENING, lens, 0.1, { min: 1, max: 200 })).toBe(200)
})
