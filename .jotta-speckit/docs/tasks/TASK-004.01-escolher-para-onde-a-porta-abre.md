---
id: TASK-004.01
titulo: "Escolher para onde a porta abre"
spec: SPEC-004
status: pendente
dificuldade: medio
dependencias: []
prevc: [E, V]
---

# TASK-004.01 — Escolher para onde a porta abre

## [E] Execution — O que executar

### Objetivo
A porta desenhada abre para o mesmo lado que a porta de verdade.

### Passos
1. Guardar dobradiça e sentido na porta e validá-los ao abrir um arquivo
2. Desenhar as quatro posições no 2D
3. Criar os dois botões no painel da porta

### Arquivos Impactados (estimativa)
- `src/domain/house.ts`
- `src/domain/openings.ts`
- `src/domain/parse-house.ts`
- `src/adapters/ui/Structure2D.tsx`
- `src/adapters/ui/StructurePanel.tsx`
- `src/adapters/ui/icons.tsx`
- `e2e`

## [V] Validation — Critérios de Aceite

- [ ] Com os dois botões a porta assume as quatro posições (dobradiça no começo ou no fim, para dentro ou para fora), e o arco no 2D muda em cada uma, em porta de parede horizontal e de vertical (roteiro e2e)
- [ ] Arrastar a porta para outra parede e trocar o lado no painel mantêm as duas escolhas (testes)
- [ ] Cada toque num dos botões é desfeito com um toque em desfazer (roteiro e2e)
- [ ] Casa salva sem os campos novos abre idêntica; exportar e importar mantém dobradiça e sentido; valor inválido numa porta recusa o arquivo, e os campos numa janela são ignorados (testes)
- [ ] O painel de janela não mostra os botões; em 360 × 640 eles têm 44 px ou mais de altura, ícone e nenhum corte de texto (roteiro e2e)

### Relatório do QA
_(pendente)_
