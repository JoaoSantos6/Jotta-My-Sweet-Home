---
category: testing
applies_to: "**/*.test.ts, **/*.test.tsx, e2e/**"
updated_at: 2026-12-27
source: generated
status: approved
---

# Skill: Testes

## Convenções
- Vitest, com o teste ao lado do arquivo (`house.test.ts`).
- Domínio e aplicação têm teste de unidade, usando adapter em memória e sem mocks.
- Interface é conferida por um roteiro no Chromium em tamanho de celular (`e2e/`).
- O nome do teste descreve o comportamento, em português.

## Antipadrões
- Testar detalhe interno ou comparar HTML inteiro.
