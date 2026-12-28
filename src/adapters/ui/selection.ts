/** Móveis: arrumar a casa. Planta: mudar cômodos, portas e janelas. */
export type Mode = 'furniture' | 'structure'

export interface Selection {
  /** `link`: a linha tracejada entre dois pedaços; o id é "a|b". */
  readonly kind: 'furniture' | 'room' | 'opening' | 'link'
  readonly id: string
}
