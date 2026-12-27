---
id: TASK-001.02
titulo: "Posicionar moveis"
spec: SPEC-001
status: concluida
dificuldade: medio
dependencias: [TASK-001.01]
prevc: [E, V]
---

# TASK-001.02 — Posicionar moveis

## [E] Execution — O que executar

### Objetivo
Quem usa escolhe móveis num catálogo e os arruma na planta, sem medo de errar e sem perder o que fez.

### Passos
1. Criar catálogo e operações de móvel no domínio
2. Calcular conflitos considerando a rotação
3. Criar o `HouseEditor` com desfazer e refazer
4. Criar o port `HouseRepository` e os adapters localStorage e memória
5. Criar catálogo, arraste e painel do móvel na interface

### Arquivos Impactados (estimativa)
- `src/domain`
- `src/application`
- `src/adapters/storage`
- `src/adapters/ui`

## [V] Validation — Critérios de Aceite

- [x] O catálogo oferece ao menos 15 móveis, com sala, quarto, cozinha, banheiro e escritório; tocar em um adiciona o móvel ao centro da área visível, já selecionado (roteiro e2e)
- [x] Arrastar move o móvel com encaixe de 5 cm, e um arraste inteiro é desfeito com um único toque em desfazer; refazer o devolve (testes e roteiro e2e)
- [x] No painel do móvel dá para girar em passos de 90° e de 15°, digitar largura, profundidade e altura (com os limites da SPEC), duplicar e remover (roteiro e2e)
- [x] Móvel que bate em outro, atravessa parede ou sai da casa aparece destacado com o motivo por escrito, e a ação não é impedida; móveis só encostados não geram aviso, e tapete só é isento de conflito com outros móveis (testes)
- [x] Ao recarregar a página, a casa aparece como foi deixada; com o armazenamento indisponível o app abre mesmo assim e avisa que não está salvando (testes e roteiro e2e)

### Relatório do QA — 2026-12-27
**Veredito: PASS** (2ª rodada)

A 1ª rodada deu FAIL: o móvel saltava cerca de 60 cm no primeiro arraste, porque o painel mudava de tamanho no meio do gesto, e a medida digitada se perdia ao tocar na planta. Os dois foram corrigidos e ganharam teste.

| Critério | Status | Evidência |
|----------|--------|-----------|
| Catálogo, centro, seleção | ✅ | e2e 02: 23 móveis nas 5 categorias |
| Arraste, desfazer e refazer | ✅ | e2e 02; conferido também em 360×640 |
| Painel do móvel | ✅ | e2e 02 |
| Avisos de conflito | ✅ | `furniture.test.ts` e e2e 02 |
| Persistência | ✅ | `house-editor.test.ts` e e2e 02 |

**Testes:** lint, typecheck, 26 de unidade, build e e2e 01/02 passam.
**Gate de performance:** N-A
**Gate de segurança:** N-A
**Warnings:** o e2e não cobre toque trêmulo nem arraste em 360×640 (conferidos por script à parte).
