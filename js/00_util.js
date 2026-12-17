'use strict';
// ---------- language: English / Português (Brasil) ----------
let LANG = 'en';
const PT = {
  'Finland': 'Finlândia', 'Italy': 'Itália', 'Kenya': 'Quênia', 'Sweden': 'Suécia', 'Wales': 'País de Gales', 'Morocco': 'Marrocos', 'Japan': 'Japão',
  'Lakeland Rally': 'Rali dos Lagos', 'Savanna Rally': 'Rali da Savana', 'Touge Rally': 'Rali Touge',
  'Fast gravel through pine forest. Flat out over the crests.': 'Cascalho rápido entre pinheirais. Pé no fundo nas lombadas.',
  'Grippy tarmac between vineyards and stone villages.': 'Asfalto aderente entre vinhedos e vilas de pedra.',
  'Wide red dirt, river crossings and big sky.': 'Terra vermelha larga, travessias de rio e céu aberto.',
  'Snow and ice. Slow in, sideways out.': 'Neve e gelo. Entre devagar, saia de lado.',
  'Narrow, wet forest tracks. Mud all the way.': 'Trilhas estreitas e molhadas na floresta. Lama do começo ao fim.',
  'Soft sand, rocky piste and mud-brick towns.': 'Areia fofa, pista pedregosa e vilas de adobe.',
  'Mountain-pass tarmac under the cherry blossom.': 'Asfalto de serra sob as cerejeiras em flor.',
  'A short, fast opener with five crests.': 'Abertura curta e rápida com cinco lombadas.',
  'Two wooden bridges between the lakes.': 'Duas pontes de madeira entre os lagos.',
  'Long, fast and misty. Trust the notes.': 'Longa, rápida e com neblina. Confie nas notas.',
  'Vineyard lanes with a cobbled village in the middle.': 'Estradinhas de vinhedo com uma vila de paralelepípedos no meio.',
  'Square corners through two old towns.': 'Curvas de 90° por duas cidades antigas.',
  'Hairpin after hairpin as the sun goes down.': 'Grampo atrás de grampo enquanto o sol se põe.',
  'Long straights. Keep it pinned and watch the kinks.': 'Retas longas. Pé embaixo e atenção às tangências.',
  'Three river fords. Lift before the water.': 'Três travessias de rio. Alivie antes da água.',
  'The long one, into a red evening.': 'A mais longa, rumo a um entardecer vermelho.',
  'Packed snow under a low sun.': 'Neve compactada sob um sol baixo.',
  'Straight across a frozen lake. Sheet ice.': 'Direto por um lago congelado. Gelo liso.',
  'Night, snowfall, and headlights.': 'Noite, neve caindo e faróis.',
  'Twisting forest mud in the rain.': 'Lama sinuosa na floresta, debaixo de chuva.',
  'Open moor in the cloud. Mind the sheep.': 'Charneca aberta dentro das nuvens. Cuidado com as ovelhas.',
  'The long wet one, past the black castle.': 'A longa e molhada, passando pelo castelo negro.',
  'Open dunes. Momentum is everything.': 'Dunas abertas. Embalo é tudo.',
  'Through the palm grove and two walled towns.': 'Pelo palmeiral e por duas cidades muradas.',
  'A sandstorm rolls in over the long piste.': 'Uma tempestade de areia avança sobre a longa pista.',
  'Blossom season on the ridge road.': 'Época de floração na estrada do cume.',
  'Rain in the valley. Two bridges, one town.': 'Chuva no vale. Duas pontes, uma cidade.',
  'The final stage. The whole pass, in the dark.': 'A etapa final. A serra inteira, no escuro.',
  'Front-drive hatch. Light, honest, hard to upset.': 'Hatch de tração dianteira. Leve, honesto, difícil de desequilibrar.',
  'Rear-drive coupe. Loves to go sideways.': 'Cupê de tração traseira. Adora andar de lado.',
  'Tall, heavy, unstoppable on loose ground.': 'Alto, pesado e imparável em piso solto.',
  'All-wheel-drive rally weapon. Grip everywhere.': 'Arma de rali com tração integral. Aderência em todo lugar.',
  'Mid-engined monster. Enormous power, tiny margin.': 'Monstro de motor central. Potência enorme, margem mínima.',
  'Long-travel buggy. Floats over sand and bumps.': 'Buggy de suspensão longa. Flutua sobre areia e buracos.',
  'Tarmac': 'Asfalto', 'Gravel': 'Cascalho', 'Red dirt': 'Terra vermelha', 'Sand': 'Areia', 'Snow': 'Neve', 'Ice': 'Gelo', 'Mud': 'Lama', 'Cobbles': 'Paralelepípedo', 'Bridge': 'Ponte', 'Off road': 'Fora da estrada', 'Water': 'Água', 'Crest': 'Lombada', 'Finish': 'Chegada', 'HP': 'GR', 'SQ': '90',
  'Day': 'Dia', 'Sunset': 'Pôr do sol', 'Dusk': 'Crepúsculo', 'Night': 'Noite', 'Clear': 'Tempo bom', 'Rain': 'Chuva', 'Snowfall': 'Nevasca', 'Fog': 'Neblina', 'Sandstorm': 'Tempestade de areia',
  'RALLY': 'RALI', 'Eight countries, twenty-four stages, nine Brazilian classics. Every tree, house and car is a stack of flat pixel slices.': 'Oito países, vinte e quatro etapas, nove clássicos brasileiros. Cada árvore, casa e carro é uma pilha de fatias de pixel.',
  'Continue': 'Continuar', 'Start rally': 'Começar rali', 'Rallies': 'Ralis', 'Garage': 'Garagem', 'Settings': 'Ajustes', '/24 stages': '/24 etapas', 'medals': 'medalhas', 'credits': 'créditos', 'This browser is blocking saves': 'Este navegador está bloqueando o salvamento',
  'Championship': 'Campeonato', 'Season standings': 'Classificação da temporada', 'Classification': 'Classificação', 'Not driven': 'Não disputada', 'Drive': 'Correr', 'Change car or paint': 'Trocar carro ou pintura', 'You': 'Você',
  'Seven rivals are waiting. Drive a stage to get on the board.': 'Sete rivais estão esperando. Corra uma etapa para entrar na tabela.',
  'Finish all three stages of a rally to score points.': 'Termine as três etapas de um rali para marcar pontos.',
  'Drive any stage again to improve your total.': 'Corra qualquer etapa de novo para melhorar seu total.', 'Improve any stage time.': 'Melhore o tempo de qualquer etapa.', 'the finale': 'a final',
  'Front-wheel drive': 'Tração dianteira', 'Rear-wheel drive': 'Tração traseira', 'All-wheel drive': 'Tração integral', 'Power': 'Potência', 'Top speed': 'Vel. máxima', 'Grip': 'Aderência', 'Steering': 'Direção', 'Loose ground': 'Piso solto', 'Your car': 'Seu carro', 'Drive this car': 'Usar este carro', 'Buy': 'Comprar',
  'Language': 'Idioma', 'Game language': 'Idioma do jogo', 'Volume': 'Volume', 'Menu music': 'Música do menu', 'On': 'Ligado', 'Off': 'Desligado',
  'Co-driver voice': 'Voz do copiloto', 'Calls hairpins, square corners, crests, water and bridges': 'Avisa grampos, curvas de 90°, lombadas, água e pontes',
  'Pace notes': 'Notas de percurso', 'Arrows for the corners ahead: 1 is tightest, 6 is flat': 'Setas para as próximas curvas: 1 é a mais fechada, 6 é de pé embaixo',
  'Camera': 'Câmera', 'Steady follows the road, so left and right always match the screen. Tight stays locked behind the car. Fixed keeps north up: when the road heads down the screen, left and right swap': 'Estável segue a estrada, então esquerda e direita sempre batem com a tela. Colada fica presa atrás do carro. Fixa mantém o norte para cima: quando a estrada desce na tela, esquerda e direita se invertem',
  'Fixed': 'Fixa', 'Steady': 'Estável', 'Tight': 'Colada', 'Auto accelerate': 'Acelerar sozinho', 'The car drives itself forward. You steer and brake': 'O carro acelera sozinho. Você só vira e freia',
  'Ghost car': 'Carro fantasma', 'Race your own best run': 'Corra contra seu melhor tempo', 'Speed in': 'Velocidade em', 'Vibration': 'Vibração', 'On phones that support it': 'Em celulares compatíveis',
  'Shadows': 'Sombras', 'Turn off if the game runs slowly': 'Desligue se o jogo ficar lento', 'Graphics quality': 'Qualidade gráfica', 'Light': 'Leve',
  'Light turns off shadows and the glow of lamps at night, and draws the workshop lighter. Use it if the game runs slowly': 'Leve desliga as sombras e o brilho das luzes à noite e desenha a oficina mais leve. Use se o jogo ficar lento', 'Full screen': 'Tela cheia', 'Toggle': 'Alternar',
  'Erase progress': 'Apagar progresso', 'This deletes every time, medal, car and credit.': 'Isso apaga todos os tempos, medalhas, carros e créditos.', 'Start the championship again from nothing': 'Recomeçar o campeonato do zero', 'Keep': 'Manter', 'Erase': 'Apagar',
  'Progress saves in this browser after every stage.': 'O progresso é salvo neste navegador após cada etapa.',
  'Progress saves on this device after every stage.': 'O progresso é salvo neste aparelho após cada etapa.',
  'Saves are blocked on this device': 'O salvamento está bloqueado neste aparelho',
  'Stay here': 'Ficar aqui',
  'How to drive': 'Como pilotar', 'Controls': 'Controles', 'Sides': 'Lados', 'One touch': 'Um toque', 'Sides: left half of the screen turns left, right half turns right, both brake. One touch (easy): on the straights the car keeps to the middle by itself; hold to slide round the bends, or it runs straight on': 'Lados: metade esquerda da tela vira à esquerda, metade direita vira à direita, os dois freiam. Um toque (fácil): nas retas o carro fica no meio sozinho; segure para derrapar nas curvas, senão ele passa direto', 'Left half': 'Lado esquerdo', 'Right half': 'Lado direito', 'Both thumbs': 'Os dois polegares', 'Left arrow': 'Seta esquerda', 'Right arrow': 'Seta direita', 'Down arrow': 'Seta para baixo', 'Turns left. Hold longer to turn harder': 'Vira à esquerda. Segure mais para virar mais', 'Turns right': 'Vira à direita', 'Brakes': 'Freia', 'The car accelerates by itself. Short taps make small corrections; a held thumb gives a smooth arc. Slides score drift points, paid as credits at the finish.': 'O carro acelera sozinho. Toques curtos fazem correções pequenas; segurar faz uma curva suave. Derrapagens valem pontos, pagos em créditos no fim.', 'Left pad': 'Setas', 'Steer. Slide your thumb between the two arrows': 'Vira. Deslize o polegar entre as duas setas', 'Brake': 'Freio', 'Slow down. Hold when stopped to reverse': 'Reduz. Segure parado para dar ré',
  'Handbrake': 'Freio de mão', 'Kick the tail out for hairpins': 'Joga a traseira nos grampos', 'Gas': 'Acelerador', 'The car accelerates by itself. Change this in Settings': 'O carro acelera sozinho. Mude isso em Ajustes', 'Accelerate': 'Acelerar',
  'Arrows / WASD': 'Setas / WASD', 'Steer, accelerate, brake and reverse': 'Vira, acelera, freia e dá ré', 'Space': 'Espaço', 'Handbrake, for hairpins': 'Freio de mão, para grampos', 'Put the car back on the road': 'Coloca o carro de volta na estrada', 'Switch camera': 'Troca a câmera', 'Pause': 'Pausar', 'A gamepad works too.': 'Controle (gamepad) também funciona.',
  'The cards at the top are pace notes. The number is how tight the corner is: 1 is a hairpin, 6 is nearly straight.': 'Os cartões no topo são as notas de percurso. O número mostra quão fechada é a curva: 1 é um grampo, 6 é quase reta.', 'Go': 'Vai!',
  'Air-cooled rear engine. Slow, tough, impossible not to love.': 'Motor traseiro a ar. Lento, valente e impossível não amar.',
  'The boxy little hatch. Brave on bad roads, ladder optional.': 'O hatch quadradinho. Valente em estrada ruim, escada opcional.',
  'The square hatch with a hot engine. Light and eager.': 'O hatch quadrado com motor esperto. Leve e invocado.',
  'The bread loaf van. Tall, slow and the life of every party.': 'A perua pão de forma. Alta, lenta e a alegria de qualquer festa.',
  'Long coupe, big six, rear drive. Sideways is the only way.': 'Cupê comprido, seis cilindros, tração traseira. Só anda de lado.',
  'Touch steering': 'Direção no toque',
  'The old diesel jeep from the farm. Climbs anything, never in a hurry.': 'O jipe diesel da fazenda. Sobe qualquer coisa, sem nunca ter pressa.',
  'Fibreglass dune buggy from the beaches of the northeast. Flies over sand.': 'Bugre de fibra das praias do Nordeste. Voa sobre a areia.',
  'Fastback with a V8 and a hood scoop. All muscle, little brakes.': 'Fastback V8 com tomada de ar no capô. Muito músculo, pouco freio.',
  'The low fibreglass sports car made in Brazil. Enormous grip, tiny margin.': 'O esportivo baixinho de fibra feito no Brasil. Aderência enorme, margem mínima.',
  'Workshop': 'Oficina', 'Eight rallies · twenty-four stages': 'Oito ralis · vinte e quatro etapas', 'Home ground: red dirt, misty hills and a country town.': 'Em casa: terra vermelha, serra com garoa e cidade do interior.',
  'Red dirt between the cattle fields. Five crests to fly.': 'Terra vermelha entre os pastos. Cinco lombadas para voar.', 'Gravel through the hills in the drizzle. Trust the notes.': 'Cascalho pela serra na garoa. Confie nas notas.',
  'Through the town square on the cobbles at sunset.': 'Pela praça da cidade no paralelepípedo, ao pôr do sol.', 'Rali Brasil': 'Rali Brasil', 'Corner beeps': 'Bipes de curva', 'Beeps before hairpins and tight corners, and an arrow on the road, so you can keep your eyes on the car': 'Bipes antes de grampos e curvas fechadas, e uma seta na estrada, para você não tirar o olho do carro',
  'Recovered +2s': 'Recolocado +2s', 'Back on the road +2s': 'De volta à estrada +2s', 'Car reset +2s': 'Carro reposicionado +2s', 'Tilt': 'Inclinar', 'Stability assist': 'Assistente de estabilidade', 'Low': 'Baixo', 'Medium': 'Médio', 'High': 'Alto',
  'Sides: left half of the screen turns left, right half turns right, both thumbs brake.': 'Lados: metade esquerda da tela vira à esquerda, metade direita vira à direita, os dois polegares freiam.',
  'Tilt: turn the phone like a wheel. Touch the screen to brake.': 'Inclinar: gire o celular como um volante. Toque na tela para frear.',
  'Off: the car is all yours.': 'Desligado: o carro é todo seu.', 'Low: catches big slides a little.': 'Baixo: segura um pouco as derrapagens grandes.',
  'Medium: eases slides and keeps you straight on the straights when you are not steering.': 'Médio: suaviza as derrapagens e mantém o carro reto nas retas quando você não está virando.',
  'High: strong help with slides and straights. You still steer every bend.': 'Alto: ajuda forte nas derrapagens e nas retas. As curvas continuam sendo suas.',
  'Tilt sensitivity': 'Sensibilidade da inclinação', 'Higher turns more with a smaller tilt': 'Mais alta vira mais com menos inclinação',
  'Music in races': 'Música na corrida', 'Off by default: you hear the engine and the gravel': 'Desligada por padrão: você ouve o motor e o cascalho', 'Plays in the menus': 'Toca nos menus',
  'Tilt the phone': 'Incline o celular', 'Turn it like a steering wheel. Hold it how you like at the start: that is straight ahead': 'Gire como um volante. Segure do jeito que preferir na largada: essa posição é o reto',
  'Touch the screen': 'Toque na tela', 'The car accelerates by itself. Driving help (Easy, Normal or Pro) is in Settings.': 'O carro acelera sozinho. A ajuda na pilotagem (Fácil, Normal ou Pro) fica em Ajustes.',
  'The car accelerates by itself. Short taps make small corrections; hold a side to slide into the bend and let go to straighten. Sliding near the edge of the road scores more, and a clean exit is a PERFECT. Driving help (Easy, Normal or Pro) is in Settings.': 'O carro acelera sozinho. Toques curtos fazem pequenas correções; segure um lado para derrapar na curva e solte para endireitar. Derrapar perto da beirada vale mais, e uma saída limpa é um PERFECT. A ajuda na pilotagem (Fácil, Normal ou Pro) fica em Ajustes.', 'Profile': 'Perfil', 'Sound effects': 'Efeitos sonoros', 'Sound effects volume': 'Volume dos efeitos sonoros', 'Engine, tyres, knocks and buttons': 'Motor, pneus, batidas e botões', 'Music': 'Música', 'Music volume': 'Volume da música', 'Menu tune and race tune': 'Música do menu e da corrida', 'Slide: a thumb anywhere, drag sideways to steer.': 'Deslizar: dedo em qualquer lugar, arraste para os lados para virar.', 'One touch (easy): the car keeps to the middle on the straights; hold to slide round the bends, or it runs straight on.': 'Um toque (fácil): nas retas o carro fica no meio sozinho; segure para derrapar nas curvas, senão ele passa direto.', 'Drag sideways': 'Arraste para os lados', 'Put a thumb anywhere and drag: the further, the sharper the turn': 'Encoste o dedo em qualquer lugar e arraste: quanto mais longe, mais o carro vira', 'Drag down': 'Arraste para baixo', 'Flick up': 'Puxe para cima', 'The car accelerates by itself. Change the sensitivity in Settings.': 'O carro acelera sozinho. Mude a sensibilidade em Ajustes.', 'Left / right': 'Esquerda / direita', 'Slide': 'Deslizar', 'Slide sensitivity': 'Sensibilidade do deslizar', 'Put a thumb down anywhere and drag sideways to steer. Drag down to brake, flick up for the handbrake. Higher turns more with a shorter drag': 'Encoste o dedo em qualquer lugar e arraste para os lados para virar. Arraste para baixo para frear e para cima para o freio de mão. Mais alto vira mais com um arrasto menor', 'The valley at sunset. Same roads, long shadows.': 'O vale no pôr do sol. As mesmas estradas, sombras compridas.', 'The valley at night, street lamps on in the village.': 'O vale à noite, com os postes acesos na vila.', 'Mountain roads in the mist. Cross the river on the ferry.': 'Estradas de serra na neblina. Atravesse o rio de balsa.', 'Mountain roads, araucaria pines, mist and a river ferry.': 'Estradas de serra, araucárias, neblina e balsa no rio.', 'Steering speed': 'Velocidade da direção', 'How fast the car turns in while you hold': 'Quão rápido o carro vira enquanto você segura', 'Gentle': 'Suave', 'Quick': 'Rápida', 'Free roam': 'Mapa aberto', 'No clock': 'Sem cronômetro', 'Brazil': 'Brasil', 'Free roam. No clock and no rivals: drive anywhere, on or off the road.': 'Mapa aberto para treinar. Sem cronômetro e sem rivais: ande por onde quiser, na estrada ou fora dela.', 'Red dirt, a little town, a beach and a farm. No clock.': 'Estrada de terra, uma cidadezinha, praia e fazenda. Sem cronômetro.', 'Tap a part to see it. Drag the picture to look round the car.': 'Toque numa peça para ver. Arraste a imagem para girar em volta do carro.', 'Take it to the workshop': 'Levar à oficina', 'On its way to the workshop': 'A caminho da oficina', 'On the lift': 'No elevador da oficina',
  'The tail swings out and the car slides round towards the road ahead': 'A traseira escapa e o carro derrapa na direção da estrada',
  'The car catches the slide and runs straight where it points': 'O carro segura a derrapagem e segue reto para onde estiver apontando',
  'Nobody steers for you': 'Ninguém dirige por você', 'The car only accelerates by itself. Every bend, even a gentle one, is yours': 'O carro só acelera sozinho. Toda curva, até a mais leve, é com você',
  'Hold just before the corner and let go as the nose lines up with the road. Hold too long and the car turns too far; let go too early and it runs wide. Slides strung together score drift points, paid as credits at the finish. A knock or the grass loses them.': 'Segure um pouco antes da curva e solte quando a frente do carro alinhar com a estrada. Se segurar demais, o carro vira além da conta. Se soltar cedo, ele abre e sai da estrada. Derrapagens em sequência valem pontos, pagos em créditos na chegada. Uma batida ou a grama faz você perder os pontos.',
  'Drift points': 'Pontos de derrapagem', 'Lost it': 'Perdeu', 'Edge': 'Beirada', 'Drift': 'Derrapagem', 'Total': 'Total', 'Back on the road': 'De volta à estrada', 'HOLD': 'SEGURE', 'LET GO': 'SOLTE',
  'Touch and hold': 'Toque e segure', 'Hold Space': 'Segure Espaço', 'Let go': 'Solte', 'Nothing else': 'Só isso',
  'The car throws its tail out and drifts into the bend ahead': 'O carro solta a traseira e derrapa na próxima curva',
  'The car straightens and runs flat out': 'O carro se endireita e acelera tudo',
  'It accelerates and follows gentle bends by itself': 'Ele acelera e faz as curvas suaves sozinho',
  'Hold just before each real corner and let go as the road straightens. Hold too long and you spin, too short and you run wide into the scenery. The cards at the top warn you what is coming: 1 is a hairpin, 6 is nearly straight.': 'Segure um pouco antes de cada curva de verdade e solte quando a estrada endireitar. Se segurar demais, o carro roda. Se soltar cedo, ele sai da estrada. Os cartões no topo avisam o que vem: 1 é um grampo, 6 é quase reta.', 'Engine': 'Motor', 'Tyres': 'Pneus', 'Suspension': 'Suspensão', 'Upgrade': 'Melhorar', 'Max': 'Máximo', 'Upgrade fitted': 'Melhoria instalada',
  'More power and top speed': 'Mais potência e velocidade máxima', 'More grip on every surface': 'Mais aderência em todo piso', 'Better on loose ground and bumps': 'Melhor em terra solta e buracos',
  'Steering sensitivity': 'Sensibilidade da direção', 'For Slide and Tilt. Higher turns more with less movement': 'Para Deslizar e Inclinar. Mais alto vira mais com menos movimento', 'Buttons': 'Botões',
  'Buttons: two arrows. Slide: drag anywhere on the screen, one hand is enough. Tilt: turn the phone like a wheel': 'Botões: duas setas. Deslizar: arraste em qualquer lugar da tela, dá para jogar com uma mão. Inclinar: gire o celular como um volante',
  'Touch anywhere on the screen and drag left or right. The further you go, the sharper the turn. Drag down to brake, up for the handbrake': 'Toque em qualquer lugar da tela e arraste para os lados. Quanto mais longe, mais o carro vira. Arraste para baixo para frear e para cima para o freio de mão',
  'Turn the phone like a steering wheel. It centres itself at the start': 'Gire o celular como um volante. Ele se calibra na largada',
  'Tilt steering does not work on this device. Using Sides': 'Inclinação não funciona neste aparelho. Usando Lados',
  'You can switch to Slide or Tilt steering in Settings.': 'Você pode trocar para direção Deslizar ou Inclinar em Ajustes.',
  'Stuck? Press R': 'Preso? Aperte R', 'Stuck? Tap Reset': 'Preso? Toque em Resetar', 'Steering centred': 'Direção calibrada',
  'Paused': 'Pausado', 'Resume': 'Continuar', 'Restart stage': 'Reiniciar etapa', 'Leave stage': 'Sair da etapa',
  'Stage complete': 'Etapa concluída', 'First time set': 'Primeiro tempo registrado', 'Stage times': 'Tempos da etapa', 'Prize money': 'Premiação', 'Season finale': 'Final da temporada', 'Next stage': 'Próxima etapa', 'Rally board': 'Quadro do rali', 'Retry': 'Repetir',
  'Every medal on this stage is yours': 'Todas as medalhas desta etapa são suas', 'You are the Dustline champion.': 'Você é o campeão Dustline.', 'No medal': 'Sem medalha',
  'Bronze medal': 'Medalha de bronze', 'Silver medal': 'Medalha de prata', 'Gold medal': 'Medalha de ouro', 'bronze': 'bronze', 'silver': 'prata', 'gold': 'ouro', 'Stage finished': 'Etapa concluída', 'Clean run': 'Volta limpa',
  'Champion': 'Campeão', 'Season complete': 'Temporada concluída', 'Eight rallies': 'Oito ralis', 'twenty-four stages': 'vinte e quatro etapas', 'You won the title': 'Você ganhou o título', 'Final standings': 'Classificação final',
  'Every country, every surface, quicker than all seven rivals. The gold medals are still out there if you want them.': 'Todos os países, todos os pisos, mais rápido que os sete rivais. As medalhas de ouro ainda estão lá, se você quiser.',
  'The season is run. Improve any rally result to climb the table and take the title.': 'A temporada acabou. Melhore o resultado de qualquer rali para subir na tabela e conquistar o título.',
  'Wrong way': 'Contramão', 'Reset': 'Resetar', 'GO': 'JÁ', 'Car reset': 'Carro reposicionado', 'Steady camera': 'Câmera estável', 'Tight camera': 'Câmera colada', 'Fixed camera': 'Câmera fixa',
  'Progress erased': 'Progresso apagado', 'Full screen is not available here': 'Tela cheia não disponível aqui', 'Progress loaded from your account': 'Progresso carregado da sua conta', 'Recovered +3s': 'Recuperado +3s', 'Recovered': 'Recuperado',
  'Laying out the stage': 'Montando a etapa', 'Stacking the scenery': 'Empilhando o cenário', 'Painting the ground': 'Pintando o chão', 'Back': 'Voltar', 'Previous car': 'Carro anterior', 'Next car': 'Próximo carro',
  'BONUS': 'BÔNUS', 'Locked': 'Bloqueado', 'Bonus stage': 'Etapa bônus',
  'Finish Rali Brasil to unlock': 'Termine o Rali Brasil para liberar',
  'Narrow mountain climb packed with hairpins, stone parapets and cliff drops.': 'Subida de serra estreita cheia de grampos seguidos, mureta de pedra e penhasco.',
  'Bonus stage unlocked: Serra do Rastro.': 'Etapa bônus liberada: Serra do Rastro.',
  'Car wrecked!': 'Carro destruído!',
  'Too much damage to continue the stage.': 'Dano excessivo para continuar a etapa.',
  'Integrity': 'Integridade',
};
const PT_RX = [
  [/^Top (\d+) in (.+)$/, m => 'Top ' + m[1] + ': ' + tcore(m[2])],
  [/^Finish top (\d+) in (.+)$/, m => 'Termine no top ' + m[1] + ': ' + tcore(m[2])],
  [/^(Classification|Season standings) after (\d+) of (\d+) (stages|rallies)$/, m => tcore(m[1]) + ' após ' + m[2] + ' de ' + m[3] + (m[4] === 'stages' ? ' etapas' : ' ralis')],
  [/^P(\d+) of (\d+)$/, m => 'P' + m[1] + ' de ' + m[2]],
  [/^P(\d+) in the championship$/, m => 'P' + m[1] + ' no campeonato'],
  [/^bronze is (.+)$/, m => 'bronze: ' + m[1]],
  [/^New best (.+)$/, m => 'Novo recorde ' + m[1]],
  [/^(.+) off your best$/, m => m[1] + ' do seu recorde'],
  [/^Next: (\w+) at (.+)$/, m => 'Próxima: ' + tcore(m[1]) + ' em ' + m[2]],
  [/^includes (\d+)s of penalties$/, m => 'inclui ' + m[1] + 's de penalidade'],
  [/^([\d.,]+) credits$/, m => m[1] + ' créditos'],
  [/^([\d.,]+) short$/, m => 'faltam ' + m[1]],
  [/^Split (\d+)$/, m => 'Parcial ' + m[1]],
  [/^Paint (\d+)$/, m => 'Pintura ' + m[1]],
  [/^(left|right)( long)?( hairpin| square)?$/, m => [m[1] === 'left' ? 'esquerda' : 'direita', m[2] ? 'longa' : '', m[3] === ' hairpin' ? 'grampo' : m[3] ? '90°' : ''].filter(Boolean).join(' ')],
  [/^(.+) classified: P(\d+) of (\d+)\.$/, m => tcore(m[1]) + ': classificado em P' + m[2] + ' de ' + m[3] + '.'],
  [/^(.+) is (?:now )?open\.$/, m => 'Liberado: ' + tcore(m[1]) + '.'],
  [/^You need (?:a )?top[ -](\d+)(?: finish)? to open (.+)\.$/, m => 'Você precisa ficar no top ' + m[1] + ' para liberar: ' + tcore(m[2]) + '.'],
  [/^You are up to P(\d+)\.$/, m => 'Você subiu para P' + m[1] + '.'],
  [/^A top-(\d+) result opens the next country\.$/, m => 'Ficar no top ' + m[1] + ' libera o próximo país.'],
  [/^(.+) P(\d+)$/, m => tcore(m[1]) + ' P' + m[2]],
  [/^\/(\d+) stages$/, m => '/' + m[1] + ' etapas'],
];
function tcore(s) {
  if (Object.prototype.hasOwnProperty.call(PT, s)) return PT[s];
  if (s.indexOf(' · ') >= 0) return s.split(' · ').map(tcore).join(' · ');
  const p = s.split(/\.\s+/);
  if (p.length > 1) return p.map((x, i) => tcore(i < p.length - 1 ? x + '.' : x)).join(' ');
  for (const r of PT_RX) { const m = s.match(r[0]); if (m) return r[1](m); }
  return s;
}
function T(s) {
  if (LANG !== 'pt' || s == null) return s;
  const m = String(s).match(/^(\s*)([\s\S]*?)(\s*)$/);
  return m[2] ? m[1] + tcore(m[2]) + m[3] : s;
}
function escHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
function translateDom(root) {
  if (!root) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { if (n._en === undefined) n._en = n.nodeValue; n.nodeValue = T(n._en); }
  root.querySelectorAll('[aria-label]').forEach(el => { if (el._enA === undefined) el._enA = el.getAttribute('aria-label'); el.setAttribute('aria-label', T(el._enA)); });
}
// ---------- maths ----------
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sign = v => v < 0 ? -1 : v > 0 ? 1 : 0;
function angDiff(a, b) { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return d; }
function smooth(t) { return t * t * (3 - 2 * t); }

