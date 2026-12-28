---
id: TASK-003.04
titulo: "Botoes direcionais na planta"
spec: SPEC-003
status: concluida
dificuldade: medio
dependencias: []
prevc: [E, V]
---

# TASK-003.04 — Botoes direcionais na planta

## [E] Execution — O que executar

### Objetivo
Quem usa ajusta um móvel ou cômodo pequeno de centímetro em centímetro, sem cobri-lo com o dedo.

### Passos
1. Criar no domínio o passo exato, sem encaixe
2. Criar os direcionais com passo, repetição e prévia
3. Deslocar a vista quando o item ficar sob eles

### Arquivos Impactados (estimativa)
- `src/domain/furniture.ts`
- `src/domain/structure.ts`
- `src/adapters/ui/Plan2D.tsx`
- `src/adapters/ui/App.tsx`
- `src/adapters/ui/style.css`
- `e2e`

## [V] Validation — Critérios de Aceite

- [x] Com um móvel ou cômodo selecionado no 2D, cada toque numa seta o move exatamente 1, 5 ou 10 cm, conforme o botão central, na direção da tela, mesmo com o móvel girado (testes e roteiro e2e com toque)
- [x] Mover um cômodo pelas setas leva o grupo ligado e não usa encaixe nem ímã (teste)
- [x] Segurar uma seta por 1 s move mais de um passo, para ao soltar e é desfeito com um único toque em desfazer (roteiro e2e)
- [x] Os direcionais não aparecem sem seleção, no 3D, com o Backup aberto, com porta ou janela selecionada nem ao colocar uma abertura (roteiro e2e)
- [x] Em 390 × 844 e 360 × 640, cada botão tem 44 px ou mais, não cobre os botões do alto da planta, e a vista se desloca, sem mudar o zoom, até o centro de um item selecionado sob eles ficar visível fora deles (roteiro e2e)
- [x] O arraste com o dedo continua funcionando com os direcionais na tela (roteiro e2e)

### Relatório do QA
**2026-12-28 — PASS_WITH_WARNINGS** (QA no Sonnet). Os 6 critérios atendidos.

**Corrigido depois do QA:** segurar duas setas ao mesmo tempo desenhava posições erradas; agora vale uma por vez.
**Aberto:** um item já selecionado e arrastado para baixo das setas fica coberto até ser selecionado de novo (a SPEC só pede o ajuste ao selecionar).
