---
category: architecture
applies_to: "src/**"
updated_at: 2026-12-27
source: generated
status: approved
---

# Skill: Arquitetura

## Contexto
Implementa a ADR-001. O núcleo precisa sobreviver a uma troca de plataforma.

## Convenções
- Dependências apontam para dentro: `adapters → application → domain`. Um teste verifica os imports.
- `domain` e `application` não importam React, Three.js nem usam `window`, `document` ou `localStorage`.
- Toda mudança na casa passa pelo `HouseEditor`; a interface nunca altera a casa direto.
- Só criar port quando existir mais de uma tecnologia possível para a mesma necessidade.
- Adapters são escolhidos apenas em `src/main.tsx`.

## Antipadrões
- Regra de negócio em componente React ou na cena 3D.
- Salvar dado que pode ser calculado (paredes, conflitos).
