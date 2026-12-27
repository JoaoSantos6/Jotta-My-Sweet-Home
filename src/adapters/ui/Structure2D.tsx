import { formatMeters, WALL_THICKNESS } from '../../domain/house'
import type { House, Rect } from '../../domain/house'
import { computeWalls, placeOpenings, wallRect } from '../../domain/walls'
import type { PlacedOpening } from '../../domain/walls'

const box = (r: Rect) => ({ x: r.x, y: r.y, width: r.width, height: r.depth })

/** Pisos dos cômodos. */
export function Floors({ house }: { house: House }) {
  return house.rooms.map((room) => <rect key={room.id} className="floor" data-room={room.id} {...box(room)} />)
}

/** Paredes, portas e janelas. */
export function Walls({ house }: { house: House }) {
  return (
    <g className="walls">
      {computeWalls(house).map((wall) => (
        <rect key={`${wall.horizontal}${wall.at}/${wall.start}`} className="wall" {...box(wallRect(wall))} />
      ))}
      {placeOpenings(house).map((placed) => (
        <OpeningSymbol key={placed.opening.id} placed={placed} />
      ))}
    </g>
  )
}

function OpeningSymbol({ placed }: { placed: PlacedOpening }) {
  const { opening, horizontal, at, start } = placed
  const w = opening.width
  const half = WALL_THICKNESS / 2
  // Desenha como se a parede fosse horizontal e, se preciso, espelha para a vertical.
  const transform = horizontal ? `translate(${start} ${at})` : `matrix(0 1 1 0 ${at} ${start})`
  // A porta abre para dentro do cômodo a que pertence.
  const inward = opening.side === 'top' || opening.side === 'left' ? 1 : -1
  return (
    <g transform={transform} className={opening.kind} data-opening={opening.id}>
      <rect className="gap" x={0} y={-half} width={w} height={WALL_THICKNESS} />
      {opening.kind === 'door' ? (
        <path d={`M0 0V${w * inward}A${w} ${w} 0 0 ${inward > 0 ? 0 : 1} ${w} 0`} />
      ) : (
        <path d={`M0 ${-half}H${w}M0 0H${w}M0 ${half}H${w}`} />
      )}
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
        return (
          <text
            key={room.id}
            x={room.x + room.width / 2}
            y={room.y + room.depth / 2}
            fontSize={size}
            strokeWidth={size / 4}
          >
            <tspan className="name">{room.name}</tspan>
            <tspan x={room.x + room.width / 2} dy="1.15em">
              {formatMeters(room.width)} × {formatMeters(room.depth)}
            </tspan>
          </text>
        )
      })}
    </g>
  )
}
