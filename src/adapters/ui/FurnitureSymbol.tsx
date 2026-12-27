import type { Furniture } from '../../domain/house'

type Size = Pick<Furniture, 'type' | 'width' | 'depth'>

/** Detalhes de cada móvel visto de cima, com o centro em (0, 0) e as costas para cima. */
function details({ type, width: w, depth: d }: Size) {
  const l = -w / 2
  const t = -d / 2
  const r = Math.min(w, d)
  const inner = (x: number, y: number, width: number, height: number, rx = 3) => (
    <rect key={`${x},${y}`} x={x} y={y} width={Math.max(0, width)} height={Math.max(0, height)} rx={rx} />
  )
  switch (type) {
    case 'sofa':
    case 'armchair': {
      const arm = Math.min(18, w * 0.15)
      const seats = Math.max(1, Math.round((w - arm * 2) / 75))
      const seat = (w - arm * 2) / seats
      return Array.from({ length: seats }, (_, i) => inner(l + arm + i * seat, t + d * 0.25, seat, d * 0.7, 6))
    }
    case 'double-bed':
    case 'single-bed': {
      const pillows = type === 'double-bed' ? 2 : 1
      const slot = w / pillows
      return [
        ...Array.from({ length: pillows }, (_, i) => inner(l + i * slot + slot * 0.12, t + d * 0.04, slot * 0.76, d * 0.17, 8)),
        <path key="sheet" d={`M${l} ${t + d * 0.32}H${-l}`} />,
      ]
    }
    case 'chair':
    case 'office-chair':
      return <path d={`M${l + w * 0.12} ${t + d * 0.2}H${-l - w * 0.12}`} />
    case 'wardrobe':
    case 'dresser':
    case 'bookcase':
      return <path d={`M0 ${t}V${-t}M${l} ${-t - d * 0.12}H${-l}`} />
    case 'tv-rack':
      return inner(l + w * 0.12, t + d * 0.35, w * 0.76, d * 0.15, 1)
    case 'desk':
      return inner(-w * 0.18, t + d * 0.15, w * 0.36, d * 0.12, 1)
    case 'rug':
      return inner(l + 8, t + 8, w - 16, d - 16, 0)
    case 'stove':
      return [-1, 1].flatMap((sx) =>
        [-1, 1].map((sy) => <circle key={`${sx}${sy}`} cx={(sx * w) / 4} cy={(sy * d) / 4} r={r * 0.14} />),
      )
    case 'fridge':
      return <path d={`M${l} ${-t - d * 0.12}H${-l}M${l + w * 0.12} ${-t - d * 0.12}V${-t}`} />
    case 'washer':
      return <circle r={r * 0.32} />
    case 'sink-counter':
    case 'washbasin':
      return [inner(-Math.min(w * 0.3, 28), t + d * 0.25, Math.min(w * 0.6, 56), d * 0.55, 8), <circle key="tap" cy={t + d * 0.13} r={2.5} />]
    case 'toilet':
      return [<path key="tank" d={`M${l} ${t + d * 0.28}H${-l}`} />, <ellipse key="bowl" cy={d * 0.15} rx={w * 0.38} ry={d * 0.3} />]
    case 'shower':
      return [<path key="x" d={`M${l} ${t}L${-l} ${-t}M${-l} ${t}L${l} ${-t}`} />, <circle key="drain" r={5} />]
    default:
      return null
  }
}

export function FurnitureSymbol(size: Size) {
  const { type, width, depth } = size
  const radius = type === 'office-chair' ? Math.min(width, depth) / 2.2 : type === 'rug' ? 0 : 4
  return (
    <>
      <rect className="body" x={-width / 2} y={-depth / 2} width={width} height={depth} rx={radius} />
      <g className="details">{details(size)}</g>
    </>
  )
}
