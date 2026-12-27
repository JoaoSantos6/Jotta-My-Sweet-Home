---
id: TASK-003.01
titulo: "Medidas que nao mudam sozinhas"
spec: SPEC-003
status: concluida
dificuldade: medio
dependencias: []
prevc: [E, V]
---

# TASK-003.01 — Medidas que nao mudam sozinhas

## [E] Execution — O que executar

### Objetivo
Quem usa vê a medida de um cômodo mudar só quando mexe nela.

### Passos
1. Trocar o desconto variável pela medida fixa (eixo menos 10 cm)
2. Usar a mesma origem fixa na distância das aberturas
3. Mostrar o vão total do cômodo de vários pedaços

### Arquivos Impactados (estimativa)
- `src/domain/openings.ts`
- `src/adapters/ui/StructurePanel.tsx`
- `src/adapters/ui/Structure2D.tsx`
- `e2e`

## [V] Validation — Critérios de Aceite

- [x] Abrir, dividir, juntar, separar, mover, remover ou redimensionar um cômodo não muda a largura nem a profundidade mostradas de nenhum outro (testes para cada operação na casa de exemplo)
- [x] Com Sala e Cozinha abertas entre si, mudar a profundidade da Cozinha de 230 para 390 mantém a Sala em 410 × 390, no painel e no rótulo (teste e roteiro e2e)
- [x] A medida digitada é a mostrada depois, dentro de 50 a 3000 cm, também em pedaço com lado aberto (testes)
- [x] A distância mostrada de uma porta não muda ao abrir ou dividir a parede perpendicular a ela (teste)
- [x] O painel de um cômodo de vários pedaços mostra o vão total: Sala e Cozinha da casa de exemplo juntas mostram 6,90 m × 3,90 m (teste e roteiro e2e)
- [x] Uma casa salva pela versão da SPEC-002 abre com os mesmos eixos, ligações e aberturas (teste)

### Relatório do QA
**2026-12-27 — PASS_WITH_WARNINGS** (QA no Sonnet). Os 6 critérios atendidos; 4000 casas geradas pela versão anterior abrem idênticas.

**Corrigido depois do QA:** em canto aberto, redimensionar podia deixar uma abertura fora do vão interno; o teste da casa salva não comparava as aberturas; o aviso de sobreposição escondia o vão total.
