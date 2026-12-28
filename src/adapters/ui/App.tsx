import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-600.css'
import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { BackupExporter } from '../../application/backup-exporter'
import type { HouseEditor } from '../../application/house-editor'
import type { CatalogItem } from '../../domain/catalog'
import { findConflicts } from '../../domain/conflicts'
import { addFurniture } from '../../domain/furniture'
import type { Point } from '../../domain/furniture'
import type { House } from '../../domain/house'
import { placeOpening } from '../../domain/openings'
import type { Placeable } from '../../domain/openings'
import { joins } from '../../domain/links'
import { findRoomOverlaps } from '../../domain/structure'
import { RoomBar } from './RoomBar'
import { Furniture3DPanel } from './Furniture3DPanel'
import type { Choice } from './rooms'
import type { Resized } from './selection'
import { BackupPanel } from './BackupPanel'
import { CatalogPanel } from './CatalogPanel'
import type { Step } from './Dpad'
import { FurniturePanel } from './FurniturePanel'
import { Plan2D } from './Plan2D'
import type { Mode, Selection } from './selection'
import { BackupIcon, UndoIcon } from './icons'
import { LinkPanel, OpeningPanel, RoomPanel, StructurePanel, PlacingPanel } from './StructurePanel'
import './style.css'

type View = '2d' | '3d'

// O Three.js é grande: só é baixado quando o 3D é aberto.
const View3D = lazy(() => import('./view3d/View3D'))

