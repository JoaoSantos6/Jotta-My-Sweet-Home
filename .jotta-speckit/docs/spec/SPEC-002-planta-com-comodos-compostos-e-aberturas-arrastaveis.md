---
id: SPEC-002
titulo: "Planta com comodos compostos e aberturas arrastaveis"
prd: n/a                    # nível médio não gera PRD
adr: [ADR-001, ADR-002]
status: concluido
data: 2026-12-27
dificuldade: medio
refatoracao: false
prevc: [P, R, E]
---

# SPEC-002 — Planta com cômodos compostos e aberturas arrastáveis

## [P] Planning

### Objetivo Técnico
Permitir desenhar uma casa real: portas e janelas colocadas com o dedo em qualquer parede, cômodos feitos de mais de um retângulo e cômodos vizinhos sem parede entre eles. Nasce do teste do usuário na versão da SPEC-001.

### Requisitos
| ID | Requisito |
|----|-----------|
| R1 | Arrastar porta ou janela ao longo da parede e de uma parede para outra |
| R2 | Criar porta ou janela tocando no ponto da parede |
| R3 | Tirar e devolver a parede entre dois cômodos encostados, mantendo os dois cômodos |
| R4 | Juntar retângulos encostados num cômodo só, e separá-los |
| R5 | Planta 2D, avisos de móveis, 3D, salvamento, desfazer e backup respeitam R1 a R4 |

### Decisões de Grilling
| # | Questão | Decisão |
|---|---------|---------|
| 1 | Há parede inclinada ou curva? | Não. Todos os cantos são retos |
| 2 | Entre cômodos sem parede, a abertura ocupa todo o encontro ou um trecho? | Todo o encontro |
| 3 | Uma porta arrastada pode passar para a parede de outro cômodo? | Sim |
| 4 | Ao arrastar um cômodo ligado a outro, o que acontece? | Andam juntos; para soltar, antes "Separar" ou "Com parede" |
| 5 | Num cômodo de três pedaços, o que "Separar" faz? | Solta só o pedaço escolhido |

### Escopo
- **Dentro:** R1 a R5.
- **Fora:** parede inclinada ou curva; abrir só um trecho do encontro; balcão ou meia parede; editar no 3D; a casa real do usuário como planta inicial (outra SPEC).

### Arquitetura / Design
Segue a ADR-001. As regras ficam no domínio, e a interface só traduz o gesto.

**Modelo**
- O retângulo continua sendo a peça básica e passa a se chamar **pedaço**. Um **cômodo** é um pedaço ou vários pedaços juntos.
- `House` ganha `links`: pares de pedaços encostados, com o tipo `merged` (juntos, um cômodo só) ou `open` (sem parede, dois cômodos).
- Casa salva ou backup sem `links` abre como hoje, sem nenhuma ligação.

**Ligação**
- Existe enquanto os dois pedaços dividem 40 cm ou mais de borda sem se sobrepor. Menos que isso, ela acaba e a parede volta; se era `merged`, os nomes seguem a regra de "Separar". Pedaços sobrepostos (permitidos pela SPEC-001) não podem ser ligados.
- O trecho em comum deixa de ser parede no 2D, nos avisos e no 3D; o resto continua. `open` mostra uma linha tracejada, e `merged` não mostra nada.
- O painel do pedaço selecionado oferece, para cada vizinho, "Sem parede", "Com parede" ou "Juntar".
- Ao ligar, portas e janelas naquele trecho são removidas; o desfazer as devolve.

**Mover, redimensionar e remover**
- Pedaços ligados, direta ou indiretamente, formam um grupo que se move junto. O encaixe da SPEC-001 vale para qualquer borda de fora do grupo. Mover nunca cria nem desfaz ligação.
- Ao redimensionar um pedaço, os do grupo cuja borda mais próxima está na posição original da borda que andou, ou além dela, andam a mesma distância, uma vez só. Pedaços não ligados ficam parados.
- Remover um cômodo acaba com as ligações dele, e a parede dos vizinhos volta.

**Cômodo com vários pedaços** (`merged`)
- Dentro dele não há parede entre pedaços que se encostam em 40 cm ou mais.
- O nome é o do pedaço selecionado ao juntar; aparece uma vez, no maior pedaço, e as medidas aparecem em cada um.
- "Separar" solta só o pedaço selecionado, que recupera o próprio nome. Só as ligações `merged` dele acabam; as `open` continuam. Os demais seguem juntos se ainda ligados entre si; se o pedaço que dava o nome saiu, vale o nome do maior que ficou.
- "Remover" apaga o cômodo inteiro.

