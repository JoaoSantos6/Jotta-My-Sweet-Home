import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import type { Rect } from '../../domain/house'

export interface Point {
  readonly x: number
  readonly y: number
}

/** Câmera da planta: ponto da casa no centro da tela e pixels por centímetro. */
interface Camera extends Point {
  readonly scale: number
}

const MIN_SCALE = 0.05
const MAX_SCALE = 4
const PADDING = 24
/** Botões sobre o alto da planta, com folga para o toque na parede de cima. */
const TOOLBAR = 84

export function useViewport(ref: RefObject<SVGSVGElement | null>, bounds: Rect | null) {
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [camera, setCamera] = useState<Camera>({ x: 0, y: 0, scale: 0.5 })
  const fitted = useRef(false)

  const fitTo = useCallback((area: Rect | null, width: number, height: number) => {
    const target = area ?? { x: 0, y: 0, width: 500, depth: 500 }
    const scale = Math.min((width - PADDING * 2) / target.width, (height - TOOLBAR - PADDING) / target.depth)
    const fitted = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale))
    setCamera({
      x: target.x + target.width / 2,
      y: target.y + target.depth / 2 - (TOOLBAR - PADDING) / 2 / fitted,
      scale: fitted,
    })
  }, [])

  useLayoutEffect(() => {
    const svg = ref.current
    if (!svg) return
    const observer = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = svg
      if (width === 0 || height === 0) return
      setSize({ width, height })
      if (!fitted.current) {
        fitted.current = true
        fitTo(bounds, width, height)
      }
    })
    observer.observe(svg)
    return () => observer.disconnect()
  }, [ref, bounds, fitTo])

  const local = (clientX: number, clientY: number): Point => {
    const box = ref.current!.getBoundingClientRect()
    return { x: clientX - box.left - size.width / 2, y: clientY - box.top - size.height / 2 }
  }

  return {
    camera,
    size,
    transform: `translate(${size.width / 2 - camera.x * camera.scale} ${size.height / 2 - camera.y * camera.scale}) scale(${camera.scale})`,
    fit: () => fitTo(bounds, size.width, size.height),
    toHouse(clientX: number, clientY: number): Point {
      const p = local(clientX, clientY)
      return { x: camera.x + p.x / camera.scale, y: camera.y + p.y / camera.scale }
    },
    pan: (dx: number, dy: number) =>
      setCamera((c) => ({ ...c, x: c.x - dx / c.scale, y: c.y - dy / c.scale })),
    /** Aproxima mantendo parado o ponto da casa que está sob o dedo. */
    zoom(factor: number, clientX: number, clientY: number) {
      const p = local(clientX, clientY)
      setCamera((c) => {
        const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, c.scale * factor))
        return { scale, x: c.x + p.x / c.scale - p.x / scale, y: c.y + p.y / c.scale - p.y / scale }
      })
    },
  }
}
