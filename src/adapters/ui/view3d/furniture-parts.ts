import type { Furniture } from '../../../domain/house'

export type Tone = 'wood' | 'fabric' | 'white' | 'dark' | 'glass' | 'rug'

/** Peça de um móvel, em cm, a partir do centro dele e do chão. */
export interface Part {
  readonly x: number
  readonly y: number
  readonly bottom: number
  readonly width: number
  readonly depth: number
  readonly height: number
  readonly tone: Tone
}

/** A peça que a cor escolhida pinta: a colcha nas camas; nos demais, o tom da primeira peça. */
export const mainTone = (parts: readonly Part[], type: string): Tone =>
  type === 'double-bed' || type === 'single-bed' ? 'fabric' : parts[0]!.tone

/** Monta o móvel com blocos simples, sempre dentro das medidas dele. */
export function furnitureParts({ type, width: w, depth: d, height: h }: Furniture): Part[] {
  /** Bloco pela distância à esquerda, às costas e ao chão. */
  const box = (left: number, back: number, bottom: number, width: number, depth: number, height: number, tone: Tone): Part => ({
    x: left + width / 2 - w / 2,
    y: back + depth / 2 - d / 2,
    bottom, width, depth, height, tone,
  })
  const whole = (tone: Tone) => box(0, 0, 0, w, d, h, tone)
  const table = (top: number, tone: Tone) => {
    const leg = Math.min(6, w / 6, d / 6)
    const thick = Math.min(5, top / 4)
    return [
      box(0, 0, top - thick, w, d, thick, tone),
      ...[0, w - leg].flatMap((x) => [0, d - leg].map((y) => box(x, y, 0, leg, leg, top - thick, tone))),
    ]
  }
  switch (type) {
    case 'sofa':
    case 'armchair': {
      const arm = Math.min(18, w * 0.15)
      return [
        box(0, 0, 0, w, d * 0.25, h, 'fabric'),
        box(arm, d * 0.25, 0, w - arm * 2, d * 0.75, h * 0.5, 'fabric'),
        box(0, d * 0.25, 0, arm, d * 0.75, h * 0.7, 'fabric'),
        box(w - arm, d * 0.25, 0, arm, d * 0.75, h * 0.7, 'fabric'),
      ]
    }
    case 'double-bed':
    case 'single-bed':
      return [
        box(0, 0, 0, w, d, h * 0.45, 'wood'),
        box(w * 0.02, d * 0.02, h * 0.45, w * 0.96, d * 0.96, h * 0.4, 'white'),
        box(w * 0.02, d * 0.35, h * 0.85, w * 0.96, d * 0.63, h * 0.05, 'fabric'),
        box(w * 0.1, d * 0.05, h * 0.85, w * 0.8, d * 0.18, h * 0.15, 'white'),
      ]
    case 'chair':
    case 'office-chair': {
      const seat = h * 0.5
      const tone = type === 'chair' ? 'wood' : 'dark'
      return [...table(seat, tone), box(0, 0, seat, w, d * 0.12, h - seat, tone)]
    }
    case 'coffee-table':
    case 'dining-table':
    case 'desk':
      return table(h, 'wood')
    case 'tv-rack':
      return [box(0, 0, 0, w, d, h * 0.7, 'wood'), box(w * 0.12, d * 0.4, h * 0.7, w * 0.76, d * 0.1, h * 0.3, 'dark')]
    case 'bookcase': {
      const shelves = Math.max(2, Math.round(h / 40))
      const thick = Math.min(3, h / 10)
      return [
        box(0, 0, 0, w, d * 0.08, h, 'wood'),
        box(0, 0, 0, thick, d, h, 'wood'),
        box(w - thick, 0, 0, thick, d, h, 'wood'),
        ...Array.from({ length: shelves + 1 }, (_, i) => box(0, 0, (i * (h - thick)) / shelves, w, d, thick, 'wood')),
      ]
    }
    case 'toilet':
      return [box(0, 0, 0, w, d * 0.28, h, 'white'), box(w * 0.08, d * 0.28, 0, w * 0.84, d * 0.72, h * 0.55, 'white')]
    case 'stove':
      return [box(0, 0, 0, w, d, h * 0.97, 'white'), box(w * 0.05, d * 0.05, h * 0.97, w * 0.9, d * 0.9, h * 0.03, 'dark')]
    case 'sink-counter':
    case 'washbasin':
      return [box(0, 0, 0, w, d, h * 0.95, 'white'), box(w * 0.25, d * 0.2, h * 0.95, w * 0.5, d * 0.6, h * 0.05, 'dark')]
    case 'shower':
      return [
        box(0, 0, 0, w, d, Math.min(5, h), 'white'),
        box(0, d - 1, 0, w, 1, h, 'glass'),
        box(w - 1, 0, 0, 1, d, h, 'glass'),
      ]
    case 'rug':
      return [whole('rug')]
    case 'fridge':
    case 'washer':
    case 'counter':
      return [whole('white')]
    default:
      return [whole('wood')]
  }
}
