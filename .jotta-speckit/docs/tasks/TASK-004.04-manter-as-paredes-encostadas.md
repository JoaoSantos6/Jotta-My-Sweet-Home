---
id: TASK-004.04
titulo: "Manter as paredes encostadas"
spec: SPEC-004
status: pendente
dificuldade: medio
dependencias: []
prevc: [E, V]
---

# TASK-004.04 — Manter as paredes encostadas

## [E] Execution — O que executar

### Objetivo
Mudar uma medida não abre vãos entre cômodos e, quando abre, um toque os fecha.

### Passos
1. Contar pares separados e simular a saída "ficar" na escolha da borda
2. Calcular no domínio a solução limpa de cada par separado
3. Mostrar as frases e os botões "Esticar" no painel

### Arquivos Impactados (estimativa)
- `src/domain/resize.ts`
- `src/domain/structure.ts`
- `src/domain/links.ts`
- `src/adapters/ui/StructurePanel.tsx`
- `src/adapters/ui/App.tsx`
- `src/adapters/ui/icons.tsx`
- `src/adapters/ui/style.css`
- `e2e`

## [V] Validation — Critérios de Aceite

- [ ] Na casa de exemplo, nenhuma mudança de ±10, ±50 ou ±100 cm na largura ou profundidade de qualquer cômodo separa um par nem cria sobreposição (teste que percorre todas)
- [ ] A borda vencedora segue a ordem ligações, sobreposições, pares separados, levados e os desempates da SPEC (um teste por critério); os testes da SPEC-003 sobre a borda continuam passando ou são atualizados citando esta SPEC
- [ ] "Esticar <X> até <Y>" encosta os dois sem criar sobreposição nem separar outro par, muda só uma medida de X, nunca é oferecido para o cômodo digitado e devolve a ligação que havia, com o nome do conjunto se era o mesmo cômodo (testes, nos quatro sentidos)
- [ ] Par separado sem solução limpa mostra a frase e nenhum botão; se nenhum par tiver botão, aparece a frase que indica o desfazer. Ligação perdida com encontro menor que 40 cm mostra só a frase própria; par que passou a se sobrepor não ganha frase de separação (testes e roteiro e2e)
- [ ] Frases e botões somem com outra mudança ou com desfazer, e continuam ao trocar a seleção e voltar; com dois pares, esticar um mantém o outro (roteiro e2e)
- [ ] Digitar e esticar são desfeitos com um toque cada; nenhum muda o zoom, a posição da vista ou o tamanho da planta; em 360 × 640, com dois pares, os botões têm 44 px ou mais e todas as frases podem ser lidas, rolando se preciso (roteiro e2e)

### Relatório do QA
_(pendente)_
