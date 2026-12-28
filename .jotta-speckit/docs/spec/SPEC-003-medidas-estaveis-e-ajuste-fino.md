---
id: SPEC-003
titulo: "Medidas estaveis e ajuste fino"
prd: n/a                    # nível médio não gera PRD
adr: [ADR-001, ADR-002]
status: concluida
data: 2026-12-27
dificuldade: medio
refatoracao: false
prevc: [P, R, E]
---

# SPEC-003 — Medidas estáveis e ajuste fino

## [P] Planning

### Objetivo Técnico
Tornar a edição da planta previsível: a medida de um cômodo só muda quando se mexe nela, redimensionar não desmonta a casa, dividir cômodos é óbvio e peças pequenas podem ser ajustadas sem depender da precisão do dedo. Nasce do teste do usuário na versão da SPEC-002.

### Requisitos
| ID | Requisito |
|----|-----------|
| R1 | A largura e a profundidade mostradas só mudam quando o usuário muda aquela medida |
| R2 | Ao mudar uma medida, o cômodo cresce ou encolhe pela borda que menos desarruma a casa |
| R3 | Dividir, abrir e juntar cômodos têm botões com ícone, texto e destaque próprios |
| R4 | Botões direcionais na planta movem o cômodo ou o móvel selecionado em passos exatos |
| R5 | Desfazer, salvamento, backup e 3D respeitam R1 a R4 |

### Causas encontradas no código atual
Reproduzidas com a casa de exemplo:

| Sintoma relatado | Causa |
|------------------|-------|
| Medida ganha ou perde 5 cm sozinha | O desconto da parede depende das ligações. Com Sala e Cozinha abertas entre si, mudar a profundidade da Cozinha de 230 para 390 leva a largura da Sala de 410 para 415 |
| Cômodos se desconectam ou se sobrepõem ao digitar uma medida | Só a borda direita (ou a de baixo) anda, mesmo com vizinho desse lado e espaço livre no outro; vizinho sem ligação fica por baixo; e o ligado é empurrado só pela posição, mesmo sem encostar na borda. Com a Sala aberta para o Quarto e para a Cozinha, alargar o Quarto em 100 cm afasta a Cozinha da Sala |

O relato fala em crescer "para a esquerda". No código a borda esquerda nunca anda; o efeito reproduzido é o vizinho se afastar ou ficar por baixo. R2 vale para os quatro lados e cobre as duas leituras.

### Decisões
O usuário pediu o plano pronto, sem rodada de perguntas. As decisões abaixo são **propostas do planejamento**, a confirmar na revisão:

| # | Questão | Decisão proposta |
|---|---------|------------------|
| 1 | Como medir um lado sem parede? | Sempre como se houvesse parede: a medida é o eixo menos 10 cm |
| 2 | Que borda anda ao digitar uma medida? | A que menos desarruma a casa; no empate, a direita ou a de baixo |
| 3 | E se nenhuma borda preservar todas as ligações? | Aplica a medida, e o app diz qual parede voltou |
| 4 | Qual o passo dos direcionais? | 1 cm, podendo trocar para 5 ou 10 cm |

### Escopo
- **Dentro:** R1 a R5.
- **Fora:** direcionais para portas e janelas (já têm a distância digitada); móveis andarem junto com o cômodo (hoje ficam parados, e continua assim); correção de portas sobrepostas ao mover cômodos sem ligação; editar no 3D; mudar o arraste com o dedo.

### Arquitetura / Design
Segue a ADR-001: regras no domínio, gesto e desenho na interface. O formato da casa salva não muda. Nenhuma biblioteca nova.

**Medida estável** (substitui a seção "Vão interno" da SPEC-002)
- Largura e profundidade mostradas = medida pelo eixo menos 10 cm, em todo pedaço, com ou sem ligação. A digitada faz o caminho inverso. Limites: 50 a 3000 cm.
- A distância de portas e janelas conta sempre 5 cm depois do começo do lado pelo eixo. Uma abertura salva antes desse ponto (possível na SPEC-002, em canto aberto) mostra 0 e não se move até ser editada.
- Abrir, dividir, juntar, separar, mover ou redimensionar outro cômodo nunca altera as medidas deste.
- Consequência: num encontro sem parede, cada medida para 5 cm antes da linha entre os dois. A trena que atravessa o encontro marca 10 cm a mais que a soma. Por isso, num cômodo de vários pedaços, o painel mostra também o **vão total**: a extensão do conjunto pelo eixo menos 10 cm, em cada direção.
- Casas salvas abrem com o mesmo desenho. Só o número de um lado que estava todo aberto passa a mostrar 5 cm a menos, uma única vez.

