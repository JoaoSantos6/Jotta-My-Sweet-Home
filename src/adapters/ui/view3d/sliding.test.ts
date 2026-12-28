import { LineBasicMaterial, Mesh, MeshLambertMaterial, Vector3 } from 'three'
import { expect, test } from 'vitest'
import type { House, Side } from '../../../domain/house'
import { wallSolids } from '../../../domain/solids'
import { hideBlockingWalls, hideNearWalls, wallGroup } from './scene'

const house = (side: Side, kind: 'door' | 'window' = 'door', sliding = true): House => ({
  rooms: [{ id: 'r1', name: 'A', x: 0, y: 0, width: 400, depth: 400 }],
  openings: [{ id: 'o1', kind, roomId: 'r1', side, offset: 100, width: 160, ...(sliding && { sliding: true }) }],
  furniture: [],
})
const panels = (h: House) => wallSolids(h).flatMap((w) => w.panels)

test('duas folhas do chão a 210 cm, dentro do vão e sobrepostas no meio, nos dois sentidos de parede', () => {
  for (const [side, axis, size] of [['top', 'x', 'width'], ['left', 'y', 'depth']] as const) {
    const all = panels(house(side))
    expect(Math.min(...all.map((p) => p.bottom))).toBe(0)
    expect(Math.max(...all.map((p) => p.bottom + p.height))).toBe(210)
    expect(Math.min(...all.map((p) => p[axis]))).toBe(100)
    expect(Math.max(...all.map((p) => p[axis] + p[size]))).toBe(260)
    const glass = all.filter((p) => p.tone === 'glass')
    expect(glass).toHaveLength(2)
    // uma folha vai até 188 e a outra começa em 172
    const stiles = all.filter((p) => p.tone === 'frame' && p.height === 210).map((p) => [p[axis], p[axis] + p[size]])
    expect(stiles.map(([from]) => Math.round(from!))).toEqual([100, 183, 172, 255])
  }
  expect(panels(house('top', 'door', false))).toEqual([])
  expect(panels(house('top', 'window', false))).toEqual([])
})

test('as folhas somem e voltam junto com a parede', () => {
  const material = new MeshLambertMaterial()
  const solids = wallSolids(house('bottom')).find((w) => w.panels.length > 0)!
  const group = wallGroup(solids, { wall: material, edge: new LineBasicMaterial(), frame: material, glass: material })
  const walls = [{ horizontal: true, at: solids.at, start: solids.start, end: solids.end, group }]
  const meshes = () => group.children.filter((c) => c instanceof Mesh)
  expect(meshes().length).toBeGreaterThan(10)
  hideNearWalls(walls, new Vector3(2, 3, 9), new Vector3(2, 0, 2))
  expect(meshes().some((m) => m.visible)).toBe(false)
  hideNearWalls(walls, new Vector3(2, 3, -5), new Vector3(2, 0, 2))
  expect(meshes().every((m) => m.visible)).toBe(true)
  // Com um cômodo escolhido: some vista de fora daquele lado, volta vista do outro
  const floors = house('bottom').rooms
  expect(hideBlockingWalls(walls, new Vector3(2, 3, 9), floors)).toEqual(['h400'])
  expect(meshes().some((m) => m.visible)).toBe(false)
  expect(hideBlockingWalls(walls, new Vector3(2, 3, -5), floors)).toEqual([])
  expect(meshes().every((m) => m.visible)).toBe(true)
})
