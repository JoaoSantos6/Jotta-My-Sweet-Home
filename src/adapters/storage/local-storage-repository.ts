import type { HouseRepository } from '../../application/house-repository'
import type { House } from '../../domain/house'
import { parseHouse } from '../../domain/parse-house'

const KEY = 'jotta-my-sweet-home:casa'

function read(raw: string): House | null {
  try {
    return parseHouse(JSON.parse(raw))
  } catch {
    return null
  }
}

export class LocalStorageRepository implements HouseRepository {
  async load(): Promise<House | null> {
    const raw = localStorage.getItem(KEY)
    if (raw === null) return null
    const house = read(raw)
    // Guarda à parte o que não deu para ler, em vez de sobrescrever.
    if (!house) localStorage.setItem(`${KEY}:ilegivel`, raw)
    return house
  }

  async save(house: House): Promise<void> {
    localStorage.setItem(KEY, JSON.stringify(house))
  }
}
