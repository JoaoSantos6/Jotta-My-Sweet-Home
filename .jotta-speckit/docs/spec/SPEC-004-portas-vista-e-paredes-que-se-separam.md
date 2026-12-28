---
id: SPEC-004
titulo: "Portas, vista e paredes que se separam"
prd: n/a                    # nível médio não gera PRD
adr: [ADR-001, ADR-002]
status: concluida
data: 2026-12-28
dificuldade: medio
refatoracao: false
prevc: [P, R, E]
---

# SPEC-004 — Portas, vista e paredes que se separam

## [P] Planning

### Objetivo Técnico
Representar melhor as portas da casa, mover a vista sem desarrumar a planta e manter encostadas as paredes que já estavam. Nasce do teste do usuário na versão da SPEC-003.

### Requisitos
| # | Requisito |
|---|-----------|
| R1 | Escolher o lado da dobradiça e se a porta abre para dentro ou para fora |
| R2 | Porta de correr, com desenho próprio no 2D e folhas do chão a 210 cm no 3D |
| R3 | Arrastar a partir de um item não selecionado move a vista, nunca o item |
| R4 | Ao mudar uma medida, evitar que paredes encostadas se separem e, quando acontecer, oferecer um botão que as encosta |
| R5 | Desfazer, salvamento, backup e casas já salvas respeitam R1 a R4 |

### Causas encontradas no código atual
| Sintoma relatado | Causa |
|------------------|-------|
| O cômodo vai junto ao mover a vista | Qualquer item sob o dedo é arrastado, mesmo sem estar selecionado |
| Paredes se separam ao mudar uma medida | A escolha da borda só conta as ligações sem parede (`links`); paredes comuns que se separam não pesam nem geram aviso |

Simulação de mudanças de ±10, ±50 e ±100 cm em cada medida, em casas de teste:

| Casa | Mudanças | Com separação hoje | Com a regra nova |
|------|----------|--------------------|------------------|
| Exemplo | 60 | 3 | 0 |
| Exemplo, Sala aberta para a Cozinha | 60 | 6 (9 pares) | 6 (6 pares) |
| 8 cômodos desencontrados | 92 | 13 (17 pares) | 13 (14 pares) |

Só trocar a regra não basta: por isso o botão. Mover um dos cômodos depois quase sempre separa ou sobrepõe outro, então o botão **estica** o vizinho. Na casa de 8 cômodos ele resolve 6 dos 14 pares; nos demais, esticar um retângulo passaria por cima de outro cômodo.

### Decisões
Propostas do planejamento, a confirmar na revisão:

| # | Questão | Decisão proposta |
|---|---------|------------------|
| 1 | Como evitar mover um cômodo sem querer? | Tocar seleciona; só o item **já selecionado** pode ser arrastado; qualquer outro arraste move a vista. Substitui a ideia de selecionar a casa toda antes: custa um toque a menos |
| 2 | Vale para móveis, portas e janelas? | Sim, a mesma regra para tudo |
| 3 | Paredes separadas: automático ou botão? | Os dois: a regra evita o que dá; o botão "Esticar" resolve parte do resto, porque muda a medida do vizinho e isso exige o seu toque |
| 4 | Largura inicial da porta de correr | 160 cm, encolhendo para caber |

### Escopo
- **Dentro:** R1 a R5.
- **Fora:** folha da porta comum e vidro das janelas no 3D (continuam como vão); avisar quando a porta aberta bate num móvel; portas camarão ou embutidas na parede; encostar paredes separadas por arraste ou pelas setas; preencher um vão com um pedaço novo.

### Arquitetura / Design
Segue a ADR-001: regras no domínio, gesto e desenho na interface. Nenhuma biblioteca nova.

**Formato salvo**
- A abertura ganha três campos opcionais, só para portas: `hinge: 'end'` (dobradiça no fim do vão; ausente = começo), `swing: 'out'` (abre para fora; ausente = para dentro) e `sliding: true` (de correr; ausente = de abrir).
- Começo é a esquerda nos lados horizontais e o alto nos verticais. "Para dentro" é para o cômodo a que a porta pertence.
- Casa salva sem os campos abre idêntica. Numa porta, qualquer outro valor nesses campos (inclusive `sliding: false`) recusa o arquivo, como nos demais. Numa janela eles são ignorados e não voltam a ser salvos.

