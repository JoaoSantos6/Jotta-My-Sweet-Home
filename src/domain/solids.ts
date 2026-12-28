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

/** Peça de uma porta de correr: moldura ou vidro. */
export interface Panel extends Solid {
  readonly tone: 'frame' | 'glass'
}

export interface WallSolids {
  readonly horizontal: boolean
  readonly at: number
  /** Onde a parede começa e termina, sobre a linha. */
  readonly start: number
  readonly end: number
  readonly solids: readonly Solid[]
  /** Folhas das portas de correr desta parede; somem junto com ela. */
  readonly panels: readonly Panel[]
}

/** Cada folha cobre um pouco mais da metade do vão: elas se sobrepõem no meio. */
export const LEAF_SHARE = 0.55
const FRAME = 5
/** Distância de cada folha até o eixo da parede. */
const TRACK = 2

function slidingPanels(horizontal: boolean, at: number, start: number, end: number): Panel[] {
  const leaf = (end - start) * LEAF_SHARE
  return [{ from: start, across: at - TRACK }, { from: end - leaf, across: at + TRACK }].flatMap(({ from, across }) => {
    const part = (tone: Panel['tone'], u: number, length: number, thick: number, bottom: number, height: number): Panel => ({
      tone,
      bottom,
      height,
      ...(horizontal
        ? { x: u, y: across - thick / 2, width: length, depth: thick }
        : { x: across - thick / 2, y: u, width: thick, depth: length }),
    })
    const inside = leaf - FRAME * 2
    return [
      part('frame', from, FRAME, 3, 0, OPENING_TOP),
      part('frame', from + leaf - FRAME, FRAME, 3, 0, OPENING_TOP),
      part('frame', from + FRAME, inside, 3, 0, FRAME),
      part('frame', from + FRAME, inside, 3, OPENING_TOP - FRAME, FRAME),
      part('glass', from + FRAME, inside, 1, FRAME, OPENING_TOP - FRAME * 2),
    ]
  })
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
    const panels = holes.filter((h) => h.opening.sliding).flatMap((h) => slidingPanels(horizontal, at, h.start, h.end))
    return { horizontal, at, start: wall.start, end: wall.end, solids, panels }
  })
}
