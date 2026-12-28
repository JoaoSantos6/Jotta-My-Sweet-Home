import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { findConflicts } from '../../domain/conflicts'
import { moveFurniture, nudgeFurniture } from '../../domain/furniture'
import type { Point } from '../../domain/furniture'
import { houseBounds } from '../../domain/house'
import type { House } from '../../domain/house'
import { dragOpening, replaceOpening } from '../../domain/openings'
import { findRoomOverlaps, moveRoom, nudgeRoom } from '../../domain/structure'
import { Dpad } from './Dpad'
import type { Step } from './Dpad'
import { FitButton } from './icons'
import { FurnitureSymbol } from './FurnitureSymbol'
import type { Mode, Selection } from './selection'
import { Floors, RoomLabels, Walls } from './Structure2D'
import { useViewport } from './useViewport'

interface Props {
  house: House
  mode: Mode
  selection: Selection | null
  onSelect(selection: Selection | null): void
  onChange(change: (house: House) => House): void
  /** A casa "como ficaria" enquanto uma abertura é arrastada, para o painel acompanhar. */
  onPreview(preview: { house: House; selection: Selection } | null): void
  /** Se há uma abertura esperando o toque que diz onde ela vai. */
  placing: boolean
  /** Ponto tocado na casa e o alcance, em cm, que corresponde a 22 px da tela. */
  onPlace(point: Point, reach: number): void
  step: Step
  onStep(step: Step): void
  /** Os direcionais somem com o Backup aberto. */
  arrows: boolean
  /** Preenchido com uma função que diz qual ponto da casa está no centro da tela. */
  centerRef: RefObject<(() => Point) | null>
  /** Controles que ficam sobre a planta. */
  children?: ReactNode
}

interface Drag {
  readonly target: Selection
  /** Do dedo até a posição do item, em cm. */
  readonly grab: Point
  readonly to: Point | null
}

/** Um toque trêmulo não é arraste. */
const DRAG_THRESHOLD = 6
const TAP_REACH = 22
/** Canto ocupado pelos direcionais, com folga, em px. */
const DPAD_AREA = 160

/** Anda o que está selecionado um tanto exato. */
const nudge = (house: House, { kind, id }: Selection, dx: number, dy: number) =>
  kind === 'furniture' ? nudgeFurniture(house, id, dx, dy) : nudgeRoom(house, id, dx, dy)

/** `drop`: ao soltar, a abertura só vai para onde cabe. */
function move(house: House, { target, to }: Drag, drop = false): House {
  if (!to) return house
  if (target.kind === 'furniture') return moveFurniture(house, target.id, to)
  if (target.kind === 'room') return moveRoom(house, target.id, to)
  const spot = dragOpening(house, target.id, to)
  return spot && (spot.valid || !drop) ? replaceOpening(house, spot.opening) : house
}

