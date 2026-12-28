import type { Furniture } from '../../domain/house'

export function Furniture3DPanel({ item, onClose }: { item: Furniture; onClose(): void }) {
  return (
    <section aria-label={item.name}>
      <div className="row">
        <div className="title">
          <h2>{item.name}</h2>
        </div>
        <button onClick={onClose}>Concluir</button>
      </div>
    </section>
  )
}