export function App({ editor, backup }: { editor: HouseEditor; backup: BackupExporter }) {
  const { house, canUndo, canRedo, saving } = useSyncExternalStore(editor.subscribe, editor.getState)
  const [view, setView] = useState<View>('2d')
  const [mode, setMode] = useState<Mode>('furniture')
  const [selection, setSelection] = useState<Selection | null>(null)
  const [backingUp, setBackingUp] = useState(false)
  const [preview, setPreview] = useState<{ house: House; selection: Selection } | null>(null)
  const [placing, setPlacing] = useState<{ kind: Placeable; error?: string } | null>(null)
  // O passo dos direcionais vale até fechar o app.
  const [step, setStep] = useState<Step>(1)
  // A última medida digitada, para o painel avisar e oferecer o que esticar.
  const [resized, setResized] = useState<Resized | null>(null)
  // O cômodo visto de perto no 3D. O 3D sempre abre na casa toda.
  const [choice, setChoice] = useState<Choice>({ id: null, order: 0 })
  // O móvel tocado no 3D; não mexe na seleção do 2D.
  const [picked, setPicked] = useState<string | null>(null)
  const center = useRef<(() => Point) | null>(null)
  const conflicts = useMemo(() => findConflicts(house), [house])
  // Escolhido que deixou de existir: volta a destacar a casa toda, sem mover a câmera.
  if (choice.id && !house.rooms.some((r) => r.id === choice.id)) setChoice({ ...choice, id: null })
  const pickedItem = house.furniture.find((f) => f.id === picked)
  if (picked && !pickedItem) setPicked(null)
  const apply = (change: Parameters<HouseEditor['apply']>[0]) => editor.apply(change)
  const selectFurniture = (id: string | null) => setSelection(id === null ? null : { kind: 'furniture', id })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return
      e.preventDefault()
      if (e.shiftKey) editor.redo()
      else editor.undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editor])

  function add(item: CatalogItem) {
    const at = center.current?.() ?? { x: 0, y: 0 }
    selectFurniture(apply((h) => addFurniture(h, item, at)).furniture.at(-1)?.id ?? null)
  }

  const askPlace = (kind: Placeable) => {
    setPlacing({ kind })
  }

  function place(at: Point, reach: number) {
    if (!placing) return
    const result = placeOpening(house, placing.kind, at, reach)
    if ('error' in result) return setPlacing({ ...placing, error: result.error })
    apply(() => result.house)
    setPlacing(null)
    setSelection({ kind: 'opening', id: result.id })
  }

  function panel() {
    if (placing) return <PlacingPanel {...placing} onCancel={() => setPlacing(null)} />
    // Durante o arraste de uma abertura ou a segurada de uma seta, o painel mostra como vai ficar.
    const shown = preview?.house ?? house
    const chosen = preview?.selection ?? selection
    const shared = { house: shown, apply, onSelect: setSelection }
    // Se o item deixar de existir (remover, desfazer), volta ao painel do modo.
    if (mode === 'furniture') {
      const item = selection?.kind === 'furniture' && shown.furniture.find((f) => f.id === selection.id)
      if (!item) return <CatalogPanel onAdd={add} />
      return <FurniturePanel item={item} conflicts={(preview ? findConflicts(shown) : conflicts).get(item.id) ?? []} apply={apply} onSelect={selectFurniture} />
    }
    const opening = chosen?.kind === 'opening' && shown.openings.find((o) => o.id === chosen.id)
    if (opening) return <OpeningPanel {...shared} opening={opening} />
    const room = selection?.kind === 'room' && shown.rooms.find((r) => r.id === selection.id)
    if (room) return <RoomPanel {...shared} onPlace={askPlace} room={room} warnings={findRoomOverlaps(shown).get(room.id) ?? []} resized={resized} onResized={setResized} />
    if (selection?.kind === 'link') {
      const [a, b] = selection.id.split('|') as [string, string]
      const open = house.links?.some((link) => link.kind === 'open' && joins(link, a, b))
      const [first, second] = [a, b].map((id) => house.rooms.find((r) => r.id === id))
      if (open && first && second) return <LinkPanel {...shared} first={first} second={second} />
    }
    return <StructurePanel {...shared} onPlace={askPlace} />
  }

  const changeView = (next: View) => {
    setView(next)
    setPlacing(null)
    setChoice((c) => ({ ...c, id: null }))
    setPicked(null)
  }
  const viewSwitch = <Switch<View> label="Visualização" options={[['2d', '2D'], ['3d', '3D']]} value={view} onChange={changeView} />

  return (
    <div className={`app view-${view}`}>
      <header>
        <h1>Jotta my sweet home</h1>
        <button aria-label="Backup" aria-pressed={backingUp} onClick={() => { setBackingUp(!backingUp); setPlacing(null) }}>
          <BackupIcon />
        </button>
        <button aria-label="Desfazer" disabled={!canUndo} onClick={() => editor.undo()}>
          <UndoIcon />
        </button>
        <button aria-label="Refazer" disabled={!canRedo} onClick={() => editor.redo()}>
          <UndoIcon flip />
        </button>
      </header>
      {!saving && (
        <p className="notice" role="alert">
          Este aparelho não está salvando as mudanças. Elas se perdem ao fechar.
        </p>
      )}
      {view === '2d' ? (
        <Plan2D house={house} mode={mode} selection={selection} onSelect={setSelection} onChange={apply} onPreview={setPreview} placing={placing !== null} onPlace={place} step={step} onStep={setStep} arrows={!backingUp} centerRef={center}>
          <Switch
            label="O que editar"
            options={[['furniture', 'Móveis'], ['structure', 'Planta']]}
            value={mode}
            onChange={(next) => { setMode(next); setSelection(null); setPlacing(null) }}
          />
          {viewSwitch}
        </Plan2D>
      ) : (
        <Suspense fallback={<div className="stage"><p className="message">Montando a casa em 3D…</p></div>}>
          <View3D house={house} choice={choice} picked={picked} onPick={(id) => !backingUp && setPicked(id)}>{viewSwitch}</View3D>
        </Suspense>
      )}
      <div className="panel">
        {backingUp ? (
          <BackupPanel editor={editor} backup={backup} onClose={() => setBackingUp(false)} />
        ) : view === '2d' ? (
          panel()
        ) : (
          // Os dois ocupam o mesmo lugar: a altura não muda, nem o tamanho do desenho.
          <div className="stack">
            <div className={pickedItem ? 'away' : undefined} inert={!!pickedItem}>
              <RoomBar house={house} chosen={choice.id} onChoose={(id) => setChoice((c) => ({ id, order: c.order + 1 }))} />
            </div>
            {pickedItem && <Furniture3DPanel item={pickedItem} apply={apply} onClose={() => setPicked(null)} />}
          </div>
        )}
      </div>
    </div>
  )
}

function Switch<T extends string>({ label, options, value, onChange }: {
  label: string
  options: readonly (readonly [T, string])[]
  value: T
  onChange(value: T): void
}) {
  return (
    <div className="switch" role="group" aria-label={label}>
      {options.map(([id, name]) => (
        <button key={id} aria-pressed={value === id} onClick={() => onChange(id)}>{name}</button>
      ))}
    </div>
  )
}
