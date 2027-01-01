# Auditoria e plano: Battlegrounds → survival multiplayer

Data: 01/01/2027. Base: `1v1-lol-main.zip`. **Nenhum arquivo original foi alterado.**

## 1. O que existe hoje

- Jogo web em JavaScript puro, com Three.js r128 (CDN). Sem build, `package.json` ou testes. O ZIP não traz histórico Git.
- Multiplayer P2P com PeerJS: até 8 jogadores, 6 salas públicas, e o navegador do dono da sala faz o papel de servidor.
- Loja opcional no Supabase (PostgreSQL). `config.js` já está preenchido.
- Jogo em 1ª pessoa, em mapa plano de 400×400, com construção em grade, armas, bots, times, replay, editor de HUD e arsenal.
- Um único arquivo TypeScript (`mo.ts`), que gera `mo.js`.

### Verificações feitas
- `node --check` nos 16 arquivos `.js`: todos sem erro de sintaxe.
- `mo.ts` compilado e comparado com `mo.js`, ignorando espaços: iguais.
- **Não testado:** o jogo não foi executado (sem navegador 3D nem rede aqui). "Funciona" abaixo significa "está implementado no código".

## 2. Problemas encontrados

### Arquitetura
- Tudo é global e a ordem dos `<script>` importa.
- Vários arquivos reescrevem funções de outros (`construir`, `atirar`, `editar`, `pular`, `criarBoneco`, `risco`, `sofrerQueda`).
- Os braços de 1ª pessoa são criados em `combate.js`, substituídos em `modelos.js` e substituídos de novo em `mo.js`.
- `index.html` mistura interface, mundo, física, construção, armas e personagem.
- `opcoes.js` **não é carregado** pelo `index.html` (código morto).
- A 3ª pessoa está desativada, mas parte do código continua lá.
- Há duas lojas: `loja.js` (sala) é sobrescrita por `loja-online.js` (Supabase).
- O chão é plano em altura zero. Terreno com relevo exige refazer física e colisão.
- O limite é de 600 peças no mundo todo, pouco para um survival.

### Segurança (por leitura do código)
- O dono da sala tem controle total sobre a partida.
- Posição, acerto, dano de queda e peças vêm do cliente. Dá para teleportar, acertar sem mirar ou apagar qualquer peça.
- Loja: `ganhar()` pode ser chamada pelo console, até o limite diário.
- Loja: cada conta anônima nova começa com 100 moedas, que podem ser transferidas comprando ofertas da conta principal.
- A chave `sb_publishable_...` no frontend é do tipo público e o RLS está ativado. Nunca coloque ali a `service_role`.

## 3. Classificação

| Arquivo / sistema | Decisão | Observação |
|---|---|---|
| `som.js` | MANTER | Áudio gerado por código, isolado |
| `img/` | MANTER | Confirmar autoria; o logo muda se o nome mudar |
| Grade de construção e edição (`index.html`, `avancado.js`) | MODIFICAR | Boa base; validar no servidor e separar por chunk |
| Movimento e física (`index.html`) | MODIFICAR | Mover para `shared/`, com relevo |
| Armas e combate (`index.html`, `combate.js`) | MODIFICAR | Dano e cadência decididos no servidor |
| `hud.js` | MODIFICAR | Reaproveitar editor e controles de toque |
| `personagem.js`, `modelos.js`, `mo.ts` | MODIFICAR | Unificar e criar nível de detalhe para celular |
| `visual.js` | MODIFICAR | Virar a vegetação e o céu dos biomas |
| `arsenal.js`, `palco.js`, `turnos.js` | MODIFICAR (depois) | Cosméticos, lobby e câmera; fora do núcleo inicial |
| `supabase.sql`, `loja-online.js`, `config.js` | MODIFICAR | Reaproveitar Postgres e autenticação; loja fica pausada no plano |
| `rede.js` | REMOVER após a etapa 4 | Substituído pelo Colyseus; regras de dano servem de referência |
| `loja.js` | REMOVER (proposta) | Moedas locais, sem validação |
| `opcoes.js` | REMOVER ou religar | Hoje não faz nada |
| `mo.js` | REMOVER após a etapa 2 | Passa a ser gerado pelo build |
| Servidor, mundo, sobrevivência, inventário, coleta, crafting, baús, NPCs, loot, grupos, eventos, wipe, admin | CRIAR | |

## 4. Limpeza segura

1. Antes de tudo: `git tag legado-v1` e `git switch -c survival`.
2. Criar a estrutura nova **ao lado** do jogo atual, que continua na raiz.
3. Migrar um módulo por vez e testar.
4. Remover um arquivo só quando `grep` não mostrar uso, o substituto passar nos testes e você aprovar.

