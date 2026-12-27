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

/** Cômodos que se movem junto com este, ele incluído. */
export function groupOf(house: House, id: string): Set<string> {
  const group = new Set([id])
  for (let size = 0; size !== group.size; ) {
    size = group.size
    for (const { a, b } of house.links ?? []) {
      if (group.has(a) || group.has(b)) group.add(a).add(b)
    }
  }
  return group
}

export const neighbors = (house: House, room: Room) =>
  house.rooms.filter((other) => other.id !== room.id && contact(room, other))