**Vão interno** (substitui a regra da SPEC-001 para pedaços ligados)
- Lado com algum trecho de parede desconta 5 cm; lado todo aberto não desconta, para a medida bater com a trena.
- Os limites passam a valer pelo eixo, de 60 a 3010 cm, que num pedaço fechado equivale aos 50 a 3000 cm de antes. Assim ligar ou separar nunca tira um pedaço do limite.

**Portas e janelas**
- A arrastada vai para a parede mais próxima do dedo, com encaixe de 5 cm, e pertence ao cômodo do lado do dedo; fora da casa, ao cômodo daquela parede. Fica amarela até ser solta e mantém a largura.
- Nunca fica num trecho sem parede, sobre outra abertura ou atravessando parede perpendicular. Sem lugar livre, volta para onde estava.
- A nova nasce onde o dedo tocar, a até 22 px de uma parede: porta com 80 cm, janela com 120 cm, encolhendo até 40 cm para caber.
- A largura máxima é o maior trecho contínuo de parede do lado. A distância é contada do início do vão interno do lado, mesmo sem parede naquele canto.
- Se o redimensionamento deixar uma abertura sem 40 cm de parede, ela é removida; o desfazer a devolve.

## [R] Review

### Riscos Técnicos
| Risco | Mitigação |
|-------|-----------|
| Dedo tampar a porta durante o arraste | A peça fica amarela e o painel mostra a distância ao vivo |
| Arrastar a porta quando se queria mover o cômodo | A área de toque da abertura é de 44 px; fora dela, o arraste é do cômodo |
| Casa ou backup antigo não abrir | `links` é opcional na leitura, com teste usando uma casa da versão atual |
| Redimensionar soltar os pedaços | Os pedaços juntos acompanham a borda, com teste |

### Dependências
- Código das TASKs 001.01 a 001.05, já na `main`. Nenhuma biblioteca nova.

### Veredito do Juiz
**2026-12-27, 1ª rodada — REJECTED:** as TASKs estavam vazias por erro do script que as preenchia, e faltavam regras para mover, redimensionar, separar, remover, medir e arrastar. Corrigido: TASKs preenchidas e regras registradas nas decisões 4 e 5 e na Arquitetura.

**2026-12-27, 2ª rodada — APPROVED_WITH_SUGGESTIONS:** nada bloqueante. As 7 sugestões (critérios que faltavam e casos de borda) foram aplicadas depois deste veredito, e o plano voltou ao Juiz.

**2026-12-27, versão final — APPROVED_WITH_SUGGESTIONS:** nada bloqueante. Dois esclarecimentos orientam a execução da TASK-002.04, sem mudar requisitos nem critérios:

- "Juntar" liga todos os pedaços do cômodo que se encostam em 40 cm ou mais.
- Ao juntar a partir de um cômodo já composto, vale o nome que ele mostra.

### Aprovação do usuário
| Item | Decisão |
|------|---------|
| Divisão em TASKs | aprovada em 2026-12-27 |
| Documentos revisados | aprovados em 2026-12-27 |
| Modelo que executa as TASKs | Claude Sonnet 5.6; Juiz no Opus, QA no Sonnet; uma branch por TASK, sem mexer na `main` |

## [E] Execution — Plano de Execução

### Divisão em Tarefas
A 002.02 e a 002.03 dependem só da 002.01, porque usam o mesmo cálculo de onde uma abertura cabe. A ordem de execução é a numérica.

| TASK | Título | Depende de |
|------|--------|------------|
| TASK-002.01 | Arrastar portas e janelas | — |
| TASK-002.02 | Colocar porta e janela com um toque | TASK-002.01 |
| TASK-002.03 | Tirar a parede entre comodos | TASK-002.01 |
| TASK-002.04 | Juntar pedacos num comodo so | TASK-002.03 |

### perf_thresholds
Não se aplica: nível médio, sem servidor.

## [V] Validation (opcional)
Testes de unidade do domínio e roteiros no Chromium em tamanho de celular, incluindo uma casa em L com sala e cozinha sem parede.