**Redimensionar pela borda certa** (substitui a regra de redimensionar da SPEC-002)
- Largura: a borda que anda é a direita ou a esquerda. Profundidade: a de baixo ou a de cima. A borda oposta fica parada.
- Para cada borda possível, o domínio simula o resultado:
  1. A borda anda a diferença `d`; para fora ao crescer, para dentro ao encolher.
  2. São **levados** pela mesma distância e direção os pedaços, ligados ou não, que ficam do lado de fora da borda que anda e dividem com ela um trecho maior que zero, na posição original. Tocar só no canto não conta.
  3. Também são levados os ligados a um levado, em cadeia. A cadeia não passa pelo pedaço redimensionado nem por quem está ligado diretamente a ele e não encosta na borda que andou: esses ficam parados.
  4. Quem passaria a ficar por baixo do redimensionado ou de um levado também é levado, com a mesma exceção. Os passos 3 e 4 se repetem juntos até ninguém mais entrar: quem entra pelo 4 leva também os seus ligados. Cada pedaço anda no máximo uma vez.
- Vence a borda com, nesta ordem: menos ligações perdidas, menos sobreposições novas (pares que não se sobrepunham antes), menos pedaços levados. No empate, a direita ou a de baixo.
- Se mesmo a melhor perder ligações, as paredes voltam e o painel mostra uma frase para cada uma: "A parede entre <A> e <B> voltou: os dois deixaram de se encostar."
- Portas e janelas na borda que andou acompanham a parede. As das paredes perpendiculares a ela ficam no mesmo ponto da casa enquanto couberem; se a borda for a esquerda ou a de cima, a distância mostrada delas muda por causa disso. As que perdem o lugar seguem a regra da SPEC-002.
- Um valor digitado é um passo do desfazer, e não muda o zoom nem a posição da vista.

**Botões de ligação** (substituem os textos da SPEC-002)
- Ficam numa linha própria no painel do cômodo, logo abaixo das medidas e separada de "+ Porta" e "+ Janela".
- Cada botão tem ícone que desenha o resultado, mais texto:

| Situação | Botões | Ícone | Aparência |
|----------|--------|-------|-----------|
| Vizinho com parede | "Abrir para <nome>" | dois retângulos com tracejado no meio | comum |
| Vizinho com parede ou aberto | "Juntar com <nome>" | um retângulo só | comum |
| Vizinho aberto | "Dividir de <nome>" | dois retângulos com parede cheia no meio | destaque |
| Pedaço de cômodo composto | "Separar este pedaço" | um retângulo se afastando do outro | destaque |

- Os de destaque vêm primeiro e usam cor cheia, diferente do azul dos botões principais, com contraste de texto de 4,5:1 ou mais.
- No modo Planta, a linha tracejada entre dois cômodos também é tocável (44 px). O toque abre um painel "<nome> e <nome>: sem parede" com "Dividir" em destaque, "Juntar" e "Concluir". Uma porta ou janela sob o dedo tem prioridade sobre a linha.
- O primeiro cômodo do título é o mais à esquerda e, no empate, o mais acima. "Juntar" usa o nome dele. Depois de "Dividir" ou "Juntar", ele fica selecionado; "Concluir" só fecha o painel.

