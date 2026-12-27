---
id: TASK-001.03
titulo: "Editar a planta"
spec: SPEC-001
status: pendente
dificuldade: medio
dependencias: [TASK-001.02]
prevc: [E, V]
---

# TASK-001.03 — Editar a planta

## [E] Execution — O que executar

### Objetivo
Quem usa desenha a própria casa, com cômodos, portas e janelas nas medidas reais.

### Passos
1. Criar operações de cômodo e de abertura no domínio
2. Criar o modo Planta na interface, separado do modo Móveis
3. Criar painel de cômodo e de abertura

### Arquivos Impactados (estimativa)
- `src/domain`
- `src/application`
- `src/adapters/ui`

## [V] Validation — Critérios de Aceite

- [ ] No modo Planta dá para criar, renomear, mover com encaixe de 5 cm e remover cômodos, e digitar largura e profundidade com os limites da SPEC (testes e roteiro e2e)
- [ ] Remover um cômodo remove também suas portas e janelas; os móveis continuam (teste)
- [ ] Dá para adicionar porta e janela a um lado do cômodo, mudar lado, distância e largura, e remover; a abertura nunca passa do tamanho da parede, nem ao encolher o cômodo (testes)
- [ ] Toda operação de cômodo e de abertura pode ser desfeita e refeita (teste)
- [ ] Cômodos sobrepostos são permitidos e geram aviso (teste)
- [ ] Borda compartilhada por dois cômodos gera uma única parede (teste)
- [ ] Há a opção de começar uma casa vazia, com confirmação dentro da página, e ela pode ser desfeita (roteiro e2e)

### Relatório do QA
_(pendente)_
