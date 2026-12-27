---
id: TASK-002.03
titulo: "Tirar a parede entre comodos"
spec: SPEC-002
status: pendente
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

- [ ] No painel do cômodo, "Sem parede com <vizinho>" tira o trecho do encontro no 2D, com linha tracejada, e no 3D; "Com parede" o devolve; a opção só aparece com 40 cm ou mais de encontro e sem sobreposição (testes e roteiro e2e)
- [ ] Arrastar um cômodo ligado move o grupo inteiro, com encaixe por qualquer borda de fora; mover nunca cria nem desfaz ligação (testes)
- [ ] Ao redimensionar, os ligados depois da borda que andou acompanham; ligação com menos de 40 cm ou com sobreposição acaba e a parede volta; abertura que ficar sem 40 cm de parede é removida e volta com o desfazer; remover um cômodo acaba com as ligações dele (testes)
- [ ] No trecho sem parede não há aviso de móvel atravessando nem abertura; portas e janelas que estavam ali saem e voltam com o desfazer, e cada gesto pode ser desfeito e refeito (testes)
- [ ] A largura máxima de uma abertura é o maior trecho contínuo de parede do lado, e lado sem nenhuma parede não desconta 5 cm do vão interno; os limites do cômodo valem pelo eixo, de 60 a 3010 cm (testes)
- [ ] Casa salva e backup da versão anterior abrem sem mudança; casa com ligação é salva, exportada e importada igual (testes)

### Relatório do QA
_(pendente)_
