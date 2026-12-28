---
id: TASK-005.02
titulo: "Ver dentro do cômodo escolhido"
spec: SPEC-005
status: concluida
dificuldade: medio
dependencias: [TASK-005.01]
prevc: [E, V]
---

# TASK-005.02 — Ver dentro do cômodo escolhido

## [E] Execution — O que executar

### Objetivo
Com um cômodo escolhido, nenhuma parede fica na frente do piso dele, de qualquer ângulo.

### Passos
1. Criar no domínio a regra de quais paredes tampam um cômodo, a partir da posição da câmera na planta
2. Usar a regra na cena quando houver um cômodo escolhido

### Arquivos Impactados (estimativa)
- `src/domain/solids.ts`
- `src/adapters/ui/view3d/scene.ts`
- `src/domain`
- `e2e`

## [V] Validation — Critérios de Aceite

- [x] Com a câmera em 16 direções ao redor de cada cômodo da casa de exemplo, nenhuma parede inteira cruza as retas da câmera até uma grade de pontos do piso, de 5 em 5 cm, a mais de 8 cm das bordas (teste de unidade)
- [x] Nessas mesmas posições, toda parede escondida cruza ao menos uma reta de uma grade de 1 em 1 cm; só se aceita a que tampe uma faixa de menos de 1 cm (teste de unidade)
- [x] Com a câmera dentro de um cômodo de um pedaço só, nenhuma parede dele some; num cômodo de dois pedaços em L, com a câmera dentro de um, some a parede que tampa o piso do outro (teste de unidade)
- [x] Com "Cozinha" escolhida, girar até o lado da parede entre Sala e Cozinha a deixa só em contorno, e continuar girando a traz de volta (roteiro e2e)
- [x] As folhas de porta de correr somem e voltam com a parede; em "Casa toda", a regra atual não muda (testes de unidade)

### Relatório do QA
**2026-12-28 — PASS_WITH_WARNINGS** (QA no Sonnet). Os 5 critérios atendidos; 80.280 casos aleatórios sem divergência. A ressalva (o teste estimava a distância da câmera) foi corrigida: agora usa o cálculo do enquadramento.
