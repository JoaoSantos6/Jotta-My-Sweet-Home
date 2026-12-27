---
id: TASK-001.04
titulo: "Ver a casa em 3D"
spec: SPEC-001
status: pendente
dificuldade: medio
dependencias: [TASK-001.03]
prevc: [E, V]
---

# TASK-001.04 — Ver a casa em 3D

## [E] Execution — O que executar

### Objetivo
Quem usa alterna com um toque para uma visão 3D da mesma casa e gira a câmera em volta.

### Passos
1. Transformar paredes e aberturas em blocos sólidos no domínio
2. Montar a cena em Three.js a partir da casa
3. Criar o alternador 2D/3D

### Arquivos Impactados (estimativa)
- `src/domain`
- `src/adapters/ui/view3d`

## [V] Validation — Critérios de Aceite

- [ ] Um único toque alterna entre 2D e 3D, e a casa mostrada é a mesma, incluindo mudanças recém-feitas (roteiro e2e)
- [ ] As paredes têm vão nas portas e nas janelas, com parede acima delas e abaixo das janelas (teste dos blocos)
- [ ] Os móveis aparecem com a posição, a orientação e as medidas do 2D (teste da conversão)
- [ ] Arrastar com um dedo gira a câmera e a pinça aproxima; no 3D não há edição (roteiro e2e com toque simulado)
- [ ] Sair do 3D libera a cena, e alternar 10 vezes não gera erro no console (roteiro e2e)
- [ ] No site, o Three.js só é baixado ao abrir o 3D pela primeira vez (roteiro e2e)

### Relatório do QA
_(pendente)_
