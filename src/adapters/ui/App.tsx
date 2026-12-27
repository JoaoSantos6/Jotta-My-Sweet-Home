import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-600.css'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { HouseEditor } from '../../application/house-editor'
import type { CatalogItem } from '../../domain/catalog'
import { findConflicts } from '../../domain/conflicts'
import { addFurniture } from '../../domain/furniture'
import type { Point } from '../../domain/furniture'
import { findRoomOverlaps } from '../../domain/structure'
import { CatalogPanel } from './CatalogPanel'
import { FurniturePanel } from './FurniturePanel'
import { Plan2D } from './Plan2D'
import type { Mode, Selection } from './selection'
import { UndoIcon } from './icons'
import { OpeningPanel, RoomPanel, StructurePanel } from './StructurePanel'
import './style.css'

export function App({ editor }: { editor: HouseEditor }) {
  const { house, canUndo, canRedo, saving } = useSyncExternalStore(editor.subscribe, editor.getState)
  const [mode, setMode] = useState<Mode>('furniture')
  const [selection, setSelection] = useState<Selection | null>(null)
  const center = useRef<(() => Point) | null>(null)
  const conflicts = useMemo(() => findConflicts(house), [house])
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

  function panel() {
    const shared = { house, apply, onSelect: setSelection }
    // Se o item deixar de existir (remover, desfazer), volta ao painel do modo.
    if (mode === 'furniture') {
      const item = selection?.kind === 'furniture' && house.furniture.find((f) => f.id === selection.id)
      if (!item) return <CatalogPanel onAdd={add} />
      return <FurniturePanel item={item} conflicts={conflicts.get(item.id) ?? []} apply={apply} onSelect={selectFurniture} />
    }
    const opening = selection?.kind === 'opening' && house.openings.find((o) => o.id === selection.id)
    if (opening) return <OpeningPanel {...shared} opening={opening} />
    const room = selection?.kind === 'room' && house.rooms.find((r) => r.id === selection.id)
    if (room) return <RoomPanel {...shared} room={room} warnings={findRoomOverlaps(house).get(room.id) ?? []} />
    return <StructurePanel {...shared} />
  }

  return (
    <div className="app">
      <header>
        <h1>Jotta my sweet home</h1>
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
      <Plan2D house={house} mode={mode} selection={selection} onSelect={setSelection} onChange={apply} centerRef={center}>
        <div className="switch" role="group" aria-label="O que editar">
          {([['furniture', 'Móveis'], ['structure', 'Planta']] as const).map(([id, name]) => (
            <button key={id} aria-pressed={mode === id} onClick={() => { setMode(id); setSelection(null) }}>
              {name}
            </button>
          ))}
        </div>
      </Plan2D>
      <div className="panel">{panel()}</div>
    </div>
  )
}
