import { FURNITURE_COLORS } from './house'
import type { Furniture, House, Link, Opening, Room } from './house'

type Raw = Record<string, unknown>

class InvalidHouse extends Error {}

function record(value: unknown): Raw {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new InvalidHouse()
  return Object.fromEntries(Object.entries(value))
}
function text(value: unknown): string {
  if (typeof value !== 'string') throw new InvalidHouse()
  return value
}
function number(value: unknown, min = -1e6, max = 1e6): number {
  if (typeof value !== 'number' || !(value >= min && value <= max)) throw new InvalidHouse()
  return value
}
function only<T>(value: unknown, accepted: T): T {
  if (value !== accepted) throw new InvalidHouse()
  return accepted
}
function oneOf<T extends string>(value: unknown, options: readonly T[]): T {
  const found = options.find((option) => option === value)
  if (found === undefined) throw new InvalidHouse()
  return found
}
function list<T extends { readonly id: string }>(value: unknown, parse: (raw: Raw) => T): T[] {
  if (!Array.isArray(value)) throw new InvalidHouse()
  const items = value.map((entry) => parse(record(entry)))
  if (new Set(items.map((item) => item.id)).size !== items.length) throw new InvalidHouse()
  return items
}

const room = (r: Raw): Room => ({
  id: text(r.id), name: text(r.name), x: number(r.x), y: number(r.y),
  width: number(r.width, 1), depth: number(r.depth, 1),
  ...(r.lead === true ? { lead: true } : {}),
})
/** Numa janela os campos de porta são ignorados; numa porta, só valem os valores conhecidos. */
const door = (r: Raw): Pick<Opening, 'hinge' | 'swing' | 'sliding'> => ({
  ...(r.hinge === undefined ? {} : { hinge: oneOf(r.hinge, ['end']) }),
  ...(r.swing === undefined ? {} : { swing: oneOf(r.swing, ['out']) }),
  ...(r.sliding === undefined ? {} : { sliding: only(r.sliding, true as const) }),
})
const opening = (r: Raw): Opening => {
  const kind = oneOf(r.kind, ['door', 'window'])
  return {
    id: text(r.id), kind, roomId: text(r.roomId),
    side: oneOf(r.side, ['top', 'right', 'bottom', 'left']),
    offset: number(r.offset, 0), width: number(r.width, 1),
    ...(kind === 'door' ? door(r) : {}),
  }
}
const furniture = (r: Raw): Furniture => ({
  id: text(r.id), type: text(r.type), name: text(r.name), x: number(r.x), y: number(r.y),
  width: number(r.width, 1), depth: number(r.depth, 1), height: number(r.height, 1), rotation: number(r.rotation),
  ...(r.color === undefined ? {} : { color: oneOf(r.color, FURNITURE_COLORS) }),
})

function links(value: unknown): Link[] {
  if (!Array.isArray(value)) throw new InvalidHouse()
  return value.map((entry) => {
    const r = record(entry)
    return { a: text(r.a), b: text(r.b), kind: oneOf(r.kind, ['open', 'merged']) }
  })
}

/** Valida um dado vindo de fora. Devolve null se não for uma casa. */
export function parseHouse(value: unknown): House | null {
  try {
    const raw = record(value)
    return {
      rooms: list(raw.rooms, room),
      openings: list(raw.openings, opening),
      furniture: list(raw.furniture, furniture),
      ...(raw.links === undefined ? {} : { links: links(raw.links) }),
    }
  } catch (error) {
    if (error instanceof InvalidHouse) return null
    throw error
  }
}
