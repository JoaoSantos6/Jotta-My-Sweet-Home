---
id: SPEC-002
titulo: "Planta com comodos compostos e aberturas arrastaveis"
prd: n/a                    # nível médio não gera PRD
adr: [ADR-001, ADR-002]
status: rascunho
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

### Escopo
- **Dentro:** R1 a R5.
- **Fora:** parede inclinada ou curva; abrir só um trecho do encontro; balcão ou meia parede; editar no 3D; a casa real do usuário como planta inicial (outra SPEC).

### Arquitetura / Design
Segue a ADR-001. As regras ficam no domínio, e a interface só traduz o gesto.

**Modelo**
- O retângulo continua sendo a peça básica e passa a se chamar **pedaço**. Um **cômodo** é um pedaço ou vários pedaços juntos.
- `House` ganha `links`: pares de pedaços encostados, com o tipo `merged` (juntos, um cômodo só) ou `open` (sem parede, dois cômodos).
- Casa salva ou backup sem `links` abre como hoje, sem nenhuma ligação.

**Parede entre pedaços ligados**
- O trecho em que os dois pedaços se encostam deixa de ser parede no 2D, nos avisos e no 3D. O resto da parede continua.
- Só dá para ligar pedaços que se encostam em 40 cm ou mais.
- Ao ligar, portas e janelas que ocupam aquele trecho são removidas; o desfazer as devolve.
- Se os pedaços deixam de se encostar, a ligação acaba e a parede volta.
- Na planta, `open` mostra uma linha tracejada, e `merged` não mostra nada.

**Cômodo com vários pedaços**
- Tem um nome só, o do pedaço que estava selecionado ao juntar. Ao separar, cada pedaço volta a ter o nome que tinha.
- Arrastar move o cômodo inteiro. Cada pedaço tem suas medidas; ao redimensionar um, os pedaços juntos depois da borda que andou acompanham, para continuar encostados.
- Remover apaga o cômodo inteiro. Para tirar um pedaço, separa-se antes.
- O nome aparece uma vez, no maior pedaço; as medidas aparecem em cada pedaço.

**Vão interno** (decisão 6 da SPEC-001)
- Cada lado com parede, mesmo que só em parte, desconta 5 cm. Lado todo aberto não desconta.

**Portas e janelas**
- A abertura vai para a parede mais próxima do dedo, com encaixe de 5 cm, e pertence ao cômodo do lado em que o dedo está. É para esse lado que a porta abre.
- Nunca fica num trecho sem parede, em cima de outra abertura ou atravessando a parede perpendicular. Sem lugar livre, volta para onde estava; se for nova, não é criada e o app explica o motivo.
- A distância e a largura digitadas continuam, para o ajuste fino.

## [R] Review

### Riscos Técnicos
| Risco | Mitigação |
|-------|-----------|
| Dedo tampar a porta durante o arraste | A peça é destacada e o painel mostra a distância ao vivo |
| Arrastar a porta quando se queria mover o cômodo | A área de toque da abertura é de 44 px; fora dela, o arraste é do cômodo |
| Casa ou backup antigo não abrir | `links` é opcional na leitura, com teste usando uma casa da versão atual |
| Redimensionar soltar os pedaços | Os pedaços juntos acompanham a borda, com teste |

### Dependências
- Código das TASKs 001.01 a 001.05, já na `main`. Nenhuma biblioteca nova.

### Veredito do Juiz
_(pendente: roda depois da divisão em TASKs aprovada pelo usuário)_

### Aprovação do usuário
| Item | Decisão |
|------|---------|
| Divisão em TASKs | pendente |
| Documentos revisados | pendente |
| Modelo que executa as TASKs | pendente |

## [E] Execution — Plano de Execução

### Divisão em Tarefas
Proposta, à espera da aprovação do usuário:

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
