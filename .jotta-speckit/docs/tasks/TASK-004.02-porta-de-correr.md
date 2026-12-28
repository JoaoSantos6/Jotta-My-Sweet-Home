---
id: TASK-004.02
titulo: "Porta de correr"
spec: SPEC-004
status: concluida
dificuldade: medio
dependencias: [TASK-004.01]
prevc: [E, V]
---

# TASK-004.02 — Porta de correr

## [E] Execution — O que executar

### Objetivo
Quem usa coloca uma porta de correr e a reconhece no 2D e no 3D.

### Passos
1. Guardar o tipo de correr e criá-lo com um toque na parede
2. Desenhar as duas folhas no 2D
3. Calcular as folhas no domínio e desenhá-las no 3D
4. Trocar o tipo no painel da porta

### Arquivos Impactados (estimativa)
- `src/domain/house.ts`
- `src/domain/openings.ts`
- `src/domain/parse-house.ts`
- `src/domain/solids.ts`
- `src/adapters/ui/Structure2D.tsx`
- `src/adapters/ui/StructurePanel.tsx`
- `src/adapters/ui/view3d/scene.ts`
- `e2e`

## [V] Validation — Critérios de Aceite

- [x] "+ Porta de correr" e um toque na parede criam uma porta de correr de 160 cm, que encolhe até 40 cm para caber; o painel a chama de "Porta de correr" (teste e roteiro e2e)
- [x] No 2D ela tem duas folhas paralelas sobrepostas no meio, sem arco, e seu desenho é diferente do da janela (roteiro e2e)
- [x] No 3D ela tem duas folhas de vidro com moldura, do chão a 210 cm, dentro do vão, em parede horizontal e vertical; a porta de abrir e a janela não mudam (testes da geometria e captura de tela conferida pelo QA)
- [x] No 3D as folhas somem e voltam junto com a parede em que estão (teste)
- [x] Trocar entre "De abrir" e "De correr" mantém largura e posição; de correr não mostra os botões de direção; ao voltar, a direção anterior vale de novo (teste e roteiro e2e)
- [x] Exportar e importar mantém o tipo; casa salva antes desta TASK abre idêntica; criar e trocar o tipo são um passo do desfazer cada (testes)

### Relatório do QA
**2026-12-28 — PASS_WITH_WARNINGS** (QA no Sonnet). Os 6 critérios atendidos, com o 3D conferido em paredes de fundo.

**Corrigido durante a execução:** o painel mais alto da porta fazia a planta encolher no meio do arraste; o painel passou a trocar só ao soltar.
**Aberto:** "+ Porta de correr" quebra em duas linhas. A falta de distância ao vivo numa porta não selecionada deixa de existir na TASK-004.03.
