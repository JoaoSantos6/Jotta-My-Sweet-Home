---
id: TASK-001.06
titulo: "Ajustes da revisao"
spec: SPEC-001
status: concluida
dificuldade: medio
dependencias: [TASK-001.04]
prevc: [E, V]
---

# TASK-001.06 — Ajustes da revisao

## [E] Execution — O que executar

### Objetivo
Quem usa digita no app a medida que a trena mostra, e usa a planta com conforto no celular.

### Passos
1. Mostrar e receber o vão interno dos cômodos (eixo menos 10 cm) e a distância das aberturas a partir do canto interno
2. Conferir o encaixe entre cômodos, o tamanho dos toques, o tema escuro e os rótulos
3. Revalidar as correções feitas depois do QA da TASK-001.03

### Arquivos Impactados (estimativa)
- `src/domain`
- `src/adapters/ui`
- `e2e`

## [V] Validation — Critérios de Aceite

- [x] O painel e o rótulo do cômodo mostram o vão interno; digitar 300 cm guarda 310 cm de eixo a eixo e volta a mostrar 300; os limites de 50 a 3000 cm valem para o vão interno (testes e roteiro e2e)
- [x] A distância de uma porta ou janela é contada do canto interno: digitar 0 encosta no canto por dentro, e a largura não passa do vão interno do lado, nem ao encolher o cômodo (testes e roteiro e2e)
- [x] Um cômodo arrastado a até 10 cm da borda de outro gruda nela (teste)
- [x] Com a casa enquadrada em 360 × 640, botões e aberturas têm área de toque de pelo menos 44 px, e os campos usam fonte de 16 px ou mais (roteiro e2e)
- [x] Com o aparelho em tema escuro, o app abre escuro e o texto tem contraste de pelo menos 4,5:1 com o fundo (roteiro e2e)
- [x] Com a casa enquadrada em 360 × 640, o nome e as medidas não passam da borda de um cômodo com vão interno de 100 × 100 cm (roteiro e2e)
- [x] Aberturas novas não se empilham e, em 360 × 640, os botões não cobrem aberturas (testes e roteiro e2e)
- [x] Um aviso longo não muda a altura do painel, e o botão "+ Janela" adiciona uma janela (roteiro e2e)

### Relatório do QA
**2026-12-27 — PASS_WITH_WARNINGS**

Todos os critérios atendidos, inclusive a revalidação das correções da TASK-001.03. Depois do 1º relatório foram corrigidos o botão de 39,7 px e o nome que passava da borda; o QA conferiu as duas correções.

**Testes:** lint, typecheck, 43 de unidade, build e e2e 01–05 passam.
**Gate de performance:** N-A
**Gate de segurança:** N-A
**Warnings em aberto:**
- Sem lugar livre na parede, a abertura nova fica em cima de outra.
- A importação de backup (TASK-001.05) precisa ajustar a casa com `normalizeHouse`.
- Pela leitura do código, sem teste: em parede com dois vizinhos, uma abertura pode cruzar a parede perpendicular.
