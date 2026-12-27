/**
 * Que borda anda quando uma medida é digitada (SPEC-003): simula as duas e fica com a que menos
 * desarruma a casa.
 */
import type { House, Link, Room } from './house'
import { contact } from './links'

export type Axis = 'x' | 'y'
/** `end` é a borda direita ou a de baixo; `start`, a esquerda ou a de cima. */
type Edge = 'end' | 'start'

const sizeKey = (axis: Axis) => (axis === 'x' ? 'width' : 'depth')

const overlaps = (a: Room, b: Room) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.depth && b.y < a.y + a.depth

/** Trecho que os dois dividem ao longo da borda, no outro eixo. */
function shared(a: Room, b: Room, axis: Axis): number {
  const other: Axis = axis === 'x' ? 'y' : 'x'
  const length = sizeKey(other)
  return Math.min(a[other] + a[length], b[other] + b[length]) - Math.max(a[other], b[other])
}

function simulate(house: House, room: Room, axis: Axis, size: number, edge: Edge) {
  const key = sizeKey(axis)
  const delta = size - room[key]
  const shift = edge === 'end' ? delta : -delta
  const line = edge === 'end' ? room[axis] + room[key] : room[axis]
  const resized: Room = { ...room, [key]: size, [axis]: edge === 'end' ? room[axis] : room[axis] - delta }
  const others = house.rooms.filter((r) => r.id !== room.id)
  const links = house.links ?? []
  const move = (r: Room): Room => ({ ...r, [axis]: r[axis] + shift })

  const touching = others.filter(
    (r) => (edge === 'end' ? r[axis] === line : r[axis] + r[sizeKey(axis)] === line) && shared(r, room, axis) > 0,
  )
  const carried = new Set(touching.map((r) => r.id))
  // Ligados direto ao redimensionado, mas fora da borda que anda, ficam parados.
  const blocked = new Set(
    links.flatMap(({ a, b }) => (a === room.id ? [b] : b === room.id ? [a] : [])).filter((id) => !carried.has(id)),
  )
  const free = (id: string) => id !== room.id && !blocked.has(id) && !carried.has(id)

  for (let before = -1; before !== carried.size; ) {
    before = carried.size
    for (const { a, b } of links) {
      if (carried.has(a) && free(b)) carried.add(b)
      if (carried.has(b) && free(a)) carried.add(a)
    }
    // Quem passaria a ficar por baixo também é levado.
    const moved: [Room, Room][] = [[room, resized], ...others.filter((r) => carried.has(r.id)).map((r): [Room, Room] => [r, move(r)])]
    for (const piece of others) {
      if (free(piece.id) && moved.some(([was, is]) => overlaps(piece, is) && !overlaps(piece, was))) carried.add(piece.id)
    }
  }

  const rooms = house.rooms.map((r) => (r.id === room.id ? resized : carried.has(r.id) ? move(r) : r))
  const byId = new Map(rooms.map((r) => [r.id, r]))
  const touches = (link: Link, list: ReadonlyMap<string, Room>) => {
    const a = list.get(link.a)
    const b = list.get(link.b)
    return !!a && !!b && contact(a, b) !== null
  }
  const original = new Map(house.rooms.map((r) => [r.id, r]))
  const lost = links.filter((link) => touches(link, original) && !touches(link, byId)).length
  const newOverlaps = rooms.flatMap((a, i) =>
    rooms.slice(i + 1).filter((b) => overlaps(a, b) && !overlaps(original.get(a.id)!, original.get(b.id)!)),
  ).length
  return { rooms, edge, delta, score: [lost, newOverlaps, carried.size] as const }
}

/** A casa com os cômodos no lugar novo, e a borda que andou. */
export function resizeAxis(house: House, id: string, axis: Axis, size: number) {
  const room = house.rooms.find((r) => r.id === id)
  if (!room || room[sizeKey(axis)] === size) return null
  const [end, start] = [simulate(house, room, axis, size, 'end'), simulate(house, room, axis, size, 'start')]
  const difference = end.score.map((value, i) => value - start.score[i]!).find((d) => d !== 0) ?? 0
  return difference > 0 ? start : end
}
