---
id: TASK-005.01
titulo: "Ir até um cômodo pela barra"
spec: SPEC-005
status: concluida
dificuldade: medio
dependencias: []
prevc: [E, V]
---

# TASK-005.01 — Ir até um cômodo pela barra

## [E] Execution — O que executar

### Objetivo
Um toque num botão leva a câmera até qualquer cômodo, sem risco de acionar isso ao mexer na vista.

### Passos
1. Criar a barra com "Casa toda" e um botão por cômodo
2. Calcular a câmera que enquadra um retângulo com a altura das paredes
3. Mover a câmera até lá e ligar o botão "Enquadrar" à escolha

### Arquivos Impactados (estimativa)
- `src/adapters/ui/view3d/View3D.tsx`
- `src/adapters/ui/view3d/scene.ts`
- `src/adapters/ui/App.tsx`
- `src/adapters/ui/style.css`
- `e2e`

## [V] Validation — Critérios de Aceite

- [x] Numa casa de 10,5 × 3,5 m com a Cozinha na ponta direita, tocar em "Cozinha" deixa o piso e as paredes dela inteiros na área livre do desenho, em 390 × 844 e 360 × 640 (roteiro e2e)
- [x] Depois de escolher "Cozinha", uma volta inteira em quatro giros mantém o centro do piso dela na tela em todas as posições (roteiro e2e)
- [x] Tocar, tocar duas vezes, segurar por 1 segundo, girar e pinçar sobre o desenho não mudam o botão destacado; rolar a barra com o dedo também não (roteiro e2e)
- [x] A barra tem "Casa toda" e um botão por cômodo na ordem da lista; pedaços juntados têm um só, com o nome do conjunto; os botões têm 44 px de altura ou mais; com 8 cômodos em 360 px, a barra rola, a página não, e o escolhido fica visível (roteiro e2e)
- [x] Trocar de cômodo não muda a casa salva, o desfazer nem o tamanho do desenho (roteiro e2e)
- [x] Ao chegar ao cômodo, a direção horizontal é a de antes (diferença de até 0,01 rad); "Casa toda" volta à direção e à distância da abertura; "Enquadrar" depois de girar e pinçar volta a centralizar o escolhido (roteiro e2e)
- [x] Um dedo no desenho durante o movimento o interrompe; com a preferência de menos movimento, a câmera chega sem quadros intermediários (roteiro e2e)
- [x] Desfazer que remove o cômodo escolhido destaca "Casa toda" sem mover a câmera; abrir e fechar o backup mantém a escolha; ir ao 2D e voltar abre em "Casa toda" (roteiro e2e)
- [x] A câmera do cômodo é a mais próxima possível: 5% mais perto, algum canto do piso ou das paredes sai da área livre (teste de unidade do cálculo)
- [x] O movimento termina entre 0,3 e 0,6 segundo depois do toque; a inclinação final é a da abertura (até 0,01 rad); escolher outro cômodo no meio do movimento termina no segundo (roteiro e2e)
- [x] Desfazer que só muda a medida do cômodo escolhido mantém a escolha e a câmera; sem nenhum cômodo na casa, o 3D abre sem erro e a barra mostra só "Casa toda"; o texto de ajuda é o da SPEC (roteiro e2e)

### Relatório do QA
**2026-12-28 — PASS_WITH_WARNINGS** (QA no Sonnet). Os 11 critérios atendidos; movimento medido em 429 a 431 ms. Dois limites frouxos do roteiro (tempo e "Enquadrar") foram apertados depois.

**Aberto:** girar o aparelho não reenquadra o cômodo (um toque no botão corrige); "Casa toda" ainda corta as pontas (TASK-005.04).
