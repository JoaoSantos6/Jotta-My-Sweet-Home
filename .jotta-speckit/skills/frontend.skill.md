---
category: frontend
applies_to: "src/adapters/ui/**"
updated_at: 2026-12-27
source: generated
status: approved
---

# Skill: Frontend

## Convenções
- Celular primeiro: funciona a partir de 360 px, alvos de toque de 44 px, campos com fonte de 16 px.
- Eventos de ponteiro (`pointer*`) para dedo e mouse.
- Durante o arraste, a mudança é provisória; um arraste vira um único passo no desfazer.
- CSS simples com variáveis; tema claro e escuro.
- O 3D libera os recursos da placa de vídeo ao ser desmontado.

## Antipadrões
- `alert`, `confirm` e `prompt` (bloqueados no artifact).
- Biblioteca de componentes para telas pequenas.
