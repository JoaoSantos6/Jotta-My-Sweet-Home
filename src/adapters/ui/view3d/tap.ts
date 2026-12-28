/** Reconhece o toque curto e parado, para não confundir com os gestos da câmera (SPEC-006). */
const SLACK = 8
const HOLD_MS = 500

interface Down { readonly id: number; readonly x: number; readonly y: number; readonly time: number }

export class TapWatcher {
  private readonly active = new Set<number>()
  private down: Down | null = null

  /** `allowed` é falso quando o toque só serve para parar a câmera, ou não é o botão principal. */
  press(id: number, x: number, y: number, time: number, allowed: boolean): void {
    this.active.add(id)
    // Um segundo dedo desfaz o toque inteiro.
    this.down = allowed && this.active.size === 1 ? { id, x, y, time } : null
  }

  move(id: number, x: number, y: number): void {
    if (this.down?.id === id && Math.hypot(x - this.down.x, y - this.down.y) > SLACK) this.down = null
  }

  /** Devolve o ponto, se foi um toque. */
  lift(id: number, x: number, y: number, time: number): { x: number; y: number } | null {
    this.move(id, x, y)
    this.active.delete(id)
    const { down } = this
    if (down?.id !== id) return null
    this.down = null
    return time - down.time <= HOLD_MS ? { x, y } : null
  }

  /** Um dedo encostou fora do desenho: já não é um toque de um dedo só. */
  spoil(): void {
    this.down = null
  }

  cancel(id: number): void {
    this.active.delete(id)
    this.down = null
  }
}
