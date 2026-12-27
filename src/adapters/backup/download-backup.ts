import type { BackupExporter } from '../../application/backup-exporter'

export class DownloadBackup implements BackupExporter {
  readonly action = 'download'

  async export(text: string): Promise<boolean> {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'minha-casa.json'
    link.click()
    // Revogar na hora cancela o download em alguns navegadores.
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return true
  }
}
