# Battlegrounds (1v1-lol): progresso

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

## Para continuar em outra IA
Envie index.html, rede.js, som.js, opcoes.js e este arquivo.

## Atualização: HUD e picareta
- HUD novo (minimapa, vida, abates, barra de itens, botões redondos)
- Peças só são destruídas por tiro ou picareta
- Botão de editar perto da parede; parede em 6 partes (3x2)
- Falta testar no aparelho
- Modelos novos do personagem, rifle, 12 e picareta
- Menu novo com logo e telas de carregamento
- Logo e 3 telas de carregamento do autor em img/ (enviar a pasta junto)

## Atualização: fluidez e movimentos
- Aceleração/freio, menos controle no ar, correr (joystick até o fim para a frente, ou Shift)
- Pulo com tolerância (antes de pousar e logo após a beirada)
- Câmera suaviza a altura, não atravessa peças e abre ao correr
- Animação de corrida, pulo, queda e respiração (rivais também)
- Falta: testar no aparelho

## Atualização: agachar, deslizar, escalar
- Botão ⤓ ou tecla C: agacha; correndo, desliza
- Escalar parede: pular e continuar indo para a frente
- Rivais mostram a pose e a área de acerto diminui
- Falta: testar no aparelho e em partida com 2+ jogadores

## Atualização: trampolim
- Item "Pulo" na barra (tecla 8): piso que lança cerca de dois andares
- Falta testar no aparelho e online

## Atualização: animação do corpo
- Braços balançam; coice no tiro, golpe da picareta, recarga e troca de arma
- Armas fora de uso ficam nas costas (rivais também veem)
- Falta conferir posições das armas no aparelho

## Atualização: HUD
- Visual novo e editor (botão HUD): arrastar, tamanho, transparência, HUD 1/2
- hud.js é novo; incluir ao continuar. Falta testar no aparelho

## Atualização: lobby
- palco.js (novo): personagens 3D no lobby, amigos ao lado; dono da sala toca em COMEÇAR
- Convite por link/código; Loja e Passe marcados como em breve; volta ao lobby no fim da partida
- Falta testar com 2+ aparelhos

## Atualização: 1ª pessoa
- Botão 1ª/3ª ou tecla V; mostra braços e armas; escolha fica salva
- Falta ajustar posição das armas no aparelho

## Atualização: hitbox e queda
- Cabeça x2, tronco x1, pernas x0,75; área de acerto segue o agachamento
- Queda acima de uns 7 m tira vida; trampolim protege
- Falta testar em partida

## Atualização: combate
- combate.js (novo): 1ª pessoa refeita, mira/luneta, inspeção (F ou 🔍), efeitos de capa
- Sniper (tecla 9) e escopeta com 8 balins
- Melhor de 5: 3 rodadas vencem a partida (não vale no treino)
- Falta testar no aparelho e com 2+ jogadores

## Atualização: turnos e replay
- turnos.js (novo): contagem 3-2-1 por rodada, rodada decisiva e replay do abate que fecha a rodada
- No treino, cada abate tem replay (botão Pular)
- Falta testar no aparelho e com 2+ jogadores

## Atualização: HUD minimalista
- hud.js refeito: botões transparentes só com ícones, cada um editável; tiro também à esquerda
- Botão de tiro coloca peça quando uma construção está selecionada

## Atualização: HUD com cartões de armas
- Armas em cartões com munição, barra Vivos/Abates, menu na engrenagem, HP embaixo
- Correr (travado), pular e agachar juntos na borda direita; editor com transparência e tamanho

## Atualização: visual
- visual.js (novo): grama 3D com vento, céu, árvores, pedras e nuvens; lobby novo
- Personagem remodelado; replay com câmera suave, tiro em câmera lenta, onda de impacto e barra
- Falta testar no aparelho

## Atualização: construção e movimento
- avancado.js (novo): caixa instantânea (Q), esquiva (X), pulo duplo e impulso na parede, edições Porta/Janela/Mureta
- Falta testar no aparelho e online

## Atualização: arsenal
- arsenal.js (novo): cores por arma, adesivos JPG/PNG, inventário e presets (salvos no aparelho)
- Rivais ainda não veem as personalizações. Falta testar no aparelho

## Atualização: polimento
- Grama se ajusta ao FPS; memória liberada no replay e no arsenal
- Lobby, arsenal e treino abriram sem erro de script com 3D simulado; falta testar no aparelho

## Atualização: regeneração, troca de dono e skins
- Vida volta 1 ponto a cada 2 s
- Se o dono sair, outro jogador assume com o mesmo código; placar mantido, rodada recomeça
- Rivais veem cores e adesivos das armas (o replay ainda não)
- Falta testar com 2+ aparelhos

## Atualização: loja
- loja.js (novo): vender e comprar armas personalizadas entre jogadores da mesma sala
- Moedas: começa com 100, +20 por abate, +50 por rodada (salvas no aparelho, dá para trapacear sem servidor)
- Falta testar com 2+ aparelhos

## Atualização: mãos e butterfly
- Luvas com dedos (cor no Arsenal), inclinação ao andar de lado, reação ao pulo
- Butterfly na 1ª pessoa no lugar da picareta: giro ao sacar, exibição no F/🔍, corte ao atacar
- Rivais ainda veem a picareta. Próximo: loja com servidor. Falta testar no aparelho

## Atualização: loja com servidor
- supabase.sql, config.js, loja-online.js; ver COMO-LIGAR-A-LOJA.md
- Moedas de partida não são verificadas pelo servidor (limite de 600 por dia)
- Nada testado em um Supabase real

## Atualização: 1ª pessoa e modelos realistas
- Jogo só em 1ª pessoa (botão 1ª/3ª oculto)
- modelos.js (novo): braços, mãos e armas (fuzil, escopeta, sniper) refeitos; cor da luva segue no Arsenal
- Testado só com script, sem render; falta conferir no aparelho

## Atualização: personagens
- personagem.js (novo): esqueleto, músculos, cabeça esculpida, cabelo, normais, pele, decalques, ragdoll; bots usam o personagem
- Falta testar no aparelho
