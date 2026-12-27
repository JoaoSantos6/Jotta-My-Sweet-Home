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
}

export interface House {
  readonly rooms: readonly Room[]
  readonly openings: readonly Opening[]
}

export const WALL_THICKNESS = 10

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
