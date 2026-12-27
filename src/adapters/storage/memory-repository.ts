import type { HouseRepository } from '../../application/house-repository'
import type { House } from '../../domain/house'

/** Guarda só enquanto o app está aberto. Usado nos testes. */
export class MemoryRepository implements HouseRepository {
  constructor(public house: House | null = null) {}

  async load(): Promise<House | null> {
    return this.house
  }

  async save(house: House): Promise<void> {
    this.house = house
  }
}
