---
id: TASK-001.01
titulo: "Ver a casa em 2D"
spec: SPEC-001
status: concluida
dificuldade: medio
dependencias: []
prevc: [E, V]
---

# TASK-001.01 — Ver a casa em 2D

## [E] Execution — O que executar

### Objetivo
Quem abre o app no celular vê o apartamento de exemplo em escala, e pode aproximar e deslocar a planta.

### Passos
1. Criar o projeto Vite + React + TypeScript com lint, typecheck e testes
2. Modelar casa, cômodos, aberturas e o cálculo das paredes no domínio
3. Criar a casa de exemplo
4. Desenhar a planta em SVG com zoom e deslocamento

### Arquivos Impactados (estimativa)
- `src/domain`
- `src/application`
- `src/adapters/ui`
- `src/main.tsx`

## [V] Validation — Critérios de Aceite

- [x] O app abre com todos os cômodos do exemplo desenhados em escala, cada um com nome e medidas em metros (visível no navegador a 390 px)
- [x] Pinça ou roda do mouse dá zoom, arrastar o fundo desloca e um botão enquadra a casa toda (roteiro e2e)
- [x] Nenhum arquivo de `domain` ou `application` importa React, Three.js ou `adapters`, `domain` não importa `application`, e nenhum dos dois usa `window`, `document` ou `localStorage` (teste de arquitetura)
- [x] A página não rola para os lados em 360 px (roteiro e2e)
- [x] `npm run lint`, `npm run typecheck`, `npm test` e `npm run build` passam

### Relatório do QA — 2026-12-27
**Veredito: PASS_WITH_WARNINGS**

| Critério | Status | Evidência |
|----------|--------|-----------|
| Cômodos em escala, com nome e medidas a 390 px | ✅ | e2e e captura de tela |
| Zoom, arraste e enquadrar | ✅ | e2e: pinça, arraste, roda e botão |
| Arquitetura | ✅ | o teste falha ao injetar um import de React em `application` |
| Sem rolagem lateral em 360 px | ✅ | e2e |
| lint, typecheck, test, build | ✅ | 8/8 testes |

**Testes:** `on-pre-validate` com tudo `pass`; e2e 13/13.
**Gate de performance:** N-A
**Gate de segurança:** N-A
**Warnings:** e2e de enquadrar compara só a escala; `src/application` ainda vazio; rótulo pode transbordar em cômodo pequeno (tratado na TASK-001.02).

**Nota da revisão (2026-12-27):** o rótulo que transborda não entrou na TASK-001.02; está nos critérios da TASK-001.06.
