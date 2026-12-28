/** Os tons de tela: os de origem dos móveis e a paleta que se pode escolher (SPEC-006). */
import type { FurnitureColor } from '../../domain/house'
import type { Tone } from './view3d/furniture-parts'

export const TONES: Record<Tone, string> = {
  wood: '#c99a62', fabric: '#5f86c9', white: '#f3f6fb', dark: '#2f3c55', glass: '#bfe0ff', rug: '#e5b94e',
}

export const PALETTE: readonly { readonly id: FurnitureColor; readonly name: string; readonly hex: string }[] = [
  { id: 'white', name: 'Branco', hex: TONES.white },
  { id: 'beige', name: 'Bege', hex: '#d9c7a7' },
  { id: 'gray', name: 'Cinza', hex: '#9aa3b0' },
  { id: 'graphite', name: 'Grafite', hex: TONES.dark },
  { id: 'black', name: 'Preto', hex: '#1d1f24' },
  { id: 'light-wood', name: 'Madeira clara', hex: TONES.wood },
  { id: 'dark-wood', name: 'Madeira escura', hex: '#6f4a2f' },
  { id: 'blue', name: 'Azul', hex: TONES.fabric },
  { id: 'green', name: 'Verde', hex: '#5e8f6b' },
  { id: 'mustard', name: 'Mostarda', hex: TONES.rug },
  { id: 'terracotta', name: 'Terracota', hex: '#c8643f' },
  { id: 'wine', name: 'Vinho', hex: '#a83a44' },
  { id: 'pink', name: 'Rosa', hex: '#d99aa8' },
]
