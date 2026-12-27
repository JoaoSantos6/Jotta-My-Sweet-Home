import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { House } from '../../../domain/house'
import { FitButton } from '../icons'
import { HouseScene } from './scene'

export default function View3D({ house, children }: { house: House; children?: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null)
  const scene = useRef<HouseScene | null>(null)
  const latest = useRef(house)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    latest.current = house
    scene.current?.show(house)
  }, [house])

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
    current.show(latest.current)
    let framed = false
    const observer = new ResizeObserver(() => {
      if (box.clientWidth === 0 || box.clientHeight === 0) return
      current.resize(box.clientWidth, box.clientHeight)
      if (!framed) current.frame(latest.current)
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
        {!failed && <FitButton onClick={() => scene.current?.frame(house)} />}
        {children}
      </div>
    </div>
  )
}
