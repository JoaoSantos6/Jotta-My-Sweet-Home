import { expect, test } from 'vitest'
import type { House, Room, Side } from './house'
import { namerOf, openSegments, sharedWall } from './links'
import { sampleHouse } from './sample-house'
import { findRoomOverlaps, linkRooms, resizeGaps, resizeRoom, stretchRoom } from './structure'

const room = (id: string, x: number, y: number, width = 200, depth = 200): Room => ({ id, name: id, x, y, width, depth })
const house = (rooms: Room[], extra: Partial<House> = {}): House => ({ rooms, openings: [], furniture: [], ...extra })
const at = (h: House, id: string) => h.rooms.find((r) => r.id === id)!
const separated = (before: House, after: House) =>
  before.rooms.flatMap((a, i) =>
    before.rooms.slice(i + 1).filter((b) => sharedWall(a, b) && !sharedWall(at(after, a.id), at(after, b.id))).map((b) => `${a.id}/${b.id}`),
  )

test('na casa de exemplo, nenhuma medida separa paredes nem sobrepõe cômodos', () => {
  for (const r of sampleHouse.rooms) {
    for (const key of ['width', 'depth'] as const) {
      for (const d of [-100, -50, -10, 10, 50, 100]) {
        const after = resizeRoom(sampleHouse, r.id, { [key]: r[key] + d })
        expect(separated(sampleHouse, after), `${r.name} ${key} ${d}`).toEqual([])
        expect(findRoomOverlaps(after).size, `${r.name} ${key} ${d}`).toBe(0)
      }
    }
  }
})

test('entre as saídas, vence a que separa menos pares, mesmo levando mais gente', () => {
  // t só dá com a ponta direita de a: estreitar pela direita soltaria os dois
  const h = house([room('a', 0, 0), room('t', 150, -100, 100, 100)])
  expect(at(resizeRoom(h, 'a', { width: 100 }), 'a').x).toBe(100)
  // só ficando parado o vizinho de baixo continua encostado nos dois
  const l = house([room('a', 0, 0), room('d', 200, 0), room('e', 0, 200, 400, 100)])
  const wider = resizeRoom(l, 'a', { width: 250 })
  expect(separated(l, wider)).toEqual([])
})

/** `b` se afastou 80 cm de `a`; o lado `side` diz onde `b` está. */
function apart(side: Side, link?: 'open' | 'merged') {
  const places = { right: [200, 0], left: [-200, 0], bottom: [0, 200], top: [0, -200] } as const
  const away = { right: [280, 0], left: [-280, 0], bottom: [0, 280], top: [0, -280] } as const
  const rooms = [room('a', 0, 0), room('b', places[side][0], places[side][1])]
  const before = link ? linkRooms(house(rooms), 'a', 'b', link) : house(rooms)
  const [x, y] = away[side]
  return { before, after: house([rooms[0]!, { ...rooms[1]!, x, y }], link ? { links: [] } : {}) }
}

test('esticar encosta nos quatro sentidos, mexe numa medida só e nunca no pedaço digitado', () => {
  for (const side of ['right', 'left', 'bottom', 'top'] as const) {
    const { before, after } = apart(side)
    const [gap] = resizeGaps(before, after, 'a')
    expect(gap?.stretch, side).toMatchObject({ id: 'b', toward: 'a' })
    const fixed = stretchRoom(before, after, 'b', 'a')
    expect(sharedWall(at(fixed, 'a'), at(fixed, 'b')), side).toMatchObject({ length: 200 })
    expect(at(fixed, 'a')).toEqual(at(after, 'a'))
    const horizontal = side === 'right' || side === 'left'
    expect([at(fixed, 'b').width, at(fixed, 'b').depth]).toEqual(horizontal ? [280, 200] : [200, 280])
    expect(resizeGaps(before, fixed, 'a')).toEqual([])
    // digitado o outro, quem cresce é o `a`
    expect(resizeGaps(before, after, 'b')[0]?.stretch).toMatchObject({ id: 'a', toward: 'b' })
  }
})

test('o maior cresce; as aberturas dele ficam no mesmo ponto da casa', () => {
  const before = house([room('a', 0, 0), room('b', 200, 0, 300)], {
    openings: [{ id: 'o1', kind: 'door', roomId: 'b', side: 'top', offset: 100, width: 80 }],
  })
  const after = { ...before, rooms: [at(before, 'a'), { ...at(before, 'b'), x: 260 }] }
  expect(resizeGaps(before, after, 'x')[0]?.stretch).toMatchObject({ id: 'b' })
  const fixed = stretchRoom(before, after, 'b', 'a')
  expect(at(fixed, 'b')).toMatchObject({ x: 200, width: 360 })
  expect(fixed.openings[0]).toMatchObject({ offset: 160 })
})

test('a ligação que havia volta, com o nome do conjunto', () => {
  for (const kind of ['open', 'merged'] as const) {
    const { before, after } = apart('right', kind)
    expect(resizeGaps(before, after, 'a')[0]?.reason).toBe('linked')
    const fixed = stretchRoom(before, after, 'b', 'a')
    expect(openSegments(fixed).map((s) => s.link.kind)).toEqual([kind])
    expect(namerOf(fixed, 'b')?.id).toBe(namerOf(before, 'b')?.id)
  }
})

test('num caso real, a medida separa duas paredes e esticar resolve sem sobrepor', () => {
  const brick = house([
    room('a', 0, 0, 300, 300), room('b', 300, 0, 250, 300), room('c', 550, 0, 300, 200), room('d', 0, 300, 200, 300),
    room('e', 200, 300, 400, 150), room('f', 600, 300, 250, 300), room('g', 200, 450, 400, 150), room('h', 550, 200, 300, 100),
  ])
  const after = resizeRoom(brick, 'e', { width: 450 })
  const [gap] = resizeGaps(brick, after, 'e')
  expect(gap?.stretch).toMatchObject({ id: 'g', toward: 'f' })
  const fixed = stretchRoom(brick, after, 'g', 'f')
  expect(resizeGaps(brick, fixed, 'e')).toEqual([])
  expect(findRoomOverlaps(fixed).size).toBe(findRoomOverlaps(after).size)
})

test('sem solução limpa não há botão; encontro menor que 40 cm tem frase própria', () => {
  // b cresceria por cima de c
  const h = house([room('a', 0, 0), room('b', 200, 0, 200, 300), room('c', 100, 200, 100, 100)])
  const moved = house([at(h, 'a'), { ...at(h, 'b'), x: 260 }, { ...at(h, 'c'), x: 160 }])
  expect(resizeGaps(h, moved, 'a').find((g) => g.a === 'a' && g.b === 'b')?.stretch).toBeUndefined()
  const linked = linkRooms(house([room('a', 0, 0), room('b', 200, 100)]), 'a', 'b', 'open')
  const short = house([at(linked, 'a'), { ...at(linked, 'b'), y: 180 }], { links: linked.links! })
  expect(resizeGaps(linked, short, 'a')).toMatchObject([{ reason: 'short' }])
  const covering = house([at(linked, 'a'), { ...at(linked, 'b'), x: 150 }], { links: linked.links! })
  expect(resizeGaps(linked, covering, 'a')).toEqual([])
})
