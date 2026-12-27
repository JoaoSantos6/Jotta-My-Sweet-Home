import { useState } from 'react'

interface Props {
  id: string
  label: string
  value: number
  onCommit(value: number): void
}

/** Campo em cm: só confirma ao sair ou apertar Enter; texto inválido volta ao valor anterior. */
export function NumberField({ id, label, value, onCommit }: Props) {
  const [draft, setDraft] = useState<string | null>(null)

  function commit() {
    if (draft === null) return
    const typed = Number(draft.trim().replace(',', '.'))
    if (draft.trim() !== '' && Number.isFinite(typed)) onCommit(Math.round(typed))
    setDraft(null)
  }

  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <input
        id={id}
        inputMode="numeric"
        enterKeyHint="done"
        autoComplete="off"
        value={draft ?? String(Math.round(value))}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </label>
  )
}
