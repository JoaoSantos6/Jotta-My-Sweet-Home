import { Fragment, useState } from 'react'
import type { ReactNode } from 'react'
import type { Gap } from '../../domain/gaps'
import { joins, namerOf, neighbors, piecesOf, roomName } from '../../domain/links'
import { flipHinge, flipSwing, innerRect, innerSpan, setSliding } from '../../domain/openings'
import type { Placeable } from '../../domain/openings'
import { formatMeters, houseBounds } from '../../domain/house'
import type { House, Opening, Room, Side } from '../../domain/house'
import {
  addRoom, divideRooms, emptyHouse, linkRooms, splitRoom, removeOpening, removeRoom, renameRoom, resizeRoom, resizeGaps, stretchRoom, updateOpening,
} from '../../domain/structure'
import { NumberField, TextField } from './fields'
import { DivideIcon, DoorIcon, JoinIcon, OpenIcon, SplitIcon, StretchIcon } from './icons'
import type { Resized, Selection } from './selection'

interface Shared {
  house: House
  apply(change: (house: House) => House): House
  onSelect(selection: Selection | null): void
}

const SIDES: readonly [Side, string][] = [['top', 'Cima'], ['right', 'Direita'], ['bottom', 'Baixo'], ['left', 'Esquerda']]
const sideName = (side: Side) => SIDES.find(([s]) => s === side)?.[1] ?? ''
const kindName = (opening: Opening) => (opening.sliding ? 'Porta de correr' : opening.kind === 'door' ? 'Porta' : 'Janela')
const PLACING: Record<Placeable, string> = { door: 'a porta', window: 'a janela', sliding: 'a porta de correr' }

type AskPlace = { onPlace(kind: Placeable): void }

function OpeningButtons({ onPlace, disabled }: AskPlace & { disabled?: boolean }) {
  return (
    <>
      <button disabled={disabled} onClick={() => onPlace('door')}>+ Porta</button>
      <button disabled={disabled} onClick={() => onPlace('window')}>+ Janela</button>
      <button disabled={disabled} onClick={() => onPlace('sliding')}>+ Porta de correr</button>
    </>
  )
}

