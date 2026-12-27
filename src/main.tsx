import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LocalStorageRepository } from './adapters/storage/local-storage-repository'
import { App } from './adapters/ui/App'
import { HouseEditor } from './application/house-editor'
import { sampleHouse } from './domain/sample-house'

// Composição: aqui se escolhe qual adapter atende cada port.
const editor = await HouseEditor.open(new LocalStorageRepository(), sampleHouse)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App editor={editor} />
  </StrictMode>,
)
