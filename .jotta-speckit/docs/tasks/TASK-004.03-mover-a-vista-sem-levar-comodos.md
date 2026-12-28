---
id: TASK-004.03
titulo: "Mover a vista sem levar comodos"
spec: SPEC-004
status: concluida
dificuldade: medio
dependencias: []
prevc: [E, V]
---

# TASK-004.03 — Mover a vista sem levar comodos

## [E] Execution — O que executar

### Objetivo
Quem usa passeia pela planta com um dedo sem tirar nada do lugar.

### Passos
1. Deixar arrastar só o item selecionado
2. Garantir 44 px de área de arraste no móvel, na porta e na janela selecionados
3. Mostrar o texto de ajuda e atualizar os roteiros que arrastavam sem selecionar

### Arquivos Impactados (estimativa)
- `src/adapters/ui/Plan2D.tsx`
- `src/adapters/ui/Structure2D.tsx`
- `src/adapters/ui/StructurePanel.tsx`
- `src/adapters/ui/CatalogPanel.tsx`
- `src/adapters/ui/style.css`
- `e2e`

## [V] Validation — Critérios de Aceite

- [x] Arrastar a partir de cômodo, móvel, porta, janela ou linha tracejada não selecionados move a vista, e a casa salva não muda (roteiro e2e, um caso por tipo)
- [x] Tocar num cômodo, móvel, porta ou janela e depois arrastá-lo move o item; o arraste é um passo do desfazer (roteiro e2e)
- [x] Com um item selecionado, arrastar a partir de fora dele move a vista e mantém a seleção (roteiro e2e)
- [x] Arrastar a partir do item selecionado o move mesmo com outro item por cima; um toque sem arraste no mesmo ponto seleciona o de cima (roteiro e2e)
- [x] Com o zoom afastado, um móvel selecionado menor que 44 px na tela pode ser arrastado a partir de 20 px do centro dele (roteiro e2e)
- [x] Dois dedos, colocar abertura e setas funcionam como antes (roteiros atuais); sem seleção, os dois modos mostram "Toque para selecionar. Depois, arraste para mover."; com a linha tracejada selecionada, mover a vista mantém o painel dela aberto (roteiro e2e)

### Relatório do QA
**2026-12-28 — PASS_WITH_WARNINGS** (QA no Sonnet). Os 6 critérios atendidos; roteiros alterados sem afrouxar asserções.

**Aberto:** com o cômodo selecionado, arrastar pela metade de dentro uma porta não selecionada move o cômodo (é a regra da SPEC: o arraste que começa dentro do selecionado o move).
