import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-600.css'
import type { House } from '../../domain/house'
import { Plan2D } from './Plan2D'
import './style.css'

export function App({ house }: { house: House }) {
  return (
    <div className="app">
      <header>
        <h1>Jotta my sweet home</h1>
      </header>
      <Plan2D house={house} />
    </div>
  )
}
