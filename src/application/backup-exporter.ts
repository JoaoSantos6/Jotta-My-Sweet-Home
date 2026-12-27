/** Port de saída: como uma cópia da casa sai do app (arquivo, área de transferência…). */
export interface BackupExporter {
  /** O que o adapter faz, para a tela nomear o botão. */
  readonly action: 'download' | 'copy'
  /** false quando não deu: a tela mostra o texto para copiar à mão. */
  export(text: string): Promise<boolean>
}
