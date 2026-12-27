import type { House, Opening, Rect, Side } from './house'
import { WALL_THICKNESS } from './house'
import { openSegments } from './links'

/** Trecho reto de parede: vai de `start` a `end` sobre a linha `at`. */
export interface Wall {
  readonly horizontal: boolean
  /** y da linha, se horizontal; x da linha, se vertical. */
  readonly at: number
  readonly start: number
  readonly end: number
}

/** Abertura já posicionada na planta, na mesma notação da parede. */
export interface PlacedOpening extends Wall {
  readonly opening: Opening
}

export function roomEdge(room: Rect, side: Side): Wall {
  const horizontal = side === 'top' || side === 'bottom'
  const start = horizontal ? room.x : room.y
  const end = start + (horizontal ? room.width : room.depth)
  const at = {
    top: room.y,
    bottom: room.y + room.depth,
    left: room.x,
    right: room.x + room.width,
  }[side]
  return { horizontal, at, start, end }
}

/** Une as bordas dos cômodos: borda compartilhada vira uma parede só. */
export function computeWalls(house: House): Wall[] {
  const edges = house.rooms
    .flatMap((room) => (['top', 'right', 'bottom', 'left'] as const).map((side) => roomEdge(room, side)))
    .sort((a, b) => Number(a.horizontal) - Number(b.horizontal) || a.at - b.at || a.start - b.start)

  const walls: Wall[] = []
  for (const e of edges) {
    const last = walls.at(-1)
    if (last && last.horizontal === e.horizontal && last.at === e.at && e.start <= last.end) {
      walls[walls.length - 1] = { ...last, end: Math.max(last.end, e.end) }
    } else {
      walls.push(e)
    }
  }
  // Tira os trechos em que cômodos ligados se encostam.
  return openSegments(house).reduce(
    (standing, gap) =>
      standing.flatMap((wall) =>
        wall.horizontal !== gap.horizontal || wall.at !== gap.at || gap.end <= wall.start || gap.start >= wall.end
          ? [wall]
          : [
              { ...wall, end: gap.start },
              { ...wall, start: gap.end },
            ].filter((piece) => piece.end > piece.start),
      ),
    walls,
  )
}

export function placeOpenings(house: House): PlacedOpening[] {
  return house.openings.flatMap((opening) => {
    const room = house.rooms.find((r) => r.id === opening.roomId)
    if (!room) return []
    const wall = roomEdge(room, opening.side)
    const start = wall.start + opening.offset
    return [{ ...wall, start, end: start + opening.width, opening }]
  })
}

/** Área ocupada pela parede no chão, com a espessura e os cantos fechados. */
export function wallRect(wall: Wall, extend = WALL_THICKNESS / 2): Rect {
  const from = wall.start - extend
  const length = wall.end - wall.start + extend * 2
  const across = wall.at - WALL_THICKNESS / 2
  return wall.horizontal
    ? { x: from, y: across, width: length, depth: WALL_THICKNESS }
    : { x: across, y: from, width: WALL_THICKNESS, depth: length }
}
