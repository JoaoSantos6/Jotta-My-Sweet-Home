import type { House } from '../domain/house'

/** Port de saída: onde a casa fica guardada (navegador, app nativo, nuvem…). */
export interface HouseRepository {
  /** null quando ainda não há casa salva. */
  load(): Promise<House | null>
  save(house: House): Promise<void>
}
