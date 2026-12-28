/** Onde pôr a câmera para um retângulo da casa caber na tela (SPEC-005). */
import { PerspectiveCamera, Spherical, Vector3 } from 'three'
import { WALL_THICKNESS } from '../../../domain/house'
import type { Rect } from '../../../domain/house'
import { WALL_HEIGHT } from '../../../domain/solids'

/** Three.js usa metros, com y para cima; na planta, y é a profundidade. */
export const M = 0.01

/** Direção de abertura do 3D: do alto e de lado. */
export const OPENING = new Spherical().setFromVector3(new Vector3(0.45, 1.15, 0.85))

export const floorCenter = (r: Rect) => new Vector3((r.x + r.width / 2) * M, 0, (r.y + r.depth / 2) * M)

/** Fração da tela usada: um respiro para as paredes não encostarem na borda. */
const ROOM_TO_BREATHE = 0.98

/** Os 8 cantos do piso e das paredes, contando a metade da parede que passa do cômodo. */
export function corners(r: Rect): Vector3[] {
  const half = WALL_THICKNESS / 2
  return [r.x - half, r.x + r.width + half].flatMap((x) =>
    [r.y - half, r.y + r.depth + half].flatMap((y) =>
      [0, WALL_HEIGHT].map((h) => new Vector3(x * M, h * M, y * M)),
    ),
  )
}

/**
 * A menor distância do centro do piso em que tudo cabe na tela, abaixo da faixa dos botões.
 * `topShare` é a fração da altura que essa faixa ocupa.
 */
export function fitDistance(
  box: Rect,
  direction: Pick<Spherical, 'phi' | 'theta'>,
  lens: { fov: number; aspect: number },
  topShare: number,
  limits: { min: number; max: number },
): number {
  const camera = new PerspectiveCamera(lens.fov, lens.aspect, 0.1, 500)
  const target = floorCenter(box)
  const away = new Vector3().setFromSphericalCoords(1, direction.phi, direction.theta)
  const points = corners(box)
  const fits = (distance: number) => {
    camera.position.copy(target).addScaledVector(away, distance)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    return points.every((point) => {
      const seen = point.clone().applyMatrix4(camera.matrixWorldInverse)
      if (seen.z > -camera.near) return false
      const screen = seen.applyMatrix4(camera.projectionMatrix)
      const edge = ROOM_TO_BREATHE
      return Math.abs(screen.x) <= edge && screen.y >= -edge && screen.y <= (1 - 2 * topShare) * edge
    })
  }
  if (!fits(limits.max)) return limits.max
  let [near, far] = [limits.min, limits.max]
  for (let i = 0; i < 40; i++) {
    const middle = (near + far) / 2
    if (fits(middle)) far = middle
    else near = middle
  }
  return far
}
