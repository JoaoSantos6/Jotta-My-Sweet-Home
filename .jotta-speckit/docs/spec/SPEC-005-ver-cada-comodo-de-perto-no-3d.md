---
id: SPEC-005
titulo: "Ver cada cômodo de perto no 3D"
prd: n/a                    # nível médio não gera PRD
adr: [ADR-001, ADR-002]
status: concluida
data: 2026-12-28
dificuldade: medio
refatoracao: false
prevc: [P, R, E]
---

# SPEC-005 — Ver cada cômodo de perto no 3D

## [P] Planning

### Objetivo Técnico
Permitir ver de perto qualquer cômodo no 3D, inclusive os das pontas da casa. Nasce do teste do usuário: com a cozinha na ponta direita, girar e dar zoom não chegava até ela.

### Requisitos
| # | Requisito |
|---|-----------|
| R1 | Escolher um cômodo numa barra de botões abaixo do 3D e ver a câmera ir até ele |
| R2 | Nenhum gesto feito sobre o desenho 3D troca de cômodo |
| R3 | Com um cômodo escolhido, nenhuma parede tampa a vista do piso dele |
| R4 | A pinça aproxima o ponto que está entre os dedos |
| R5 | "Casa toda" mostra a casa inteira, sem cortar as pontas |

### Causas encontradas no código atual
| Sintoma | Causa |
|---------|-------|
| O zoom nunca chega à cozinha | A câmera se aproxima do ponto em volta do qual gira, que nasce no centro da casa |
| A cozinha sai da tela ao girar | O giro continua em volta do centro da casa |
| Uma parede tampa o cômodo | A parede some conforme o ponto de giro, não conforme o cômodo que se quer ver |
| A ponta da casa já abre cortada | O enquadramento considera o piso, mas não a altura das paredes |

Medição num protótipo descartável, tela de 390 × 844, casa de 10,5 × 3,5 m com a cozinha na ponta: pinças sobre a cozinha e depois uma volta inteira em quatro giros. Conta em quantas das cinco posições o centro do piso da cozinha estava na largura da tela.

| Zoom | 1 pinça | 2 pinças |
|------|---------|----------|
| Atual, para o centro | 2 de 5 | 0 de 5 |
| No ponto entre os dedos | 5 de 5 | 5 de 5 |

No mesmo protótipo, a pinça manteve o ponto do piso a menos de 1 px do lugar, e a regra de paredes desta SPEC deixou a cozinha visível nos três ângulos testados.

### Decisões
As decisões 1 e 2 vêm da conversa com o usuário; as demais são propostas do planejamento, a confirmar na revisão.

| # | Questão | Decisão |
|---|---------|---------|
| 1 | Como escolher um cômodo sem tocar nele por engano? | Só pela barra, fora do desenho. Tocar no 3D não faz nada |
| 2 | O que fica fora? | Mudar a direção do arraste com dois dedos e andar por dentro da casa |
| 3 | O que faz o botão "Enquadrar" do 3D? | Centraliza de novo o que está escolhido na barra: a casa toda ou o cômodo |
| 4 | Como a câmera chega ao cômodo? | Em 0,4 segundo, mantendo a direção em que você olhava. Quem pede menos movimento no aparelho vê a troca imediata |
| 5 | A escolha continua ao ir ao 2D e voltar? | Não. O 3D sempre abre em "Casa toda" |

### Escopo
- **Dentro:** R1 a R5.
- **Fora:** tocar em cômodos ou móveis no 3D; direção do arraste com dois dedos; andar por dentro da casa; editar no 3D; esconder móveis que tampem outros; mudanças no 2D.

### Arquitetura / Design
Segue a ADR-001: a regra de quais paredes tampam um cômodo fica no domínio, em centímetros e sem Three.js; câmera e botões ficam na interface. Nenhuma biblioteca nova e nada muda no formato salvo.

**Barra de cômodos**
- No 3D, o painel mostra uma fileira de botões, "Casa toda" primeiro e depois os cômodos na ordem da lista da casa, e o texto de ajuda logo abaixo: "Escolha um cômodo para ver de perto. Arraste para girar e use dois dedos para aproximar ou deslocar. Para mudar algo, volte ao 2D."
- Pedaços juntados num cômodo só têm um botão, com o nome do conjunto, na posição do primeiro pedaço. Cômodos abertos entre si continuam com um botão cada.
- Cômodos com o mesmo nome têm botões iguais; o destaque e a câmera mostram qual é qual.
- Botões com pelo menos 44 px de altura. A fileira rola para o lado quando não cabe e deixa o escolhido visível. Rolar não aciona botão.
- O escolhido fica destacado, do mesmo modo que o botão ativo de "2D" e "3D".
- Escolher só muda a vista: não altera a casa nem cria passo no desfazer.
- Com o painel de backup aberto, ele ocupa o lugar da barra; ao fechar, a escolha continua.
- A altura do painel não muda ao trocar de cômodo, para o desenho não mudar de tamanho.

**Câmera do cômodo**
- O ponto de giro passa a ser o centro, no piso, do retângulo que envolve o cômodo (todos os pedaços, se for composto).
- A direção horizontal da câmera é mantida; a inclinação volta à inicial. A distância é a menor em que o piso e as paredes do cômodo, até 260 cm de altura, cabem na área livre: o desenho menos a faixa dos botões do alto.
- Escolher de novo o mesmo cômodo, ou tocar em "Enquadrar", repete esse enquadramento.
- "Casa toda" volta à vista inicial, inclusive à direção.
- Um dedo no desenho durante o movimento o interrompe ali, e o gesto segue normal. Outra escolha durante o movimento parte de onde a câmera está.
- Girar, aproximar e deslocar não mudam a escolha.
- Se o cômodo escolhido deixa de existir (desfazer ou refazer), a escolha passa a "Casa toda", sem mover a câmera. Se muda de medida, a câmera fica onde está.

