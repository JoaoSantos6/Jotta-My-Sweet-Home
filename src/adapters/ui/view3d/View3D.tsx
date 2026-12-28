import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { House } from '../../../domain/house'
import { FitButton } from '../icons'
import { HouseScene } from './scene'
import { boxOf, piecesFor } from '../rooms'
import type { Choice } from '../rooms'

interface Props {
  house: House
  /** O cômodo escolhido na barra; `order` muda a cada toque, mesmo no mesmo botão. */
  choice: Choice
  /** O móvel escolhido com um toque. */
  picked: string | null
  onPick(furniture: string | null): void
  children?: ReactNode
}

const stillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function View3D({ house, choice, picked, onPick, children }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const scene = useRef<HouseScene | null>(null)
  const latest = useRef(house)
  const [failed, setFailed] = useState(false)
  const chosen = useRef(choice)
  const done = useRef(choice.order)
  const marked = useRef(picked)
  const tapped = useRef(onPick)

  /** Altura da faixa do alto coberta pelos botões. */
  function strip() {
    const tools = stage.current?.querySelector<HTMLElement>('.tools')
    return tools ? tools.offsetTop + tools.offsetHeight : 0
  }

  function go(animate: boolean) {
    const { id } = chosen.current
    scene.current?.goTo(latest.current, boxOf(latest.current, id), strip(), animate && !stillness())
  }

  useEffect(() => {
    latest.current = house
    scene.current?.show(house)
  }, [house])

  useEffect(() => {
    tapped.current = onPick
  }, [onPick])

  useEffect(() => {
    marked.current = picked
    scene.current?.select(picked)
  }, [picked])

  useEffect(() => {
    chosen.current = choice
    scene.current?.focus(boxOf(house, choice.id), piecesFor(house, choice.id))
  }, [house, choice])

  useEffect(() => {
    if (done.current === choice.order) return
    done.current = choice.order
    go(true)
  }, [choice.order])

  useEffect(() => {
    const box = stage.current!
    // Um canvas novo por cena: o dispose() derruba o contexto WebGL e ele não volta.
    // Reaproveitar o canvas quebra quando o React monta duas vezes (StrictMode).
    const el = document.createElement('canvas')
    el.className = 'scene'
    el.setAttribute('role', 'img')
    el.setAttribute('aria-label', 'Casa em 3D')
    box.prepend(el)
    let current: HouseScene
    try {
      current = new HouseScene(el, getComputedStyle(el).backgroundColor)
    } catch {
      el.remove()
      setFailed(true)
      return
    }
    scene.current = current
    current.onTap = (furniture) => tapped.current(furniture)
    current.show(latest.current)
    current.select(marked.current)
    current.focus(boxOf(latest.current, chosen.current.id), piecesFor(latest.current, chosen.current.id))
    let framed = false
    const observer = new ResizeObserver(() => {
      if (box.clientWidth === 0 || box.clientHeight === 0) return
      current.resize(box.clientWidth, box.clientHeight)
      if (!framed) {
        current.frame(latest.current, strip())
        // Um botão tocado enquanto o 3D carregava.
        if (chosen.current.id) go(false)
      }
      framed = true
    })
    observer.observe(box)
    return () => {
      observer.disconnect()
      scene.current = null
      current.dispose()
      el.remove()
    }
  }, [])

  return (
    <div className="stage" ref={stage}>
      {failed && <p className="message">Este aparelho não conseguiu abrir o 3D. A planta 2D continua funcionando.</p>}
      <div className="tools">
        {!failed && <FitButton onClick={() => (choice.id ? go(false) : scene.current?.frame(house, strip()))} />}
        {children}
      </div>
    </div>
  )
}
