---
id: SPEC-006
titulo: "Cores dos móveis no 3D"
prd: n/a                    # nível médio não gera PRD
adr: [ADR-001, ADR-002]
status: concluida
data: 2026-12-28
dificuldade: medio
refatoracao: false
prevc: [P, R, E]
---

# SPEC-006 — Cores dos móveis no 3D

## [P] Planning

### Objetivo Técnico
Tocar num móvel no 3D e escolher a cor dele. Nasce de um pedido do usuário, que quer manter as cores atuais como ponto de partida.

### Requisitos
| # | Requisito |
|---|-----------|
| R1 | Tocar num móvel no 3D o escolhe e mostra o painel dele, sem mexer na câmera |
| R2 | Girar, pinçar, deslocar ou segurar não escolhem móvel |
| R3 | Trocar a cor do móvel escolhido por uma da paleta, ou voltar à original |
| R4 | Desfazer, salvamento, backup e casas já salvas respeitam R3 |

### Decisões
As decisões 1 e 2 vêm do pedido e da conversa sobre a SPEC-005; as demais são propostas do planejamento, a confirmar na revisão.

| # | Questão | Decisão |
|---|---------|---------|
| 1 | Onde se escolhe a cor? | No 3D, tocando no móvel |
| 2 | Como evitar o toque sem querer? | Só vale um toque curto e parado, de um dedo. Escolher um móvel não move a câmera nem muda a casa |
| 3 | Quais cores? | As 13 da paleta abaixo, mais "Original". Sem seletor de cor livre |
| 4 | O que muda de cor? | Só a peça principal: a colcha da cama, a madeira do rack. Colchão, tela da TV, cubas, tampo do fogão e vidros ficam como estão |
| 5 | A cor aparece no 2D? | Não. No 2D a cor já indica móvel escolhido e móvel em conflito |

### Escopo
- **Dentro:** R1 a R4.
- **Fora:** cor livre; cor de paredes e pisos; cor no 2D; pintar vários móveis de uma vez; cores diferentes por peça; texturas; mover, girar ou medir móveis no 3D.

### Arquitetura / Design
Segue a ADR-001: a lista de cores e a troca ficam no domínio, sem tons de tela; os tons, o toque e o painel ficam na interface. Nenhuma biblioteca nova.

**Paleta** (testada com a luz do 3D em `docs/imagens/paleta-de-cores.png`)

| Nome | Valor salvo | Tom |
|------|-------------|-----|
| Branco | `white` | `#f3f6fb` |
| Bege | `beige` | `#d9c7a7` |
| Cinza | `gray` | `#9aa3b0` |
| Grafite | `graphite` | `#2f3c55` |
| Preto | `black` | `#1d1f24` |
| Madeira clara | `light-wood` | `#c99a62` |
| Madeira escura | `dark-wood` | `#6f4a2f` |
| Azul | `blue` | `#5f86c9` |
| Verde | `green` | `#5e8f6b` |
| Mostarda | `mustard` | `#e5b94e` |
| Terracota | `terracotta` | `#c8643f` |
| Vinho | `wine` | `#a83a44` |
| Rosa | `pink` | `#d99aa8` |

**Formato salvo**
- O móvel ganha o campo opcional `color`, com um dos valores acima. Ausente quer dizer cor original.
- Casa salva sem o campo abre idêntica. Qualquer outro valor recusa o arquivo, como nos demais campos.
- Duplicar um móvel copia a cor. Mudar medidas, posição ou giro a mantém.

**Peça principal**

| Móveis | O que muda de cor | O que fica |
|--------|-------------------|------------|
| Sofá, poltrona | Tudo | — |
| Cama de casal, cama de solteiro | Colcha | Base, colchão e travesseiro |
| Cadeira, cadeira de escritório | Tudo | — |
| Mesa de centro, mesa de jantar, escrivaninha | Tudo | — |
| Rack com TV | Móvel | TV |
| Estante, criado-mudo, guarda-roupa, cômoda, tapete | Tudo | — |
| Geladeira, máquina de lavar, balcão, vaso sanitário | Tudo | — |
| Fogão | Corpo | Tampo |
| Pia, lavatório | Corpo | Cuba |
| Box | Base | Vidros |
| Tipo fora do catálogo | Tudo | — |

**Toque no 3D** (substitui a decisão 1 da SPEC-005 só para móveis: tocar continua sem trocar de cômodo)
- Conta como toque: um dedo só do começo ao fim, que anda até 8 px e solta em até 0,5 segundo. Na web, o clique do mouse segue a mesma regra.
- Um toque durante o movimento da câmera apenas o interrompe, como hoje.
- Escolhe o móvel visível da frente sob o dedo. Parede em pé na frente impede a escolha; parede em contorno e vidro de porta de correr, não.
- Se o ponto exato não acerta um móvel, mesmo que acerte uma parede em pé, vale o móvel visível mais próximo num raio de 12 px, para facilitar os pequenos. A parte escondida pela parede não conta.
- Tocar em outro móvel troca a escolha. Tocar onde não há móvel a encerra.
- Com o painel de backup aberto, o toque não faz nada.