export function Plan2D({ house, mode, selection, onSelect, onChange, onPreview, placing, onPlace, step, onStep, arrows, centerRef, children }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const bounds = useMemo(() => houseBounds(house), [house])
  const view = useViewport(svg, bounds)
  const pointers = useRef(new Map<number, Point>())
  const pressed = useRef<{ at: Point; moved: boolean; tap: Selection | null } | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  // Fonte da verdade do gesto: em aparelho lento, `drag` pode estar um desenho atrasado.
  const gesture = useRef<Drag | null>(null)
  function updateDrag(next: Drag | null) {
    gesture.current = next
    setDrag(next)
    const opening = next?.to && next.target.kind === 'opening'
    onPreview(opening ? { house: move(house, next), selection: next.target } : null)
  }

  // O item que os direcionais movem: o selecionado, se for do modo em uso.
  const nudged =
    arrows && !placing && selection &&
    ((mode === 'furniture' && selection.kind === 'furniture' && house.furniture.find((f) => f.id === selection.id)) ||
      (mode === 'structure' && selection.kind === 'room' && house.rooms.find((r) => r.id === selection.id)))
  // Quanto já andou na segurada atual.
  const pending = useRef({ dx: 0, dy: 0 })
  const [held, setHeld] = useState<House | null>(null)
  function press(dx: number, dy: number) {
    if (!selection) return
    pending.current = { dx: pending.current.dx + dx * step, dy: pending.current.dy + dy * step }
    const next = nudge(house, selection, pending.current.dx, pending.current.dy)
    setHeld(next)
    onPreview({ house: next, selection })
  }
  function release() {
    const { dx, dy } = pending.current
    pending.current = { dx: 0, dy: 0 }
    if (selection && (dx !== 0 || dy !== 0)) onChange((h) => nudge(h, selection, dx, dy))
    setHeld(null)
    onPreview(null)
  }

  // Item selecionado embaixo dos direcionais: desloca a vista até o centro dele aparecer.
  const { width, height } = view.size
  const key = nudged ? nudged.id : ''
  const reveal = useRef(() => {})
  useEffect(() => {
    reveal.current = () => {
      if (!nudged) return
      // O móvel é guardado pelo centro; o cômodo, pelo canto.
      const center = 'type' in nudged ? nudged : { x: nudged.x + nudged.width / 2, y: nudged.y + nudged.depth / 2 }
      const x = width / 2 + (center.x - view.camera.x) * view.camera.scale
      const y = height / 2 + (center.y - view.camera.y) * view.camera.scale
      if (x > width - DPAD_AREA && y > height - DPAD_AREA) view.pan(width - DPAD_AREA - 8 - x, 0)
    }
  })
  useEffect(() => reveal.current(), [key, width, height])

  // Durante o arraste mostra a casa "como ficaria"; só vira mudança ao soltar.
  const shown = useMemo(() => (drag ? move(house, drag) : (held ?? house)), [house, drag, held])
  const conflicts = useMemo(() => findConflicts(shown), [shown])
  const overlaps = useMemo(() => findRoomOverlaps(shown), [shown])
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

  // Cômodo criado ou removido (também ao desfazer): mostra a casa toda de novo.
  const roomCount = useRef(house.rooms.length)
  useEffect(() => {
    if (roomCount.current === house.rooms.length) return
    roomCount.current = house.rooms.length
    view.fit()
  })

  /** O que está sob o dedo, de cima para baixo, que o modo em uso deixa selecionar. */
  function under(clientX: number, clientY: number, grabbing: boolean): Selection[] {
    return document.elementsFromPoint(clientX, clientY).flatMap((element): Selection[] => {
      // A folga de 44 px do móvel selecionado serve para arrastar, não para escolher.
      if (!svg.current!.contains(element) || (!grabbing && element.classList.contains('grab'))) return []
      const data = element.closest<SVGElement>('[data-furniture],[data-room],[data-opening],[data-link]')?.dataset ?? {}
      if (mode === 'furniture') return data.furniture ? [{ kind: 'furniture', id: data.furniture }] : []
      if (data.opening) return [{ kind: 'opening', id: data.opening }]
      if (data.link) return [{ kind: 'link', id: data.link }]
      return data.room ? [{ kind: 'room', id: data.room }] : []
    })
  }

  /** Só o que já está selecionado pode ser arrastado, mesmo com outra coisa por cima. */
  function dragOf(e: React.PointerEvent): Drag | null {
    if (!selection || selection.kind === 'link') return null
    if (!under(e.clientX, e.clientY, true).some((s) => s.kind === selection.kind && s.id === selection.id)) return null
    const p = view.toHouse(e.clientX, e.clientY)
    const items: readonly (Point & { id: string })[] = selection.kind === 'furniture' ? house.furniture : house.rooms
    const item = selection.kind === 'opening' ? { id: selection.id, ...p } : items.find((i) => i.id === selection.id)
    return item ? { target: selection, grab: { x: item.x - p.x, y: item.y - p.y }, to: null } : null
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
      updateDrag(null)
      return
    }
    pressed.current = { at, moved: false, tap: under(e.clientX, e.clientY, false)[0] ?? null }
    // Colocando uma abertura, o dedo só toca ou move a vista.
    updateDrag(placing ? null : dragOf(e))
  }

  function onPointerMove(e: React.PointerEvent) {
    const drag = gesture.current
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
      updateDrag({ ...drag, to: { x: p.x + drag.grab.x, y: p.y + drag.grab.y } })
    } else {
      view.pan(now.x - before.x, now.y - before.y)
    }
  }

  function onPointerUp(e: React.PointerEvent) {
    if (!pointers.current.delete(e.pointerId)) return
    const drag = gesture.current
    if (drag?.to) {
      onChange((h) => move(h, drag, true))
      onSelect(drag.target)
    } else if (pressed.current && !pressed.current.moved) {
      // Só seleciona ao soltar: trocar o painel redimensiona a planta.
      if (placing) onPlace(view.toHouse(e.clientX, e.clientY), TAP_REACH / view.camera.scale)
      else onSelect(pressed.current.tap)
    }
    pressed.current = null
    updateDrag(null)
  }

  function onPointerCancel(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId)
    pressed.current = null
    updateDrag(null)
  }

  const active = selection

  return (
    <div className="stage">
      <svg
        ref={svg}
        className={`plan ${mode}`}
        role="img"
        aria-label="Planta da casa"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <g transform={view.transform} data-scale={view.camera.scale}>
          <Floors house={shown} selected={active?.kind === 'room' ? active.id : undefined} warned={overlaps} />
          <Walls house={shown} scale={view.camera.scale} selected={active?.kind === 'opening' || active?.kind === 'link' ? active.id : undefined} />
          {furniture.map((f) => (
            <g
              key={f.id}
              data-furniture={f.id}
              className={[
                'furniture',
                f.type,
                active?.id === f.id && 'selected',
                conflicts.has(f.id) && 'conflict',
              ].filter(Boolean).join(' ')}
              transform={`translate(${f.x} ${f.y}) rotate(${f.rotation})`}
            >
              <FurnitureSymbol {...f} />
              {/* Móvel selecionado pequeno na tela ganha 44 px para ser arrastado. */}
              {active?.id === f.id && (
                <rect
                  className="hit grab"
                  x={-Math.max(f.width, 44 / view.camera.scale) / 2}
                  y={-Math.max(f.depth, 44 / view.camera.scale) / 2}
                  width={Math.max(f.width, 44 / view.camera.scale)}
                  height={Math.max(f.depth, 44 / view.camera.scale)}
                />
              )}
            </g>
          ))}
          <RoomLabels house={shown} scale={view.camera.scale} />
        </g>
      </svg>
      <div className="tools">
        <FitButton onClick={view.fit} />
        {children}
      </div>
      {nudged && <Dpad key={key} step={step} onStep={onStep} onPress={press} onRelease={release} />}
    </div>
  )
}
