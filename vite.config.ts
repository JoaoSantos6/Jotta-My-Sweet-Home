import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

const ABOUT =
  '<meta name="claude:search" content="Planejador de casa para celular: desenhe os cômodos, arrume os móveis numa planta 2D e veja tudo em 3D. Planta baixa, decoração, layout de móveis." />'

/** Junta script e estilos dentro do HTML, para o artifact ser um arquivo só. */
function singleFile(): Plugin {
  return {
    name: 'single-file',
    enforce: 'post',
    // 'post': só depois de o Vite completar o código (senão o import() do 3D fica pela metade).
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const page = bundle['index.html']
        if (page?.type !== 'asset') return
        let html = String(page.source)
        for (const [name, file] of Object.entries(bundle)) {
          const tag = new RegExp(`<(script|link)[^>]*(src|href)="./${name}"[^>]*>(</script>)?`)
          if (file.type === 'chunk') {
            const code = file.code.replaceAll('</script', '<\\/script')
            html = html.replace(tag, () => `<script type="module">${code}</script>`)
          } else if (name.endsWith('.css')) {
            html = html.replace(tag, () => `<style>${file.source}</style>`)
          } else continue
          delete bundle[name]
        }
        page.source = html.replace('</title>', () => `</title>\n    ${ABOUT}`)
      },
    },
  }
}

// base relativa: o mesmo build abre em qualquer pasta (GitHub Pages, app empacotado).
export default defineConfig(({ mode }) => {
  if (mode !== 'artifact') return { base: './', plugins: [react()] }
  return {
    base: './',
    plugins: [react(), singleFile()],
    build: {
      outDir: 'dist-artifact',
      // Fontes e o 3D vão para dentro do mesmo arquivo.
      assetsInlineLimit: 10_000_000,
      cssCodeSplit: false,
      modulePreload: false,
      rolldownOptions: { output: { codeSplitting: false } },
    },
  }
})