## 5. Estrutura proposta

```
/                  jogo atual (intocado até haver paridade)
client/            Vite + TypeScript + Three.js
  src/{core,net,world,player,building,combat,ui,audio,assets}
server/            Node + TypeScript + Colyseus
  src/{rooms,systems,world,db,admin}
  migrations/
shared/            tipos, constantes, colisão, regras puras
docs/
PROJECT_MEMORY.txt
```

Publicação: GitHub Actions leva o jogo atual para `/` e o novo para `/novo/` no GitHub Pages. O backend vai para uma hospedagem em São Paulo, com HTTPS/WSS.

## 6. Etapas

Cada etapa termina com testes, atualização do `PROJECT_MEMORY.txt` e espera pela sua autorização.

### Etapa 1: Fundação
1. **Objetivo:** preparar a estrutura sem mudar o jogo.
2. **Sistemas:** build, testes, publicação.
3. **Criar:** `package.json` (workspaces), `client/`, `server/`, `shared/`, configs TS, workflow do Pages.
4. **Modificar:** `PROJECT_MEMORY.txt`.
5. **Remover:** nada.
6. **Dependências:** Git, Node LTS.
7. **Implementação:** monorepo, versões fixadas, lint e teste.
8. **Testes:** instalação limpa, typecheck, teste mínimo, jogo antigo abrindo.
9. **Aprovação:** tudo passa e o jogo antigo segue igual.
10. **Resultado:** base pronta.

### Etapa 2: Núcleo do cliente (A)
1. **Objetivo:** andar e olhar no cliente novo.
2. **Sistemas:** renderização, controles, física, som.
3. **Criar:** `client/src/{core,player,audio}`, `shared/movement.ts`.
4. **Modificar:** configs.
5. **Remover:** nada.
6. **Dependências:** etapa 1, Three.js via npm.
7. **Implementação:** portar movimento, toque, câmera e som, sem funções globais.
8. **Testes:** unidade do movimento; PC e celular.
9. **Aprovação:** controle equivalente ao atual e FPS estável no seu celular.
10. **Resultado:** cliente modular.

### Etapa 3: Servidor autoritativo (A)
1. **Objetivo:** jogadores se movendo no mesmo mundo.
2. **Sistemas:** Colyseus, sincronização, predição.
3. **Criar:** `server/src/rooms/WorldRoom.ts`, `shared/protocol.ts`, `client/src/net`.
4. **Modificar:** movimento do cliente.
5. **Remover:** nada.
6. **Dependências:** etapa 2, hospedagem de teste.
7. **Implementação:** cliente envia comandos; servidor calcula posição.
8. **Testes:** 20 bots, posições inválidas, 2 aparelhos.
9. **Aprovação:** teleporte e velocidade falsa recusados.
10. **Resultado:** multiplayer real.

### Etapa 4: Central de servidores (B)
1. **Objetivo:** BR-001 a BR-004 independentes.
2. **Sistemas:** lista, matchmaking, lotação, ping, reconexão.
3. **Criar:** `client/src/ui/servers.ts`, `server/src/config/servers.ts`.
4. **Modificar:** `WorldRoom.ts`.
5. **Remover:** nada (o PeerJS segue no jogo antigo).
6. **Dependências:** etapa 3.
7. **Implementação:** limite de 20, vaga reservada na queda, identidade provisória.
8. **Testes:** 21º jogador, queda de rede, isolamento entre mundos.
9. **Aprovação:** os quatro aparecem com dados reais.
10. **Resultado:** servidores públicos.

### Etapa 5: Contas e persistência
1. **Objetivo:** salvar progresso por conta, mundo e ciclo.
2. **Sistemas:** autenticação, PostgreSQL, autosave, backup.
3. **Criar:** `server/src/db`, `server/migrations`, script de backup.
4. **Modificar:** entrada na sala.
5. **Remover:** nada.
6. **Dependências:** etapa 4, Supabase ou outro Postgres.
7. **Implementação:** chave `(mundo, ciclo, conta)`, segredos só no servidor.
8. **Testes:** reiniciar servidor, restaurar backup.
9. **Aprovação:** nada se perde nem vaza entre mundos.
10. **Resultado:** persistência. Redis não entra ainda.

### Etapa 6: Mapa e chunks (C)
1. **Objetivo:** mundo grande com biomas.
2. **Sistemas:** geração por semente, relevo, água, áreas de interesse.
3. **Criar:** `shared/worldgen`, `client/src/world`, `server/src/world`.
4. **Modificar:** colisão.
5. **Remover:** nada.
6. **Dependências:** etapa 5.
7. **Implementação:** carregar e sincronizar só chunks próximos.
8. **Testes:** mesma semente gera o mesmo mapa; memória ao viajar.
9. **Aprovação:** sem travar no celular alvo.
10. **Resultado:** praias, florestas, montanhas, rios, lagos e zonas perigosas.

