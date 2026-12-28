import { expect, test } from 'vitest'
import { MemoryRepository } from '../adapters/storage/memory-repository'
import { HouseEditor } from '../application/house-editor'
import { findConflicts } from './conflicts'
import type { House } from './house'
import { openSegments, piecesOf, roomName } from './links'
import { parseHouse } from './parse-house'
import { sampleHouse } from './sample-house'
import { divideRooms, linkRooms, moveRoom, normalizeHouse, removeRoom, renameRoom, resizeRoom, splitRoom } from './structure'
import { computeWalls } from './walls'

const piece = (house: House, id: string) => house.rooms.find((r) => r.id === id)!
// Sala (r1) + Cozinha (r2) formam um L; o Banheiro (r3) fecha um U encostado nos dois.
const el = linkRooms(sampleHouse, 'r1', 'r2', 'merged')
const all = linkRooms(el, 'r2', 'r3', 'merged')

test('juntar faz um cômodo só, sem parede entre os pedaços, com o nome do selecionado', () => {
  expect([...piecesOf(el, 'r2')].sort()).toEqual(['r1', 'r2'])
  expect(roomName(el, 'r2')).toBe('Sala')
  expect(roomName(linkRooms(sampleHouse, 'r2', 'r1', 'merged'), 'r1')).toBe('Cozinha')
  expect(computeWalls(el).filter((w) => !w.horizontal && w.at === 420)).toMatchObject([{ start: 240, end: 400 }])
})

test('juntar a partir de um cômodo composto mantém o nome mostrado e liga todos os que se encostam', () => {
  expect(roomName(all, 'r3')).toBe('Sala')
  // Sala–Cozinha, Sala–Banheiro e Cozinha–Banheiro
  expect(openSegments(all)).toHaveLength(3)
})

test('separar solta só o pedaço escolhido, que volta a ter o próprio nome', () => {
  const split = splitRoom(all, 'r2')
  expect([...piecesOf(split, 'r1')].sort()).toEqual(['r1', 'r3'])
  expect(roomName(split, 'r2')).toBe('Cozinha')
  // sai o que dava o nome: vale o do maior que ficou
  expect(roomName(splitRoom(all, 'r1'), 'r2')).toBe('Cozinha')
})

test('mover leva o cômodo inteiro, renomear muda o conjunto e remover apaga tudo', () => {
  const moved = moveRoom(el, 'r2', { x: 520, y: 800 })
  expect(piece(moved, 'r1')).toMatchObject({ x: 100, y: 800 })
  expect(roomName(renameRoom(el, 'r2', 'Estar'), 'r1')).toBe('Estar')
  const removed = removeRoom(el, 'r2')
  expect(removed.rooms.map((r) => r.id)).toEqual(['r3', 'r4', 'r5'])
  expect(removed.openings.some((o) => o.roomId === 'r1' || o.roomId === 'r2')).toBe(false)
})

test('redimensionar mantém os pedaços encostados, crescendo para o lado livre', () => {
  const wider = resizeRoom(all, 'r1', { width: 500 })
  // SPEC-003: à direita há dois pedaços, à esquerda nada: cresce para a esquerda
  expect(piece(wider, 'r1').x).toBe(-80)
  expect(piece(wider, 'r2').x).toBe(420)
  expect(openSegments(wider)).toHaveLength(3)
})

test('um móvel sobre a junção não gera aviso', () => {
  const sofa = { ...sampleHouse.furniture[0]!, id: 's', type: 'sofa', x: 420, y: 120, width: 100, depth: 60, rotation: 0 }
  expect(findConflicts({ ...el, furniture: [sofa] }).get('s')).toBeUndefined()
})

test('juntar e separar podem ser desfeitos, e o cômodo é salvo, exportado e importado igual', async () => {
  expect(parseHouse(JSON.parse(JSON.stringify(all)))).toEqual(all)
  expect(normalizeHouse(all)).toEqual(all)
  const editor = await HouseEditor.open(new MemoryRepository(), sampleHouse)
  editor.apply(() => all)
  expect(editor.importText(editor.exportText())).toBe(true)
  expect(editor.getState().house).toEqual(all)
  const split = editor.apply((h) => splitRoom(h, 'r3'))
  editor.undo()
  expect(editor.getState().house).toEqual(all)
  editor.redo()
  expect(editor.getState().house).toEqual(split)
})

test('depois de separar o pedaço que dava o nome, o cômodo não troca de nome sozinho', () => {
  const split = splitRoom(all, 'r1')
  expect(roomName(split, 'r3')).toBe('Cozinha')
  expect(roomName(resizeRoom(split, 'r3', { width: 900 }), 'r2')).toBe('Cozinha')
})

test('dividir dois cômodos devolve todas as paredes entre eles, de qualquer lado que se peça', () => {
  const house = linkRooms(el, 'r3', 'r1', 'open')
  expect(openSegments(house).filter((s) => s.link.kind === 'open').length).toBeGreaterThan(0)
  for (const [a, b] of [['r1', 'r3'], ['r3', 'r2']] as const) {
    const divided = divideRooms(linkRooms(house, 'r3', 'r2', 'open'), a, b)
    expect(divided.links!.filter((link) => link.kind === 'open')).toEqual([])
  }
})
