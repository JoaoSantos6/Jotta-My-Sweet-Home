import { useEffect, useRef } from 'react'
import type { PointerEvent } from 'react'

export const STEPS = [1, 5, 10] as const
export type Step = (typeof STEPS)[number]

/** Espera antes de repetir e intervalo entre repetições, em ms. */
const DELAY = 400
const EVERY = 100

const ARROWS = [
  { name: 'cima', dx: 0, dy: -1, turn: 0 },
  { name: 'esquerda', dx: -1, dy: 0, turn: -90 },
  { name: 'direita', dx: 1, dy: 0, turn: 90 },
  { name: 'baixo', dx: 0, dy: 1, turn: 180 },
] as const

interface Props {
  step: Step
  onStep(step: Step): void
  onPress(dx: number, dy: number): void
  /** Fim do toque ou da segurada: é aqui que a mudança vira um passo do desfazer. */
  onRelease(): void
}

export function Dpad({ step, onStep, onPress, onRelease }: Props) {
  const timer = useRef<number | undefined>(undefined)
  const holding = useRef(false)
  // O dedo que está segurando: uma seta por vez.
  const finger = useRef<number | null>(null)
  const release = useRef(onRelease)
  useEffect(() => {
    release.current = onRelease
  })

  function stop() {
    window.clearTimeout(timer.current)
    window.clearInterval(timer.current)
    if (!holding.current) return
    holding.current = false
    finger.current = null
    release.current()
  }
  const lift = (e: PointerEvent) => {
    if (e.pointerId === finger.current) stop()
  }
  // Se o item deixar de estar selecionado no meio da segurada, o que andou fica valendo.
  const stopOnExit = useRef(stop)
  useEffect(() => {
    stopOnExit.current = stop
  })
  useEffect(() => () => stopOnExit.current(), [])

  function start(dx: number, dy: number) {
    stop()
    holding.current = true
    onPress(dx, dy)
    timer.current = window.setTimeout(() => {
      onPress(dx, dy)
      timer.current = window.setInterval(() => onPress(dx, dy), EVERY)
    }, DELAY)
  }

  return (
    <div className="dpad" role="group" aria-label="Ajuste fino" onContextMenu={(e) => e.preventDefault()}>
      {ARROWS.map(({ name, dx, dy, turn }) => (
        <button
          key={name}
          className={`to-${name}`}
          aria-label={`Mover para ${name}`}
          onPointerDown={(e) => {
            if (e.button !== 0 || holding.current) return
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
            e.currentTarget.setPointerCapture(e.pointerId)
            start(dx, dy)
            finger.current = e.pointerId
          }}
          onPointerUp={lift}
          onPointerCancel={lift}
          onLostPointerCapture={lift}
          onClick={(e) => {
            // Pelo teclado não há ponteiro: um passo por acionamento.
            if (e.detail !== 0) return
            start(dx, dy)
            stop()
          }}
        >
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" style={{ transform: `rotate(${turn}deg)` }}>
            <path d="M5 15l7-7 7 7" />
          </svg>
        </button>
      ))}
      <button className="step" aria-label={`Passo de ${step} cm, tocar para trocar`} onClick={() => onStep(STEPS[(STEPS.indexOf(step) + 1) % STEPS.length]!)}>
        {step} cm
      </button>
    </div>
  )
}
