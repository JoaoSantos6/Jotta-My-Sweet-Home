import { expect, test } from 'vitest'
import { MemoryRepository } from '../../storage/memory-repository'
import { HouseEditor } from '../../../application/house-editor'
import { catalog } from '../../../domain/catalog'
import { colorFurniture, duplicateFurniture, moveFurniture, resizeFurniture, rotateFurniture } from '../../../domain/furniture'
import { FURNITURE_COLORS } from '../../../domain/house'
import type { Furniture } from '../../../domain/house'
import { parseHouse } from '../../../domain/parse-house'
import { sampleHouse } from '../../../domain/sample-house'
import { PALETTE } from '../colors'
import { furnitureParts, mainTone } from './furniture-parts'

test('a paleta tem as 13 cores, na ordem da SPEC', () => {
  expect(PALETTE.map((c) => c.id)).toEqual([...FURNITURE_COLORS])
  expect(PALETTE.map((c) => c.hex)).toEqual([
    '#f3f6fb', '#d9c7a7', '#9aa3b0', '#2f3c55', '#1d1f24', '#c99a62', '#6f4a2f',
    '#5f86c9', '#5e8f6b', '#e5b94e', '#c8643f', '#a83a44', '#d99aa8',
  ])
})

test('a cor pinta só a peça principal de cada tipo', () => {
  // [tom pintado, tons que ficam]
  const expected: Record<string, [string, ...string[]]> = {
    'sofa': ['fabric'], 'armchair': ['fabric'],
    'double-bed': ['fabric', 'white', 'wood'], 'single-bed': ['fabric', 'white', 'wood'],
    'chair': ['wood'], 'office-chair': ['dark'],
    'coffee-table': ['wood'], 'dining-table': ['wood'], 'desk': ['wood'],
    'tv-rack': ['wood', 'dark'],
    'bookcase': ['wood'], 'nightstand': ['wood'], 'wardrobe': ['wood'], 'dresser': ['wood'], 'rug': ['rug'],
    'fridge': ['white'], 'washer': ['white'], 'counter': ['white'], 'toilet': ['white'],
    'stove': ['white', 'dark'], 'sink-counter': ['white', 'dark'], 'washbasin': ['white', 'dark'],
    'shower': ['white', 'glass'],
    'inventado': ['wood'],
  }
  for (const type of [...catalog.map((c) => c.type), 'inventado']) {
    const item = { type, width: 100, depth: 60, height: 90 } as Furniture
    const parts = furnitureParts(item)
    const main = mainTone(parts, type)
    const [painted, ...kept] = expected[type]!
    expect(main, type).toBe(painted)
    expect([...new Set(parts.map((p) => p.tone).filter((t) => t !== main))].toSorted(), type).toEqual(kept.toSorted())
  }
})

test('a cor passa por salvar e abrir; desconhecida recusa; sem o campo, a casa abre igual', () => {
  expect(parseHouse(JSON.parse(JSON.stringify(sampleHouse)))).toEqual(sampleHouse)
  for (const color of FURNITURE_COLORS) {
    const house = colorFurniture(sampleHouse, 'm2', color)
    expect(parseHouse(JSON.parse(JSON.stringify(house)))).toEqual(house)
  }
  const bad = { ...sampleHouse, furniture: [{ ...sampleHouse.furniture[0], color: 'neon' }] }
  expect(parseHouse(JSON.parse(JSON.stringify(bad)))).toBeNull()
})

test('duplicar, mover, girar e medir mantêm a cor; original remove o campo', () => {
  let house = colorFurniture(sampleHouse, 'm2', 'green')
  house = duplicateFurniture(house, 'm2')
  house = rotateFurniture(resizeFurniture(moveFurniture(house, 'm2', { x: 200, y: 200 }), 'm2', { width: 180 }), 'm2', 90)
  expect([house.furniture.find((f) => f.id === 'm2')?.color, house.furniture.at(-1)?.color]).toEqual(['green', 'green'])
  expect(colorFurniture(colorFurniture(sampleHouse, 'm2', 'wine'), 'm2', null)).toEqual(sampleHouse)
})

test('cada troca é um passo do desfazer, repetir a atual não; o backup leva as cores', async () => {
  const editor = await HouseEditor.open(new MemoryRepository(), sampleHouse)
  editor.apply((h) => colorFurniture(h, 'm2', null))
  expect(editor.getState().canUndo).toBe(false)
  editor.apply((h) => colorFurniture(h, 'm2', 'pink'))
  editor.apply((h) => colorFurniture(h, 'm2', 'pink'))
  const text = editor.exportText()
  editor.undo()
  expect(editor.getState()).toMatchObject({ house: sampleHouse, canUndo: false })
  expect(editor.importText(text)).toBe(true)
  expect(editor.getState().house.furniture.find((f) => f.id === 'm2')?.color).toBe('pink')
})