// ---------- seeded random ----------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// integer hash of 2 ints -> uint32
function hash2(x, y, s) {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
const hashf = (x, y, s) => hash2(x, y, s) / 4294967296;
// smooth value noise 0..1
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) / 4294967296;
}
function fbm(x, y, s, oct) {
  let v = 0, amp = 0.5, tot = 0;
  for (let i = 0; i < oct; i++) { v += vnoise(x, y, s + i * 101) * amp; tot += amp; x *= 2.03; y *= 2.03; amp *= 0.5; }
  return v / tot;
}

// ---------- colour ----------
function hex(c) { // '#rrggbb' or number -> number
  if (typeof c === 'number') return c;
  if (c.length === 4) return parseInt(c[1] + c[1] + c[2] + c[2] + c[3] + c[3], 16);
  return parseInt(c.slice(1), 16);
}
function shadeCol(c, f) {
  let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  if (f <= 1) { r *= f; g *= f; b *= f; }
  else { const t = f - 1; r += (255 - r) * t; g += (255 - g) * t; b += (255 - b) * t; }
  return (clamp(r | 0, 0, 255) << 16) | (clamp(g | 0, 0, 255) << 8) | clamp(b | 0, 0, 255);
}
function mixCol(a, b, t) {
  t = clamp(t, 0, 1);
  const r = clamp(lerp((a >> 16) & 255, (b >> 16) & 255, t) | 0, 0, 255);
  const g = clamp(lerp((a >> 8) & 255, (b >> 8) & 255, t) | 0, 0, 255);
  const bl = clamp(lerp(a & 255, b & 255, t) | 0, 0, 255);
  return (r << 16) | (g << 8) | bl;
}
function cssCol(c, a) {
  c = (c >>> 0) & 0xffffff;
  if (a === undefined) return '#' + c.toString(16).padStart(6, '0');
  return 'rgba(' + ((c >> 16) & 255) + ',' + ((c >> 8) & 255) + ',' + (c & 255) + ',' + a + ')';
}
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function fmtTime(t, short) {
  if (t == null || !isFinite(t)) return '--:--.--';
  const cs = Math.round(Math.max(0, t) * 100), m = Math.floor(cs / 6000), s = (cs % 6000) / 100;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
}
function fmtDelta(d) { return (d < 0 ? '-' : '+') + Math.abs(d).toFixed(2); }
