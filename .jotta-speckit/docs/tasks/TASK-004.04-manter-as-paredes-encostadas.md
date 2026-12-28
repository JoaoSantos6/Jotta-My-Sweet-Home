---
id: TASK-004.04
titulo: "Manter as paredes encostadas"
spec: SPEC-004
status: concluida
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

- [x] Na casa de exemplo, nenhuma mudança de ±10, ±50 ou ±100 cm na largura ou profundidade de qualquer cômodo separa um par nem cria sobreposição (teste que percorre todas)
- [x] A borda vencedora segue a ordem ligações, sobreposições, pares separados, levados e os desempates da SPEC (um teste por critério); os testes da SPEC-003 sobre a borda continuam passando ou são atualizados citando esta SPEC
- [x] "Esticar <X> até <Y>" encosta os dois sem criar sobreposição nem separar outro par, muda só uma medida de X, nunca é oferecido para o cômodo digitado e devolve a ligação que havia, com o nome do conjunto se era o mesmo cômodo (testes, nos quatro sentidos)
- [x] Par separado sem solução limpa mostra a frase e nenhum botão; se nenhum par tiver botão, aparece a frase que indica o desfazer. Ligação perdida com encontro menor que 40 cm mostra só a frase própria; par que passou a se sobrepor não ganha frase de separação (testes e roteiro e2e)
- [x] Frases e botões somem com outra mudança ou com desfazer, e continuam ao trocar a seleção e voltar; com dois pares, esticar um mantém o outro (roteiro e2e)
- [x] Digitar e esticar são desfeitos com um toque cada; nenhum muda o zoom, a posição da vista ou o tamanho da planta; em 360 × 640, com dois pares, os botões têm 44 px ou mais e todas as frases podem ser lidas, rolando se preciso (roteiro e2e)

### Relatório do QA
**2026-12-28, 1ª rodada — FAIL** (QA no Sonnet): os critérios de dois pares não tinham roteiro e2e. O comportamento funcionava.

**2ª rodada — PASS_WITH_WARNINGS:** os 6 critérios atendidos; 3.646 esticadas aleatórias sem sobreposição, separação ou ligação perdida.

**Aberto:**
- Numa casa sem nenhum cômodo aberto para outro, a porta do vizinho pode ficar atravessada por uma parede depois de esticar.
- Redigitar o mesmo valor apaga os avisos; desfazer outra mudança os traz de volta.
- Com dois avisos, o cartão cobre os campos de medida até resolver, desfazer ou fazer outra mudança.
