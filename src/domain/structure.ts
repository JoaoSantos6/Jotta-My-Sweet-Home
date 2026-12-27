import { axisSize, clamp, HALF_WALL, houseBounds, innerSize, nextId, sideLength, snap, SNAP } from './house'
import type { House, Opening, Rect, Room, Side } from './house'
import type { Point } from './furniture'
import { placeOpenings } from './walls'
import { fits, freeStretches, OPENING_MIN, replaceOpening } from './openings'

/** Limites do vão interno do cômodo. */
export const ROOM_MIN = 50
export const ROOM_MAX = 3000
const fitSize = (axis: number) => clamp(axis, axisSize(ROOM_MIN), axisSize(ROOM_MAX))
/** Distância em que a borda de um cômodo gruda na de outro. */
const MAGNET = 10
const NAME_MAX = 40

export const emptyHouse: House = { rooms: [], openings: [], furniture: [] }

const updateRoom = (house: House, id: string, change: (room: Room) => Room): House => ({
  ...house,
  rooms: house.rooms.map((room) => (room.id === id ? change(room) : room)),
})

/** Mantém a abertura dentro do vão interno da parede em que ela está. */
function fitOpening(opening: Opening, room: Room): Opening {
  const inner = innerSize(sideLength(room, opening.side))
  const width = clamp(opening.width, Math.min(OPENING_MIN, inner), inner)
  return { ...opening, width, offset: clamp(opening.offset, HALF_WALL, HALF_WALL + inner - width) }
}

/** Ajusta aos limites uma casa salva antes das regras atuais. */
export function normalizeHouse(house: House): House {
  const rooms = house.rooms.map((room) => ({ ...room, width: fitSize(room.width), depth: fitSize(room.depth) }))
  const openings = house.openings.map((opening) => {
    const room = rooms.find((r) => r.id === opening.roomId)
    return room ? fitOpening(opening, room) : opening
  })
  return { ...house, rooms, openings }
}

/** Cria um cômodo com 3 × 3 m por dentro à direita da casa. */
export function addRoom(house: House): House {
  const bounds = houseBounds(house)
  const id = nextId('r', house.rooms)
  const room = {
    id,
    name: `Cômodo ${id.slice(1)}`,
    x: bounds ? bounds.x + bounds.width : 0,
    y: bounds?.y ?? 0,
    width: axisSize(300),
    depth: axisSize(300),
  }
  return { ...house, rooms: [...house.rooms, room] }
}

export function renameRoom(house: House, id: string, name: string): House {
  const clean = name.trim().slice(0, NAME_MAX)
  return clean ? updateRoom(house, id, (room) => ({ ...room, name: clean })) : house
}

function dock(start: number, length: number, edges: readonly number[]): number {
  const candidates = edges.flatMap((edge) => [edge, edge - length])
  const nearest = candidates.toSorted((a, b) => Math.abs(a - start) - Math.abs(b - start))[0]
  return nearest !== undefined && Math.abs(nearest - start) <= MAGNET ? nearest : snap(start)
}

export function moveRoom(house: House, id: string, to: Point): House {
  const others = house.rooms.filter((room) => room.id !== id)
  return updateRoom(house, id, (room) => ({
    ...room,
    x: dock(to.x, room.width, others.flatMap((o) => [o.x, o.x + o.width])),
    y: dock(to.y, room.depth, others.flatMap((o) => [o.y, o.y + o.depth])),
  }))
}

export function resizeRoom(house: House, id: string, size: Partial<Pick<Room, 'width' | 'depth'>>): House {
  const resized = updateRoom(house, id, (room) => ({
    ...room,
    width: fitSize(size.width ?? room.width),
    depth: fitSize(size.depth ?? room.depth),
  }))
  const room = resized.rooms.find((r) => r.id === id)
  if (!room) return house
  return { ...resized, openings: resized.openings.map((o) => (o.roomId === id ? fitOpening(o, room) : o)) }
}

/** Remove o cômodo com suas portas e janelas. Os móveis ficam. */
export function removeRoom(house: House, id: string): House {
  return {
    ...house,
    rooms: house.rooms.filter((room) => room.id !== id),
    openings: house.openings.filter((opening) => opening.roomId !== id),
  }
}

/** A abertura cairia em cima de outra na mesma parede, mesmo que seja do cômodo vizinho? */
function isBlocked(house: House, opening: Opening): boolean {
  const [placed] = placeOpenings({ ...house, openings: [opening] })
  if (!placed) return true
  return placeOpenings(house).some(
    (o) => o.horizontal === placed.horizontal && o.at === placed.at && o.start < placed.end && placed.start < o.end,
  )
}

/** Cria a abertura no lugar livre mais perto do meio de um lado do cômodo. */
export function addOpening(house: House, roomId: string, kind: Opening['kind']): House {
  const room = house.rooms.find((r) => r.id === roomId)
  if (!room) return house
  const width = kind === 'door' ? 80 : 120
  const id = nextId('o', house.openings)
  const candidates = (['top', 'right', 'bottom', 'left'] as const).flatMap((side) => {
    const free = Math.max(0, innerSize(sideLength(room, side)) - width)
    const middle = snap(free / 2)
    return Array.from({ length: Math.floor(free / SNAP) + 1 }, (_, i) => i * SNAP)
      .toSorted((a, b) => Math.abs(a - middle) - Math.abs(b - middle))
      .map((distance) => fitOpening({ id, kind, roomId, side, offset: HALF_WALL + distance, width }, room))
  })
  // Sem lugar livre, entra assim mesmo e o usuário ajusta.
  const opening = candidates.find((candidate) => !isBlocked(house, candidate)) ?? candidates[0]!
  return { ...house, openings: [...house.openings, opening] }
}

export interface OpeningChange {
  readonly side?: Side
  readonly offset?: number
  readonly width?: number
}

/** Muda lado, distância ou largura. Se não couber onde foi pedido, vai para o lugar livre mais perto ou fica como está. */
export function updateOpening(house: House, id: string, change: OpeningChange): House {
  const current = house.openings.find((o) => o.id === id)
  const room = current && house.rooms.find((r) => r.id === current.roomId)
  if (!current || !room) return house
  const next = fitOpening({ ...current, ...change }, room)
  const free = freeStretches(house, room, next.side, id)
  if (fits(free, next.offset, next.width)) return replaceOpening(house, next)
  const offsets = free
    .filter((s) => s.to - s.from >= next.width)
    .map((s) => clamp(next.offset, s.from, s.to - next.width))
    .toSorted((a, b) => Math.abs(a - next.offset) - Math.abs(b - next.offset))
  return offsets[0] === undefined ? house : replaceOpening(house, { ...next, offset: offsets[0] })
}

export function removeOpening(house: House, id: string): House {
  return { ...house, openings: house.openings.filter((opening) => opening.id !== id) }
}

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.depth && b.y < a.y + a.depth

/** Nomes dos cômodos que cada cômodo sobrepõe, por id. */
export function findRoomOverlaps(house: House): Map<string, string[]> {
  return new Map(
    house.rooms.flatMap((room) => {
      const over = house.rooms.filter((other) => other.id !== room.id && overlaps(room, other))
      return over.length > 0 ? [[room.id, over.map((other) => other.name)]] : []
    }),
  )
}
