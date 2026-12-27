import { useRef, useState } from 'react'
import type { BackupExporter } from '../../application/backup-exporter'
import type { HouseEditor } from '../../application/house-editor'

interface Props {
  editor: HouseEditor
  backup: BackupExporter
  onClose(): void
}

const INVALID = 'Isso não é um backup deste app. A casa atual foi mantida.'
const RESTORED = 'Casa restaurada. Dá para voltar com o desfazer.'

export function BackupPanel({ editor, backup, onClose }: Props) {
  const [text, setText] = useState('')
  const [message, setMessage] = useState('Guarde uma cópia da casa ou traga uma de volta.')
  const file = useRef<HTMLInputElement>(null)
  const area = useRef<HTMLTextAreaElement>(null)

  async function save() {
    const content = editor.exportText()
    if (await backup.export(content)) {
      setMessage(backup.action === 'copy' ? 'Cópia feita. Cole num bloco de notas e guarde.' : 'Arquivo baixado.')
    } else {
      setText(content)
      // Já deixa o texto selecionado, para copiar com um toque.
      requestAnimationFrame(() => area.current?.select())
      setMessage('Não deu para copiar sozinho: selecione o texto abaixo e copie.')
    }
  }

  function restore(content: string) {
    const ok = editor.importText(content)
    if (ok) setText('')
    setMessage(ok ? RESTORED : INVALID)
  }

  return (
    <section aria-label="Backup">
      <div className="row">
        <div className="title"><h2>Backup</h2></div>
        <button onClick={onClose}>Concluir</button>
      </div>
      <p className="row hint" role="status">{message}</p>
      <div className="row even">
        <button className="primary" onClick={save}>{backup.action === 'copy' ? 'Copiar backup' : 'Baixar backup'}</button>
        <button onClick={() => file.current!.click()}>Abrir arquivo</button>
        <input
          ref={file}
          type="file"
          accept=".json,application/json,text/plain"
          aria-label="Arquivo de backup"
          hidden
          onChange={async (e) => {
            const input = e.currentTarget
            const chosen = input.files?.[0]
            if (!chosen) return
            restore(await chosen.text())
            input.value = '' // permite escolher o mesmo arquivo de novo
          }}
        />
      </div>
      <div className="row">
        <textarea
          ref={area}
          className="backup-text"
          aria-label="Texto do backup"
          placeholder="Ou cole o texto do backup aqui"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button disabled={text.trim() === ''} onClick={() => restore(text)}>Restaurar</button>
      </div>
    </section>
  )
}
