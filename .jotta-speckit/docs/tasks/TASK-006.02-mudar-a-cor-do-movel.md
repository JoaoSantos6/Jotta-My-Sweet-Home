---
id: TASK-006.02
titulo: "Mudar a cor do móvel"
spec: SPEC-006
status: concluida
dificuldade: medio
dependencias: [TASK-006.01]
prevc: [E, V]
---

# TASK-006.02 — Mudar a cor do móvel

## [E] Execution — O que executar

### Objetivo
Um toque numa cor pinta o móvel escolhido, e a escolha fica salva.

### Passos
1. Criar a lista de cores e a troca no domínio, e aceitar o campo ao abrir uma casa
2. Pintar a peça principal na cena
3. Criar a fileira de cores no painel do móvel

### Arquivos Impactados (estimativa)
- `src/domain/house.ts`
- `src/domain/furniture.ts`
- `src/domain/parse-house.ts`
- `src/adapters/ui/view3d/furniture-parts.ts`
- `src/adapters/ui/view3d/scene.ts`
- `src/adapters/ui/Furniture3DPanel.tsx`
- `src/adapters/ui/style.css`
- `e2e`

## [V] Validation — Critérios de Aceite

- [x] Escolher "Verde" no sofá pinta o sofá na hora, só ele, com o painel aberto e a câmera parada; recarregar a página mantém a cor (roteiro e2e)
- [x] Para cada tipo do catálogo, a cor muda só as peças principais descritas na SPEC, e pelo menos uma; as demais mantêm o tom (teste de unidade)
- [x] "Original" remove o campo e volta ao tom de antes; cada troca é um passo do desfazer, e tocar na cor atual não cria passo (testes de unidade e roteiro e2e)
- [x] Casa sem o campo abre idêntica; as 13 cores passam por salvar e abrir; valor desconhecido recusa o arquivo (testes de unidade)
- [x] Duplicar, mover, girar e mudar medidas mantêm a cor; copiar o backup e restaurar traz as cores (testes de unidade ou roteiro e2e)
- [x] A fileira tem "Original" e as 13 cores na ordem da SPEC, com nome para leitores de tela e 44 × 44 px ou mais; a atual tem marca, nome escrito e está visível ao abrir; rolar a fileira não troca a cor (roteiro e2e, em 360 × 640)
- [x] O 2D fica igual antes e depois da troca de cor (roteiro e2e)
- [x] O desenho continua com o mesmo tamanho com a barra e com o painel do móvel (roteiro e2e)

### Relatório do QA
**2026-12-28 — PASS** (QA no Sonnet). Os 8 critérios atendidos; 23 tipos do catálogo e um desconhecido pintados no navegador, sem defeitos.
