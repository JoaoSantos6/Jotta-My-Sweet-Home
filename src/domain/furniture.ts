import type { CatalogItem } from './catalog'
import { clamp, nextId, snap } from './house'
import type { Furniture, FurnitureColor, House } from './house'

export const FURNITURE_MIN = 5
export const FURNITURE_MAX = 1000
export const HEIGHT_MIN = 1
export const HEIGHT_MAX = 260

export interface Point {
  readonly x: number
  readonly y: number
}

const radians = (degrees: number) => (degrees * Math.PI) / 180

/** Os quatro cantos do móvel na planta, já girado. */
export function furnitureCorners(f: Furniture): Point[] {
  const cos = Math.cos(radians(f.rotation))
  const sin = Math.sin(radians(f.rotation))
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx = 0, sy = 0]) => {
    const dx = (sx * f.width) / 2
    const dy = (sy * f.depth) / 2
    return { x: f.x + dx * cos - dy * sin, y: f.y + dx * sin + dy * cos }
  })
}

/** Encaixa a borda (não o centro), para o móvel poder encostar na parede. */
function snapCenter(f: Furniture, x: number, y: number): Point {
  const corners = furnitureCorners({ ...f, x, y })
  const left = Math.min(...corners.map((c) => c.x))
  const top = Math.min(...corners.map((c) => c.y))
  // Duas casas bastam e evitam restos como 49,999999.
  const tidy = (n: number) => Math.round(n * 100) / 100
  return { x: tidy(x + snap(left) - left), y: tidy(y + snap(top) - top) }
}

function update(house: House, id: string, change: (f: Furniture) => Furniture): House {
  return { ...house, furniture: house.furniture.map((f) => (f.id === id ? change(f) : f)) }
}

export function addFurniture(house: House, item: CatalogItem, at: Point): House {
  const { type, name, width, depth, height } = item
  const placed = { id: nextId('m', house.furniture), type, name, width, depth, height, rotation: 0, ...at }
  return { ...house, furniture: [...house.furniture, { ...placed, ...snapCenter(placed, at.x, at.y) }] }
}

export function moveFurniture(house: House, id: string, to: Point): House {
  return update(house, id, (f) => ({ ...f, ...snapCenter(f, to.x, to.y) }))
}

export function rotateFurniture(house: House, id: string, degrees: number): House {
  return update(house, id, (f) => ({ ...f, rotation: (((f.rotation + degrees) % 360) + 360) % 360 }))
}

export type FurnitureSize = Partial<Pick<Furniture, 'width' | 'depth' | 'height'>>

export function resizeFurniture(house: House, id: string, size: FurnitureSize): House {
  return update(house, id, (f) => ({
    ...f,
    width: clamp(size.width ?? f.width, FURNITURE_MIN, FURNITURE_MAX),
    depth: clamp(size.depth ?? f.depth, FURNITURE_MIN, FURNITURE_MAX),
    height: clamp(size.height ?? f.height, HEIGHT_MIN, HEIGHT_MAX),
  }))
}

export function duplicateFurniture(house: House, id: string): House {
  const source = house.furniture.find((f) => f.id === id)
  if (!source) return house
  const copy = { ...source, id: nextId('m', house.furniture), x: source.x + 20, y: source.y + 20 }
  return { ...house, furniture: [...house.furniture, copy] }
}

export function removeFurniture(house: House, id: string): House {
  return { ...house, furniture: house.furniture.filter((f) => f.id !== id) }
}

/** Passo exato dos direcionais: sem encaixe. */
export function nudgeFurniture(house: House, id: string, dx: number, dy: number): House {
  return update(house, id, (f) => ({ ...f, x: f.x + dx, y: f.y + dy }))
}

/** null volta à cor original. */
export function colorFurniture(house: House, id: string, color: FurnitureColor | null): House {
  return update(house, id, (f) => {
    const plain: { color?: FurnitureColor } & Omit<Furniture, 'color'> = { ...f }
    delete plain.color
    return color ? { ...plain, color } : plain
  })
}
