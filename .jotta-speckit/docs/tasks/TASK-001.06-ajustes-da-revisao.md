---
id: TASK-001.06
titulo: "Ajustes da revisao"
spec: SPEC-001
status: pendente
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

- [ ] O painel e o rótulo do cômodo mostram o vão interno; digitar 300 cm guarda 310 cm de eixo a eixo e volta a mostrar 300; os limites de 50 a 3000 cm valem para o vão interno (testes e roteiro e2e)
- [ ] A distância de uma porta ou janela é contada do canto interno: digitar 0 encosta no canto por dentro, e a largura não passa do vão interno do lado, nem ao encolher o cômodo (testes e roteiro e2e)
- [ ] Um cômodo arrastado a até 10 cm da borda de outro gruda nela (teste)
- [ ] Com a casa enquadrada em 360 × 640, botões e aberturas têm área de toque de pelo menos 44 px, e os campos usam fonte de 16 px ou mais (roteiro e2e)
- [ ] Com o aparelho em tema escuro, o app abre escuro e o texto tem contraste de pelo menos 4,5:1 com o fundo (roteiro e2e)
- [ ] Com a casa enquadrada em 360 × 640, o nome e as medidas não passam da borda de um cômodo com vão interno de 100 × 100 cm (roteiro e2e)
- [ ] Aberturas novas não se empilham e, em 360 × 640, os botões não cobrem aberturas (testes e roteiro e2e)
- [ ] Um aviso longo não muda a altura do painel, e o botão "+ Janela" adiciona uma janela (roteiro e2e)

### Relatório do QA
_(pendente)_
