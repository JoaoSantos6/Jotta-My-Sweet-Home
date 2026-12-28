/** Qual móvel está visível sob o dedo (SPEC-006). */
import { Mesh, Raycaster, Vector2 } from 'three'
import type { Camera, Object3D } from 'three'

/** Folga em volta do dedo, para os móveis pequenos. */
const REACH = 12
const DIRECTIONS = 24

/** `userData.furniture` marca o grupo do móvel; `userData.passThrough`, o que se vê através. */
function firstSeen(meshes: readonly Object3D[], caster: Raycaster): string | null {
  // O raycaster não olha `visible`: parede em contorno continua na lista.
  const hit = caster.intersectObjects([...meshes], false).find(({ object }) => object.visible && !object.userData.passThrough)
  for (let object: Object3D | null = hit?.object ?? null; object; object = object.parent) {
    if (object.userData.furniture) return object.userData.furniture as string
  }
  return null
}

export function meshesOf(root: Object3D): Mesh[] {
  const meshes: Mesh[] = []
  root.traverse((object) => {
    if (object instanceof Mesh) meshes.push(object)
  })
  return meshes
}

/** `point` e `size` em px do desenho. Sem acerto exato, vale o mais perto até 12 px. */
export function pickFurniture(
  meshes: readonly Object3D[],
  camera: Camera,
  point: { x: number; y: number },
  size: { width: number; height: number },
): string | null {
  const caster = new Raycaster()
  const at = (x: number, y: number) => {
    caster.setFromCamera(new Vector2((x / size.width) * 2 - 1, 1 - (y / size.height) * 2), camera)
    return firstSeen(meshes, caster)
  }
  const exact = at(point.x, point.y)
  if (exact) return exact
  for (let radius = 2; radius <= REACH; radius += 2) {
    for (let i = 0; i < DIRECTIONS; i++) {
      const angle = (i * 2 * Math.PI) / DIRECTIONS
      const found = at(point.x + radius * Math.cos(angle), point.y + radius * Math.sin(angle))
      if (found) return found
    }
  }
  return null
}
