---
id: TASK-001.01
titulo: "Ver a casa em 2D"
spec: SPEC-001
status: pendente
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

- [ ] O app abre com todos os cômodos do exemplo desenhados em escala, cada um com nome e medidas em metros (visível no navegador a 390 px)
- [ ] Pinça ou roda do mouse dá zoom, arrastar o fundo desloca e um botão enquadra a casa toda (roteiro e2e)
- [ ] Nenhum arquivo de `domain` ou `application` importa React, Three.js ou `adapters`, `domain` não importa `application`, e nenhum dos dois usa `window`, `document` ou `localStorage` (teste de arquitetura)
- [ ] A página não rola para os lados em 360 px (roteiro e2e)
- [ ] `npm run lint`, `npm run typecheck`, `npm test` e `npm run build` passam

### Relatório do QA
_(pendente)_
