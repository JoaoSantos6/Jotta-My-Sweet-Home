---
id: TASK-001.04
titulo: "Ver a casa em 3D"
spec: SPEC-001
status: concluida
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

- [x] Um único toque alterna entre 2D e 3D, e a casa mostrada é a mesma, incluindo mudanças recém-feitas (roteiro e2e)
- [x] As paredes têm vão nas portas e nas janelas, com parede acima delas e abaixo das janelas (teste dos blocos)
- [x] Os móveis aparecem com a posição, a orientação e as medidas do 2D (teste da conversão)
- [x] Arrastar com um dedo gira a câmera e a pinça aproxima; no 3D não há edição (roteiro e2e com toque simulado)
- [x] Sair do 3D libera a cena, e alternar 10 vezes não gera erro no console (roteiro e2e)
- [x] No site, o Three.js só é baixado ao abrir o 3D pela primeira vez (roteiro e2e)

### Relatório do QA
**2026-12-27 — PASS_WITH_WARNINGS** (2ª rodada)

A 1ª rodada deu FAIL: em modo de desenvolvimento o 3D não abria (o `StrictMode` monta a tela duas vezes e o canvas era reaproveitado), e o carregamento sob demanda não tinha teste. Os dois foram corrigidos; com o erro reintroduzido, o roteiro novo falha.

| Critério | Status | Evidência |
|----------|--------|-----------|
| Um toque alterna; mesma casa | ✅ | e2e 04, no build e no modo de desenvolvimento |
| Vãos em portas e janelas | ✅ | `solids.test.ts` |
| Móveis iguais ao 2D | ✅ | `scene.test.ts` |
| Gira e pinça; sem edição | ✅ | e2e 04 |
| Libera a cena; 10 vezes sem erro | ✅ | e2e 04 |
| Three.js só ao abrir o 3D | ✅ | e2e 04 |

**Testes:** lint, typecheck, 42 de unidade, build e e2e 01–04 passam.
**Gate de performance:** N-A
**Gate de segurança:** N-A
**Warnings:** desfazer e refazer continuam ativos no 3D; o arquivo do 3D tem 573 kB (só é baixado ao abrir o 3D).
