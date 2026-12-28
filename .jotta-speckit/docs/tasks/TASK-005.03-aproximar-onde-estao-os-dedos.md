---
id: TASK-005.03
titulo: "Aproximar onde estão os dedos"
spec: SPEC-005
status: concluida
dificuldade: medio
dependencias: [TASK-005.01]
prevc: [E, V]
---

# TASK-005.03 — Aproximar onde estão os dedos

## [E] Execution — O que executar

### Objetivo
A pinça chega perto do que está entre os dedos, em qualquer parte da casa.

### Passos
1. Ligar o zoom no ponto entre os dedos
2. Conferir que girar e deslocar continuam como antes

### Arquivos Impactados (estimativa)
- `src/adapters/ui/view3d/scene.ts`
- `e2e`

## [V] Validation — Critérios de Aceite

- [x] Em "Casa toda", com a Cozinha na ponta direita, duas pinças sobre um ponto do piso dela o mantêm a até 5 px do lugar na tela e reduzem a distância da câmera a menos da metade (roteiro e2e)
- [x] Depois dessas pinças, uma volta inteira em quatro giros mantém o centro do piso da Cozinha na tela em todas as posições (roteiro e2e)
- [x] Fechar os dedos afasta mantendo o ponto entre eles a até 5 px do lugar (roteiro e2e)
- [x] Com "Cozinha" escolhida, uma pinça fora do centro mantém o ponto entre os dedos a até 5 px do lugar e não muda a escolha (roteiro e2e)
- [x] A roda do mouse aproxima o ponto sob o cursor, com a mesma tolerância (roteiro e2e)
- [x] Um dedo gira sem mudar a distância; dois dedos em paralelo deslocam o desenho para o mesmo lado de antes (roteiro e2e)

### Relatório do QA
**2026-12-28, 1ª rodada — FAIL** (QA no Sonnet): os critérios passavam, mas uma pinça na base do desenho levava a câmera para baixo do piso (`zoomToCursor`, da biblioteca).

**Correção:** zoom próprio em `zoom.ts`, em volta do ponto do piso sob os dedos. Substitui a opção da biblioteca citada na SPEC; o comportamento pedido é o mesmo.

**2ª rodada — PASS_WITH_WARNINGS:** câmera sempre acima do piso ao aproximar. A pinça de touchpad, que ficou fraca, foi corrigida depois.

**Aberto (já existia antes):** arrastar várias vezes com dois dedos ainda pode levar a câmera para baixo do piso; "Casa toda" recupera.
