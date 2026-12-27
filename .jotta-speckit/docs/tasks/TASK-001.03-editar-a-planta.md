---
id: TASK-001.03
titulo: "Editar a planta"
spec: SPEC-001
status: concluida
dificuldade: medio
dependencias: [TASK-001.02]
prevc: [E, V]
---

# TASK-001.03 — Editar a planta

## [E] Execution — O que executar

### Objetivo
Quem usa desenha a própria casa, com cômodos, portas e janelas nas medidas reais.

### Passos
1. Criar operações de cômodo e de abertura no domínio
2. Criar o modo Planta na interface, separado do modo Móveis
3. Criar painel de cômodo e de abertura

### Arquivos Impactados (estimativa)
- `src/domain`
- `src/application`
- `src/adapters/ui`

## [V] Validation — Critérios de Aceite

- [x] No modo Planta dá para criar, renomear, mover com encaixe de 5 cm e remover cômodos, e digitar largura e profundidade com os limites da SPEC (testes e roteiro e2e)
- [x] Remover um cômodo remove também suas portas e janelas; os móveis continuam (teste)
- [x] Dá para adicionar porta e janela a um lado do cômodo, mudar lado, distância e largura, e remover; a abertura nunca passa do tamanho da parede, nem ao encolher o cômodo (testes)
- [x] Toda operação de cômodo e de abertura pode ser desfeita e refeita (teste)
- [x] Cômodos sobrepostos são permitidos e geram aviso (teste)
- [x] Borda compartilhada por dois cômodos gera uma única parede (teste)
- [x] Há a opção de começar uma casa vazia, com confirmação dentro da página, e ela pode ser desfeita (roteiro e2e)

### Relatório do QA — 2026-12-27
**Veredito: PASS_WITH_WARNINGS**

| Critério | Status | Evidência |
|----------|--------|-----------|
| Criar, renomear, mover, remover e medidas com limites | ✅ | `structure.test.ts`; e2e 03 |
| Remover cômodo leva aberturas; móveis ficam | ✅ | `structure.test.ts` |
| Porta e janela dentro da parede | ✅ | testes de limites e de encolher; e2e 03 |
| Desfazer e refazer | ✅ | teste cobre as 8 operações e a casa vazia |
| Sobreposição com aviso | ✅ | `structure.test.ts` |
| Parede única em borda compartilhada | ✅ | `walls.test.ts` |
| Casa vazia com confirmação e desfazer | ✅ | e2e 03 |

**Testes:** lint, typecheck, testes, build e e2e 01–03 passam.
**Gate de performance:** N-A
**Gate de segurança:** N-A
**Warnings:** 5 achados, todos corrigidos depois do relatório e antes do commit: aberturas novas empilhavam; botões cobriam uma janela em 360×640; área de toque das aberturas menor que 44 px; aviso longo mudava a altura do painel; e2e não conferia "+ Janela". As correções passam nos testes automáticos, mas não tiveram nova rodada do QA.