/** Enquanto espera o toque na parede. */
export function PlacingPanel({ kind, error, onCancel }: { kind: Placeable; error?: string; onCancel(): void }) {
  return (
    <section aria-label="Colocar na parede">
      <div className="row">
        <div className="title"><h2>Toque na parede onde quer {PLACING[kind]}</h2></div>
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
          : 'Toque para selecionar. Depois, arraste para mover.'}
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

const phrase = ({ names: [a, b], reason }: Gap) =>
  reason === 'apart'
    ? `${a} e ${b} deixaram de se encostar.`
    : `A parede entre ${a} e ${b} voltou: ${reason === 'short' ? 'o encontro ficou menor que 40 cm' : 'os dois deixaram de se encostar'}.`

type RoomPanelProps = Shared & AskPlace & {
  room: Room
  warnings: readonly string[]
  resized: Resized | null
  onResized(resized: Resized): void
}

export function RoomPanel({ room, warnings, house, apply, onSelect, onPlace, resized, onResized }: RoomPanelProps) {
  const { id } = room
  const openings = house.openings.filter((o) => o.roomId === id)
  const inner = innerRect(room)
  const name = roomName(house, id)
  const pieces = piecesOf(house, id)
  // Num cômodo de vários pedaços, a extensão do conjunto.
  const bounds = pieces.size > 1 ? houseBounds({ ...house, rooms: house.rooms.filter((r) => pieces.has(r.id)) }) : null
  const total = bounds && innerRect(bounds)
  // Vale só para a casa que a medida produziu: desfazer ou outra mudança apaga o aviso.
  const current = resized?.house === house && resized.id === id ? resized : null
  const gaps = current ? resizeGaps(current.before, house, id) : []
  const apart = gaps.filter((gap) => gap.reason !== 'short')

  function resize(size: { width?: number; depth?: number }) {
    const after = apply((h) => resizeRoom(h, id, size))
    onResized({ before: house, house: after, id })
  }

  function stretch(piece: string, toward: string) {
    if (!current) return
    const after = apply((h) => stretchRoom(current.before, h, piece, toward))
    onResized({ ...current, house: after })
  }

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
      <LinkButtons room={room} house={house} apply={apply} />
      <div className="row hint status" role="status">
        {gaps.length > 0 ? (
          <div className="returned">
            {gaps.map(({ a, b, stretch: how }) => how && (
              <Action key={`${a}|${b}`} icon={<StretchIcon />} onClick={() => stretch(how.id, how.toward)}>
                Esticar {how.names[0]} até {how.names[1]}
              </Action>
            ))}
            {gaps.map((gap) => <span key={`${gap.a}|${gap.b}`} className="warning">{phrase(gap)}</span>)}
            {apart.length > 0 && apart.every((gap) => !gap.stretch) && (
              <span className="warning">Não há como encostar sem mexer em outro cômodo. Desfazer volta à medida anterior.</span>
            )}
          </div>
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
      </div>
      <div className="row scroll">
        <OpeningButtons onPlace={onPlace} />
        {openings.map((o) => (
          <button key={o.id} className="soft" onClick={() => onSelect({ kind: 'opening', id: o.id })}>
            {kindName(o)}, {sideName(o.side).toLowerCase()}
          </button>
        ))}
      </div>
    </section>
  )
}

/** Um botão com o desenho do resultado. Os de destaque são os que levantam ou separam paredes. */
function Action({ icon, split, onClick, children }: { icon: ReactNode; split?: boolean; onClick(): void; children: ReactNode }) {
  return (
    <button className={split ? 'action split' : 'action'} onClick={onClick}>
      {icon}
      <span>{children}</span>
    </button>
  )
}

/** Vizinhos do pedaço, um por cômodo, mesmo que ele encoste com mais de um pedaço. */
function neighborRooms(house: House, room: Room) {
  const pieces = piecesOf(house, room.id)
  const outside = neighbors(house, room).filter((other) => !pieces.has(other.id))
  return [...new Set(outside.map((other) => namerOf(house, other.id)!.id))].map((namer) => {
    const others = outside.filter((other) => namerOf(house, other.id)!.id === namer)
    return {
      namer,
      others,
      name: roomName(house, namer),
      open: others.some((other) => house.links?.some((link) => joins(link, room.id, other.id))),
    }
  })
}

function LinkButtons({ room, house, apply }: { room: Room; house: House; apply: Shared['apply'] }) {
  const { id } = room
  const composed = piecesOf(house, id).size > 1
  const around = neighborRooms(house, room)
  return (
    <div className="row scroll links" role="group" aria-label="Paredes com os vizinhos">
      {composed && (
        <Action split icon={<SplitIcon />} onClick={() => apply((h) => splitRoom(h, id))}>Separar este pedaço</Action>
      )}
      {around.filter((n) => n.open).map((n) => (
        <Action split key={n.namer} icon={<DivideIcon />} onClick={() => apply((h) => divideRooms(h, id, n.namer))}>
          Dividir de {n.name}
        </Action>
      ))}
      {around.map((n) => (
        <Fragment key={n.namer}>
          {!n.open && (
            <Action icon={<OpenIcon />} onClick={() => apply((h) => n.others.reduce((next, o) => linkRooms(next, id, o.id, 'open'), h))}>
              Abrir para {n.name}
            </Action>
          )}
          <Action icon={<JoinIcon />} onClick={() => apply((h) => linkRooms(h, id, n.others[0]!.id, 'merged'))}>
            Juntar com {n.name}
          </Action>
        </Fragment>
      ))}
      {!composed && around.length === 0 && <span className="hint">Nenhum cômodo encostado neste.</span>}
    </div>
  )
}

/** Painel da linha tracejada entre dois cômodos. */
export function LinkPanel({ first, second, house, apply, onSelect }: Shared & { first: Room; second: Room }) {
  // O primeiro do título é o mais à esquerda e, no empate, o mais acima.
  const [a, b] = [first, second].toSorted((p, q) => p.x - q.x || p.y - q.y) as [Room, Room]
  const done = () => onSelect({ kind: 'room', id: a.id })
  return (
    <section aria-label="Cômodos sem parede entre si">
      <div className="row">
        <div className="title"><h2>{roomName(house, a.id)} e {roomName(house, b.id)}: sem parede</h2></div>
        <button onClick={() => onSelect(null)}>Concluir</button>
      </div>
      <div className="row even">
        <Action split icon={<DivideIcon />} onClick={() => { apply((h) => divideRooms(h, a.id, b.id)); done() }}>Dividir</Action>
        <Action icon={<JoinIcon />} onClick={() => { apply((h) => linkRooms(h, a.id, b.id, 'merged')); done() }}>Juntar</Action>
      </div>
    </section>
  )
}

/** Cada ícone mostra como a porta fica depois do toque. */
function DoorButtons({ door, apply }: { door: Opening; apply: Shared['apply'] }) {
  const { id, side, hinge, swing } = door
  const vertical = side === 'left' || side === 'right'
  const inward = side === 'top' || side === 'left' ? 1 : -1
  const dir = swing ? (-inward as 1 | -1) : inward
  return (
    <div className="row even" role="group" aria-label="Para onde a porta abre">
      <Action icon={<DoorIcon vertical={vertical} dir={dir} hingeEnd={!hinge} />} onClick={() => apply((h) => flipHinge(h, id))}>
        Trocar dobradiça
      </Action>
      <Action icon={<DoorIcon vertical={vertical} dir={-dir as 1 | -1} hingeEnd={!!hinge} />} onClick={() => apply((h) => flipSwing(h, id))}>
        Abrir para {swing ? 'dentro' : 'fora'}
      </Action>
    </div>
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
          label={vertical ? 'De cima (cm)' : 'Da esquerda (cm)'}
          value={Math.max(0, opening.offset - lead)}
          onCommit={(distance) => apply((h) => updateOpening(h, id, { offset: distance + lead }))}
        />
        <NumberField id="largura" label="Largura (cm)" value={opening.width} onCommit={(width) => apply((h) => updateOpening(h, id, { width }))} />
        <button onClick={() => { apply((h) => removeOpening(h, id)); back() }}>Remover</button>
      </div>
      {opening.kind === 'door' && (
        <div className="row even tight" role="group" aria-label="Tipo de porta">
          {([[false, 'De abrir'], [true, 'De correr']] as const).map(([sliding, name]) => (
            <button key={name} aria-pressed={sliding === !!opening.sliding} onClick={() => apply((h) => setSliding(h, id, sliding))}>
              {name}
            </button>
          ))}
        </div>
      )}
      {opening.kind === 'door' && !opening.sliding && <DoorButtons door={opening} apply={apply} />}
    </section>
  )
}
