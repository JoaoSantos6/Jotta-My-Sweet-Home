import { axisSize, clamp, houseBounds, nextId, overlapping as overlaps, snap } from './house'
import type { House, Link, Opening, Room, Side } from './house'
import type { Point } from './furniture'
import { contact, groupOf, joins, largestPiece, namerOf, openSegments, piecesOf, roomName } from './links'
import { gapsAfterResize, stretchToward } from './gaps'
import type { Gap } from './gaps'
import { resizeAxis } from './resize'
import type { Axis } from './resize'
import { fits, freeStretches, innerSpan, placeableStretches, OPENING_MIN, replaceOpening, walledStretches, wallSpan } from './openings'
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

/**
 * Mantém a abertura dentro da parede em que ela está. Com `inner`, dentro do vão interno: vale para
 * quem a operação mexe; ao abrir a casa, uma abertura salva num canto aberto fica onde está.
 */
function fitOpening(house: House, opening: Opening, inner = false): Opening {
  const room = house.rooms.find((r) => r.id === opening.roomId)
  if (!room) return opening
  const { from, to } = inner ? innerSpan(room, opening.side) : wallSpan(house, room, opening.side)
  const width = clamp(opening.width, Math.min(OPENING_MIN, to - from), to - from)
  return { ...opening, width, offset: clamp(opening.offset, from, to - width) }
}

const longEnough = (s: Stretch) => s.to - s.from >= OPENING_MIN

/** Dentro de um cômodo não há parede: liga os pedaços dele que passaram a se encostar. */
function completeRooms(house: House): House {
  let links = house.links ?? []
  house.rooms.forEach((a, i) => {
    const ids = piecesOf(house, a.id)
    for (const b of house.rooms.slice(i + 1)) {
      const linked = links.some((link) => link.kind === 'merged' && joins(link, a.id, b.id))
      if (!linked && ids.has(b.id) && contact(a, b)) {
        links = [...links.filter((link) => !joins(link, a.id, b.id)), { a: a.id, b: b.id, kind: 'merged' }]
      }
    }
  })
  return { ...house, links }
}

/** Cômodo que perdeu o pedaço que dava o nome fica com o do maior, e não troca mais sozinho. */
function markNamers(house: House): House {
  return house.rooms.reduce((current, room) => {
    const ids = piecesOf(current, room.id)
    const unnamed = ids.size > 1 && !current.rooms.some((r) => ids.has(r.id) && r.lead)
    return unnamed ? setLead(current, ids, largestPiece(current, room.id)!.id) : current
  }, house)
}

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
  const linked = completeRooms({ ...house, links: openSegments(house).map((segment) => segment.link) })
  const next = before ? markNamers(linked) : linked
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
    const span = innerSpan(room, opening.side)
    const options = free(room, opening.side)
      .map((s) => ({ from: Math.max(s.from, span.from), to: Math.min(s.to, span.to) }))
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

/**
 * Tira a parede entre dois pedaços encostados; portas e janelas daquele trecho saem.
 * `open` mantém dois cômodos; `merged` faz um só, com o nome que o primeiro mostra.
 */
export function linkRooms(house: House, a: string, b: string, kind: Link['kind']): House {
  const first = house.rooms.find((r) => r.id === a)
  const second = house.rooms.find((r) => r.id === b)
  if (!first || !second || !contact(first, second)) return house
  const lead = namerOf(house, a)!.id
  const ids = new Set([...piecesOf(house, a), ...piecesOf(house, b)])
  const members = house.rooms.filter((r) => ids.has(r.id))
  // Ao juntar, todos os pedaços que se encostam ficam sem parede entre si.
  const pairs: [Room, Room][] =
    kind === 'open'
      ? [[first, second]]
      : members.flatMap((x, i) => members.slice(i + 1).filter((y) => contact(x, y)).map((y): [Room, Room] => [x, y]))
  const gaps = pairs.map(([x, y]) => contact(x, y)!)
  const inGap = new Set(
    placeOpenings(house)
      .filter((o) => gaps.some((g) => o.horizontal === g.horizontal && o.at === g.at && o.start < g.end && o.end > g.start))
      .map((o) => o.opening.id),
  )
  const linked: House = {
    ...house,
    openings: house.openings.filter((o) => !inGap.has(o.id)),
    links: [
      ...(house.links ?? []).filter((link) => !pairs.some(([x, y]) => joins(link, x.id, y.id))),
      ...pairs.map(([x, y]) => ({ a: x.id, b: y.id, kind })),
    ],
  }
  return settle(kind === 'merged' ? setLead(linked, ids, lead) : linked, house)
}

