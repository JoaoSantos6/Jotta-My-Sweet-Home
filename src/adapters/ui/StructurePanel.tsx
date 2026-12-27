import { Fragment, useState } from 'react'
import { joins, lostWalls, namerOf, neighbors, piecesOf, roomName } from '../../domain/links'
import { innerRect, innerSpan } from '../../domain/openings'
import { formatMeters, houseBounds } from '../../domain/house'
import type { House, Opening, Room, Side } from '../../domain/house'
import {
  addRoom, emptyHouse, linkRooms, splitRoom, unlinkRooms, removeOpening, removeRoom, renameRoom, resizeRoom, updateOpening,
} from '../../domain/structure'
import { NumberField, TextField } from './fields'
import type { Selection } from './selection'

interface Shared {
  house: House
  apply(change: (house: House) => House): House
  onSelect(selection: Selection | null): void
}

const SIDES: readonly [Side, string][] = [['top', 'Cima'], ['right', 'Direita'], ['bottom', 'Baixo'], ['left', 'Esquerda']]
const sideName = (side: Side) => SIDES.find(([s]) => s === side)?.[1] ?? ''
const kindName = (opening: Opening) => (opening.kind === 'door' ? 'Porta' : 'Janela')

type AskPlace = { onPlace(kind: Opening['kind']): void }

function OpeningButtons({ onPlace, disabled }: AskPlace & { disabled?: boolean }) {
  return (
    <>
      <button disabled={disabled} onClick={() => onPlace('door')}>+ Porta</button>
      <button disabled={disabled} onClick={() => onPlace('window')}>+ Janela</button>
    </>
  )
}

/** Enquanto espera o toque na parede. */
export function PlacingPanel({ kind, error, onCancel }: { kind: Opening['kind']; error?: string; onCancel(): void }) {
  return (
    <section aria-label="Colocar na parede">
      <div className="row">
        <div className="title"><h2>Toque na parede onde quer a {kind === 'door' ? 'porta' : 'janela'}</h2></div>
        <button onClick={onCancel}>Cancelar</button>
      </div>
      <p className="row hint" role="status">{error && <span className="warning">{error}</span>}</p>
    </section>
  )
}

export function StructurePanel({ house, apply, onSelect, onPlace }: Shared & AskPlace) {
  const [confirming, setConfirming] = useState(false)

  function createRoom() {
    const id = apply(addRoom).rooms.at(-1)?.id
    if (id) onSelect({ kind: 'room', id })
  }

  if (confirming) {
    return (
      <section aria-label="Começar casa vazia">
        <div className="row"><h2>Apagar tudo e começar uma casa vazia?</h2></div>
        <p className="row hint">Cômodos e móveis saem da planta. Dá para voltar com o desfazer.</p>
        <div className="row even">
          <button onClick={() => setConfirming(false)}>Cancelar</button>
          <button className="primary" onClick={() => { apply(() => emptyHouse); setConfirming(false) }}>Apagar tudo</button>
        </div>
      </section>
    )
  }

  return (
    <section aria-label="Planta">
      <p className="row hint">
        {house.rooms.length === 0
          ? 'A casa está vazia. Crie o primeiro cômodo e ajuste as medidas.'
          : 'Toque num cômodo, porta ou janela para mudar. Arraste um cômodo para mover.'}
      </p>
      <div className="row even">
        <button className="primary" onClick={createRoom}>Novo cômodo</button>
        <button disabled={house.rooms.length === 0 && house.furniture.length === 0} onClick={() => setConfirming(true)}>
          Casa vazia
        </button>
      </div>
      <div className="row even">
        <OpeningButtons onPlace={onPlace} disabled={house.rooms.length === 0} />
      </div>
      <div className="row scroll">
        {house.rooms.filter((room) => namerOf(house, room.id)?.id === room.id).map((room) => (
          <button key={room.id} onClick={() => onSelect({ kind: 'room', id: room.id })}>{room.name}</button>
        ))}
      </div>
    </section>
  )
}

