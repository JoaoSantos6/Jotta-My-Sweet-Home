/** Quais paredes ficam na frente do piso de um cômodo, visto de um ponto da planta (SPEC-005). */
import type { Point } from './furniture'
import type { Rect } from './house'
import type { Wall } from './walls'

/** Faixa junto às bordas do piso que não conta: ali está a própria parede. */
const MARGIN = 8

/**
 * A parede tampa quando cruza alguma reta do olho até o piso. Como o piso é um retângulo, essas retas
 * formam o contorno convexo do olho com os quatro cantos; basta ver o trecho dele sobre a linha da parede.
 */
export function blocksFloor(wall: Wall, eye: Point, floors: readonly Rect[]): boolean {
  return floors.some((floor) => {
    const [x0, x1] = [floor.x + MARGIN, floor.x + floor.width - MARGIN]
    const [y0, y1] = [floor.y + MARGIN, floor.y + floor.depth - MARGIN]
    if (x1 <= x0 || y1 <= y0) return false
    // (u, v): ao longo da parede e através dela.
    const points = [eye, { x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]
      .map(({ x, y }) => (wall.horizontal ? [x, y] as const : [y, x] as const))
    const crossings = points.flatMap(([u, v], i) =>
      points.slice(i + 1).flatMap(([u2, v2]) =>
        (v - wall.at) * (v2 - wall.at) < 0 ? [u + ((u2 - u) * (wall.at - v)) / (v2 - v)] : [],
      ),
    )
    return crossings.length > 0 && Math.max(...crossings) > wall.start && Math.min(...crossings) < wall.end
  })
}
