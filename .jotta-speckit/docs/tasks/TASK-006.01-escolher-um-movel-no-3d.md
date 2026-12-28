---
id: TASK-006.01
titulo: "Escolher um móvel no 3D"
spec: SPEC-006
status: concluida
dificuldade: medio
dependencias: []
prevc: [E, V]
---

# TASK-006.01 — Escolher um móvel no 3D

## [E] Execution — O que executar

### Objetivo
Um toque num móvel mostra qual é, com nome e contorno, sem atrapalhar quem está mexendo na vista.

### Passos
1. Reconhecer o toque curto e parado, separado dos gestos da câmera
2. Achar o móvel visível sob o dedo
3. Mostrar o contorno e o painel com nome e "Concluir"

### Arquivos Impactados (estimativa)
- `src/adapters/ui/view3d/View3D.tsx`
- `src/adapters/ui/view3d/scene.ts`
- `src/adapters/ui/view3d/tap.ts`
- `src/adapters/ui/Furniture3DPanel.tsx`
- `src/adapters/ui/App.tsx`
- `src/adapters/ui/style.css`
- `e2e`

## [V] Validation — Critérios de Aceite

- [x] Tocar no sofá da casa de exemplo mostra o painel com o nome "Sofá" e o contorno nele; câmera, casa salva e desfazer não mudam (roteiro e2e)
- [x] Girar, pinçar, deslocar, arrastar 9 px ou mais e segurar por mais de 0,5 segundo a partir de um móvel não o escolhem; com um já escolhido, esses gestos e "Enquadrar" mantêm a escolha (roteiro e2e)
- [x] Encostar um segundo dedo e soltar os dois em seguida não escolhe móvel; tocar durante o movimento da câmera só o interrompe (roteiro e2e)
- [x] Com dois móveis na mesma linha de visão, vale o da frente; atrás de parede em pé, nenhum; atrás de parede em contorno ou de vidro de porta de correr, vale o móvel (teste de unidade)
- [x] Um toque a 10 px da borda visível de um móvel, sem outro por perto, o escolhe; a 20 px, não (teste de unidade ou roteiro e2e)
- [x] Tocar em outro móvel troca a escolha; tocar no fundo, no piso livre ou em "Concluir" devolve a barra, com o mesmo cômodo destacado (roteiro e2e)
- [x] O desenho tem o mesmo tamanho com a barra e com o painel do móvel, em 390 × 844 e 360 × 640 (roteiro e2e)
- [x] Desfazer a criação ou refazer a remoção do móvel escolhido devolve a barra; ir ao 2D e voltar abre sem escolha; a seleção do 2D não muda; com o backup aberto, o toque não escolhe nada (roteiro e2e)
- [x] Num navegador sem toque, clicar num móvel o escolhe e arrastar com o mouse a partir dele não (roteiro e2e)

### Relatório do QA
**2026-12-28 — PASS_WITH_WARNINGS** (QA no Sonnet). Os 9 critérios atendidos. As duas ressalvas foram corrigidas depois: segundo dedo fora do desenho passa a anular o toque, e nome sem espaços quebra de linha.
