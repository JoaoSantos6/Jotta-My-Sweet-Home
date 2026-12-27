import { expect, test } from 'vitest'
import { MemoryRepository } from '../adapters/storage/memory-repository'
import { HouseEditor } from '../application/house-editor'
import { dragOpening, replaceOpening } from './openings'
import { sampleHouse } from './sample-house'

// o6: janela de 180 cm no topo da Sala (0..420). o1: porta de 80 cm na esquerda da Sala.
const drag = (id: string, x: number, y: number) => dragOpening(sampleHouse, id, { x, y })!

test('a abertura arrastada segue a parede, centrada no dedo e de 5 em 5 cm', () => {
  expect(drag('o6', 182, 20)).toMatchObject({ valid: true, opening: { roomId: 'r1', side: 'top', offset: 90 } })
})

test('passa para outro lado e outro cômodo, o do lado do dedo', () => {
  expect(drag('o1', 500, 705).opening).toMatchObject({ roomId: 'r5', side: 'bottom' })
  // parede entre Sala e Cozinha (x = 420)
  expect(drag('o1', 410, 120).opening).toMatchObject({ roomId: 'r1', side: 'right' })
  expect(drag('o1', 430, 120).opening).toMatchObject({ roomId: 'r2', side: 'left' })
  // fora da casa, vale o cômodo daquela parede
  expect(drag('o1', -60, 200).opening).toMatchObject({ roomId: 'r1', side: 'left' })
})

test('não pode ser solta sobre outra, atravessando parede ou onde não cabe', () => {
  expect(drag('o1', 200, 0).valid).toBe(false) // em cima da janela o6
  // base da Sala em y=400; em x=320 chega a parede entre Quarto e Escritório
  expect(drag('o6', 340, 399)).toMatchObject({ valid: false, opening: { side: 'bottom' } })
  expect(dragOpening(sampleHouse, 'o6', { x: 700, y: 320 })).toBeNull() // lado de 160 cm, janela de 180
})

test('um arraste é um passo do desfazer', async () => {
  const editor = await HouseEditor.open(new MemoryRepository(), sampleHouse)
  editor.apply((h) => replaceOpening(h, drag('o1', 200, 700).opening))
  editor.undo()
  expect(editor.getState().house).toEqual(sampleHouse)
  editor.redo()
  expect(editor.getState().house.openings[0]).toMatchObject({ roomId: 'r4', side: 'bottom' })
})
