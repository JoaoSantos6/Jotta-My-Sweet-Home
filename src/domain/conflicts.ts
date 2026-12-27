import { furnitureCorners } from './furniture'
import type { Point } from './furniture'
import type { Furniture, House, Rect } from './house'
import { computeWalls, wallRect } from './walls'

/** Encostar não é bater: ignora sobreposição de até 1 cm. */
const TOLERANCE = 1

const rectCorners = ({ x, y, width, depth }: Rect): Point[] => [
  { x, y },
  { x: x + width, y },
  { x: x + width, y: y + depth },
  { x, y: y + depth },
]

/**
 * Teorema do eixo separador: duas formas convexas só se sobrepõem se as
 * "sombras" delas se sobrepõem em todas as direções dos lados.
 */
function overlap(a: Point[], b: Point[]): boolean {
  for (const shape of [a, b]) {
    for (let i = 0; i < 2; i++) {
      const p = shape[i]!
      const q = shape[i + 1]!
      const length = Math.hypot(q.x - p.x, q.y - p.y)
      const axis = { x: (q.x - p.x) / length, y: (q.y - p.y) / length }
      const shadow = (points: Point[]) => points.map((c) => c.x * axis.x + c.y * axis.y)
      const sa = shadow(a)
      const sb = shadow(b)
      if (Math.min(Math.max(...sa), Math.max(...sb)) - Math.max(Math.min(...sa), Math.min(...sb)) <= TOLERANCE) {
        return false
      }
    }
  }
  return true
}

function isInside(house: House, p: Point): boolean {
  return house.rooms.some(
    (r) =>
      p.x >= r.x - TOLERANCE &&
      p.x <= r.x + r.width + TOLERANCE &&
      p.y >= r.y - TOLERANCE &&
      p.y <= r.y + r.depth + TOLERANCE,
  )
}

/** Motivos de aviso por móvel. Móvel sem problema não aparece no mapa. */
export function findConflicts(house: House): Map<string, string[]> {
  const result = new Map<string, string[]>()
  const add = (f: Furniture, reason: string) => {
    const reasons = result.get(f.id) ?? []
    if (!reasons.includes(reason)) result.set(f.id, [...reasons, reason])
  }
  const shapes = house.furniture.map((f) => ({ f, corners: furnitureCorners(f) }))
  const walls = computeWalls(house).map((wall) => rectCorners(wallRect(wall)))

  shapes.forEach(({ f, corners }, i) => {
    if (corners.some((corner) => !isInside(house, corner))) add(f, 'Sai da casa')
    else if (walls.some((wall) => overlap(corners, wall))) add(f, 'Atravessa uma parede')

    for (const other of shapes.slice(i + 1)) {
      if (f.type === 'rug' || other.f.type === 'rug') continue
      if (overlap(corners, other.corners)) {
        add(f, `Bate em: ${other.f.name}`)
        add(other.f, `Bate em: ${f.name}`)
      }
    }
  })
  return result
}
