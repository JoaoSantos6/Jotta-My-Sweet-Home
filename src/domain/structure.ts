import { axisSize, clamp, houseBounds, nextId, snap } from './house'
import type { House, Link, Opening, Rect, Room, Side } from './house'
import type { Point } from './furniture'
import { contact, groupOf, joins, openSegments } from './links'
import { fits, freeStretches, innerSpan, OPENING_MIN, replaceOpening, walledStretches } from './openings'
import type { Stretch } from './openings'
import { placeOpenings } from './walls'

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
function fitOpening(house: House, opening: Opening): Opening {
  const room = house.rooms.find((r) => r.id === opening.roomId)
  if (!room) return opening
  const { from, to } = innerSpan(house, room, opening.side)
  const width = clamp(opening.width, Math.min(OPENING_MIN, to - from), to - from)
  return { ...opening, width, offset: clamp(opening.offset, from, to - width) }
}

const longEnough = (s: Stretch) => s.to - s.from >= OPENING_MIN

/** A abertura está em parede, sem outra por cima e sem parede atravessada. */
function isClean(house: House, opening: Opening): boolean {
  const room = house.rooms.find((r) => r.id === opening.roomId)
  return !room || fits(freeStretches(house, room, opening.side, opening.id), opening.offset, opening.width)
}

/**
 * Depois de mexer em cômodos ou ligações: a ligação sem encontro acaba, e a abertura que ficou sem
 * parede, ou que a própria mudança pôs sobre outra ou atravessada, vai para o trecho livre mais perto,
 * encolhendo se preciso; é removida quando nenhum trecho tem 40 cm. Sem `before` (ao abrir a casa),
 * só a falta de parede conta, para a casa reabrir como foi salva.
 */
function settle(house: House, before?: House): House {
  if (!house.links) return house
  const next = { ...house, links: openSegments(house).map((segment) => segment.link) }
  const placed = new Map<string, Opening>()
  const free = (room: Room, side: Side) => freeStretches({ ...next, openings: [...placed.values()] }, room, side)
  const wasClean = (id: string) => before?.openings.some((o) => o.id === id && isClean(before, o)) ?? false

  // Primeiro ficam as que continuam valendo, para as deslocadas não tomarem o lugar delas.
  const loose: [Opening, Room][] = []
  for (const opening of next.openings) {
    const room = next.rooms.find((r) => r.id === opening.roomId)
    const lost =
      room &&
      (!fits(walledStretches(next, room, opening.side), opening.offset, opening.width) ||
        (wasClean(opening.id) && !fits(free(room, opening.side), opening.offset, opening.width)))
    if (lost) loose.push([opening, room])
    else placed.set(opening.id, opening)
  }
  for (const [opening, room] of loose) {
    const options = free(room, opening.side)
      .filter(longEnough)
      .map((s) => {
        const width = Math.min(opening.width, s.to - s.from)
        return { ...opening, width, offset: clamp(opening.offset, s.from, s.to - width) }
      })
      .toSorted((a, b) => Math.abs(a.offset - opening.offset) - Math.abs(b.offset - opening.offset))
    if (options[0]) placed.set(opening.id, options[0])
  }
  return { ...next, openings: next.openings.flatMap((o) => placed.get(o.id) ?? []) }
}

/** Tira a parede entre dois cômodos encostados; portas e janelas daquele trecho saem. */
export function linkRooms(house: House, a: string, b: string, kind: Link['kind']): House {
  const first = house.rooms.find((r) => r.id === a)
  const second = house.rooms.find((r) => r.id === b)
  const gap = first && second ? contact(first, second) : null
  if (!gap) return house
  const inGap = new Set(
    placeOpenings(house)
      .filter((o) => o.horizontal === gap.horizontal && o.at === gap.at && o.start < gap.end && o.end > gap.start)
      .map((o) => o.opening.id),
  )
  const linked = {
    ...house,
    openings: house.openings.filter((o) => !inGap.has(o.id)),
    links: [...(house.links ?? []).filter((link) => !joins(link, a, b)), { a, b, kind }],
  }
  return settle(linked, house)
}

