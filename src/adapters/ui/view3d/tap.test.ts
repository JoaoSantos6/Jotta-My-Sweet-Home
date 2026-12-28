import { expect, test } from 'vitest'
import { TapWatcher } from './tap'

test('só o toque de um dedo, curto e parado, conta', () => {
  const tap = (moveTo: number, time: number, allowed = true) => {
    const watcher = new TapWatcher()
    watcher.press(1, 100, 100, 0, allowed)
    watcher.move(1, 100 + moveTo, 100)
    return watcher.lift(1, 100 + moveTo, 100, time)
  }
  expect(tap(8, 500)).toEqual({ x: 108, y: 100 })
  expect(tap(9, 100)).toBeNull()
  expect(tap(0, 501)).toBeNull()
  expect(tap(0, 100, false)).toBeNull()

  const two = new TapWatcher()
  two.press(1, 0, 0, 0, true)
  two.press(2, 50, 0, 10, true)
  expect(two.lift(2, 50, 0, 20)).toBeNull()
  expect(two.lift(1, 0, 0, 30)).toBeNull()
  two.press(3, 0, 0, 40, true)
  expect(two.lift(3, 0, 0, 50)).not.toBeNull()

  // Voltar ao ponto de partida depois de arrastar não vira toque.
  const back = new TapWatcher()
  back.press(1, 0, 0, 0, true)
  back.move(1, 40, 0)
  expect(back.lift(1, 0, 0, 100)).toBeNull()
})
