import { useState } from 'react'
import { catalog, categories } from '../../domain/catalog'
import type { CatalogItem, Category } from '../../domain/catalog'
import { FurnitureSymbol } from './FurnitureSymbol'

export function CatalogPanel({ onAdd }: { onAdd(item: CatalogItem): void }) {
  const [category, setCategory] = useState<Category>('Sala')
  return (
    <>
      <p className="row hint">Toque para selecionar. Depois, arraste para mover.</p>
      <div className="row scroll" role="group" aria-label="Categorias">
        {categories.map((name) => (
          <button key={name} aria-pressed={name === category} onClick={() => setCategory(name)}>
            {name}
          </button>
        ))}
      </div>
      <div className="row scroll cards">
        {catalog
          .filter((item) => item.category === category)
          .map((item) => {
            const side = Math.max(item.width, item.depth) + 8
            return (
              <button key={item.type} className="card" onClick={() => onAdd(item)}>
                <svg viewBox={`${-side / 2} ${-side / 2} ${side} ${side}`} className="furniture" aria-hidden="true">
                  <FurnitureSymbol {...item} />
                </svg>
                <span>{item.name}</span>
              </button>
            )
          })}
      </div>
    </>
  )
}