**Direção da porta**
- No painel da porta de abrir há uma linha com dois botões com ícone: "Trocar dobradiça" e "Abrir para fora" (ou "Abrir para dentro", quando já abre para fora). O ícone mostra como a porta fica depois do toque.
- Arrastar a porta ou trocar o lado mantém as duas escolhas.

**Porta de correr**
- "+ Porta de correr" fica ao lado de "+ Porta" e "+ Janela", e nasce com um toque na parede, pelas mesmas regras da SPEC-002.
- No painel de qualquer porta, "De abrir" e "De correr" trocam o tipo sem mudar largura nem posição. De correr não mostra os botões de direção; ao voltar, a direção anterior vale de novo.
- 2D: duas folhas finas paralelas dentro da espessura da parede, cada uma com pouco mais da metade do vão, sobrepostas no meio. A janela continua com três linhas inteiras.
- 3D: duas folhas de vidro com moldura, do chão a 210 cm, dentro do vão, também sobrepostas no meio. Somem junto com a parede em que estão.
- O nome no painel e nos botões é "Porta de correr".

**Mover a vista** (substitui a regra de arraste das SPEC-001 e SPEC-002, em que o item sob o dedo era arrastado sem estar selecionado)
- Toque sem arraste seleciona o item de cima sob o dedo, como hoje; no fundo, tira a seleção.
- Um arraste que começa dentro do item selecionado o move, mesmo que haja outro por cima. Qualquer outro arraste de um dedo move a vista e mantém a seleção. Isso inclui começar numa linha tracejada, porta ou janela não selecionada.
- Num cômodo composto, vale o pedaço destacado; o grupo ligado anda junto, como hoje.
- Móvel, porta ou janela selecionados têm área de arraste de pelo menos 44 px, em qualquer zoom.
- Dois dedos continuam movendo e aproximando a vista. O modo de colocar abertura e as setas não mudam.
- Linha tracejada selecionada: o painel dela continua aberto ao mover a vista. A linha não é arrastável.
- Sem nada selecionado, nem linha tracejada, o painel do modo mostra: "Toque para selecionar. Depois, arraste para mover."

**Escolha da borda** (amplia a da SPEC-003)
- Para cada borda, o domínio simula duas saídas: **levar** os vizinhos (passos 2 a 4 da SPEC-003) e **ficar** (só a borda anda).
- Par separado: dois pedaços que dividiam um trecho de parede maior que zero antes da mudança e não dividem nenhum depois. Canto não conta. Se passaram a se sobrepor, contam só como sobreposição nova, e o painel mostra o aviso "Está por cima de", que já existe.
- Vence, nesta ordem: menos ligações perdidas, menos sobreposições novas, menos pares separados, menos pedaços levados. No empate: direita ou baixo antes de esquerda ou cima; na mesma borda, levar antes de ficar.

**Botão "Esticar"**
- Depois de mudar uma medida, o painel do cômodo mostra uma frase por par:
  - par separado que tinha ligação: a da SPEC-003, "A parede entre <A> e <B> voltou: os dois deixaram de se encostar.";
  - par separado sem ligação: "<A> e <B> deixaram de se encostar.";
  - ligação perdida em que os dois ainda dividem um trecho menor que 40 cm: "A parede entre <A> e <B> voltou: o encontro ficou menor que 40 cm.", sem botão. Substitui, nesse caso, a frase da SPEC-003.
