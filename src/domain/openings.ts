import { clamp, HALF_WALL, nextId, sideLength, SNAP } from './house'
import type { House, Opening, Room, Side } from './house'
import type { Point } from './furniture'
import { computeWalls, placeOpenings, roomEdge } from './walls'

export const OPENING_MIN = 40
export const SIDES = ['top', 'right', 'bottom', 'left'] as const

/** Trecho de um lado, em cm a partir do começo do lado (pelo eixo). */
export interface Stretch {
  readonly from: number
  readonly to: number
}

const cut = (stretches: readonly Stretch[], from: number, to: number): Stretch[] =>
  stretches.flatMap((s) =>
    to <= s.from || from >= s.to
      ? [s]
      : [
          { from: s.from, to: Math.min(s.to, from) },
          { from: Math.max(s.from, to), to: s.to },
        ].filter((piece) => piece.to > piece.from),
  )

/** Trechos do lado que têm parede, entre um canto interno e o outro. */
export function walledStretches(_house: House, room: Room, side: Side): Stretch[] {
  return [{ from: HALF_WALL, to: sideLength(room, side) - HALF_WALL }]
}

/** Trechos onde cabe uma abertura: com parede, sem outra abertura e sem parede atravessada. */
export function freeStretches(house: House, room: Room, side: Side, ignore?: string): Stretch[] {
  const line = roomEdge(room, side)
  let free = walledStretches(house, room, side)
  for (const o of placeOpenings(house)) {
    if (o.opening.id === ignore || o.horizontal !== line.horizontal || o.at !== line.at) continue
    free = cut(free, o.start - line.start, o.end - line.start)
  }
  for (const wall of computeWalls(house)) {
    if (wall.horizontal === line.horizontal || wall.start > line.at || wall.end < line.at) continue
    free = cut(free, wall.at - HALF_WALL - line.start, wall.at + HALF_WALL - line.start)
  }
  return free
}

export const fits = (stretches: readonly Stretch[], offset: number, width: number) =>
  stretches.some((s) => offset >= s.from && offset + width <= s.to)

interface Near {
  readonly room: Room
  readonly side: Side
  /** Do ponto até a parede, em cm. */
  readonly distance: number
  /** Posição do ponto ao longo do lado, a partir do começo. */
  readonly along: number
}

/** Lado de cômodo mais próximo do ponto. Em parede dividida, vale o cômodo do lado do ponto. */
export function nearestSide(house: House, p: Point): Near | null {
  const found = house.rooms.flatMap((room) =>
    SIDES.map((side) => {
      const line = roomEdge(room, side)
      const [u, v] = line.horizontal ? [p.x, p.y] : [p.y, p.x]
      const inward = side === 'top' || side === 'left' ? 1 : -1
      return {
        room,
        side,
        distance: Math.hypot(u - clamp(u, line.start, line.end), v - line.at),
        along: u - line.start,
        facing: (v - line.at) * inward >= 0,
      }
    }),
  )
  found.sort((a, b) => a.distance - b.distance || Number(b.facing) - Number(a.facing))
  return found[0] ?? null
}

/** Encaixa a distância de 5 em 5 cm a partir do canto interno. */
export const snapOffset = (offset: number) => HALF_WALL + Math.round((offset - HALF_WALL) / SNAP) * SNAP

/**
 * Para onde vai a abertura arrastada até o ponto. `valid` diz se ela pode ser solta ali;
 * null quando a parede mais próxima é menor que ela.
 */
export function dragOpening(house: House, id: string, p: Point): { opening: Opening; valid: boolean } | null {
  const current = house.openings.find((o) => o.id === id)
  const near = current && nearestSide(house, p)
  if (!current || !near) return null
  const { room, side, along } = near
  const last = sideLength(room, side) - HALF_WALL - current.width
  if (last < HALF_WALL) return null
  const offset = clamp(snapOffset(along - current.width / 2), HALF_WALL, last)
  return {
    opening: { ...current, roomId: room.id, side, offset },
    valid: fits(freeStretches(house, room, side, id), offset, current.width),
  }
}

export const replaceOpening = (house: House, opening: Opening): House => ({
  ...house,
  openings: house.openings.map((o) => (o.id === opening.id ? opening : o)),
})

const DOOR_WIDTH = 80
const WINDOW_WIDTH = 120

export type Placement = { readonly house: House; readonly id: string } | { readonly error: string }

/** Cria a abertura onde o dedo tocou, a até `reach` cm de uma parede, encolhendo para caber. */
export function placeOpening(house: House, kind: Opening['kind'], p: Point, reach: number): Placement {
  const near = nearestSide(house, p)
  if (!near || near.distance > reach) return { error: 'Toque em cima de uma parede.' }
  const { room, side, along } = near
  const stretch = freeStretches(house, room, side).find((s) => along >= s.from - HALF_WALL && along <= s.to + HALF_WALL)
  if (!stretch || stretch.to - stretch.from < OPENING_MIN) {
    return { error: `Aqui não cabe: escolha um trecho livre de parede com pelo menos ${OPENING_MIN} cm.` }
  }
  const width = Math.min(kind === 'door' ? DOOR_WIDTH : WINDOW_WIDTH, stretch.to - stretch.from)
  const offset = clamp(snapOffset(along - width / 2), stretch.from, stretch.to - width)
  const id = nextId('o', house.openings)
  return { house: { ...house, openings: [...house.openings, { id, kind, roomId: room.id, side, offset, width }] }, id }
}
