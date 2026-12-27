---
id: TASK-001.05
titulo: "Backup e publicacao"
spec: SPEC-001
status: pendente
dificuldade: medio
dependencias: [TASK-001.06]
prevc: [E, V]
---

# TASK-001.05 — Backup e publicacao

## [E] Execution — O que executar

### Objetivo
Quem usa guarda uma cópia da casa e abre o app por um link, como artifact ou como site.

### Passos
1. Criar o port `BackupExporter` e os adapters de download e área de transferência
2. Validar o backup importado, vindo de um arquivo ou de texto colado
3. Gerar a versão de arquivo único para o artifact
4. Configurar o GitHub Actions para testar e publicar no GitHub Pages

### Arquivos Impactados (estimativa)
- `src/application`
- `src/adapters/backup`
- `src/adapters/ui`
- `.github/workflows`

## [V] Validation — Critérios de Aceite

- [x] Exportar e importar devolve uma casa igual à original (teste)
- [x] Importar conteúdo inválido mostra uma mensagem e mantém a casa atual; importar um válido pode ser desfeito (testes)
- [x] No site o backup é baixado como arquivo; no artifact ele é copiado como texto. A escolha do adapter de exportação fica em `src/main.tsx`; fora isso, só o build muda (inspeção e roteiro e2e)
- [x] O backup pode ser importado escolhendo um arquivo ou colando o texto, no site e no artifact (roteiro e2e)
- [x] `npm run build:artifact` gera um HTML único que abre sem carregar nenhum outro arquivo (roteiro e2e)
- [x] Um envio à `main` roda lint, typecheck, testes e build antes de publicar no GitHub Pages (inspeção do workflow)
- [ ] No artifact publicado, recarregar mantém a casa ou mostra o aviso de que não está salvando (conferência manual)
- [ ] O link do artifact e a URL do GitHub Pages abrem o app (o Pages depende de o dono do repositório ligá-lo uma vez)

### Relatório do QA
**2026-12-27 — PASS_WITH_WARNINGS**, com a publicação pendente

Atendidos: exportar e importar, entrada inválida, adapters, arquivo e texto, HTML único e workflow (por inspeção).

**Artifact:** criado, visível só para o dono: https://claude.ai/artifact/V7ufyiefucLMnv8VNyonEV
**Em aberto:** conferência manual de recarregar o artifact; URL do GitHub Pages (o repositório é privado, e o plano gratuito só publica repositório público).
**Testes:** lint, typecheck, 46 de unidade, build e e2e 01–06 passam.
**Warnings:** se o repositório virar público, documentos do kit e links de sessão nos commits também ficam visíveis; o CI não roda os e2e.
