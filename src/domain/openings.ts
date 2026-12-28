import { clamp, HALF_WALL, innerSize, nextId, sideLength, SNAP } from './house'
import type { House, Opening, Rect, Room, Side } from './house'
import type { Point } from './furniture'
import { openSegments } from './links'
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

/** Pedaços de `from`..`to` (a partir do começo do lado) que sobram tirando o que está ligado a vizinhos. */
function standing(house: House, room: Room, side: Side, from: number, to: number): Stretch[] {
  const line = roomEdge(room, side)
  return openSegments(house)
    .filter((gap) => gap.horizontal === line.horizontal && gap.at === line.at)
    .reduce((left, gap) => cut(left, gap.start - line.start, gap.end - line.start), [{ from, to }])
}

/** O que a trena mede por dentro: sempre o eixo menos a espessura, haja parede ou não (SPEC-003). */
export const innerRect = (room: Rect): Rect => ({
  x: room.x + HALF_WALL,
  y: room.y + HALF_WALL,
  width: innerSize(room.width),
  depth: innerSize(room.depth),
})

/** Começo e fim do vão interno de um lado, a partir do começo do lado. */
export const innerSpan = (room: Room, side: Side): Stretch => ({ from: HALF_WALL, to: sideLength(room, side) - HALF_WALL })

/**
 * Até onde uma abertura já existente pode ir. Num canto sem parede ela pode chegar à ponta do lado:
 * casas salvas assim reabrem sem mudar. Aberturas novas ficam sempre no vão interno.
 */
export function wallSpan(house: House, room: Room, side: Side): Stretch {
  const open = (other: Side) => standing(house, room, other, 0, sideLength(room, other)).length === 0
  const [first, last]: [Side, Side] = side === 'top' || side === 'bottom' ? ['left', 'right'] : ['top', 'bottom']
  return { from: open(first) ? 0 : HALF_WALL, to: sideLength(room, side) - (open(last) ? 0 : HALF_WALL) }
}

/** Trechos do lado que têm parede. */
export function walledStretches(house: House, room: Room, side: Side): Stretch[] {
  const span = wallSpan(house, room, side)
  return standing(house, room, side, span.from, span.to)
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

/** Trechos livres dentro do vão interno: é onde se cria, arrasta ou edita uma abertura. */
export function placeableStretches(house: House, room: Room, side: Side, ignore?: string): Stretch[] {
  const span = innerSpan(room, side)
  return freeStretches(house, room, side, ignore)
    .map((s) => ({ from: Math.max(s.from, span.from), to: Math.min(s.to, span.to) }))
    .filter((s) => s.to > s.from)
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
    SIDES.flatMap((side) => {
      const line = roomEdge(room, side)
      const [u, v] = line.horizontal ? [p.x, p.y] : [p.y, p.x]
      const inward = side === 'top' || side === 'left' ? 1 : -1
      const along = u - line.start
      const pieces = standing(house, room, side, 0, sideLength(room, side))
      if (pieces.length === 0) return []
      return {
        room,
        side,
        distance: Math.min(...pieces.map((s) => Math.hypot(along - clamp(along, s.from, s.to), v - line.at))),
        along,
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
  const span = innerSpan(room, side)
  const last = span.to - current.width
  if (last < span.from) return null
  const offset = clamp(snapOffset(along - current.width / 2), span.from, last)
  return {
    opening: { ...current, roomId: room.id, side, offset },
    valid: fits(placeableStretches(house, room, side, id), offset, current.width),
  }
}

export const replaceOpening = (house: House, opening: Opening): House => ({
  ...house,
  openings: house.openings.map((o) => (o.id === opening.id ? opening : o)),
})

/** Troca a dobradiça de lado. */
export function flipHinge(house: House, id: string): House {
  return changeDoor(house, id, ({ hinge, ...door }) => (hinge ? door : { ...door, hinge: 'end' }))
}

/** Passa a abrir para fora, ou volta a abrir para dentro. */
export function flipSwing(house: House, id: string): House {
  return changeDoor(house, id, ({ swing, ...door }) => (swing ? door : { ...door, swing: 'out' }))
}

/** Troca entre porta de abrir e de correr, sem mexer na largura nem na posição. */
export function setSliding(house: House, id: string, sliding: boolean): House {
  if (house.openings.find((o) => o.id === id)?.sliding === (sliding || undefined)) return house
  return changeDoor(house, id, ({ sliding: _sliding, ...door }) => (sliding ? { ...door, sliding: true } : door))
}

function changeDoor(house: House, id: string, change: (door: Opening) => Opening): House {
  const door = house.openings.find((o) => o.id === id && o.kind === 'door')
  return door ? replaceOpening(house, change(door)) : house
}

/** O que se pode colocar numa parede, com a largura com que nasce. */
export type Placeable = 'door' | 'window' | 'sliding'
const widthOf = (what: Placeable) => (what === 'door' ? 80 : what === 'sliding' ? 160 : 120)

export type Placement = { readonly house: House; readonly id: string } | { readonly error: string }

/** Cria a abertura onde o dedo tocou, a até `reach` cm de uma parede, encolhendo para caber. */
export function placeOpening(house: House, what: Placeable, p: Point, reach: number): Placement {
  const near = nearestSide(house, p)
  if (!near || near.distance > reach) return { error: 'Toque em cima de uma parede.' }
  const { room, side, along } = near
  const stretch = placeableStretches(house, room, side).find((s) => along >= s.from - HALF_WALL && along <= s.to + HALF_WALL)
  if (!stretch || stretch.to - stretch.from < OPENING_MIN) {
    return { error: `Aqui não cabe: escolha um trecho livre de parede com pelo menos ${OPENING_MIN} cm.` }
  }
  const width = Math.min(widthOf(what), stretch.to - stretch.from)
  const offset = clamp(snapOffset(along - width / 2), stretch.from, stretch.to - width)
  const id = nextId('o', house.openings)
  const kind = what === 'window' ? 'window' : 'door'
  const opening: Opening = { id, kind, roomId: room.id, side, offset, width, ...(what === 'sliding' && { sliding: true }) }
  return { house: { ...house, openings: [...house.openings, opening] }, id }
}
