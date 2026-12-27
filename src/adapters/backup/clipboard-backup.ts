import type { BackupExporter } from '../../application/backup-exporter'

export class ClipboardBackup implements BackupExporter {
  readonly action = 'copy'

  async export(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      return false
    }
  }
}
