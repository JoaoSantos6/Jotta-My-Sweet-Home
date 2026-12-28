/**
 * Zoom no ponto do piso sob os dedos (SPEC-005). Câmera e ponto de giro encolhem em volta dele:
 * o ponto não sai do lugar na tela e a câmera nunca passa para baixo do piso.
 */
import { PerspectiveCamera, Vector2, Vector3 } from 'three'

/** Piso mais longe que isto, em distâncias até o ponto de giro, é horizonte: vale o ponto de giro. */
const HORIZON = 3

/** `at` vai de -1 a 1 na tela, com y para cima; `factor` menor que 1 aproxima. */
export function zoomAt(
  camera: PerspectiveCamera,
  target: Vector3,
  at: Vector2,
  factor: number,
  limits: { min: number; max: number },
): void {
  camera.updateMatrixWorld()
  const distance = camera.position.distanceTo(target)
  const ray = new Vector3(at.x, at.y, 0.5).unproject(camera).sub(camera.position).normalize()
  const reach = ray.y < 0 ? -camera.position.y / ray.y : Infinity
  const anchor = reach > 0 && reach < distance * HORIZON ? camera.position.clone().addScaledVector(ray, reach) : target.clone()
  const scale = Math.min(limits.max, Math.max(limits.min, distance * factor)) / distance
  camera.position.sub(anchor).multiplyScalar(scale).add(anchor)
  target.sub(anchor).multiplyScalar(scale).add(anchor)
}
