# Constituição do Projeto

> Princípios imutáveis. Todo documento, tarefa e decisão gerados pelo jotta-speckit
> devem respeitar o que está aqui. Alterações nesta constituição exigem ADR.

## Princípios

1. **Especificação antes de código** — nenhuma implementação começa sem TASK derivada de um SPEC (exceto nível fácil, que exige ao menos a TASK direta).
2. **A LLM decide, os hooks executam** — passos mecânicos são scripts determinísticos; a LLM nunca executa manualmente o que um hook cobre.
3. **Julgamento independente do plano** — antes de qualquer código, o Juiz avalia a cadeia documental com contexto isolado e seu `REJECTED` bloqueia o início da execução; cada TASK é validada pelo QA.
4. **Proibido assumir premissas** — ambiguidade dispara grilling; perguntas ficam registradas na seção P do documento.
5. **Skills do projeto são lei** — o código segue as skills de `.jotta-speckit/skills/`, não o conhecimento genérico do modelo.
6. **O usuário revisa antes do código** — depois do Juiz, o usuário revisa os documentos e escolhe o modelo que executa as TASKs; só então o código começa (ADR-002).

## Convenções do Projeto
- Documentos, interface e testes em português; nomes de código em inglês.
- Commits convencionais com o ID da TASK: `feat(TASK-001.01): ...`.
- Medidas em centímetros e ângulos em graus.

## Restrições
- Stack definida na ADR-001: TypeScript, Vite, React e Three.js.
- Sem login e sem servidor: os dados da casa ficam no aparelho.
