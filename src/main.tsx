import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './adapters/ui/App'
import { sampleHouse } from './domain/sample-house'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App house={sampleHouse} />
  </StrictMode>,
)
