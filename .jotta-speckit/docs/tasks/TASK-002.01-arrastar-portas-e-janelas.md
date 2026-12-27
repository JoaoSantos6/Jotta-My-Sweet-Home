---
id: TASK-002.01
titulo: "Arrastar portas e janelas"
spec: SPEC-002
status: concluida
dificuldade: medio
dependencias: []
prevc: [E, V]
---

# TASK-002.01 — Arrastar portas e janelas

## [E] Execution — O que executar

### Objetivo
Quem usa arrasta uma porta ou janela com o dedo e a coloca onde quiser, em qualquer parede.

### Passos
1. Calcular no domínio a parede e a posição mais próximas do dedo
2. Tratar o arraste de abertura na planta
3. Mostrar a distância ao vivo no painel

### Arquivos Impactados (estimativa)
- `src/domain`
- `src/adapters/ui`
- `e2e`

## [V] Validation — Critérios de Aceite

- [x] No modo Planta, a porta ou janela arrastada fica amarela e segue o dedo pela parede, com encaixe de 5 cm, e a distância no painel acompanha (roteiro e2e com toque)
- [x] A abertura passa para outro lado ou outro cômodo e pertence ao cômodo do lado em que o dedo está, para onde a porta abre; fora da casa, pertence ao cômodo daquela parede (testes e roteiro e2e)
- [x] Solta onde ficaria sobre outra abertura, atravessando uma parede perpendicular ou numa parede menor que ela, volta para onde estava, sem encolher (testes)
- [x] Um arraste inteiro é desfeito com um único toque em desfazer, refeito com um em refazer e mantido ao recarregar a página (teste e roteiro e2e)
- [x] Arrastar fora da área de toque de 44 px de uma abertura continua movendo o cômodo (roteiro e2e)

### Relatório do QA
**2026-12-27 — PASS_WITH_WARNINGS** (QA no Sonnet). Os 5 critérios atendidos; lint, typecheck, build, 50 testes de unidade e 7 roteiros e2e passam.

**Warnings:**
- "+ Janela" podia criar a janela atravessando uma parede: resolvido na TASK-002.02.
- Um passo do e2e 07 passava sem provar nada: corrigido.
- Os botões de lado não avisam quando não há espaço.
- Já existia: com o celular deitado a planta fica baixa demais, e em 320 px os rótulos do painel se sobrepõem.
