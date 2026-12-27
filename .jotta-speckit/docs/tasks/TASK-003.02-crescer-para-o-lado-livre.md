---
id: TASK-003.02
titulo: "Crescer para o lado livre"
spec: SPEC-003
status: pendente
dificuldade: medio
dependencias: [TASK-003.01]
prevc: [E, V]
---

# TASK-003.02 — Crescer para o lado livre

## [E] Execution — O que executar

### Objetivo
Quem usa digita uma medida e a casa continua montada.

### Passos
1. Simular as duas bordas possíveis no domínio e escolher a melhor
2. Levar os pedaços encostados e os ligados a eles
3. Manter portas e janelas no mesmo ponto da casa
4. Avisar quando uma parede voltar

### Arquivos Impactados (estimativa)
- `src/domain/structure.ts`
- `src/adapters/ui/StructurePanel.tsx`
- `e2e`

## [V] Validation — Critérios de Aceite

- [ ] Cômodo com vizinho só à direita cresce para a esquerda, e com vizinho só à esquerda cresce para a direita, sem mover o vizinho; o mesmo vale para cima e para baixo, com ou sem ligação. Com um vizinho de cada lado, o cômodo cresce para a direita e leva o vizinho da direita, sem sobreposição nova; ao encolher, o vizinho da direita acompanha a borda e continua encostado (testes)
- [ ] Com a Sala aberta para o Quarto e para a Cozinha, alargar o Quarto em 100 cm mantém as duas ligações e não cria sobreposição entre os cômodos ligados (teste)
- [ ] Entre as duas bordas, vence a de menos ligações perdidas, depois menos sobreposições novas, depois menos pedaços levados; no empate, a direita ou a de baixo (um teste por desempate)
- [ ] Quando nenhuma borda preserva uma ligação, a medida é aplicada e o painel mostra uma frase para cada parede que voltou, com os dois nomes (teste e roteiro e2e)
- [ ] Quando a borda esquerda ou a de cima anda, porta ou janela das paredes perpendiculares que ainda cabe fica no mesmo ponto da casa, e a da própria borda acompanha a parede; a mudança inteira é um passo do desfazer (testes)
- [ ] Depois de crescer para a esquerda, exportar e importar devolve a mesma casa, o 3D abre com ela e o zoom e a posição da planta não mudam (teste e roteiro e2e)

### Relatório do QA
_(pendente)_