### Etapa 7: Sobrevivência (D)
1. **Objetivo:** vida, fome, sede, morte e renascimento.
2. **Sistemas:** status e HUD.
3. **Criar:** `server/src/systems/survival.ts`, UI de status.
4. **Modificar:** banco e HUD.
5. **Remover:** regeneração automática no cliente novo.
6. **Dependências:** etapa 6.
7. **Implementação:** tudo calculado no servidor.
8. **Testes:** relógio simulado, reconexão.
9. **Aprovação:** valores corretos e persistidos.
10. **Resultado:** sobrevivência básica.

### Etapa 8: Inventário (E)
1. **Objetivo:** itens, pilhas e barra rápida.
2. **Sistemas:** catálogo, inventário, UI.
3. **Criar:** `shared/items.ts`, `server/src/systems/inventory.ts`, UI.
4. **Modificar:** barra de itens e banco.
5. **Remover:** nada.
6. **Dependências:** etapa 7.
7. **Implementação:** operações atômicas no servidor.
8. **Testes:** duplicação, pacotes repetidos, toque.
9. **Aprovação:** impossível criar ou duplicar item.
10. **Resultado:** inventário persistente.

### Etapa 9: Coleta (F)
1. **Objetivo:** coletar madeira, pedra, metal e comida.
2. **Sistemas:** nós de recurso, ferramentas, reaparecimento.
3. **Criar:** `server/src/systems/gathering.ts`, modelos.
4. **Modificar:** chunks e picareta.
5. **Remover:** nada.
6. **Dependências:** etapa 8.
7. **Implementação:** servidor valida distância e cadência.
8. **Testes:** coleta simultânea, persistência.
9. **Aprovação:** cada recurso é entregue uma vez.
10. **Resultado:** economia de recursos.

### Etapa 10: Crafting (G)
1. **Objetivo:** fabricar ferramentas e equipamentos.
2. **Sistemas:** receitas, fila, bancada.
3. **Criar:** `shared/recipes.ts`, `server/src/systems/crafting.ts`, UI.
4. **Modificar:** inventário.
5. **Remover:** nada.
6. **Dependências:** etapas 8 e 9.
7. **Implementação:** consumo e entrega numa só operação.
8. **Testes:** falta de material, inventário cheio, queda.
9. **Aprovação:** sem perda nem duplicação.
10. **Resultado:** progressão.

### Etapa 11: Construção (H)
1. **Objetivo:** bases com custo, dano e permissão.
2. **Sistemas:** grade, editar, portas, armário de permissão.
3. **Criar:** `shared/building.ts`, `server/src/systems/building.ts`.
4. **Modificar:** peças e edição portadas do código atual.
5. **Remover:** limite global de 600 no cliente novo.
6. **Dependências:** etapas 6 e 8.
7. **Implementação:** suporte estrutural, limite por chunk, dono da peça.
8. **Testes:** sobreposição, alcance, permissão, carga.
9. **Aprovação:** sem construir ou remover indevidamente.
10. **Resultado:** bases persistentes.

### Etapa 12: Armazenamento (I)
1. **Objetivo:** baús.
2. **Sistemas:** contêineres e permissões.
3. **Criar:** `server/src/systems/storage.ts`, UI.
4. **Modificar:** inventário e construção.
5. **Remover:** nada.
6. **Dependências:** etapa 11.
7. **Implementação:** transferências transacionais.
8. **Testes:** dois jogadores no mesmo baú.
9. **Aprovação:** sem duplicação.
10. **Resultado:** armazenamento seguro.

### Etapa 13: Combate e PvP (J)
1. **Objetivo:** armas, munição e morte com loot.
2. **Sistemas:** dano, hitbox, compensação de lag.
3. **Criar:** `server/src/systems/combat.ts`, `client/src/combat`.
4. **Modificar:** modelos e efeitos portados.
5. **Remover:** nada.
6. **Dependências:** etapas 8 e 11.
7. **Implementação:** servidor faz o raycast e controla cadência.
8. **Testes:** tiro através de parede, munição falsa, latência.
9. **Aprovação:** acertos validados no servidor.
10. **Resultado:** PvP e bases atacáveis.

### Etapa 14: Animais e NPCs (K)
1. **Objetivo:** fauna e inimigos.
2. **Sistemas:** IA, aparecimento.
3. **Criar:** `server/src/systems/npc.ts`, modelos.
4. **Modificar:** combate.
5. **Remover:** bots cilíndricos no cliente novo.
6. **Dependências:** etapa 13.
7. **Implementação:** IA ativa só perto de jogadores.
8. **Testes:** custo de CPU com 20 jogadores.
9. **Aprovação:** tick dentro do orçamento.
10. **Resultado:** mundo vivo.

