import { formatMeters, WALL_THICKNESS } from '../../domain/house'
import type { House, Rect } from '../../domain/house'
import { largestPiece, openSegments, piecesOf, roomName } from '../../domain/links'
import { innerRect } from '../../domain/openings'
import { computeWalls, placeOpenings, wallRect } from '../../domain/walls'
import type { PlacedOpening } from '../../domain/walls'
import { doorPath } from './door'
import { LEAF_SHARE } from '../../domain/solids'

const box = (r: Rect) => ({ x: r.x, y: r.y, width: r.width, height: r.depth })

/** Pisos dos cômodos. */
export function Floors({ house, selected, warned }: { house: House; selected?: string; warned: ReadonlyMap<string, unknown> }) {
  return house.rooms.map((room) => (
    <rect
      key={room.id}
      className={[
        'floor',
        room.id === selected && 'selected',
        piecesOf(house, room.id).size > 1 && 'piece',
        warned.has(room.id) && 'conflict',
      ].filter(Boolean).join(' ')}
      data-room={room.id}
      {...box(room)}
    />
  ))
}

/** Paredes, portas e janelas. */
export function Walls({ house, scale, selected }: { house: House; scale: number; selected?: string }) {
  return (
    <g className="walls">
      {computeWalls(house).map((wall) => (
        <rect key={`${wall.horizontal}${wall.at}/${wall.start}`} className="wall" {...box(wallRect(wall))} />
      ))}
      {openSegments(house)
        .filter(({ link }) => link.kind === 'open')
        .map(({ horizontal, at, start, end, link }) => {
          const id = `${link.a}|${link.b}`
          const touch = 44 / scale
          return (
            <g key={id} data-link={id} className={id === selected ? 'link selected' : 'link'}>
              <line
                className="open-link"
                x1={horizontal ? start : at}
                y1={horizontal ? at : start}
                x2={horizontal ? end : at}
                y2={horizontal ? at : end}
              />
              {/* A linha é fina: a área de toque tem 44 px. Portas e janelas ficam por cima. */}
              <rect
                className="hit"
                x={horizontal ? start : at - touch / 2}
                y={horizontal ? at - touch / 2 : start}
                width={horizontal ? end - start : touch}
                height={horizontal ? touch : end - start}
              />
            </g>
          )
        })}
      {placeOpenings(house).map((placed) => (
        <OpeningSymbol key={placed.opening.id} placed={placed} touch={44 / scale} selected={placed.opening.id === selected} />
      ))}
    </g>
  )
}

function OpeningSymbol({ placed, touch, selected }: { placed: PlacedOpening; touch: number; selected: boolean }) {
  const { opening, horizontal, at, start } = placed
  const w = opening.width
  const half = WALL_THICKNESS / 2
  // Desenha como se a parede fosse horizontal e, se preciso, espelha para a vertical.
  const transform = horizontal ? `translate(${start} ${at})` : `matrix(0 1 1 0 ${at} ${start})`
  const inward = opening.side === 'top' || opening.side === 'left' ? 1 : -1
  return (
    <g transform={transform} className={selected ? `${opening.kind} selected` : opening.kind} data-opening={opening.id}>
      <rect className="gap" x={0} y={-half} width={w} height={WALL_THICKNESS} />
      {opening.sliding ? (
        // Duas folhas finas, uma em cada trilho, sobrepostas no meio do vão.
        <path className="leaves" d={`M0 ${-half}h${w * LEAF_SHARE}v3h${-w * LEAF_SHARE}zM${w * (1 - LEAF_SHARE)} ${half - 3}h${w * LEAF_SHARE}v3h${-w * LEAF_SHARE}z`} />
      ) : opening.kind === 'door' ? (
        <path d={doorPath(w, opening.swing ? (-inward as 1 | -1) : inward, opening.hinge === 'end')} />
      ) : (
        <path d={`M0 ${-half}H${w}M0 0H${w}M0 ${half}H${w}`} />
      )}
      {/* Área de toque de 44 px, seja qual for o zoom. */}
      <rect className="hit" x={(w - Math.max(w, touch)) / 2} y={-touch / 2} width={Math.max(w, touch)} height={touch} />
    </g>
  )
}

/** Nome e medidas, sempre legíveis em qualquer zoom. */
export function RoomLabels({ house, scale }: { house: House; scale: number }) {
  return (
    <g className="labels">
      {house.rooms.map((room) => {
        // Reduz a letra em cômodo pequeno na tela e some quando não cabe mais.
        const px = Math.min(14, (room.width * scale) / 8, (room.depth * scale) / 3)
        if (px < 8) return null
        const size = px / scale
        const inside = innerRect(room)
        // O nome aparece uma vez, no maior pedaço; as medidas, em todos.
        const named = largestPiece(house, room.id)?.id === room.id
        const full = roomName(house, room.id)
        // Nome comprido em cômodo estreito é abreviado para não passar da borda.
        const chars = Math.max(2, Math.floor((room.width * scale * 0.9) / (px * 0.6)))
        const name = full.length > chars ? `${full.slice(0, chars - 1)}…` : full
        return (
          // A largura das letras é estimada: este recorte garante que nada passe da borda.
          <svg key={room.id} {...box(inside)} viewBox={`${inside.x} ${inside.y} ${inside.width} ${inside.depth}`}>
            <text
              x={room.x + room.width / 2}
              y={room.y + room.depth / 2}
              fontSize={size}
              strokeWidth={size / 4}
            >
              {named && <tspan className="name">{name}</tspan>}
              <tspan x={room.x + room.width / 2} dy={named ? '1.15em' : 0}>
                {formatMeters(inside.width)} × {formatMeters(inside.depth)}
              </tspan>
            </text>
          </svg>
        )
      })}
    </g>
  )
}
