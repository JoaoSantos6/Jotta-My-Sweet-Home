/** Os cômodos como a barra do 3D os mostra. */
import { houseBounds } from '../../domain/house'
import type { House, Rect } from '../../domain/house'
import { piecesOf, roomName } from '../../domain/links'

export interface Choice {
  /** Um pedaço do cômodo escolhido; null é a casa toda. */
  readonly id: string | null
  /** Conta os toques, para repetir o enquadramento. */
  readonly order: number
}

/** Um item por cômodo, na posição do primeiro pedaço. */
export function roomEntries(house: House) {
  const seen = new Set<string>()
  return house.rooms.flatMap((room) => {
    if (seen.has(room.id)) return []
    const ids = piecesOf(house, room.id)
    ids.forEach((id) => seen.add(id))
    return [{ id: room.id, ids, name: roomName(house, room.id) }]
  })
}

/** Os pedaços do cômodo; vazio para a casa toda ou um cômodo que saiu. */
export function piecesFor(house: House, id: string | null): Rect[] {
  if (!id || !house.rooms.some((r) => r.id === id)) return []
  const ids = piecesOf(house, id)
  return house.rooms.filter((r) => ids.has(r.id))
}

/** O retângulo que envolve todos os pedaços. */
export function boxOf(house: House, id: string | null): Rect | null {
  const rooms = piecesFor(house, id)
  return rooms.length ? houseBounds({ ...house, rooms: house.rooms.filter((r) => rooms.includes(r)) }) : null
}
