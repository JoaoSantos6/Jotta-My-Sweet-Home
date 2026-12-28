import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PerspectiveCamera } from 'three'
import { expect, test } from 'vitest'
import { meshesOf, pickFurniture } from './pick'

const size = { width: 400, height: 400 }
const camera = new PerspectiveCamera(45, 1, 0.1, 100)
camera.position.set(0, 0, 10)
camera.updateMatrixWorld()
/** Metros que um pixel cobre a 10 m da câmera. */
const PX = (2 * 10 * Math.tan((45 * Math.PI) / 360)) / size.height
const middle = { x: 200, y: 200 }

function box(z: number, side = 1, data: object = {}) {
  const mesh = new Mesh(new BoxGeometry(side, side, 0.01), new MeshBasicMaterial())
  mesh.position.z = z
  Object.assign(mesh.userData, data)
  return mesh
}
function furniture(id: string, ...parts: Mesh[]) {
  const group = new Group()
  group.userData.furniture = id
  group.add(...parts)
  return group
}
const pick = (scene: Group, point = middle) => {
  scene.updateMatrixWorld(true)
  return pickFurniture(meshesOf(scene), camera, point, size)
}

test('vale o móvel da frente; parede em pé impede; contorno e vidro não', () => {
  const near = furniture('perto', box(2))
  const far = furniture('longe', box(0))
  expect(pick(new Group().add(near, far))).toBe('perto')
  const wall = box(4, 3)
  const scene = new Group().add(furniture('movel', box(0)), wall)
  expect(pick(scene)).toBeNull()
  wall.visible = false
  expect(pick(scene)).toBe('movel')
  wall.visible = true
  wall.userData.passThrough = true
  expect(pick(scene)).toBe('movel')
})

test('aceita a 10 px da borda e recusa a 20 px, mesmo tocando numa parede ao lado', () => {
  const half = 0.5
  // A face fica em z = 0,005: quase na distância de referência.
  const edge = size.width / 2 + half / PX
  const scene = new Group().add(furniture('movel', box(0)))
  expect(pick(scene, { x: edge + 10, y: 200 })).toBe('movel')
  expect(pick(scene, { x: edge + 20, y: 200 })).toBeNull()
  const wall = box(-1, 8)
  scene.add(wall)
  expect(pick(scene, { x: edge + 10, y: 200 })).toBe('movel')
})