**Paredes que tampam** (com um cômodo escolhido; em "Casa toda" vale a regra atual)
- Na planta, uma parede tampa quando cruza alguma reta entre a câmera e um ponto do piso do cômodo a mais de 8 cm das bordas dele. A altura não entra na conta.
- Parede que tampa vira só contorno, junto com as folhas de porta de correr dela, como hoje. As outras ficam inteiras, mesmo as que estão atrás da câmera ou de outros cômodos.
- Num cômodo composto, vale o piso de cada pedaço.
- Não há exceção para a câmera dentro do cômodo. Num cômodo de um pedaço só, a regra já mantém todas as paredes dele nesse caso; num composto, some a que tampar outro pedaço.

**Zoom entre os dedos**
- A pinça, ou a roda do mouse, aproxima e afasta em relação ao ponto entre os dedos ou sob o cursor. A biblioteca já oferece essa opção (`zoomToCursor`).
- Um dedo continua girando, e dois dedos continuam deslocando na mesma direção de hoje.
- Vale em "Casa toda" e com um cômodo escolhido. Os limites de distância não mudam.

**Casa inteira**
- "Casa toda" e a vista de abertura passam a usar o mesmo cálculo da câmera do cômodo, com o retângulo da casa e a altura das paredes.

**Para os testes:** o elemento do desenho já publica dados da cena em atributos `data-*`. Podem ser acrescentados os que os critérios exigirem, como o retângulo na tela do que está escolhido e as paredes escondidas.

## [R] Review

### Riscos Técnicos
| Risco | Mitigação |
|-------|-----------|
| Tela pequena: a barra diminuir demais o desenho | Uma fileira só, que rola para o lado; critério em 360 × 640 |
| Depois do zoom, o ponto de giro sair do piso | O protótipo manteve a cozinha na tela numa volta inteira; critério na TASK-005.03 |
| Móvel alto tampar outro móvel | Fora do escopo; girar resolve |
| Zoom entre os dedos com a câmera quase deitada | O limite de inclinação atual continua |

### Dependências
- Código da SPEC-004, na branch `task/004.04-paredes-encostadas`. A branch da 005.01 parte de `docs/spec-005`, que contém esse código e estes documentos; a de cada TASK seguinte parte da branch da TASK anterior.

### Veredito do Juiz
**2026-12-28, 1ª rodada — APPROVED_WITH_SUGGESTIONS:** nada bloqueante. As 6 sugestões (folga da câmera, câmera dentro de cômodo em L, espaçamento da grade, casa sem cômodos, zoom com cômodo escolhido e comportamentos sem critério) foram aplicadas depois deste veredito, e o plano voltou ao Juiz.

**2026-12-28, versão final — APPROVED_WITH_SUGGESTIONS:** nada bloqueante. Cinco esclarecimentos orientam a execução, sem mudar requisitos nem critérios:

- Se o enquadramento pedir uma distância fora dos limites atuais do zoom, vale o limite; o critério dos 5% não se aplica a esse caso.
- Na TASK-005.02, as 16 direções são testadas na distância do enquadramento e na metade dela.
- O teste da faixa menor que 1 cm repete a grade em volta da parede com espaçamento de 0,1 cm antes de aceitá-la.
- Na TASK-005.03, a distância da câmera é medida até o ponto pinçado.
- A TASK-005.01 é a maior: fazer commits separados para a barra, o cálculo e o movimento.

### Aprovação do usuário
| Item | Decisão |
|------|---------|
| Decisões 3 a 5 | confirmadas em 2026-12-28 |
| TASK-005.04, opcional | mantida |
| Documentos revisados | aprovados em 2026-12-28 |
| Modelo que executa as TASKs | Claude Sonnet 5.6; QA no Sonnet |

## [E] Execution — Plano de Execução

### Divisão em Tarefas
| TASK | Título | Requisitos | Depende de |
|------|--------|------------|------------|
| TASK-005.01 | Ir até um cômodo pela barra | R1, R2 | — |
| TASK-005.02 | Ver dentro do cômodo escolhido | R3 | TASK-005.01 |
| TASK-005.03 | Aproximar onde estão os dedos | R4 | TASK-005.01 |
| TASK-005.04 | Enquadrar a casa sem cortes | R5 | TASK-005.01 |

A ordem de execução é a numérica. A 005.04 é opcional: o usuário pode cortá-la, e R5 sai junto. Sem ela, "Casa toda" mantém o enquadramento atual.

### Para quem for executar
- Leia antes: esta SPEC, a TASK, a constituição e as skills em `.jotta-speckit/skills/`.
- Verificação: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` e, com `npx vite preview --port 4173` rodando, `npm run e2e` (`CHROMIUM_PATH` aponta o Chromium).
- O domínio não pode citar nada do navegador, nem como nome de campo: `src/architecture.test.ts` confere.
- Testes atuais que afirmam regras substituídas aqui devem ser atualizados, citando esta SPEC no commit. Nenhum outro teste pode ser afrouxado.
- Uma branch por TASK. Não enviar para a `main` sem pedido do usuário.

### perf_thresholds
Não se aplica: nível médio, sem servidor.

## [V] Validation (opcional)
Testes de unidade do domínio e roteiros no Chromium em tamanho de celular (390 × 844 e 360 × 640).