### Etapa 15: Loot (L)
1. **Objetivo:** caixas e recursos raros.
2. **Sistemas:** tabelas de drop.
3. **Criar:** `shared/loot.ts`, `server/src/systems/loot.ts`.
4. **Modificar:** pontos de interesse.
5. **Remover:** nada.
6. **Dependências:** etapas 8 e 14.
7. **Implementação:** sorteio no servidor.
8. **Testes:** distribuição e abertura simultânea.
9. **Aprovação:** um prêmio por caixa.
10. **Resultado:** motivo para explorar.

### Etapa 16: Grupos (M)
1. **Objetivo:** convites e equipes.
2. **Sistemas:** grupos, permissões, fogo amigo.
3. **Criar:** `server/src/systems/groups.ts`, UI.
4. **Modificar:** combate, construção.
5. **Remover:** times BOPE/Facção no cliente novo.
6. **Dependências:** etapas 11 e 13.
7. **Implementação:** grupo por mundo e ciclo.
8. **Testes:** convite, saída, reconexão.
9. **Aprovação:** permissões corretas.
10. **Resultado:** cooperação.

### Etapa 17: Eventos (N)
1. **Objetivo:** eventos do mundo.
2. **Sistemas:** agenda, avisos, loot especial.
3. **Criar:** `server/src/systems/events.ts`.
4. **Modificar:** mapa.
5. **Remover:** nada.
6. **Dependências:** etapa 15.
7. **Implementação:** começar por um suprimento aéreo.
8. **Testes:** relógio simulado, reinício.
9. **Aprovação:** evento não duplica.
10. **Resultado:** disputa por recompensas.

### Etapa 18: Wipe (O)
1. **Objetivo:** ciclo de 7 dias.
2. **Sistemas:** agenda, backup, ciclo.
3. **Criar:** `server/src/systems/wipe.ts`.
4. **Modificar:** banco e lista de servidores.
5. **Remover:** nada.
6. **Dependências:** etapas 5 a 17.
7. **Implementação:** bloquear entradas, salvar, fazer backup, validar restauração, criar ciclo. Os dados antigos não são apagados na hora.
8. **Testes:** só em banco descartável, com falha em cada passo.
9. **Aprovação:** contas, bans e estatísticas preservados; falha não perde dados.
10. **Resultado:** wipe seguro e repetível.

### Etapa 19: Administração e segurança (P)
1. **Objetivo:** moderar e proteger.
2. **Sistemas:** bans, logs, limite de mensagens.
3. **Criar:** `server/src/admin`.
4. **Modificar:** autenticação e salas.
5. **Remover:** nada.
6. **Dependências:** etapa 5 (validações e limites entram desde a 3).
7. **Implementação:** papéis de admin e auditoria.
8. **Testes:** acesso sem permissão, flood.
9. **Aprovação:** ban persiste entre ciclos.
10. **Resultado:** operação controlada.

### Etapa 20: Produção
1. **Objetivo:** lançar com estabilidade.
2. **Sistemas:** monitoramento, carga, backups, publicação.
3. **Criar:** Dockerfile, guias de operação.
4. **Modificar:** workflow do Pages.
5. **Remover:** jogo antigo, `rede.js` e lojas, só com sua aprovação.
6. **Dependências:** todas.
7. **Implementação:** alertas e restauração ensaiada.
8. **Testes:** 4 × 20 jogadores por várias horas.
9. **Aprovação:** metas de FPS, ping e tick atingidas.
10. **Resultado:** lançamento.

## 7. Riscos e dependências

- **Escopo:** é um jogo grande. O primeiro marco jogável útil vai até a etapa 11.
- **Celular:** personagens detalhados e 20 jogadores podem derrubar o FPS. Medir desde a etapa 2.
- **Custo:** servidor e banco em produção provavelmente serão pagos. Conferir preços na etapa 3.
- **Persistência:** sem login recuperável, limpar o navegador perde a conta.
- **Nome e marca:** "1v1-lol" é o nome de outro jogo, e "BOPE" é uma unidade policial real. Recomendo trocar antes de divulgar. Do Rust, usar só a inspiração, sem copiar arte, nomes ou mapas.
- **Autoria:** não há arquivo de licença. Confirme que o código e as imagens são seus.
- **Testes:** não existe nenhum automatizado hoje.

## 8. O que preciso de você

1. Autoriza a **etapa 1**?
2. O jogo segue só em 1ª pessoa? (Minha suposição: sim.)
3. A loja atual pode ficar fora até o survival funcionar? (Minha sugestão: sim.)
