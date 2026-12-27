import type { House } from '../domain/house'
import { parseHouse } from '../domain/parse-house'
import { normalizeHouse } from '../domain/structure'
import type { HouseRepository } from './house-repository'

export interface EditorState {
  readonly house: House
  readonly canUndo: boolean
  readonly canRedo: boolean
  /** false quando o aparelho não está guardando as mudanças. */
  readonly saving: boolean
}

const HISTORY_LIMIT = 100

/** Única porta de entrada para mudar a casa: aplica, guarda o histórico, salva e avisa. */
export class HouseEditor {
  private past: readonly House[] = []
  private future: readonly House[] = []
  private readonly listeners = new Set<() => void>()
  private lastSave: Promise<void> = Promise.resolve()
  private state: EditorState

  private constructor(
    private readonly repository: HouseRepository,
    house: House,
    saving: boolean,
  ) {
    this.state = { house, canUndo: false, canRedo: false, saving }
  }

  /** Abre a casa salva ou, se não houver ou não der para ler, a casa inicial. */
  static async open(repository: HouseRepository, initial: House): Promise<HouseEditor> {
    try {
      return new HouseEditor(repository, normalizeHouse((await repository.load()) ?? initial), true)
    } catch {
      return new HouseEditor(repository, initial, false)
    }
  }

  getState = (): EditorState => this.state

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** Executa uma operação do domínio como um passo do desfazer. */
  apply(change: (house: House) => House): House {
    const { house } = this.state
    const next = change(house)
    if (JSON.stringify(next) === JSON.stringify(house)) return house
    this.past = [...this.past, house].slice(-HISTORY_LIMIT)
    this.future = []
    this.show(next)
    return next
  }

  /** Texto do backup: a casa inteira em JSON. */
  exportText(): string {
    return JSON.stringify(this.state.house)
  }

  /** Troca a casa pela do backup, podendo desfazer. false se o texto não for uma casa. */
  importText(text: string): boolean {
    let data: unknown
    try {
      data = JSON.parse(text)
    } catch {
      return false
    }
    const house = parseHouse(data)
    if (!house) return false
    this.apply(() => normalizeHouse(house))
    return true
  }

  undo(): void {
    const previous = this.past.at(-1)
    if (!previous) return
    this.past = this.past.slice(0, -1)
    this.future = [this.state.house, ...this.future]
    this.show(previous)
  }

  redo(): void {
    const next = this.future[0]
    if (!next) return
    this.future = this.future.slice(1)
    this.past = [...this.past, this.state.house]
    this.show(next)
  }

  /** Termina quando o último salvamento terminar. */
  saved(): Promise<void> {
    return this.lastSave
  }

  private show(house: House): void {
    this.setState({ house, canUndo: this.past.length > 0, canRedo: this.future.length > 0, saving: this.state.saving })
    // Um salvamento por vez, na ordem das mudanças.
    this.lastSave = this.lastSave
      .then(() => this.repository.save(house))
      .then(() => this.setSaving(true), () => this.setSaving(false))
  }

  private setSaving(saving: boolean): void {
    if (saving !== this.state.saving) this.setState({ ...this.state, saving })
  }

  private setState(state: EditorState): void {
    this.state = state
    for (const listener of this.listeners) listener()
  }
}