- Logo abaixo, para cada par que tenha solução limpa, há um botão "Esticar <X> até <Y>", com ícone. Só a borda de X virada para Y anda, até encostar; as outras três ficam paradas.
- Solução limpa: não cria sobreposição nem separa outro par, respeita o limite de 3000 cm e volta a encostar os dois. Se o par escapou para o lado, sem vão de frente, não há botão.
- X e Y são pedaços. X nunca é o pedaço cuja medida foi digitada, mas pode ser outro pedaço do mesmo cômodo. Os nomes seguem a SPEC-003; dois pedaços do mesmo cômodo usam o nome próprio de cada um. Se os dois servirem, X é o pedaço de maior área; no empate, o que vem primeiro na lista de cômodos.
- Se havia ligação entre os dois, ela volta com o mesmo tipo. Se eram o mesmo cômodo, volta também o nome que o conjunto tinha antes da mudança.
- Portas e janelas de X seguem as regras da SPEC-003 para a borda que anda.
- Se houver par separado e nenhum tiver botão, aparece também: "Não há como encostar sem mexer em outro cômodo. Desfazer volta à medida anterior."
- As frases e os botões ocupam a linha de avisos e crescem para cima, sobre o painel, até 40% da altura da tela; passando disso, rolam. A planta não muda de tamanho. Os botões "Esticar" vêm antes das frases.
- As frases e botões valem para a casa que a mudança produziu: outra mudança ou desfazer os apaga; trocar a seleção e voltar não. Depois de esticar, ficam só os pares ainda separados.
- Digitar a medida e esticar são dois passos do desfazer. Nenhum muda o zoom nem a posição da vista.

## [R] Review

### Riscos Técnicos
| Risco | Mitigação |
|-------|-----------|
| Um toque a mais para mover móveis | Área de 44 px no selecionado e texto de ajuda; decisão 2 confirma com o usuário |
| Cômodo selecionado ocupar a tela e atrapalhar mover a vista | Dois dedos movem a vista sempre; "Concluir" tira a seleção |
| Botão não existir para todo par separado | Frase explica e indica o desfazer; limite medido na simulação acima |
| Frases e botões aumentarem o painel | Ocupam a linha de avisos, com limite de altura e rolagem; critério em 360 × 640 |

### Dependências
- Código da SPEC-003, na branch `task/003.04-botoes-direcionais`. A branch da 004.01 parte de `docs/spec-004`, que contém esse código e estes documentos; a de cada TASK seguinte parte da branch da TASK anterior.

### Veredito do Juiz
**2026-12-28, 1ª rodada — APPROVED_WITH_SUGGESTIONS:** nada bloqueante. As 9 sugestões, quase todas casos de borda da TASK-004.04, foram aplicadas depois deste veredito, e o plano voltou ao Juiz.

**2026-12-28, versão final — APPROVED_WITH_SUGGESTIONS:** nada bloqueante. Três esclarecimentos orientam a execução, sem mudar requisitos nem critérios:

- No 3º critério da TASK-004.04, "cômodo digitado" quer dizer o pedaço cuja medida foi digitada.
- Os botões "Esticar" ficam antes das frases, não abaixo delas.
- Par ligado que passa a se sobrepor mostra só "Está por cima de", no lugar da frase da SPEC-003.

### Aprovação do usuário
| Item | Decisão |
|------|---------|
| Decisões 1 a 4 | confirmadas em 2026-12-28 |
| Documentos revisados | aprovados em 2026-12-28 |
| Modelo que executa as TASKs | Claude Sonnet 5.6; QA no Sonnet |

## [E] Execution — Plano de Execução

### Divisão em Tarefas
| TASK | Título | Requisitos | Depende de |
|------|--------|------------|------------|
| TASK-004.01 | Escolher para onde a porta abre | R1, R5 | — |
| TASK-004.02 | Porta de correr | R2, R5 | TASK-004.01 |
| TASK-004.03 | Mover a vista sem levar cômodos | R3 | — |
| TASK-004.04 | Manter as paredes encostadas | R4, R5 | — |

A 004.02 depende da 004.01 porque trocar o tipo preserva a direção. A ordem de execução é a numérica.

### Para quem for executar
- Leia antes: esta SPEC, a TASK, a constituição e as skills em `.jotta-speckit/skills/`.
- Verificação: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` e, com `npx vite preview --port 4173` rodando, `npm run e2e` (`CHROMIUM_PATH` aponta o Chromium).
- O domínio não pode citar nada do navegador, nem como nome de campo: `src/architecture.test.ts` confere.
- Testes atuais que afirmam as regras substituídas aqui devem ser atualizados, citando esta SPEC no commit. Nenhum outro teste pode ser afrouxado.
- Uma branch por TASK. Não enviar para a `main` sem pedido do usuário.

### perf_thresholds
Não se aplica: nível médio, sem servidor.

## [V] Validation (opcional)
Testes de unidade do domínio e roteiros no Chromium em tamanho de celular (390 × 844 e 360 × 640).
