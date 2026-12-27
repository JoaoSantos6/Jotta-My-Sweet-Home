/** Móveis: arrumar a casa. Planta: mudar cômodos, portas e janelas. */
export type Mode = 'furniture' | 'structure'

export interface Selection {
  readonly kind: 'furniture' | 'room' | 'opening'
  readonly id: string
}
