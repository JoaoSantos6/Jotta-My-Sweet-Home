import { duplicateFurniture, removeFurniture, resizeFurniture, rotateFurniture } from '../../domain/furniture'
import type { Furniture, House } from '../../domain/house'
import { NumberField } from './NumberField'

interface Props {
  item: Furniture
  conflicts: readonly string[]
  apply(change: (house: House) => House): House
  onSelect(id: string | null): void
}

export function FurniturePanel({ item, conflicts, apply, onSelect }: Props) {
  const { id } = item
  const rotate = (degrees: number) => () => apply((h) => rotateFurniture(h, id, degrees))
  return (
    <section aria-label={item.name}>
      <div className="row">
        <div className="title">
          <h2>{item.name}</h2>
          <p className="warning" role="status">{conflicts.join('. ')}</p>
        </div>
        <button onClick={() => onSelect(null)}>Concluir</button>
      </div>
      <div className="row fields" key={id}>
        <NumberField id="largura" label="Largura (cm)" value={item.width} onCommit={(width) => apply((h) => resizeFurniture(h, id, { width }))} />
        <NumberField id="profundidade" label="Profund. (cm)" value={item.depth} onCommit={(depth) => apply((h) => resizeFurniture(h, id, { depth }))} />
        <NumberField id="altura" label="Altura (cm)" value={item.height} onCommit={(height) => apply((h) => resizeFurniture(h, id, { height }))} />
      </div>
      <div className="row even">
        <button aria-label="Girar 15 graus à esquerda" onClick={rotate(-15)}>−15°</button>
        <button className="primary" aria-label="Girar 90 graus" onClick={rotate(90)}>Girar 90°</button>
        <button aria-label="Girar 15 graus à direita" onClick={rotate(15)}>+15°</button>
      </div>
      <div className="row even">
        <button onClick={() => onSelect(apply((h) => duplicateFurniture(h, id)).furniture.at(-1)?.id ?? null)}>Duplicar</button>
        <button onClick={() => { apply((h) => removeFurniture(h, id)); onSelect(null) }}>Remover</button>
      </div>
    </section>
  )
}
