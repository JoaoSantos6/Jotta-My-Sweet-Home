import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base relativa: o mesmo build abre em qualquer pasta (GitHub Pages, app empacotado).
export default defineConfig({ base: './', plugins: [react()] })
