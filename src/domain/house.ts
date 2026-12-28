/** Medidas em centímetros. Na planta, x cresce para a direita e y para baixo. */

export type Side = 'top' | 'right' | 'bottom' | 'left'

export interface Rect {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly depth: number
}

/** Retângulo medido pelo eixo das paredes. */
export interface Room extends Rect {
  readonly id: string
  readonly name: string
  /** Num cômodo de vários pedaços, o que dá o nome ao conjunto. */
  readonly lead?: boolean
}

/** Porta ou janela presa a um lado de um cômodo. */
export interface Opening {
  readonly id: string
  readonly kind: 'door' | 'window'
  readonly roomId: string
  readonly side: Side
  /** Distância do canto esquerdo (lados horizontais) ou superior (verticais). */
  readonly offset: number
  readonly width: number
  /** Só de porta. Dobradiça no fim do vão (direita ou baixo); ausente, no começo. */
  readonly hinge?: 'end'
  /** Só de porta. Abre para fora do cômodo a que pertence; ausente, para dentro. */
  readonly swing?: 'out'
  /** Só de porta. De correr; ausente, de abrir. */
  readonly sliding?: true
}

/** Cores que um móvel pode receber; os tons de tela ficam na interface (SPEC-006). */
export const FURNITURE_COLORS = [
  'white', 'beige', 'gray', 'graphite', 'black', 'light-wood', 'dark-wood',
  'blue', 'green', 'mustard', 'terracotta', 'wine', 'pink',
] as const
export type FurnitureColor = (typeof FURNITURE_COLORS)[number]

export interface Furniture {
  readonly id: string
  /** Tipo do catálogo; define o desenho. */
  readonly type: string
  readonly name: string
  /** Centro do móvel. */
  readonly x: number
  readonly y: number
  readonly width: number
  readonly depth: number
  readonly height: number
  /** Graus no sentido horário. Em 0, as costas do móvel ficam para cima na planta. */
  readonly rotation: number
  /** Ausente é a cor original. */
  readonly color?: FurnitureColor
}

/** Dois cômodos sem parede no trecho em que se encostam: `open` mantém dois cômodos; `merged`, um só. */
export interface Link {
  readonly a: string
  readonly b: string
  readonly kind: 'open' | 'merged'
}

export interface House {
  readonly rooms: readonly Room[]
  readonly openings: readonly Opening[]
  readonly furniture: readonly Furniture[]
  readonly links?: readonly Link[]
}

export const WALL_THICKNESS = 10
/** Quanto a parede avança para dentro de cada lado do cômodo. */
export const HALF_WALL = WALL_THICKNESS / 2
/** Vão interno (o que a trena mede) a partir da medida pelo eixo das paredes, e o contrário. */
export const innerSize = (axis: number) => axis - WALL_THICKNESS
export const axisSize = (inner: number) => inner + WALL_THICKNESS
/** Encaixe de móveis e cômodos. */
export const SNAP = 5

export const snap = (value: number) => Math.round(value / SNAP) * SNAP
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Próximo id livre com o prefixo dado: m1, m2, m3… */
export function nextId(prefix: string, items: readonly { readonly id: string }[]): string {
  const used = items.map((item) => Number(item.id.slice(prefix.length))).filter(Number.isFinite)
  return `${prefix}${Math.max(0, ...used) + 1}`
}

export function sideLength(room: Rect, side: Side): number {
  return side === 'top' || side === 'bottom' ? room.width : room.depth
}

/** Retângulo que envolve todos os cômodos, ou null se a casa estiver vazia. */
export function houseBounds(house: House): Rect | null {
  if (house.rooms.length === 0) return null
  const x = Math.min(...house.rooms.map((r) => r.x))
  const y = Math.min(...house.rooms.map((r) => r.y))
  return {
    x,
    y,
    width: Math.max(...house.rooms.map((r) => r.x + r.width)) - x,
    depth: Math.max(...house.rooms.map((r) => r.y + r.depth)) - y,
  }
}

/** Ex.: 350 → "3,50 m". */
export function formatMeters(cm: number): string {
  return `${(cm / 100).toFixed(2).replace('.', ',')} m`
}

/** Áreas uma por cima da outra; encostar não conta. */
export const overlapping = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.depth && b.y < a.y + a.depth
