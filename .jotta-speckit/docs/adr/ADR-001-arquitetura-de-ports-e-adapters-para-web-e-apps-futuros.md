---
id: ADR-001
titulo: "Arquitetura de ports e adapters para web e apps futuros"
status: aceita
data: 2026-12-27
autor: "JoaoSantos6"
prevc: [P, C]
---

# ADR-001 — Arquitetura de ports e adapters para web e apps futuros

## [P] Planning — Contexto e Opções

### Contexto
O app nasce como artifact e site para celular, sem login. No futuro pode virar app Android e iOS.
As regras (casa, cômodos, móveis, conflitos) não podem depender de navegador, React ou Three.js.
O projeto também serve para estudo, então a separação precisa ser fácil de enxergar nas pastas.

### Opções Consideradas
| # | Opção | Prós | Contras |
|---|-------|------|---------|
| 1 | Domínio em TypeScript puro + ports e adapters + React/Vite | Mesmo núcleo em qualquer tela; Capacitor empacota o mesmo site; muito material de estudo | Alguns arquivos a mais no começo |
| 2 | React Native / Expo desde o início | App nativo de verdade | Pior para site e inviável como artifact; 3D mais trabalhoso |
| 3 | Regras dentro dos componentes React | Começa mais rápido | Trocar de plataforma exige reescrever; difícil de testar |

## [R] Review — Riscos (opcional)
- Excesso de abstração: só existe port onde há troca real de tecnologia (salvar, exportar).

## [C] Conclusion — Decisão e Consequências

### Decisão
Opção 1. As dependências apontam sempre para dentro: `adapters → application → domain`.

- **Domínio** (`src/domain`): funções puras e tipos. Medidas em centímetros, ângulos em graus.
- **Aplicação** (`src/application`): `HouseEditor` (casos de uso, desfazer/refazer) e os ports `HouseRepository` e `BackupExporter`.
- **Importação do backup**: a interface lê o arquivo ou o texto colado e entrega o texto ao `HouseEditor`, que o valida antes de trocar a casa. Não exige port.
- **Adapters de entrada** (`src/adapters/ui`): React; planta 2D em SVG; 3D em Three.js.
- **Adapters de saída** (`src/adapters/storage`, `src/adapters/backup`): localStorage, memória, download e área de transferência.
- **Composição** (`src/main.tsx`): único lugar que escolhe quais adapters usar.

### Consequências
- **Positivas:** Android e iOS entram trocando adapters de saída; o núcleo é testado sem navegador.
- **Negativas:** o salvamento é assíncrono desde já, mesmo com localStorage síncrono.
- **Neutras:** artifact e site saem do mesmo código, com adapters de backup diferentes.
