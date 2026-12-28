/**
 * Paredes que uma medida nova separou, e o que dá para esticar para encostá-las (SPEC-004).
 */
import { overlapping } from './house'
import type { House, Room } from './house'
import { contact, joins, roomName, sharedWall } from './links'

/** `linked`: não havia parede entre os dois; `short`: ainda se tocam, mas pouco demais para ficar sem parede. */
export interface Gap {
  readonly a: string
  readonly b: string
  readonly names: readonly [string, string]
  readonly reason: 'apart' | 'linked' | 'short'
  /** Quem esticar, e até quem, quando há solução limpa. */
  readonly stretch?: { readonly id: string; readonly toward: string; readonly names: readonly [string, string] }
}

/** O pedaço que cresceu até encostar. `first` diz se ele ficava à esquerda ou acima do outro. */
export interface Stretched {
  readonly room: Room
  readonly axis: 'x' | 'y'
  readonly first: boolean
  readonly amount: number
}

const namesOf = (house: House, a: string, b: string): [string, string] => {
  const names: [string, string] = [roomName(house, a), roomName(house, b)]
  // Pedaços do mesmo cômodo se distinguem pelo nome próprio.
  return names[0] !== names[1] ? names : [house.rooms.find((r) => r.id === a)!.name, house.rooms.find((r) => r.id === b)!.name]
}

/** Como `id` alcança `toward` andando só a borda virada para ele, ou null sem solução limpa. */
export function stretchToward(before: House, after: House, id: string, toward: string, maximum: number): Stretched | null {
  const [wasX, wasY] = [id, toward].map((i) => before.rooms.find((r) => r.id === i))
  const [x, y] = [id, toward].map((i) => after.rooms.find((r) => r.id === i))
  const wall = wasX && wasY && sharedWall(wasX, wasY)
  if (!wall || !wasX || !wasY || !x || !y) return null
  const { axis } = wall
  const size = axis === 'x' ? 'width' : 'depth'
  const first = wasX[axis] < wasY[axis]
  const amount = first ? y[axis] - (x[axis] + x[size]) : x[axis] - (y[axis] + y[size])
  if (amount <= 0 || x[size] + amount > maximum) return null
  const room: Room = { ...x, [size]: x[size] + amount, [axis]: first ? x[axis] : x[axis] - amount }
  // Precisa haver vão de frente, e nada no caminho.
  if (!sharedWall(room, y)) return null
  const covers = after.rooms.some((r) => r.id !== id && overlapping(room, r) && !overlapping(x, r))
  return covers ? null : { room, axis, first, amount }
}

/** As frases e os botões para a casa que a medida nova produziu. `typed` é o pedaço digitado. */
export function gapsAfterResize(before: House, after: House, typed: string, maximum: number): Gap[] {
  const rooms = before.rooms.filter((r) => after.rooms.some((other) => other.id === r.id))
  const now = (id: string) => after.rooms.find((r) => r.id === id)!
  const area = (id: string) => now(id).width * now(id).depth

  return rooms.flatMap((first, i) =>
    rooms.slice(i + 1).flatMap((second): Gap[] => {
      if (!sharedWall(first, second)) return []
      const [a, b] = [first.id, second.id]
      const linked = (before.links ?? []).some((link) => joins(link, a, b)) && !!contact(first, second)
      if (overlapping(now(a), now(b))) return []
      const names = namesOf(before, a, b)
      if (sharedWall(now(a), now(b))) {
        return linked && !contact(now(a), now(b)) ? [{ a, b, names, reason: 'short' }] : []
      }
      // O maior cresce; no empate, o primeiro da lista.
      const [id] = [a, b]
        .filter((candidate) => candidate !== typed)
        .filter((candidate) => stretchToward(before, after, candidate, candidate === a ? b : a, maximum))
        .toSorted((p, q) => area(q) - area(p))
      const toward = id === a ? b : a
      return [
        {
          a, b, names,
          reason: linked ? 'linked' : 'apart',
          ...(id && { stretch: { id, toward, names: id === a ? names : [names[1], names[0]] } }),
        },
      ]
    }),
  )
}
