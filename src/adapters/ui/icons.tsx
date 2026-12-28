import type { ReactNode } from 'react'
import { doorPath } from './door'

export function UndoIcon({ flip = false }: { flip?: boolean }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3" />
    </svg>
  )
}

export function FitButton({ onClick }: { onClick(): void }) {
  return (
    <button className="fit" aria-label="Enquadrar" onClick={onClick}>
      <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
      </svg>
    </button>
  )
}

export function BackupIcon() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3v11M7 9l5 5 5-5M4 16v5h16v-5" />
    </svg>
  )
}

const Drawing = ({ children }: { children: ReactNode }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">{children}</svg>
)

/** Os desenhos mostram como a planta fica depois do toque. */
export const OpenIcon = () => (
  <Drawing>
    <path d="M3 5h18v14H3z" />
    <path d="M12 6v12" strokeDasharray="2.5 2.5" />
  </Drawing>
)
export const JoinIcon = () => (
  <Drawing>
    <path d="M3 5h18v14H3z" />
  </Drawing>
)
export const DivideIcon = () => (
  <Drawing>
    <path d="M3 5h18v14H3z" />
    <path d="M12 5v14" strokeWidth="4" />
  </Drawing>
)
export const SplitIcon = () => (
  <Drawing>
    <path d="M2 5h8v14H2zM16 5h6v14h-6zM11.5 12h3M13 10l2 2-2 2" />
  </Drawing>
)

/** A própria porta em miniatura, na orientação da parede. */
export const DoorIcon = ({ vertical, dir, hingeEnd }: { vertical: boolean; dir: 1 | -1; hingeEnd: boolean }) => (
  <svg className="icon door-icon" viewBox={vertical ? '-16 -9 32 32' : '-9 -16 32 32'} aria-hidden="true">
    <g transform={vertical ? 'matrix(0 1 1 0 0 0)' : undefined}>
      <path d="M-8 0H0M14 0H22" strokeWidth="4" />
      <path d={doorPath(14, dir, hingeEnd)} />
    </g>
  </svg>
)
export const StretchIcon = () => (
  <Drawing>
    <path d="M3 5h7v14H3zM21 5v14M10 12h9M16 9l3 3-3 3" />
  </Drawing>
)
