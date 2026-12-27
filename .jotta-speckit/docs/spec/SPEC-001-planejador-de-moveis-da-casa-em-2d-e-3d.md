---
id: SPEC-001
titulo: "Planejador de moveis da casa em 2D e 3D"
prd: n/a                    # nível médio não gera PRD
adr: [ADR-001, ADR-002]
status: aprovada
data: 2026-12-27
dificuldade: medio
refatoracao: false
prevc: [P, R, E]
---

# SPEC-001 — Planejador de móveis da casa em 2D e 3D

## [P] Planning

### Objetivo Técnico
App web para celular, sem login, que representa a casa do usuário e permite planejar móveis e suas posições, alternando entre uma planta 2D editável e uma visualização 3D.

### Requisitos
| ID | Requisito |
|----|-----------|
| R1 | Ver a planta em 2D na escala, com nome e medidas dos cômodos, zoom e deslocamento por toque |
| R2 | Alternar entre 2D e 3D com um toque, a partir da mesma casa |
| R3 | Adicionar móveis de um catálogo e ajustar medidas, posição e orientação; duplicar e remover |
| R4 | Editar a planta: criar, mover, redimensionar, renomear e remover cômodos; portas e janelas |
| R5 | Avisar quando um móvel bate em outro ou sai da casa, sem impedir a ação |
| R6 | Desfazer e refazer |
| R7 | Salvar sozinho no aparelho e exportar/importar um backup |
| R8 | Publicar como artifact e como site estático (GitHub Pages) |

### Decisões de Grilling
| # | Questão | Decisão |
|---|---------|---------|
| 1 | Como a planta entra no app? | Os dois: editor de cômodos e, quando o usuário mandar as medidas, sua casa vira a planta inicial. Até lá, abre um apartamento de exemplo |
| 2 | O que o 3D faz na primeira versão? | Ver, girar e aproximar a câmera. Edição só no 2D |
| 3 | Stack | TypeScript + Vite + React, 2D em SVG, 3D com Three.js |
| 4 | Nível | Médio: SPEC + TASKs + Juiz + QA, com ADR. A primeira versão é simples, só o essencial |
| 5 | Quando o código pode começar? | Só depois de todos os markdowns do kit passarem pelo Juiz e o usuário revisá-los e escolher o modelo de LLM que executa as TASKs (ADR-002) |
| 6 | A medida do cômodo é do vão interno ou do eixo da parede? | Vão interno, que é o que a trena mede |
| 7 | Como o backup volta para o app? | Por arquivo e por texto colado |

### Escopo
- **Dentro:** R1 a R8; cômodos retangulares; um pavimento; interface em português.
- **Fora:** editar no 3D; paredes curvas ou inclinadas; mais de um andar; texturas e materiais; contas, nuvem e sincronização entre aparelhos; apps nativos. A casa real do usuário como planta inicial depende das medidas dele e virá em outra SPEC.

### Arquitetura / Design
Ver ADR-001. Modelo: `House { rooms, openings, furniture }`.

- Medidas em centímetros; `x` cresce para a direita e `y` para baixo na planta.
- **Cômodo**: retângulo `x, y, width, depth`. O modelo guarda o eixo das paredes. A tela mostra e recebe o **vão interno**, que é o eixo menos 10 cm (a espessura da parede).
- **Paredes**: calculadas a partir das bordas dos cômodos; borda compartilhada gera uma só parede. Altura única de 260 cm.
- **Abertura** (porta ou janela): presa a um lado de um cômodo, com distância e largura. A distância é contada do canto interno da parede, e a largura máxima é o vão interno daquele lado.
- **Móvel**: centro `x, y`, `width, depth, height` e `rotation` em graus.
- **Medidas verticais**: porta com 210 cm de altura; janela com peitoril a 100 cm do chão e 110 cm de altura.
- **Conflito de móvel**: calculado, nunca salvo. Há aviso quando o móvel bate em outro, atravessa uma parede (espessura de 10 cm) ou sai da casa. Tapete não gera conflito com outros móveis.
- **Cômodos sobrepostos**: permitidos, com aviso.
- **Encaixe**: 5 cm para móveis e cômodos. Um cômodo a até 10 cm da borda de outro gruda nela.
- **Limites**: vão interno do cômodo de 50 a 3000 cm; móvel de 5 a 1000 cm (altura até 260); abertura de 40 cm até o vão interno daquele lado. Valor fora do limite vai para o limite mais próximo; campo vazio ou sem número mantém o valor anterior.
- **Salvamento automático**: igual no site e no artifact. Se o armazenamento estiver indisponível, o app funciona e avisa que não está salvando.

### Imagens de referência
Telas do protótipo em 390 × 844, para a revisão do usuário:

| Planta 2D, modo Móveis | Visão 3D |
|---|---|
| ![Planta 2D com catálogo de móveis](../imagens/tela-2d-moveis.png) | ![Casa em 3D](../imagens/tela-3d.png) |

### Situação do código
As TASKs 001.01 a 001.04 estão codificadas e passaram pelo QA. O usuário decidiu **manter** o código. O que a revisão mudou nas TASKs já codificadas fica na TASK-001.06, inclusive o novo QA das correções da 001.03.

## [R] Review