**Direcionais**
- Com um cômodo ou móvel selecionado no 2D, aparecem no canto inferior direito da planta quatro setas em cruz, com um botão central que mostra o passo e alterna entre 1, 5 e 10 cm. Cada botão tem 44 px ou mais. O passo escolhido vale até fechar o app.
- Cada toque anda exatamente um passo na direção da tela, sem encaixe nem ímã. O móvel anda na direção da tela mesmo girado. O cômodo leva o grupo ligado.
- Segurar repete: a primeira repetição depois de 400 ms e as seguintes a cada 100 ms. Soltar encerra. Cada toque ou cada segurada é um passo do desfazer.
- Avisos e medidas se atualizam durante a segurada, como no arraste.
- Os direcionais somem sem seleção, no 3D, com o Backup aberto, ao selecionar porta ou janela e ao colocar uma abertura.
- Selecionar um item que esteja sob os direcionais desloca a vista, sem mudar o zoom, até o centro dele ficar visível fora deles.

## [R] Review

### Riscos Técnicos
| Risco | Mitigação |
|-------|-----------|
| Trena e app divergirem 10 cm ao atravessar um encontro sem parede | Vão total no painel do cômodo composto; regra explicada na revisão |
| Efeito em cadeia mover cômodos que o usuário não esperava | Critério "menos pedaços levados", um só desfazer e testes com a casa de exemplo |
| Cômodo movido 1 cm deixar de encostar no vizinho | É o ajuste fino pedido; o arraste volta a encaixar pelo ímã |
| Linha de botões aumentar o painel em tela pequena | Uma linha só, que rola para o lado; critério em 360 × 640 |

### Dependências
- Código da SPEC-002, na branch `task/002.04-juntar-comodos`. A branch da 003.01 parte de `docs/spec-003`, que contém esse código e estes documentos; a de cada TASK seguinte parte da branch da TASK anterior.

### Veredito do Juiz
**2026-12-27, 1ª rodada — APPROVED_WITH_SUGGESTIONS:** nada bloqueante; a regra da borda foi simulada à mão em três casos da casa de exemplo, sem perder ligação nem criar sobreposição. As 9 sugestões foram aplicadas depois deste veredito, e o plano voltou ao Juiz.

**2026-12-27, versão final — APPROVED_WITH_SUGGESTIONS:** nada bloqueante. Três esclarecimentos orientam a execução, sem mudar requisitos nem critérios:

- Os direcionais também somem com o painel da linha tracejada aberto.
- No título desse painel, vale a posição do pedaço ligado, não a do cômodo inteiro. O QA confere também a ordem dos nomes e que "Concluir" só fecha o painel.
- Na TASK-003.04, o QA confere também que o passo escolhido vale até fechar o app e que avisos e medidas se atualizam durante a segurada.

### Aprovação do usuário
| Item | Decisão |
|------|---------|
| Divisão em TASKs e decisões 1 a 4 | confirmadas em 2026-12-27 |
| Documentos revisados | aprovados em 2026-12-27 |
| Modelo que executa as TASKs | Claude Sonnet 5.6; QA no Sonnet |

## [E] Execution — Plano de Execução

### Divisão em Tarefas
| TASK | Título | Depende de |
|------|--------|------------|
| TASK-003.01 | Medidas que nao mudam sozinhas | — |
| TASK-003.02 | Crescer para o lado livre | TASK-003.01 |
| TASK-003.03 | Dividir e juntar com botoes claros | — |
| TASK-003.04 | Botoes direcionais na planta | — |

A 003.02 depende da 003.01 porque os testes dela conferem as medidas mostradas. A ordem de execução é a numérica.

### Para quem for executar
- Leia antes: esta SPEC, a TASK, a constituição e as skills em `.jotta-speckit/skills/`.
- Verificação: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` e, com `npx vite preview --port 4173` rodando, `npm run e2e` (`CHROMIUM_PATH` aponta o Chromium).
- O domínio não pode citar nada do navegador, nem como nome de campo: `src/architecture.test.ts` confere.
- Testes atuais que afirmam as regras substituídas aqui devem ser atualizados, citando esta SPEC no commit. Nenhum outro teste pode ser afrouxado.
- Uma branch por TASK. Não enviar para a `main` sem pedido do usuário.

### perf_thresholds
Não se aplica: nível médio, sem servidor.

## [V] Validation (opcional)
Testes de unidade do domínio e roteiros no Chromium em tamanho de celular (390 × 844 e 360 × 640). As situações da tabela de causas viram testes.
