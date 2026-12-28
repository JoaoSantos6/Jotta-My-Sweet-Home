---
id: TASK-005.03
titulo: "Aproximar onde estão os dedos"
spec: SPEC-005
status: pendente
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

- [ ] Em "Casa toda", com a Cozinha na ponta direita, duas pinças sobre um ponto do piso dela o mantêm a até 5 px do lugar na tela e reduzem a distância da câmera a menos da metade (roteiro e2e)
- [ ] Depois dessas pinças, uma volta inteira em quatro giros mantém o centro do piso da Cozinha na tela em todas as posições (roteiro e2e)
- [ ] Fechar os dedos afasta mantendo o ponto entre eles a até 5 px do lugar (roteiro e2e)
- [ ] Com "Cozinha" escolhida, uma pinça fora do centro mantém o ponto entre os dedos a até 5 px do lugar e não muda a escolha (roteiro e2e)
- [ ] A roda do mouse aproxima o ponto sob o cursor, com a mesma tolerância (roteiro e2e)
- [ ] Um dedo gira sem mudar a distância; dois dedos em paralelo deslocam o desenho para o mesmo lado de antes (roteiro e2e)

### Relatório do QA
_(pendente)_
