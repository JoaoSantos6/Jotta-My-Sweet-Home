---
category: lang-typescript
applies_to: "src/**/*.{ts,tsx}"
updated_at: 2026-12-27
source: generated
status: approved
---

# Skill: TypeScript

## Convenções
- `strict` ligado; sem `any`. Dado externo (backup, armazenamento) entra como `unknown` e é validado.
- Dados imutáveis (`readonly`); funções puras devolvem um objeto novo.
- Nomes de código em inglês; textos de interface e testes em português.
- Medidas em centímetros e ângulos em graus; converter só na borda (Three.js usa metros e radianos).

## Antipadrões
- `as` para calar o compilador; classes sem estado.
