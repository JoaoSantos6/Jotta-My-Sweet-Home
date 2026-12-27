import { WALL_THICKNESS } from './house'
import type { House, Opening, Rect } from './house'
import { computeWalls, placeOpenings, wallRect } from './walls'

export const WALL_HEIGHT = 260
const OPENING_TOP = 210
const WINDOW_SILL = 100

/** Bloco reto: área no chão mais a faixa de altura, em cm. */
export interface Solid extends Rect {
  readonly bottom: number
  readonly height: number
}

export interface WallSolids {
  readonly horizontal: boolean
  readonly at: number
  readonly solids: readonly Solid[]
}

const openingBottom = (opening: Opening) => (opening.kind === 'door' ? 0 : WINDOW_SILL)

/** Corta cada parede nos pontos em que começa ou termina uma abertura e ergue os blocos que sobram. */
export function wallSolids(house: House): WallSolids[] {
  const openings = placeOpenings(house)
  return computeWalls(house).map((wall) => {
    const { horizontal, at } = wall
    const start = wall.start - WALL_THICKNESS / 2
    const end = wall.end + WALL_THICKNESS / 2
    const holes = openings.filter((o) => o.horizontal === horizontal && o.at === at && o.end > wall.start && o.start < wall.end)
    const cuts = [...new Set([start, end, ...holes.flatMap((h) => [h.start, h.end])])].toSorted((a, b) => a - b)

    const solids = cuts.slice(1).flatMap((to, i): Solid[] => {
      const piece = { ...wall, start: cuts[i]!, end: to }
      const area = wallRect(piece, 0)
      const inside = holes.filter((h) => h.start < piece.end && h.end > piece.start)
      if (inside.length === 0) return [{ ...area, bottom: 0, height: WALL_HEIGHT }]
      const bottom = Math.min(...inside.map((h) => openingBottom(h.opening)))
      const above = { ...area, bottom: OPENING_TOP, height: WALL_HEIGHT - OPENING_TOP }
      return bottom > 0 ? [{ ...area, bottom: 0, height: bottom }, above] : [above]
    })
    return { horizontal, at, solids }
  })
}
