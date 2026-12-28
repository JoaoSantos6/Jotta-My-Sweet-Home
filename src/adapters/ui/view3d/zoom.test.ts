import { PerspectiveCamera, Vector2, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { zoomAt } from './zoom'

function scene(height = 8) {
  const camera = new PerspectiveCamera(45, 390 / 700, 0.1, 500)
  const target = new Vector3(5, 0, 2)
  camera.position.set(9, height, 12)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  return { camera, target }
}
const limits = { min: 1, max: 200 }

test('o ponto do piso sob os dedos fica no lugar e a câmera nunca passa do piso', () => {
  for (const height of [0.6, 3, 8]) {
    for (const at of [new Vector2(0, -0.9), new Vector2(0.8, -0.3), new Vector2(-0.5, -0.6)]) {
      const { camera, target } = scene(height)
      const ray = new Vector3(at.x, at.y, 0.5).unproject(camera).sub(camera.position).normalize()
      const floor = camera.position.clone().addScaledVector(ray, -camera.position.y / ray.y)
      for (let i = 0; i < 30; i++) {
        zoomAt(camera, target, at, 0.6, limits)
        camera.lookAt(target)
        expect(camera.position.y).toBeGreaterThan(0)
        expect(camera.position.distanceTo(target)).toBeGreaterThanOrEqual(0.999)
      }
      camera.updateMatrixWorld()
      if (ray.y < 0 && camera.position.distanceTo(floor) < 100) {
        const seen = floor.clone().project(camera)
        if (floor.distanceTo(new Vector3(9, height, 12)) < new Vector3(9, height, 12).distanceTo(new Vector3(5, 0, 2)) * 3) {
          expect(seen.x).toBeCloseTo(at.x, 2)
          expect(seen.y).toBeCloseTo(at.y, 2)
        }
      }
    }
  }
})

test('no céu, aproxima do ponto de giro; e respeita os limites', () => {
  const { camera, target } = scene(0.6)
  zoomAt(camera, target, new Vector2(0, 0.95), 0.5, limits)
  expect(target.toArray()).toEqual([5, 0, 2])
  zoomAt(camera, target, new Vector2(0, 0), 1000, limits)
  expect(camera.position.distanceTo(target)).toBeCloseTo(200)
})
