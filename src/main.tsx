import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ClipboardBackup } from './adapters/backup/clipboard-backup'
import { DownloadBackup } from './adapters/backup/download-backup'
import { LocalStorageRepository } from './adapters/storage/local-storage-repository'
import { App } from './adapters/ui/App'
import { HouseEditor } from './application/house-editor'
import { sampleHouse } from './domain/sample-house'

// Composição: aqui se escolhe qual adapter atende cada port.
const editor = await HouseEditor.open(new LocalStorageRepository(), sampleHouse)

// O artifact não deixa a página baixar arquivos: lá o backup é copiado.
const backup = import.meta.env.MODE === 'artifact' ? new ClipboardBackup() : new DownloadBackup()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App editor={editor} backup={backup} />
  </StrictMode>,
)