### Riscos Técnicos
| Risco | Mitigação |
|-------|-----------|
| Arrastar no celular ser impreciso | Encaixe de 5 cm e medidas digitáveis |
| 3D pesado no celular | Geometria simples, desenhar só quando algo muda, carregar Three.js só ao abrir o 3D no site |
| localStorage apagado pelo navegador | Backup exportável (R7) |
| Artifact não permite download | Adapter de backup por área de transferência |

### Dependências
- react, three, vite, vitest. Repositório `jotta-my-sweet-home` com GitHub Pages habilitado para o site.

### Veredito do Juiz
**2026-12-27 — APPROVED_WITH_SUGGESTIONS**

- **Primeira rodada:** 10 sugestões, nenhuma bloqueante. Incorporadas (alturas de porta e janela, limites, encaixe, avisos, desfazer na planta, publicação verificável).
- **Segunda rodada:** aprovado, com 3 ajustes de uma linha nos critérios das TASKs 001.02 e 001.03, só para refletir o que a SPEC já dizia. Incorporados sem nova rodada, porque o Juiz liberou a execução com eles descritos.

**Justificativa do Juiz:** o plano está coberto, consistente com a ADR-001 e a constituição, e verificável.

**2026-12-27, todos os markdowns (constituição, ADR, SPEC, 5 TASKs e 4 skills) — APPROVED_WITH_SUGGESTIONS**

Aprovados sem ressalva: TASK-001.02, skills de arquitetura e de TypeScript. Nada bloqueante. Sugestões aprovadas pelo usuário e aplicadas depois deste veredito:

1. TASK-001.05: dizer como o backup volta para o app (arquivo, texto colado ou os dois).
2. TASK-001.05: testar o salvamento também no artifact publicado.
3. TASK-001.03: incluir critério para o cômodo que gruda no vizinho a até 10 cm.
4. TASK-001.03: refazer o QA das correções posteriores ao relatório, se o código for mantido.
5. SPEC: decidir se a medida do cômodo é pelo eixo da parede ou pelo vão interno, que é o que a trena mede.
6. SPEC: dizer o que acontece com as TASKs 01 a 03 se o código for descartado.
7. TASK-001.04: critério para baixar o Three.js só ao abrir o 3D.
8. Skills: testes devem citar `e2e/`; 44 px, fonte de 16 px e tema escuro precisam de critério.
9. ADR-001: dizer por onde entra a importação do backup.
10. Constituição: registrar a regra "Juiz, revisão do usuário, escolha do modelo, código" (exige ADR).
11. TASK-001.01: o relatório do QA cita um ajuste "tratado na TASK-001.02" que aquela TASK não menciona.
12. TASK-001.05: corrigir "a única diferença é o adapter", que ignora o build de arquivo único.

**2026-12-27, após a revisão do usuário (ADR-002, TASK-001.06, vão interno) — APPROVED_WITH_SUGGESTIONS**

Nada bloqueante; execução liberada. Sugestões aceitas pelo usuário e aplicadas depois deste veredito:

1. TASK-001.06: faltam critérios para o aviso longo e para o "+ Janela" no e2e.
2. SPEC e TASK-001.06: distância e largura de abertura contam do vão interno ou do eixo (sugestão: vão interno).
3. TASK-001.06: tema escuro com contraste mínimo de 4,5:1.
4. TASK-001.06: dizer o zoom e o tamanho de tela em que valem os 44 px e o rótulo.
5. TASK-001.05: incluir nos passos a importação por arquivo e texto.
6. SPEC: citar a ADR-002 no cabeçalho.
7. Registrar o aceite do usuário sobre a ADR-002 e a TASK-001.06.

**2026-12-27, aberturas pelo vão interno — APPROVED_WITH_SUGGESTIONS**

Nada bloqueante. Os esclarecimentos abaixo orientam a execução sem mudar requisitos nem critérios:

- O modelo continua guardando a distância pelo eixo (canto interno = distância − 5 cm); casa já salva com abertura fora do vão é ajustada ao limite mais próximo.
- Distância mais largura não passam do vão interno.
- No encaixe entre cômodos, "borda" é o eixo da parede.
- Desfazer e refazer no 3D são intencionais: não são edição por toque na cena.

### Aprovação do usuário
| Item | Decisão |
|------|---------|
| Documentos revisados | aprovados em 2026-12-27, com as 12 sugestões |
| Modelo que executa as TASKs | Claude Sonnet 5.6 |
| Código já escrito (manter ou descartar) | manter |
| ADR-002, TASK-001.06 e aberturas pelo vão interno | aceitos em 2026-12-27 |

## [E] Execution — Plano de Execução

### Divisão em Tarefas
A ordem linear é uma escolha (uma pessoa, uma TASK por vez), não só bloqueio técnico.

| TASK | Título | Depende de |
|------|--------|------------|
| TASK-001.01 | Ver a casa em 2D | — |
| TASK-001.02 | Posicionar moveis | TASK-001.01 |
| TASK-001.03 | Editar a planta | TASK-001.02 |
| TASK-001.04 | Ver a casa em 3D | TASK-001.03 |
| TASK-001.06 | Ajustes da revisao | TASK-001.04 |
| TASK-001.05 | Backup e publicacao | TASK-001.06 |

### perf_thresholds
Não se aplica: nível médio, sem servidor.

## [V] Validation (opcional)
Testes de unidade do domínio e da aplicação (Vitest) e um roteiro no Chromium em tamanho de celular.
