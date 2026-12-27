import type { House, Link, Rect, Room } from './house'
import type { Wall } from './walls'

/** Encontro mínimo para dois cômodos poderem ficar sem parede entre si, em cm. */
export const LINK_MIN = 40

/** Trecho de borda que os dois retângulos dividem, ou null se não se encostam o bastante. */
export function contact(a: Rect, b: Rect): Wall | null {
  const vertical = a.x + a.width === b.x ? b.x : b.x + b.width === a.x ? a.x : null
  if (vertical !== null) {
    const start = Math.max(a.y, b.y)
    const end = Math.min(a.y + a.depth, b.y + b.depth)
    if (end - start >= LINK_MIN) return { horizontal: false, at: vertical, start, end }
  }
  const horizontal = a.y + a.depth === b.y ? b.y : b.y + b.depth === a.y ? a.y : null
  if (horizontal !== null) {
    const start = Math.max(a.x, b.x)
    const end = Math.min(a.x + a.width, b.x + b.width)
    if (end - start >= LINK_MIN) return { horizontal: true, at: horizontal, start, end }
  }
  return null
}

/** Trechos sem parede, um por ligação que ainda vale. */
export function openSegments(house: House): (Wall & { readonly link: Link })[] {
  return (house.links ?? []).flatMap((link) => {
    const a = house.rooms.find((r) => r.id === link.a)
    const b = house.rooms.find((r) => r.id === link.b)
    const line = a && b ? contact(a, b) : null
    return line ? [{ ...line, link }] : []
  })
}

export const joins = (link: Link, a: string, b: string) => (link.a === a && link.b === b) || (link.a === b && link.b === a)

function connected(links: readonly Link[], id: string): Set<string> {
  const found = new Set([id])
  for (let size = 0; size !== found.size; ) {
    size = found.size
    for (const { a, b } of links) {
      if (found.has(a) || found.has(b)) found.add(a).add(b)
    }
  }
  return found
}

/** Pedaços que se movem junto com este, ele incluído. */
export const groupOf = (house: House, id: string) => connected(house.links ?? [], id)

/** Pedaços que formam o mesmo cômodo. */
export const piecesOf = (house: House, id: string) =>
  connected((house.links ?? []).filter((link) => link.kind === 'merged'), id)

const area = (r: Rect) => r.width * r.depth

/** O maior pedaço do cômodo, onde o nome aparece. */
export function largestPiece(house: House, id: string): Room | undefined {
  const ids = piecesOf(house, id)
  return house.rooms.filter((r) => ids.has(r.id)).toSorted((a, b) => area(b) - area(a))[0]
}

/** O pedaço que dá o nome ao cômodo: o escolhido ao juntar ou, se ele saiu, o maior. */
export function namerOf(house: House, id: string): Room | undefined {
  const ids = piecesOf(house, id)
  return house.rooms.find((r) => ids.has(r.id) && r.lead) ?? largestPiece(house, id)
}

export const roomName = (house: House, id: string) => namerOf(house, id)?.name ?? ''

export const neighbors = (house: House, room: Room) =>
  house.rooms.filter((other) => other.id !== room.id && contact(room, other))

/** Paredes que voltaram porque dois pedaços deixaram de se encostar, com os nomes que se viam. */
export function lostWalls(before: House, after: House): [string, string][] {
  const still = new Set(openSegments(after).map(({ link }) => [link.a, link.b].sort().join()))
  return openSegments(before)
    .map(({ link }) => link)
    .filter((link) => !still.has([link.a, link.b].sort().join()))
    .filter((link) => [link.a, link.b].every((id) => after.rooms.some((r) => r.id === id)))
    .map(({ a, b }) => {
      const names: [string, string] = [roomName(before, a), roomName(before, b)]
      // Pedaços do mesmo cômodo se distinguem pelo nome próprio.
      return names[0] !== names[1] ? names : [before.rooms.find((r) => r.id === a)!.name, before.rooms.find((r) => r.id === b)!.name]
    })
}
