---
id: TASK-002.02
titulo: "Colocar porta e janela com um toque"
spec: SPEC-002
status: concluida
dificuldade: medio
dependencias: [TASK-002.01]
prevc: [E, V]
---

# TASK-002.02 — Colocar porta e janela com um toque

## [E] Execution — O que executar

### Objetivo
Quem usa escolhe porta ou janela e toca na parede onde quer colocá-la.

### Passos
1. Criar no domínio a abertura a partir de um ponto
2. Criar o modo de colocação com cancelamento

### Arquivos Impactados (estimativa)
- `src/domain`
- `src/adapters/ui`
- `e2e`

## [V] Validation — Critérios de Aceite

- [x] Tocar em "+ Porta" ou "+ Janela" e depois a até 22 px de uma parede cria a peça centrada no ponto tocado, com encaixe de 5 cm, já selecionada (roteiro e2e com toque)
- [x] A porta nasce com 80 cm e a janela com 120 cm; num trecho menor encolhem até caber, com mínimo de 40 cm (testes)
- [x] Os botões funcionam sem escolher um cômodo antes, e um botão "Cancelar" sai da colocação sem criar nada (roteiro e2e)
- [x] Onde não cabem 40 cm, ou num toque a mais de 22 px de parede, nada é criado e o app explica o motivo por escrito (testes e roteiro e2e)
- [x] A criação pode ser desfeita com um toque (roteiro e2e)

### Relatório do QA
**2026-12-27 — PASS_WITH_WARNINGS** (QA no Sonnet). Os 5 critérios atendidos; 52 testes de unidade e 8 roteiros e2e passam.

**Warnings, corrigidos depois do QA:** abrir o Backup não cancelava a colocação; "Cancelar" não voltava ao painel do cômodo.
