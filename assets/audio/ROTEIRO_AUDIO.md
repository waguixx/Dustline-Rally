# Roteiro de Áudio Real — Dustline Rally

Basta colocar os arquivos `.ogg` (Vorbis, mono para voz/SFX, estéreo para música, 44.1 kHz, 96–128 kbps) nas pastas abaixo e rodar `npm run build`. Qualquer arquivo ausente cai automaticamente no sintetizador WebAudio sem erro.

## 1. Músicas (`assets/audio/music/`)
- `menu1.ogg` — Groove/funk brasileiro instrumental leve ou synth-retro (1:30–2:30, loopável)
- `menu2.ogg` — Faixa alternativa de garagem/menu (opcional)
- `race1.ogg` — Trilha enérgica de rali (135–145 BPM, instrumental, loopável)
- `race2.ogg` — Segunda faixa de corrida para alternar (opcional)

## 2. Efeitos Sonoros (`assets/audio/sfx/`)
- `crash.ogg` — Batida metálica seca (0.35–0.6 s)
- `knock.ogg` — Cone/placa de madeira voando (0.15–0.25 s)
- `crunch.ogg` — Arbusto/folhas quebrando (0.2–0.3 s)
- `backfire.ogg` — Pipoco curto de escapamento esportivo (0.18–0.3 s)
- `splash.ogg` — Carro cortando água/rio (0.5–0.8 s)

## 3. Voz do Copiloto (`assets/audio/voice/pt/` e `assets/audio/voice/en/`)
Tom firme, rápido e claro (como navegador de rali no rádio). Duração ideal: **0.4 s a 1.1 s** cada arquivo.

| Arquivo | Texto PT-BR (`voice/pt/`) | Texto EN (`voice/en/`) |
|---|---|---|
| `l1.ogg` | Esquerda um! | Left one! |
| `l2.ogg` | Esquerda dois | Left two |
| `l3.ogg` | Esquerda três | Left three |
| `l4.ogg` | Esquerda quatro | Left four |
| `l5.ogg` | Esquerda cinco | Left five |
| `l6.ogg` | Esquerda seis | Left six |
| `r1.ogg` | Direita um! | Right one! |
| `r2.ogg` | Direita dois | Right two |
| `r3.ogg` | Direita três | Right three |
| `r4.ogg` | Direita quatro | Right four |
| `r5.ogg` | Direita cinco | Right five |
| `r6.ogg` | Direita seis | Right six |
| `lhp.ogg` | Grampo à esquerda! | Hairpin left! |
| `rhp.ogg` | Grampo à direita! | Hairpin right! |
| `lsq.ogg` | Noventa à esquerda | Square left |
| `rsq.ogg` | Noventa à direita | Square right |
| `long.ogg` | Longa | Long |
| `into.ogg` | Emenda | Into |
| `crest.ogg` | Lombada! | Over crest! |
| `water.ogg` | Atenção, água! | Caution, water! |
| `bridge.ogg` | Ponte! | Bridge! |
| `finish.ogg` | Pé embaixo pra chegada! | Flat out to finish! |
| `wrong.ogg` | Contramão! | Wrong way! |
| `launch_perfect.ogg` | Largada perfeita! | Perfect launch! |
| `done_gold.ogg` | Tempo de ouro! | Gold medal pace! |
| `done_best.ogg` | Novo recorde! | New personal best! |