/** Devolve a parede entre os dois. */
export function unlinkRooms(house: House, a: string, b: string): House {
  return settle({ ...house, links: (house.links ?? []).filter((link) => !joins(link, a, b)) }, house)
}

/** Ajusta aos limites uma casa salva antes das regras atuais. */
export function normalizeHouse(house: House): House {
  const rooms = house.rooms.map((room) => ({ ...room, width: fitSize(room.width), depth: fitSize(room.depth) }))
  const sized = { ...house, rooms }
  return settle({ ...sized, openings: sized.openings.map((opening) => fitOpening(sized, opening)) })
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

/** Quanto andar num eixo: gruda a borda de qualquer cômodo do grupo na de um de fora, ou encaixa de 5 em 5. */
function dock(wanted: number, start: number, own: readonly number[], others: readonly number[]): number {
  const candidates = others.flatMap((edge) => own.map((mine) => edge - mine))
  const nearest = candidates.toSorted((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted))[0]
  return nearest !== undefined && Math.abs(nearest - wanted) <= MAGNET ? nearest : snap(start + wanted) - start
}

/** Move o cômodo e os ligados a ele. */
export function moveRoom(house: House, id: string, to: Point): House {
  const room = house.rooms.find((r) => r.id === id)
  if (!room) return house
  const group = groupOf(house, id)
  const mine = house.rooms.filter((r) => group.has(r.id))
  const others = house.rooms.filter((r) => !group.has(r.id))
  const dx = dock(to.x - room.x, room.x, mine.flatMap((r) => [r.x, r.x + r.width]), others.flatMap((o) => [o.x, o.x + o.width]))
  const dy = dock(to.y - room.y, room.y, mine.flatMap((r) => [r.y, r.y + r.depth]), others.flatMap((o) => [o.y, o.y + o.depth]))
  return { ...house, rooms: house.rooms.map((r) => (group.has(r.id) ? { ...r, x: r.x + dx, y: r.y + dy } : r)) }
}

/** Os ligados que estão depois da borda que andou acompanham. */
export function resizeRoom(house: House, id: string, size: Partial<Pick<Room, 'width' | 'depth'>>): House {
  const room = house.rooms.find((r) => r.id === id)
  if (!room) return house
  const width = fitSize(size.width ?? room.width)
  const depth = fitSize(size.depth ?? room.depth)
  const group = groupOf(house, id)
  const rooms = house.rooms.map((r) => {
    if (r.id === id) return { ...r, width, depth }
    if (!group.has(r.id)) return r
    return {
      ...r,
      x: r.x >= room.x + room.width ? r.x + width - room.width : r.x,
      y: r.y >= room.y + room.depth ? r.y + depth - room.depth : r.y,
    }
  })
  const resized = { ...house, rooms }
  return settle({ ...resized, openings: resized.openings.map((o) => (o.roomId === id ? fitOpening(resized, o) : o)) }, house)
}

/** Remove o cômodo com suas portas, janelas e ligações. Os móveis ficam. */
export function removeRoom(house: House, id: string): House {
  const rest = {
    ...house,
    rooms: house.rooms.filter((room) => room.id !== id),
    openings: house.openings.filter((opening) => opening.roomId !== id),
  }
  return settle(house.links ? { ...rest, links: house.links.filter((link) => link.a !== id && link.b !== id) } : rest, house)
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
  const asked = fitOpening(house, { ...current, ...change })
  // A largura máxima é o maior trecho contínuo de parede do lado, parando nas paredes que chegam nele.
  const bare = freeStretches({ ...house, openings: [] }, room, asked.side)
  const longest = Math.max(0, ...bare.map((s) => s.to - s.from))
  if (longest < OPENING_MIN) return house
  const next = { ...asked, width: Math.min(asked.width, longest) }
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
