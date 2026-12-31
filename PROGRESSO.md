# Grade Arena (1v1-lol): progresso

## Arquivos
- index.html: jogo (Three.js r128 via CDN)
- rede.js: lobby, salas e partidas de até 8 jogadores (PeerJS)
- som.js: efeitos sonoros
- opcoes.js: sensibilidade e qualidade gráfica

## Feito
- Sons de tiro, construção, acerto e dano
- Menu de opções; movimento e animações mais suaves
- Lobby: nome, sala pública (6 vagas) ou privada (código), lista de salas, treino com bots
- Rodadas: último vivo vence; 5 rodadas vencem a partida; eliminado assiste; quem chega no meio espera
- Nomes e cores por jogador, placar; tiro de 12 do rival com som certo
- Lógica testada em simulação com 3 jogadores (sem navegador nem rede real)

## Falta
- Testar em aparelhos reais (lobby, conexão, 3+ jogadores, tela pequena)
- Se o dono sair, a sala fecha (não há troca de dono)
- Pose de pulo nos rivais

## Para continuar em outra IA
Envie index.html, rede.js, som.js, opcoes.js e este arquivo.
