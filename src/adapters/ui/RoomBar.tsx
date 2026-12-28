import { useEffect, useRef } from 'react'
import type { House } from '../../domain/house'
import { roomEntries } from './rooms'

/** Fica fora do desenho: nenhum gesto sobre o 3D troca de cômodo (SPEC-005). */
export function RoomBar({ house, chosen, onChoose }: { house: House; chosen: string | null; onChoose(id: string | null): void }) {
  const bar = useRef<HTMLDivElement>(null)
  const entries = roomEntries(house)
  const current = chosen ? entries.find((e) => e.ids.has(chosen))?.id : null

  useEffect(() => {
    bar.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [current])

  return (
    <section aria-label="Cômodos">
      <div className="row scroll" ref={bar}>
        <button aria-pressed={!current} onClick={() => onChoose(null)}>Casa toda</button>
        {entries.map((entry) => (
          <button key={entry.id} aria-pressed={current === entry.id} onClick={() => onChoose(entry.id)}>{entry.name}</button>
        ))}
      </div>
      <p className="row hint">Escolha um cômodo para ver de perto. Arraste para girar e use dois dedos para aproximar ou deslocar. Para mudar algo, volte ao 2D.</p>
    </section>
  )
}
