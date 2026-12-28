import type { House } from '../../domain/house'

/** Móveis: arrumar a casa. Planta: mudar cômodos, portas e janelas. */
export type Mode = 'furniture' | 'structure'

export interface Selection {
  /** `link`: a linha tracejada entre dois pedaços; o id é "a|b". */
  readonly kind: 'furniture' | 'room' | 'opening' | 'link'
  readonly id: string
}

/** Depois de digitar uma medida: a casa de antes, a que resultou e o pedaço digitado. */
export interface Resized {
  readonly before: House
  readonly house: House
  readonly id: string
}
