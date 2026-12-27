export type Category = 'Sala' | 'Quarto' | 'Cozinha' | 'Banheiro' | 'Escritório'

export interface CatalogItem {
  readonly type: string
  readonly name: string
  readonly category: Category
  readonly width: number
  readonly depth: number
  readonly height: number
}

const item = (type: string, name: string, category: Category, width: number, depth: number, height: number) => ({
  type, name, category, width, depth, height,
})

/** Medidas típicas; todas podem ser ajustadas depois de colocar o móvel. */
export const catalog: readonly CatalogItem[] = [
  item('sofa', 'Sofá', 'Sala', 200, 90, 85),
  item('armchair', 'Poltrona', 'Sala', 80, 80, 85),
  item('coffee-table', 'Mesa de centro', 'Sala', 90, 50, 40),
  item('tv-rack', 'Rack com TV', 'Sala', 160, 40, 50),
  item('rug', 'Tapete', 'Sala', 200, 140, 1),
  item('dining-table', 'Mesa de jantar', 'Sala', 140, 80, 75),
  item('chair', 'Cadeira', 'Sala', 45, 45, 90),
  item('double-bed', 'Cama de casal', 'Quarto', 140, 190, 55),
  item('single-bed', 'Cama de solteiro', 'Quarto', 90, 190, 55),
  item('nightstand', 'Criado-mudo', 'Quarto', 45, 40, 50),
  item('wardrobe', 'Guarda-roupa', 'Quarto', 180, 60, 220),
  item('dresser', 'Cômoda', 'Quarto', 100, 45, 85),
  item('fridge', 'Geladeira', 'Cozinha', 70, 70, 180),
  item('stove', 'Fogão', 'Cozinha', 60, 60, 90),
  item('sink-counter', 'Pia', 'Cozinha', 120, 60, 90),
  item('counter', 'Balcão', 'Cozinha', 80, 60, 90),
  item('washer', 'Máquina de lavar', 'Cozinha', 60, 65, 90),
  item('toilet', 'Vaso sanitário', 'Banheiro', 40, 65, 75),
  item('washbasin', 'Lavatório', 'Banheiro', 60, 45, 85),
  item('shower', 'Box', 'Banheiro', 90, 90, 200),
  item('desk', 'Escrivaninha', 'Escritório', 120, 60, 75),
  item('office-chair', 'Cadeira de escritório', 'Escritório', 60, 60, 100),
  item('bookcase', 'Estante', 'Escritório', 100, 35, 180),
]

export const categories: readonly Category[] = ['Sala', 'Quarto', 'Cozinha', 'Banheiro', 'Escritório']
