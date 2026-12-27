import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-600.css'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { HouseEditor } from '../../application/house-editor'
import type { CatalogItem } from '../../domain/catalog'
import { findConflicts } from '../../domain/conflicts'
import { addFurniture } from '../../domain/furniture'
import type { Point } from '../../domain/furniture'
import { CatalogPanel } from './CatalogPanel'
import { FurniturePanel } from './FurniturePanel'
import { Plan2D } from './Plan2D'
import type { Selection } from './selection'
import './style.css'

export function App({ editor }: { editor: HouseEditor }) {
  const { house, canUndo, canRedo, saving } = useSyncExternalStore(editor.subscribe, editor.getState)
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

  // Some sozinha se o item deixar de existir (remover, desfazer).
  const item = selection && house.furniture.find((f) => f.id === selection.id)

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
      <Plan2D house={house} selection={selection} onSelect={setSelection} onChange={apply} centerRef={center} />
      <div className="panel">
        {item ? (
          <FurniturePanel item={item} conflicts={conflicts.get(item.id) ?? []} apply={apply} onSelect={selectFurniture} />
        ) : (
          <CatalogPanel onAdd={add} />
        )}
      </div>
    </div>
  )
}

function UndoIcon({ flip = false }: { flip?: boolean }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3" />
    </svg>
  )
}
