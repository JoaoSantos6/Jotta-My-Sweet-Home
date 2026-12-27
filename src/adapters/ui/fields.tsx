import { useState } from 'react'

interface FieldProps<T> {
  id: string
  label: string
  value: T
  onCommit(value: T): void
}

/** Só confirma ao sair do campo ou apertar Enter. */
export function TextField({ id, label, value, onCommit, numeric = false }: FieldProps<string> & { numeric?: boolean }) {
  const [draft, setDraft] = useState<string | null>(null)

  function commit() {
    if (draft !== null) onCommit(draft)
    setDraft(null)
  }

  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <input
        id={id}
        inputMode={numeric ? 'numeric' : 'text'}
        enterKeyHint="done"
        autoComplete="off"
        value={draft ?? value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </label>
  )
}

/** Campo em cm. Vazio ou texto sem número volta ao valor anterior. */
export function NumberField({ id, label, value, onCommit }: FieldProps<number>) {
  function commit(text: string) {
    const typed = Number(text.trim().replace(',', '.'))
    if (text.trim() !== '' && Number.isFinite(typed)) onCommit(Math.round(typed))
  }
  return <TextField numeric id={id} label={label} value={String(Math.round(value))} onCommit={commit} />
}
