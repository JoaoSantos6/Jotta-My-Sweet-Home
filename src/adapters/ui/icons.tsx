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
