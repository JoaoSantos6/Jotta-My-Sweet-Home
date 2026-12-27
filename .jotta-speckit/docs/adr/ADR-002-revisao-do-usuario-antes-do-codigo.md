---
id: ADR-002
titulo: "Revisão do usuário antes do código"
status: aceita
data: 2026-12-27
autor: "JoaoSantos6"
prevc: [P, C]
---

# ADR-002 — Revisão do usuário antes do código

## [P] Planning — Contexto e Opções

### Contexto
Na SPEC-001 houve código antes de o usuário revisar os documentos e escolher o modelo que o escreve.

### Opções Consideradas
| # | Opção | Prós | Contras |
|---|-------|------|---------|
| 1 | Juiz, revisão do usuário, escolha do modelo, código | O usuário decide antes de gastar | Uma parada a mais |
| 2 | Juiz e código, com revisão depois | Mais rápido | Retrabalho quando o usuário discorda |

## [C] Conclusion — Decisão e Consequências

### Decisão
Opção 1. Vale para toda SPEC deste projeto.

### Consequências
- **Positivas:** o código só começa com documentos aprovados por quem vai usar o app.
- **Negativas:** a execução espera a resposta do usuário.
- **Neutras:** mudança posterior em SPEC ou TASK volta ao Juiz.
