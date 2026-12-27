import { useEffect, useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { findConflicts } from '../../domain/conflicts'
import { moveFurniture } from '../../domain/furniture'
import type { Point } from '../../domain/furniture'
import { houseBounds } from '../../domain/house'
import type { House } from '../../domain/house'
import { FurnitureSymbol } from './FurnitureSymbol'
import type { Selection } from './selection'
import { Floors, RoomLabels, Walls } from './Structure2D'
import { useViewport } from './useViewport'

interface Props {
  house: House
  selection: Selection | null
  onSelect(selection: Selection | null): void
  onChange(change: (house: House) => House): void
  /** Preenchido com uma função que diz qual ponto da casa está no centro da tela. */
  centerRef: RefObject<(() => Point) | null>
}

interface Drag {
  readonly target: Selection
  /** Do dedo até o centro do móvel, em cm. */
  readonly grab: Point
  readonly to: Point | null
}

/** Um toque trêmulo não é arraste. */
const DRAG_THRESHOLD = 6

const move = (house: House, { target, to }: Drag): House => (to ? moveFurniture(house, target.id, to) : house)

export function Plan2D({ house, selection, onSelect, onChange, centerRef }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const bounds = useMemo(() => houseBounds(house), [house])
  const view = useViewport(svg, bounds)
  const pointers = useRef(new Map<number, Point>())
  const pressed = useRef<{ at: Point; moved: boolean } | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)

  // Durante o arraste mostra a casa "como ficaria"; só vira mudança ao soltar.
  const shown = useMemo(() => (drag ? move(house, drag) : house), [house, drag])
  const conflicts = useMemo(() => findConflicts(shown), [shown])
  // Tapetes ficam por baixo dos outros móveis.
  const furniture = useMemo(
    () => shown.furniture.toSorted((a, b) => Number(b.type === 'rug') - Number(a.type === 'rug')),
    [shown],
  )

  const zoom = useRef(view.zoom)
  useEffect(() => {
    zoom.current = view.zoom
    centerRef.current = () => ({ x: view.camera.x, y: view.camera.y })
  })
  useEffect(() => {
    const el = svg.current!
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoom.current(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  function targetOf(e: React.PointerEvent): Drag | null {
    const id = (e.target as Element).closest<SVGElement>('[data-furniture]')?.dataset.furniture
    const item = house.furniture.find((f) => f.id === id)
    if (!item) return null
    const p = view.toHouse(e.clientX, e.clientY)
    return { target: { kind: 'furniture', id: item.id }, grab: { x: item.x - p.x, y: item.y - p.y }, to: null }
  }

  function onPointerDown(e: React.PointerEvent) {
    if (e.button !== 0) return
    svg.current!.setPointerCapture(e.pointerId)
    // Confirma a medida que estiver sendo digitada antes de o painel mudar.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    const at = { x: e.clientX, y: e.clientY }
    pointers.current.set(e.pointerId, at)
    if (pointers.current.size > 1) {
      // Segundo dedo: vira zoom e o arraste é descartado.
      pressed.current = null
      setDrag(null)
      return
    }
    pressed.current = { at, moved: false }
    setDrag(targetOf(e))
  }

  function onPointerMove(e: React.PointerEvent) {
    const before = pointers.current.get(e.pointerId)
    if (!before) return
    const now = { x: e.clientX, y: e.clientY }
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1]
    const press = pressed.current
    if (press && !press.moved) {
      if (Math.hypot(now.x - press.at.x, now.y - press.at.y) < DRAG_THRESHOLD) return
      press.moved = true
    }
    pointers.current.set(e.pointerId, now)
    if (other) {
      const distance = (p: Point) => Math.hypot(p.x - other.x, p.y - other.y)
      view.zoom(distance(now) / Math.max(1, distance(before)), (now.x + other.x) / 2, (now.y + other.y) / 2)
      view.pan((now.x - before.x) / 2, (now.y - before.y) / 2)
    } else if (drag) {
      const p = view.toHouse(now.x, now.y)
      setDrag({ ...drag, to: { x: p.x + drag.grab.x, y: p.y + drag.grab.y } })
    } else {
      view.pan(now.x - before.x, now.y - before.y)
    }
  }

  function onPointerUp(e: React.PointerEvent) {
    if (!pointers.current.delete(e.pointerId)) return
    if (drag) {
      // Só seleciona ao soltar: trocar o painel redimensiona a planta e faria o móvel saltar no meio do gesto.
      if (drag.to) onChange((h) => move(h, drag))
      onSelect(drag.target)
    } else if (pressed.current && !pressed.current.moved) {
      onSelect(null)
    }
    pressed.current = null
    setDrag(null)
  }

  function onPointerCancel(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId)
    pressed.current = null
    setDrag(null)
  }

  return (
    <div className="stage">
      <svg
        ref={svg}
        className="plan"
        role="img"
        aria-label="Planta da casa"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <g transform={view.transform} data-scale={view.camera.scale}>
          <Floors house={shown} />
          <Walls house={shown} />
          {furniture.map((f) => (
            <g
              key={f.id}
              data-furniture={f.id}
              className={[
                'furniture',
                f.type,
                (drag?.target ?? selection)?.id === f.id && 'selected',
                conflicts.has(f.id) && 'conflict',
              ].filter(Boolean).join(' ')}
              transform={`translate(${f.x} ${f.y}) rotate(${f.rotation})`}
            >
              <FurnitureSymbol {...f} />
            </g>
          ))}
          <RoomLabels house={shown} scale={view.camera.scale} />
        </g>
      </svg>
      <button className="fit" onClick={view.fit}>
        Enquadrar
      </button>
    </div>
  )
}