export function RoomPanel({ room, warnings, house, apply, onSelect, onPlace }: Shared & AskPlace & { room: Room; warnings: readonly string[] }) {
  const { id } = room
  const openings = house.openings.filter((o) => o.roomId === id)
  const inner = innerRect(room)
  const name = roomName(house, id)
  const pieces = piecesOf(house, id)
  // Num cômodo de vários pedaços, a extensão do conjunto.
  const bounds = pieces.size > 1 ? houseBounds({ ...house, rooms: house.rooms.filter((r) => pieces.has(r.id)) }) : null
  const total = bounds && innerRect(bounds)
  // Vale só para a casa que a mudança produziu: desfazer ou outra mudança apaga o aviso.
  const [returned, setReturned] = useState<{ house: House; id: string; walls: [string, string][] } | null>(null)
  const walls = returned?.house === house && returned.id === id ? returned.walls : []

  function resize(size: { width?: number; depth?: number }) {
    const after = apply((h) => resizeRoom(h, id, size))
    setReturned({ house: after, id, walls: lostWalls(house, after) })
  }
  const outside = neighbors(house, room).filter((other) => !pieces.has(other.id))

  return (
    <section aria-label={name} key={id}>
      <div className="row fields">
        <TextField id="nome" label="Nome do cômodo" value={name} onCommit={(name) => apply((h) => renameRoom(h, id, name))} />
        <button onClick={() => onSelect(null)}>Concluir</button>
      </div>
      <div className="row fields">
        <NumberField id="largura" label="Largura (cm)" value={inner.width} onCommit={(width) => resize({ width: width + room.width - inner.width })} />
        <NumberField id="profundidade" label="Profund. (cm)" value={inner.depth} onCommit={(depth) => resize({ depth: depth + room.depth - inner.depth })} />
        <button onClick={() => { apply((h) => removeRoom(h, id)); onSelect(null) }}>Remover</button>
      </div>
      <p className="row hint status" role="status">
        {walls.length > 0 ? (
          <span className="warning returned">
            {walls.map(([a, b]) => `A parede entre ${a} e ${b} voltou: os dois deixaram de se encostar.`).join(' ')}
          </span>
        ) : (
          <>
            {total && <span>Vão total: {formatMeters(total.width)} × {formatMeters(total.depth)}</span>}
            {warnings.length > 0 ? (
              <span className="warning clip">Está por cima de: {warnings.join(', ')}</span>
            ) : (
              !total && 'Medidas por dentro, de parede a parede.'
            )}
          </>
        )}
      </p>
      <div className="row scroll">
        <OpeningButtons onPlace={onPlace} />
        {pieces.size > 1 && <button onClick={() => apply((h) => splitRoom(h, id))}>Separar este pedaço</button>}
        {[...new Set(outside.map((other) => namerOf(house, other.id)!.id))].map((namer) => {
          const others = outside.filter((other) => namerOf(house, other.id)!.id === namer)
          // Um botão por cômodo vizinho, mesmo que ele encoste com mais de um pedaço.
          const theirs = roomName(house, namer)
          const linked = others.some((other) => house.links?.some((link) => joins(link, id, other.id)))
          const toggle = linked ? unlinkRooms : (h: House, a: string, b: string) => linkRooms(h, a, b, 'open')
          return (
            <Fragment key={`ligar-${namer}`}>
              <button onClick={() => apply((h) => linkRooms(h, id, others[0]!.id, 'merged'))}>Juntar com {theirs}</button>
              <button onClick={() => apply((h) => others.reduce((next, other) => toggle(next, id, other.id), h))}>
                {linked ? 'Com parede' : 'Sem parede'} com {theirs}
              </button>
            </Fragment>
          )
        })}
        {openings.map((o) => (
          <button key={o.id} className="soft" onClick={() => onSelect({ kind: 'opening', id: o.id })}>
            {kindName(o)}, {sideName(o.side).toLowerCase()}
          </button>
        ))}
      </div>
    </section>
  )
}

export function OpeningPanel({ opening, house, apply, onSelect }: Shared & { opening: Opening }) {
  const { id, roomId } = opening
  const room = house.rooms.find((r) => r.id === roomId)
  const back = () => onSelect({ kind: 'room', id: roomId })
  const vertical = opening.side === 'left' || opening.side === 'right'
  const lead = room ? innerSpan(room, opening.side).from : 0
  return (
    <section aria-label={kindName(opening)} key={id}>
      <div className="row">
        <div className="title"><h2>{kindName(opening)}: {roomName(house, roomId)}</h2></div>
        <button onClick={back}>Concluir</button>
      </div>
      <div className="row even tight" role="group" aria-label="Lado do cômodo">
        {SIDES.map(([side, name]) => (
          <button key={side} aria-pressed={side === opening.side} onClick={() => apply((h) => updateOpening(h, id, { side }))}>
            {name}
          </button>
        ))}
      </div>
      <div className="row fields">
        <NumberField
          id="distancia"
          label={vertical ? 'Do canto de cima (cm)' : 'Da esquerda (cm)'}
          value={Math.max(0, opening.offset - lead)}
          onCommit={(distance) => apply((h) => updateOpening(h, id, { offset: distance + lead }))}
        />
        <NumberField id="largura" label="Largura (cm)" value={opening.width} onCommit={(width) => apply((h) => updateOpening(h, id, { width }))} />
        <button onClick={() => { apply((h) => removeOpening(h, id)); back() }}>Remover</button>
      </div>
    </section>
  )
}