/** Solta só este pedaço, que volta a ter o próprio nome. As ligações sem parede continuam. */
export function splitRoom(house: House, id: string): House {
  if (piecesOf(house, id).size < 2) return house
  const links = (house.links ?? []).filter((link) => link.kind !== 'merged' || (link.a !== id && link.b !== id))
  return settle({ ...house, links, rooms: house.rooms.map((r) => (r.id === id ? unled(r) : r)) }, house)
}

/** Devolve a parede entre os dois. */
export function unlinkRooms(house: House, a: string, b: string): House {
  return settle({ ...house, links: (house.links ?? []).filter((link) => !joins(link, a, b)) }, house)
}

/** Devolve todas as paredes entre os cômodos destes dois pedaços. */
export function divideRooms(house: House, a: string, b: string): House {
  const [first, second] = [piecesOf(house, a), piecesOf(house, b)]
  const between = (house.links ?? []).filter(
    (link) => link.kind === 'open' && ((first.has(link.a) && second.has(link.b)) || (first.has(link.b) && second.has(link.a))),
  )
  return between.reduce((next, link) => unlinkRooms(next, link.a, link.b), house)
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

const unled = ({ lead: _lead, ...room }: Room): Room => room

/** Só um pedaço do cômodo fica marcado como o que dá o nome. */
function setLead(house: House, ids: ReadonlySet<string>, lead: string): House {
  return {
    ...house,
    rooms: house.rooms.map((r) => (!ids.has(r.id) ? r : r.id === lead ? { ...unled(r), lead: true } : unled(r))),
  }
}

export function renameRoom(house: House, id: string, name: string): House {
  const clean = name.trim().slice(0, NAME_MAX)
  const namer = namerOf(house, id)
  if (!clean || !namer) return house
  const ids = piecesOf(house, id)
  const renamed = updateRoom(house, namer.id, (room) => ({ ...room, name: clean }))
  return ids.size > 1 ? setLead(renamed, ids, namer.id) : renamed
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

/** Muda um eixo; as aberturas das paredes perpendiculares ficam no mesmo ponto da casa. */
function resizeOneAxis(house: House, id: string, axis: Axis, size: number): House {
  const result = resizeAxis(house, id, axis, size)
  if (!result) return house
  const sides: readonly Side[] = axis === 'x' ? ['top', 'bottom'] : ['left', 'right']
  const openings =
    result.edge === 'end'
      ? house.openings
      : house.openings.map((o) => (o.roomId === id && sides.includes(o.side) ? { ...o, offset: o.offset + result.delta } : o))
  return { ...house, rooms: result.rooms, openings }
}

/** Cresce ou encolhe pela borda que menos desarruma a casa. */
export function resizeRoom(house: House, id: string, size: Partial<Pick<Room, 'width' | 'depth'>>): House {
  const room = house.rooms.find((r) => r.id === id)
  if (!room) return house
  const wide = resizeOneAxis(house, id, 'x', fitSize(size.width ?? room.width))
  const resized = resizeOneAxis(wide, id, 'y', fitSize(size.depth ?? room.depth))
  if (resized === house) return house
  // Quem estava no vão interno continua nele; só uma abertura antiga de canto aberto pode passar.
  const wasInner = new Set(
    house.openings
      .filter((o) => {
        const span = innerSpan(room, o.side)
        return o.roomId === id && o.offset >= span.from && o.offset + o.width <= span.to
      })
      .map((o) => o.id),
  )
  const openings = resized.openings.map((o) => (o.roomId === id ? fitOpening(resized, o, wasInner.has(o.id)) : o))
  return settle({ ...resized, openings }, house)
}

/** As paredes que a medida digitada em `typed` separou. */
export const resizeGaps = (before: House, after: House, typed: string): Gap[] =>
  gapsAfterResize(before, after, typed, axisSize(ROOM_MAX))

/**
 * Estica `id` até encostar de novo em `toward`; a ligação que havia volta, com o nome do conjunto.
 * As aberturas seguem as regras da borda que anda.
 */
export function stretchRoom(before: House, after: House, id: string, toward: string): House {
  const room = after.rooms.find((r) => r.id === id)
  const plan = stretchToward(before, after, id, toward, axisSize(ROOM_MAX))
  if (!room || !plan) return after
  const sides: readonly Side[] = plan.axis === 'x' ? ['top', 'bottom'] : ['left', 'right']
  // Quem estava no vão interno continua nele.
  const wasInner = (o: Opening) => {
    const span = innerSpan(room, o.side)
    return o.offset >= span.from && o.offset + o.width <= span.to
  }
  const moved: House = {
    ...after,
    rooms: after.rooms.map((r) => (r.id === id ? plan.room : r)),
    openings: after.openings.map((o) =>
      !plan.first && o.roomId === id && sides.includes(o.side) ? { ...o, offset: o.offset + plan.amount } : o,
    ),
  }
  const openings = moved.openings.map((o, i) => (o.roomId === id ? fitOpening(moved, o, wasInner(after.openings[i]!)) : o))
  const link = before.links?.find((l) => joins(l, id, toward))
  if (!link) return settle({ ...moved, openings }, after)
  const links = [...(moved.links ?? []).filter((l) => !joins(l, id, toward)), link]
  const linked = settle({ ...moved, openings, links }, after)
  if (link.kind !== 'merged') return linked
  const lead = namerOf(before, id)!.id
  const ids = piecesOf(linked, id)
  return ids.has(lead) ? setLead(linked, ids, lead) : linked
}

/** Remove o cômodo inteiro, com suas portas, janelas e ligações. Os móveis ficam. */
export function removeRoom(house: House, id: string): House {
  const ids = piecesOf(house, id)
  const rest = {
    ...house,
    rooms: house.rooms.filter((room) => !ids.has(room.id)),
    openings: house.openings.filter((opening) => !ids.has(opening.roomId)),
  }
  return settle(house.links ? { ...rest, links: house.links.filter((link) => !ids.has(link.a) && !ids.has(link.b)) } : rest, house)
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
  // Quem é editado volta para dentro do vão interno.
  const span = innerSpan(room, change.side ?? current.side)
  const wanted = { ...current, ...change }
  const inner = span.to - span.from
  const width = clamp(wanted.width, Math.min(OPENING_MIN, inner), inner)
  const asked = { ...wanted, width, offset: clamp(wanted.offset, span.from, span.to - width) }
  // A largura máxima é o maior trecho contínuo de parede do lado, parando nas paredes que chegam nele.
  const bare = placeableStretches({ ...house, openings: [] }, room, asked.side)
  const longest = Math.max(0, ...bare.map((s) => s.to - s.from))
  if (longest < OPENING_MIN) return house
  const next = { ...asked, width: Math.min(asked.width, longest) }
  const free = placeableStretches(house, room, next.side, id)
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

/** Nomes dos cômodos que cada pedaço sobrepõe, por id. */
export function findRoomOverlaps(house: House): Map<string, string[]> {
  return new Map(
    house.rooms.flatMap((room) => {
      const over = house.rooms.filter((other) => other.id !== room.id && overlaps(room, other))
      return over.length > 0 ? [[room.id, over.map((other) => roomName(house, other.id))]] : []
    }),
  )
}

/** Passo exato dos direcionais: leva o grupo ligado, sem encaixe nem ímã. */
export function nudgeRoom(house: House, id: string, dx: number, dy: number): House {
  const group = groupOf(house, id)
  return { ...house, rooms: house.rooms.map((r) => (group.has(r.id) ? { ...r, x: r.x + dx, y: r.y + dy } : r)) }
}