**Móvel escolhido**
- Um contorno amarelo, em volta das medidas do móvel, mostra qual é. A cor dele continua visível.
- O painel troca a barra de cômodos por: nome do móvel, botão "Concluir" e a fileira de cores. "Concluir" devolve a barra, com o mesmo cômodo destacado.
- A altura do painel é a mesma nos dois casos, para o desenho não mudar de tamanho.
- Girar, pinçar, deslocar e "Enquadrar" mantêm a escolha.
- A escolha é só do 3D: ele abre sem móvel escolhido, e ir ao 2D a encerra. A seleção feita no 2D não muda.
- Se o móvel deixa de existir, ao desfazer ou refazer, a barra de cômodos volta.

**Fileira de cores**
- "Original" primeiro, com o tom de origem da peça principal, e depois as 13 na ordem da tabela. Cada cor é um botão de pelo menos 44 × 44 px, com o nome para leitores de tela. A fileira rola para o lado, e a cor atual fica visível ao abrir.
- A cor atual tem uma marca que não depende só de cor, e o nome dela aparece junto do nome do móvel.
- Tocar numa cor muda o móvel na hora, sem fechar o painel nem mexer na câmera. Cada troca é um passo do desfazer; tocar na cor atual não cria passo.
- `src/application` não muda: o `HouseEditor` já guarda cada mudança e ignora a que não altera a casa.

**Para os testes:** o elemento do desenho pode publicar mais atributos `data-*`, como o móvel escolhido e o tom aplicado em cada um.

## [R] Review

### Riscos Técnicos
| Risco | Mitigação |
|-------|-----------|
| Escolher um móvel sem querer ao mexer na vista | Regra do toque curto e parado; a escolha não muda a casa nem a câmera |
| Trocar a cor sem querer ao rolar a fileira | Rolar não aciona botão; um toque no desfazer volta |
| Móvel pequeno ou atrás de outro difícil de tocar | Raio de 12 px; escolher o cômodo na barra e girar |
| Cor parecida com o fundo ou com a parede | Contorno amarelo no escolhido; paleta testada na luz do 3D |

### Dependências
- Código da `main`, que contém a SPEC-005. A branch da 006.01 parte de `docs/spec-006`; a da 006.02, da branch da 006.01.

### Veredito do Juiz
**2026-12-28, 1ª rodada — APPROVED_WITH_SUGGESTIONS:** nada bloqueante. As 4 sugestões (parede e raio de 12 px, tabela de peças por tipo, regras sem critério e o desfazer em `src/application`) foram aplicadas depois deste veredito, e o plano voltou ao Juiz.

**2026-12-28, versão final — APPROVED_WITH_SUGGESTIONS:** nada bloqueante. Quatro esclarecimentos orientam a execução, sem mudar requisitos nem critérios:

- Os móveis marcados "Tudo" têm um tom só; todas as peças recebem a mesma cor, e "Original" mostra esse tom.
- O teste por tipo da TASK-006.02 inclui um tipo fora do catálogo.
- O teste do toque da TASK-006.01 inclui o lado que aceita: andar até 8 px e soltar antes de 0,5 segundo escolhe o móvel.
- O último critério da TASK-006.02 vale em 390 × 844 e 360 × 640.

### Aprovação do usuário
| Item | Decisão |
|------|---------|
| Decisões 3 a 5 | confirmadas em 2026-12-28 |
| Documentos revisados | aprovados em 2026-12-28 |
| Modelo que executa as TASKs | Claude Sonnet 5.6; QA no Sonnet |

## [E] Execution — Plano de Execução

### Divisão em Tarefas
| TASK | Título | Requisitos | Depende de |
|------|--------|------------|------------|
| TASK-006.01 | Escolher um móvel no 3D | R1, R2 | — |
| TASK-006.02 | Mudar a cor do móvel | R3, R4 | TASK-006.01 |

### Para quem for executar
- Leia antes: esta SPEC, a TASK, a constituição e as skills em `.jotta-speckit/skills/`.
- Verificação: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` e, com `npx vite preview --port 4173` rodando, `npm run e2e` (`CHROMIUM_PATH` aponta o Chromium).
- O domínio não pode citar nada do navegador, nem como nome de campo: `src/architecture.test.ts` confere.
- Testes atuais que afirmam regras substituídas aqui devem ser atualizados, citando esta SPEC no commit. Nenhum outro teste pode ser afrouxado.
- Uma branch por TASK. Não enviar para a `main` sem pedido do usuário: o envio publica o site.

### perf_thresholds
Não se aplica: nível médio, sem servidor.

## [V] Validation (opcional)
Testes de unidade e roteiros no Chromium em tamanho de celular (390 × 844 e 360 × 640).
