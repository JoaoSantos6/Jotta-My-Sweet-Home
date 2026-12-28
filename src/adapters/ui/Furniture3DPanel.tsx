import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { colorFurniture } from '../../domain/furniture'
import type { Furniture, FurnitureColor, House } from '../../domain/house'
import { PALETTE, TONES } from './colors'
import { furnitureParts, mainTone } from './view3d/furniture-parts'

interface Props {
  item: Furniture
  apply(change: (house: House) => House): House
  onClose(): void
}

export function Furniture3DPanel({ item, apply, onClose }: Props) {
  const row = useRef<HTMLDivElement>(null)
  const original = TONES[mainTone(furnitureParts(item), item.type)]
  const choices: { id: FurnitureColor | null; name: string; hex: string }[] = [{ id: null, name: 'Original', hex: original }, ...PALETTE]
  const current = choices.find((c) => c.id === (item.color ?? null))!

  // Ao abrir (ou trocar de móvel), a cor atual aparece na fileira.
  useEffect(() => {
    row.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [item.id])

  return (
    <section aria-label={item.name}>
      <div className="row">
        <div className="title">
          <h2>{item.name}</h2>
          <p className="hint">Cor: {current.name}</p>
        </div>
        <button onClick={onClose}>Concluir</button>
      </div>
      <div className="row scroll swatches" ref={row} role="group" aria-label="Cor do móvel">
        {choices.map((c) => (
          <button
            key={c.id ?? 'original'}
            className="swatch"
            style={{ '--swatch': c.hex } as CSSProperties}
            aria-label={c.name}
            aria-pressed={c === current}
            onClick={() => apply((h) => colorFurniture(h, item.id, c.id))}
          >
            {c === current && <span aria-hidden="true">✓</span>}
          </button>
        ))}
      </div>
    </section>
  )
}
