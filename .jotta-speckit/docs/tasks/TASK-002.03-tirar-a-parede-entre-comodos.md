---
id: TASK-002.03
titulo: "Tirar a parede entre comodos"
spec: SPEC-002
status: concluida
dificuldade: medio
dependencias: [TASK-002.01]
prevc: [E, V]
---

# TASK-002.03 — Tirar a parede entre comodos

## [E] Execution — O que executar

### Objetivo
Quem usa tira a parede entre dois cômodos encostados, e os dois continuam com seus nomes.

### Passos
1. Guardar ligações entre pedaços, lendo casa antiga sem ligações
2. Recortar o trecho ligado das paredes, dos avisos e do 3D
3. Mover em grupo e ajustar os vizinhos ao redimensionar
4. Criar no painel do cômodo um botão por vizinho

### Arquivos Impactados (estimativa)
- `src/domain`
- `src/application`
- `src/adapters/ui`
- `e2e`

## [V] Validation — Critérios de Aceite

- [x] No painel do cômodo, "Sem parede com <vizinho>" tira o trecho do encontro no 2D, com linha tracejada, e no 3D; "Com parede" o devolve; a opção só aparece com 40 cm ou mais de encontro e sem sobreposição (testes e roteiro e2e)
- [x] Arrastar um cômodo ligado move o grupo inteiro, com encaixe por qualquer borda de fora; mover nunca cria nem desfaz ligação (testes)
- [x] Ao redimensionar, os ligados depois da borda que andou acompanham; ligação com menos de 40 cm ou com sobreposição acaba e a parede volta; abertura que ficar sem 40 cm de parede é removida e volta com o desfazer; remover um cômodo acaba com as ligações dele (testes)
- [x] No trecho sem parede não há aviso de móvel atravessando nem abertura; portas e janelas que estavam ali saem e voltam com o desfazer, e cada gesto pode ser desfeito e refeito (testes)
- [x] A largura máxima de uma abertura é o maior trecho contínuo de parede do lado, e lado sem nenhuma parede não desconta 5 cm do vão interno; os limites do cômodo valem pelo eixo, de 60 a 3010 cm (testes)
- [x] Casa salva e backup da versão anterior abrem sem mudança; casa com ligação é salva, exportada e importada igual (testes)

### Relatório do QA
**2026-12-27 — FAIL → FAIL → PASS_WITH_WARNINGS** (QA no Sonnet). Três defeitos achados e corrigidos, cada um com teste:
- D1: redimensionar podia deixar porta e janela no mesmo lugar.
- D2: "Com parede" ou remover o vizinho podia deixar abertura sobreposta ou atravessada.
- D3: uma casa com ligação podia reabrir diferente.

66 testes de unidade e 9 roteiros e2e passam.

**Warning (anterior a esta TASK):** mover, criar ou redimensionar cômodos sem ligação ainda pode sobrepor ou cruzar portas e janelas vizinhas.
