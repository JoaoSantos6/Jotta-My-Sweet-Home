---
id: TASK-003.03
titulo: "Dividir e juntar com botoes claros"
spec: SPEC-003
status: concluida
dificuldade: medio
dependencias: []
prevc: [E, V]
---

# TASK-003.03 — Dividir e juntar com botoes claros

## [E] Execution — O que executar

### Objetivo
Quem usa entende, antes de tocar, o que acontece com a parede entre dois cômodos.

### Passos
1. Criar os quatro ícones
2. Pôr os botões de ligação numa linha própria, com destaque para dividir e separar
3. Tornar a linha tracejada tocável, com painel próprio

### Arquivos Impactados (estimativa)
- `src/adapters/ui/StructurePanel.tsx`
- `src/adapters/ui/Structure2D.tsx`
- `src/adapters/ui/Plan2D.tsx`
- `src/adapters/ui/icons.tsx`
- `src/adapters/ui/selection.ts`
- `src/adapters/ui/style.css`
- `e2e`

## [V] Validation — Critérios de Aceite

- [x] Cada situação da tabela "Botões de ligação" da SPEC mostra exatamente os botões, textos e ícones previstos, numa linha própria (roteiro e2e)
- [x] "Dividir de" e "Separar este pedaço" vêm primeiro na linha, com cor de fundo diferente das dos outros botões e contraste de texto de 4,5:1 ou mais, nos temas claro e escuro (roteiro e2e)
- [x] Tocar a até 22 px da linha tracejada abre o painel com o nome dos dois cômodos; "Dividir" devolve a parede e "Juntar" faz um cômodo só, com o nome do primeiro do título, que fica selecionado (roteiro e2e com toque)
- [x] Porta ou janela sob o dedo é selecionada no lugar da linha, e arrastar a partir da linha continua movendo o cômodo (roteiro e2e)
- [x] Em 360 × 640, o painel não rola a página para os lados e todo botão de ligação tem 44 px ou mais de altura (roteiro e2e)
- [x] Dividir, abrir, juntar e separar pelos novos botões podem ser desfeitos com um toque cada (roteiro e2e)

### Relatório do QA
**2026-12-27 — PASS_WITH_WARNINGS** (QA no Sonnet). Os 6 critérios atendidos, nos temas claro e escuro.

**Corrigido depois do QA:** em cômodo composto, "Dividir" pelo painel da linha deixava uma das paredes aberta.
**Aberto:** em 360 × 640, com o painel do cômodo aberto, o topo da casa pode ficar sob os botões da planta até tocar em Enquadrar.
