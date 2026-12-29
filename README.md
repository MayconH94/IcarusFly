# Asas de Sol — Voo de Ícaro

Jogo mobile arcade 2D em 60 FPS ambientado na mitologia grega. Guie as asas aladas de Ícaro, recolha pontos de luz, atravesse Portais Solares, desvie de monólitos e tempestades e suba até alcançar o Sol.

O projeto inclui simulador jogável no navegador com presets de dispositivos mobile, painel de balanceamento de física em tempo real, loja de skins e poderes permanentes, e exportação completa de código para **Android Studio (Kotlin + Jetpack Compose)** e **Flutter + Flame**.

## Funcionalidades

- **Jogabilidade 60 FPS**: Controle fluido por toque, mouse ou teclado, com Impulso Solar (Dash), combos pentatônicos, raspões próximos (*near-miss*), hit-stop tátil e Modo Fúria Solar (2x).
- **4 Biomas Dinâmicos**: *Amanhecer do Olimpo*, *Pôr do Sol Flamejante*, *Tempestade de Zeus* e *Cosmos Dourado*, alternando iluminação, nuvens e efeitos climáticos conforme os níveis do Sol.
- **Eventos Mitológicos e Portais**: Portais Solares em sequência (*slalom*), Raios de Zeus telegrafados e rajadas laterais do Vento de Bóreas.
- **4 Modos de Desafio**: *Clássico*, *Chuva de Cristais*, *Caos Turbo* e *Fúria de Zeus*, com multiplicadores próprios de pontuação e fragmentos.
- **Mini Menu & Mini Loja Integrados**: Acesso direto na tela do jogo para iniciar partidas, trocar skins e evoluir poderes sem sair do simulador.
- **Loja de Skins & Oficina de Poderes**:
  - Skins desbloqueáveis com fragmentos e skins premium com VFX exclusivos (*Ícaro Fênix*, *Ícaro Astral* e *Ícaro Divino — Hélio*) e fluxo de teste para Google Play Billing.
  - Melhorias permanentes: *Ímã Solar Aprimorado*, *Recarga das Asas*, *Chama da Fúria* e *Bênção de Atena* (Escudo inicial).
- **Exportação Nativa**: Gere e baixe o projeto pronto em `.zip` para **Android Studio (Kotlin + Compose)** com sprites e `BillingManager.kt`, ou o protótipo em **Flutter + Flame** (`.dart`).

## Controles

| Ação | Mobile / Mouse | Teclado |
| --- | --- | --- |
| Mover Ícaro | Arrastar com o dedo ou cursor | `←` `→` ou `A` `D` |
| Impulso Solar (Dash) | Toque duplo na tela ou botão **Impulso** | `Espaço`, `↑` ou `W` |
| Pausar / Retomar | Botão de pausa no topo | `P` ou `Esc` |
| Reinício rápido | Botão **Voar de Novo** | `Espaço` ou `Enter` |

## Como Rodar Localmente

Pré-requisitos: **Node.js 18+** e **npm**.

```bash
# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento (http://localhost:3000)
npm run dev

# Verificar tipos TypeScript
npm run lint

# Gerar build de produção
npm run build
```

## Estrutura do Projeto

```text
├── index.html                        # Entrada HTML, fontes e favicon vetorial
├── public/assets/aistudio/           # Sprite base do personagem Ícaro
└── src/
    ├── App.tsx                       # Layout principal, estado persistido e exportação
    ├── components/
    │   ├── MobileGameCanvas.tsx      # Engine 2D em Canvas 60 FPS, HUD, Mini Menu e Mini Loja
    │   ├── WorkbenchPanels.tsx       # Painéis de Física, Missões, Loja completa e Código
    │   └── GameIcons.tsx             # Coleção própria de ícones vetoriais e medalhões
    ├── types/game.ts                 # Biomas, modos, skins, upgrades e missões
    └── utils/
        ├── sound.ts                  # Sintetizador Web Audio (efeitos e escala pentatônica)
        ├── icarusSprite.ts           # Recorte transparente e filtros de cor das skins
        ├── androidStudioCodeGen.ts   # Gerador de projeto Android Studio (.zip)
        └── flutterCodeGen.ts         # Gerador de protótipo Flutter + Flame (.dart)
```

## Stack Tecnológica

- **React 19** + **TypeScript** + **Vite 8**
- **Tailwind CSS v4**
- **HTML5 Canvas 2D** + **Web Audio API**
- Persistência local automática via `localStorage`
