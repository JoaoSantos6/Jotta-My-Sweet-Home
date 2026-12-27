import { useEffect, useMemo, useRef } from 'react'
import { houseBounds } from '../../domain/house'
import type { House } from '../../domain/house'
import { Floors, RoomLabels, Walls } from './Structure2D'
import { useViewport } from './useViewport'
import type { Point } from './useViewport'

export function Plan2D({ house }: { house: House }) {
  const svg = useRef<SVGSVGElement>(null)
  const bounds = useMemo(() => houseBounds(house), [house])
  const view = useViewport(svg, bounds)
  const pointers = useRef(new Map<number, Point>())

  const zoom = useRef(view.zoom)
  zoom.current = view.zoom
  useEffect(() => {
    const el = svg.current!
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoom.current(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  function onPointerDown(e: React.PointerEvent) {
    svg.current!.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }

  function onPointerMove(e: React.PointerEvent) {
    const before = pointers.current.get(e.pointerId)
    if (!before) return
    const now = { x: e.clientX, y: e.clientY }
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1]
    pointers.current.set(e.pointerId, now)
    if (other) {
      const distance = (p: Point) => Math.hypot(p.x - other.x, p.y - other.y)
      view.zoom(distance(now) / Math.max(1, distance(before)), (now.x + other.x) / 2, (now.y + other.y) / 2)
      view.pan((now.x - before.x) / 2, (now.y - before.y) / 2)
    } else {
      view.pan(now.x - before.x, now.y - before.y)
    }
  }

  const onPointerEnd = (e: React.PointerEvent) => pointers.current.delete(e.pointerId)

  return (
    <div className="stage">
      <svg
        ref={svg}
        className="plan"
        role="img"
        aria-label="Planta da casa"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <g transform={view.transform} data-scale={view.camera.scale}>
          <Floors house={house} />
          <Walls house={house} />
          <RoomLabels house={house} scale={view.camera.scale} />
        </g>
      </svg>
      <button className="fit" onClick={view.fit}>
        Enquadrar
      </button>
    </div>
  )
}
