---
id: TASK-005.04
titulo: "Enquadrar a casa sem cortes"
spec: SPEC-005
status: concluida
dificuldade: medio
dependencias: [TASK-005.01]
prevc: [E, V]
---

# TASK-005.04 — Enquadrar a casa sem cortes

## [E] Execution — O que executar

### Objetivo
Ao abrir o 3D ou escolher "Casa toda", a casa inteira aparece.

### Passos
1. Usar o cálculo da câmera do cômodo com o retângulo da casa
2. Aplicar na abertura, em "Casa toda" e em "Enquadrar"

### Arquivos Impactados (estimativa)
- `src/adapters/ui/view3d/scene.ts`
- `e2e`

## [V] Validation — Critérios de Aceite

- [x] Na casa de exemplo, numa casa de 10,5 × 3,5 m e numa de 3,5 × 10,5 m, em 390 × 844 e 360 × 640, todo o piso e as paredes ficam na área livre do desenho ao abrir o 3D (roteiro e2e)
- [x] Nesses casos, aproximar a câmera 5% faria algum canto sair da área livre, ou seja, não sobra folga (teste de unidade do cálculo)
- [x] "Casa toda" e "Enquadrar" voltam a essa mesma vista depois de girar, pinçar e deslocar (roteiro e2e)

### Relatório do QA
**2026-12-28 — PASS_WITH_WARNINGS** (QA no Sonnet). Os 3 critérios atendidos. Depois do veredito: folga de 2% nas bordas e o roteiro passou a conferir que os gestos mudam a vista.

**Aberto:** casas maiores que cerca de 90 m abrem cortadas, pelo limite de distância do zoom.
