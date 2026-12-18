# Como o Dustline Rally Funciona (Edição Play Store)

Guia técnico e de produto da versão pronta para empacotamento no Android Studio (Capacitor).

## Arquitetura Offline-First
- **HTML/CSS/JS puro** sem frameworks pesados ou dependências de runtime.
- Todos os módulos vivem em `js/NN_modulo.js` no escopo global, carregados na ordem exata de `index.html`.
- Fontes, gráficos voxel, efeitos sonoros e músicas sintetizadas rodam **100% offline** (com suporte opcional a trilhas locais `.ogg` em `assets/audio/menu.ogg` e `assets/audio/race.ogg`).

## Modos de Jogo
1. **Campeonato de Rali**: 8 países (Brasil, Finlândia, País de Gales, Itália, Quênia, Suécia, Marrocos, Japão), 24 etapas principais + etapa bônus **Serra do Rastro** no Brasil.
   - Medalhas: **Bronze**, **Prata**, **Ouro** e **Platina (Recorde do Piloto — 0,95× par)**.
   - Rivais escalados por dificuldade: Fácil (`1.06`/`1.11`), Normal (`1.00`/`1.04`) e Pro (`0.97`/`1.01`).
   - **Restart instantâneo** em memória ao repetir a mesma etapa, sem recarregar o mundo.
2. **Desafio do Dia**: 100% offline e determinístico por data (`dayKey()`), com pista exclusiva, carro em test-drive (mesmo bloqueado) e controle de sequência (*streak*).
3. **Modo Infinito**:
   - **Estrada Sem Fim (Volta ao Mundo)**: atravessa os 8 países com eventos dinâmicos (rajadas de poeira, portões bônus, arcos de reparo +35% HP) e **barra de integridade (`car.hp`)** em vez de morte instantânea na primeira batida.
   - **Modo Fuga**: perseguição policial progressiva (1★ a 5★) com atalhos de terra, bloqueios 4★, helicóptero 5★ visível com holofote e barra de integridade.
4. **Mapa Aberto (Vale do Sol)**: livre para explorar em Dia, Pôr do sol e Noite, com bandeirinhas, portões de drift, radar, rachas, tráfego e arbustos quebráveis.

## Garagem e 9 Clássicos (Nomes Originais)
- **Besouro 1300**, **Quadrado 1.0**, **Kombosa**, **Gaivota Turbo**, **Opalão 4.1**, **Sertanejo 4x4**, **Bugre Natal**, **Rebelde V8** e **Onça GT**.
- Acabamento **Carrinhos 2.0**: degradê vertical de pintura, brilho especular, vincos, vidros em dois tons, sombra de contato firme e cosméticos de prestígio (incluindo faixa de **5 Platinas** e roda de **15 Platinas**).

## Monetização Gratuita e Play Games (`js/67_ads.js`)
- **Zero banners fixos** e **zero anúncios forçados em Retry**.
- **Offline-first**: sem internet ou sem anúncio carregado, todos os botões de anúncio ficam ocultos.
- **Vídeos premiados opcionais**:
  1. **Segunda Chance (1×/corrida)** na Estrada Sem Fim e no Modo Fuga (restaura 60% HP, limpa 1 nível de dano visual, afasta poeira −140 m / atordoa viaturas 3 s e dá 2,5 s de invulnerabilidade piscando).
  2. **Dobrar Créditos (2× CR)** na tela de Resultados (1×/corrida).
  3. **Reforço na Garagem (+300 CR)** quando falta saldo (máx. 3×/dia).
- **Apoiar o Dev / Sem Anúncios (`Save.d.noAds`)**: desliga intersticiais para sempre, concede **+25% CR permanentes** e **1 Segunda Chance gratuita por corrida**.
- **Google Play Games Services (`PlayServices`)**: envia recordes (Sem Fim, Fuga e Desafio do Dia) e espelha conquistas quando conectado no APK.

## Build de Produção (Android Studio / Play Store)
```bash
npm run build        # gera www/ limpo (falha se TEST_ALL_CARS = true)
npx cap sync android # sincroniza www/ e capacitor.config.json
npx cap open android # abre no Android Studio para gerar AAB assinado
```
- O build remove automaticamente `js/95_cover.js`, `js/99_gallery.js` e `assets/cover.jpg` de `www/`.
- A política de privacidade pronta para GitHub Pages está em `privacy.html` (e `PRIVACY.md`).
