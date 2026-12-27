import { expect, test } from 'vitest'
import { MemoryRepository } from '../adapters/storage/memory-repository'
import { moveFurniture, removeFurniture } from '../domain/furniture'
import { parseHouse } from '../domain/parse-house'
import { sampleHouse } from '../domain/sample-house'
import { HouseEditor } from './house-editor'

test('abre a casa salva; sem casa salva, abre a inicial', async () => {
  const saved = removeFurniture(sampleHouse, 'm1')
  expect((await HouseEditor.open(new MemoryRepository(saved), sampleHouse)).getState().house).toEqual(saved)
  expect((await HouseEditor.open(new MemoryRepository(), sampleHouse)).getState().house).toEqual(sampleHouse)
})

test('desfaz e refaz uma mudança de cada vez', async () => {
  const editor = await HouseEditor.open(new MemoryRepository(), sampleHouse)
  editor.apply((h) => moveFurniture(h, 'm2', { x: 200, y: 200 }))
  editor.apply((h) => removeFurniture(h, 'm1'))
  const final = editor.getState().house

  editor.undo()
  editor.undo()
  expect(editor.getState()).toMatchObject({ house: sampleHouse, canUndo: false, canRedo: true })
  editor.redo()
  editor.redo()
  expect(editor.getState()).toMatchObject({ house: final, canUndo: true, canRedo: false })
})

test('mudança que não altera nada não entra no desfazer', async () => {
  const editor = await HouseEditor.open(new MemoryRepository(), sampleHouse)
  editor.apply((h) => removeFurniture(h, 'inexistente'))
  expect(editor.getState().canUndo).toBe(false)
})

test('salva cada mudança, inclusive ao desfazer', async () => {
  const repository = new MemoryRepository()
  const editor = await HouseEditor.open(repository, sampleHouse)
  editor.apply((h) => removeFurniture(h, 'm1'))
  await editor.saved()
  expect(repository.house?.furniture.some((f) => f.id === 'm1')).toBe(false)
  editor.undo()
  await editor.saved()
  expect(repository.house).toEqual(sampleHouse)
})

test('com armazenamento indisponível, abre a casa inicial e avisa que não salva', async () => {
  const broken = {
    load: async () => { throw new Error('bloqueado') },
    save: async () => { throw new Error('bloqueado') },
  }
  const editor = await HouseEditor.open(broken, sampleHouse)
  expect(editor.getState()).toMatchObject({ house: sampleHouse, saving: false })
  editor.apply((h) => removeFurniture(h, 'm1'))
  await editor.saved()
  expect(editor.getState().saving).toBe(false)
})

test('só aceita dados que formam uma casa', () => {
  expect(parseHouse(JSON.parse(JSON.stringify(sampleHouse)))).toEqual(sampleHouse)
  expect(parseHouse(null)).toBeNull()
  expect(parseHouse({ rooms: [] })).toBeNull()
  expect(parseHouse({ ...sampleHouse, furniture: [{ ...sampleHouse.furniture[0], x: 'a' }] })).toBeNull()
  expect(parseHouse({ ...sampleHouse, rooms: [sampleHouse.rooms[0], sampleHouse.rooms[0]] })).toBeNull()
})
