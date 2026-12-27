---
id: TASK-002.04
titulo: "Juntar pedacos num comodo so"
spec: SPEC-002
status: pendente
dificuldade: medio
dependencias: [TASK-002.03]
prevc: [E, V]
---

# TASK-002.04 — Juntar pedacos num comodo so

## [E] Execution — O que executar

### Objetivo
Quem usa junta retângulos encostados num cômodo só, em L, T ou U.

### Passos
1. Juntar e separar pedaços no domínio
2. Mostrar um nome e as medidas de cada pedaço
3. Conferir a casa em L no 3D e nos avisos

### Arquivos Impactados (estimativa)
- `src/domain`
- `src/application`
- `src/adapters/ui`
- `e2e`

## [V] Validation — Critérios de Aceite

- [ ] "Juntar com <vizinho>" forma um cômodo só, com o nome do selecionado e sem parede entre pedaços que se encostam em 40 cm ou mais (testes e roteiro e2e)
- [ ] "Separar" solta só o pedaço selecionado, que recupera o próprio nome; os demais seguem juntos se ainda estiverem ligados entre si; se saiu o pedaço que dava o nome, vale o nome do maior que ficou (testes)
- [ ] "Remover" apaga o cômodo inteiro, com suas aberturas (teste)
- [ ] O nome aparece uma vez, no maior pedaço, e cada pedaço mostra suas medidas por dentro (roteiro e2e)
- [ ] Uma casa em L aparece no 3D sem parede no meio, e um móvel sobre a junção não gera aviso (testes e roteiro e2e)
- [ ] Juntar e separar podem ser desfeitos e refeitos, e o cômodo juntado é salvo, exportado e importado igual (testes)

### Relatório do QA
_(pendente)_
