# Dustline Rally

Jogo de rali para celular, com visual em pixel art (carros e cenário em *sprite stacking*), em português do Brasil e inglês. Roda no navegador e vira app Android com o Capacitor. Não usa internet: tudo, inclusive a música e os sons, é gerado no próprio jogo.

## Rodar no computador

O jogo é HTML, CSS e JavaScript puro, sem etapa de build. Basta servir a pasta:

```
npx http-server -c-1 -p 8080 .
# ou
python3 -m http.server 8080
```

e abrir `http://localhost:8080`. Abrir o `index.html` direto (file://) pode bloquear as fontes em alguns navegadores, por isso prefira um servidor.

Endereços úteis:
- `#gallery` mostra a galeria de modelos do cenário (para conferir a arte).
- `#cover` mostra a arte de capa por cima do jogo.
- `#test` evita a capa automática quando o jogo é aberto por um navegador automatizado (Playwright etc.).

## Estrutura

```
index.html              página e marcação do HUD; carrega os arquivos abaixo na ordem certa
css/style.css           todo o visual dos menus e do HUD
css/fonts.css           @font-face das fontes locais
fonts/                  Barlow Semi Condensed, Saira Extra Condensed, Silkscreen (licença SIL OFL)
assets/cover.jpg        arte de capa (imagem de compartilhamento)
assets/bg/              fundos pintados (WebP 1280x720): tela de carregamento por país (LOAD_BG em js/70_ui.js) e oficina da Garagem
assets/promo/           arte de divulgação (loja, redes); não entra no APK
resources/              ícone (icon-only.png 1024) e tela de abertura (splash.png 2732) do app: `npm run icons` gera os tamanhos do Android
js/                     código do jogo, um arquivo por módulo
capacitor.config.json   configuração do app Android
package.json            dependências do Capacitor e atalhos (npm run build/sync/open)
tools/build-www.mjs     copia o jogo para www/, que o Capacitor empacota
```

### Módulos em `js/`

Os arquivos **não usam import/export**: são scripts comuns que dividem o mesmo escopo global e rodam na ordem em que aparecem no `index.html`. O número no nome indica a área, não a ordem exata (por exemplo, `64_profile.js` carrega depois do `90_main.js`). Ao criar um módulo novo, adicione a tag `<script>` no `index.html` depois dos módulos de que ele depende.

| Arquivo | O que faz |
|---|---|
| `00_util.js` | Idioma (tabela `PT` e função `T()` que traduz do inglês), matemática, ruído, cores |
| `15_asset_manifest.js` | Manifestos de arquivos opcionais (`AUDIO_MANIFEST`, `ART_MANIFEST`, `FX_MANIFEST`). Vazios = nenhum pedido de arquivo; o jogo usa o som sintetizado e o visual atual |
| `10_vox.js` | Classe `Vox`: grade 3D de voxels que vira uma pilha de fatias (sprite stack) |
| `11_cars.js` | Os carros brasileiros (`CARS`), modelos em voxel, danos, pintura, bônus de cada carro, desafios do dia |
| `11_cars_hd.js` | Carros em voxel HD (2×): aumenta o modelo de `11_cars.js`, esculpe rodas, interior, faróis e adesivos 7 a 9, e troca `carModel`/`policeCarModel`. Na pista o carro HD é desenhado a 0,5× (`trackScale`); na Garagem (vitrine 192×124) a 1×. Carregado depois de `65_career.js` |
| `12_stack.js` | Desenho em sprite stacking: gira e empilha as fatias, sombras, cache por ângulo |
| `13_models.js` | Modelos do cenário (`def(...)`): árvores, casas, igreja, placas, pessoas, animais |
| `20_tracks.js` | Superfícies (asfalto, cascalho, terra, lama, neve...), construção da pista e das notas do copiloto |
| `21_scripts.js` | Roteiro de cada etapa (texto compacto: retas, curvas, saltos, superfícies) |
| `22_countries.js` | Países, temas, etapas, rivais, pontuação, horário do dia |
| `23_pars.js` | Tempos de referência das medalhas (`PARS`) |
| `30_world.js` | Mundo: textura do chão em pedaços (chunks), água, espalha o cenário, borda escura da pista, marcas de pneu que ficam a etapa toda (`markLine`, `W.mk`) |
| `40_sim.js` | Física do carro, regras da etapa, piloto robô (modo demonstração) |
| `50_render.js` | Câmera e desenho de cada quadro, partículas (fumaça/poeira por ângulo × velocidade, faíscas, pipoco do escapamento), luzes, seta dos grampos |
| `60_audio.js` | Motor, efeitos e música, tudo sintetizado com Web Audio |
| `61_audio_real.js` | Áudio gravado opcional: músicas `.ogg` com transição suave, efeitos decodificados e fila de voz do copiloto (PT/EN). Sem arquivos no manifesto, cai no `60_audio.js` |
| `65_career.js` | Save (`Save`, localStorage + Capacitor Preferences), campeonato, medalhas (incluindo Platina), Desafio do Dia, melhorias e personalização |
| `67_ads.js` | Monetização gratuita offline-first (`Ads`: vídeos premiados opcionais, pacote Sem Anúncios, UMP) e ganchos do Google Play Games Services (`PlayServices`) |
| `70_ui.js` | Menus, HUD, controles de toque, ajustes, Garagem (abas Carros, Melhorias e Visual; vitrine em pixel art com botão Acelerar) (`UI`) |
| `90_main.js` | Estado do jogo (`G`), efeitos de eventos (`FX`), carregamento de etapa (`loadStage`) e restart instantâneo (`quickRestartStage`) |
| `64_profile.js` | Perfil, Platinas e conquistas |
| `66_endless.js` | Modos Estrada Sem Fim (Volta ao Mundo com eventos dinâmicos) e Modo Fuga (perseguição policial com bloqueios 4★ e helicóptero 5★) |
| `62_freefun.js` | Desafios do mapa aberto (Vale do Sol) e também o **laço principal**: `stepGame`, `frame` e `boot()` |
| `95_cover.js` | Capa para a imagem de compartilhamento (excluído do build Android) |
| `99_gallery.js` | Galeria de modelos (`#gallery`, excluído do build Android) |

## Como o jogo funciona

- **Visão de cima**, com câmera que acompanha o carro. Cada carro e objeto é um modelo em voxel cortado em fatias e desenhado empilhado, o que dá o efeito 3D em pixel.
- **Controles (padrão "Lados")**: tocar na metade esquerda ou direita da tela vira para aquele lado; os dois lados juntos freiam. O carro acelera sozinho. Em Ajustes há também o modo **Inclinar**.
- **Modos**: Rali (8 países, 24 etapas principais + etapa bônus Serra do Rastro, medalhas Bronze/Prata/Ouro/Platina e rivais escalados por dificuldade), Desafio do Dia (pista determinística offline com test-drive e sequência), Infinito (Estrada Sem Fim e Modo Fuga, com barra de integridade e Segunda Chance opcional), Mapa Aberto (Vale do Sol: dia, pôr do sol e noite), Garagem, Perfil e Ajustes.
- **Carros**: Besouro 1300, Quadrado 1.0, Kombosa, Gaivota Turbo, Opalão 4.1, Sertanejo 4x4, Bugre Natal, Rebelde V8 e Onça GT. Cada um tem um bônus próprio e pode receber melhorias (motor, pneus, suspensão) e personalização.
- **Dificuldade**: perfis Fácil (padrão), Normal e Pro; ritmo e assistência de curva ajustáveis. Os rivais aceleram no Normal e no Pro.
- **Física**: passo fixo de 1/120 s (`DT` em `40_sim.js`). Um modelo único de drift arcade para o jogo inteiro (`DRIFTP`): segurar um lado gira o carro num ritmo fixo e a traseira sai até um ângulo que depende do piso (`DSURF`); soltar endireita o carro imediatamente, sem zerinho incontrolável.
- **Save e Privacidade**: chave `dustline.save.v1` salva localmente no dispositivo (espelhada no Capacitor Preferences no Android). Política de privacidade em `PRIVACY.md` / `privacy.html`.
- **Idiomas**: português (PT-BR) e inglês (EN).

## Gerar o APK (Android)

Precisa de Node.js 24+ e do Android Studio.

```
npm install
npm run build          # copia o jogo para www/
npx cap add android    # só na primeira vez
npx cap sync android
npm run icons          # ícone e tela de abertura a partir de resources/ (depois do cap add)
npx cap open android
```

No Android Studio: **Build > Build App Bundle(s) / APK(s) > Build APK(s)**. O APK sai em `android/app/build/outputs/apk/debug/app-debug.apk`. Para a Play Store use **Build > Generate Signed Bundle / APK**.

Depois de mudar o jogo, rode `npm run sync` para atualizar o app.

## Observações para quem for mexer no código

- `TEST_ALL_CARS = true` em `js/70_ui.js` libera todos os carros (versão de teste). Troque para `false` na versão final.
- `window.__dbg` (em `62_freefun.js`) expõe o estado e um `tick(dt)` para testes automatizados.
- Todo arquivo começa com `'use strict';`.
