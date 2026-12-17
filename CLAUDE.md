# Instruções para assistentes de IA

Leia o `README.md` antes de mudar o código: ele explica a estrutura, a ordem dos módulos e como testar.

- Não há bundler: os arquivos de `js/` são scripts comuns com escopo global compartilhado, carregados na ordem do `index.html`.
- Para testar, sirva a pasta (`python3 -m http.server 8080`) e abra `http://localhost:8080/#test`. Confira o console sem erros e entre em Rali, Estrada Sem Fim e Garagem.
- Não há mais three.js: tudo é desenhado em canvas 2D com sprite stacking.
- O jogador fala português do Brasil: textos novos precisam de tradução na tabela `PT` de `js/00_util.js`.
