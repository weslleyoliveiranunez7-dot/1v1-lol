import { createEndpoint, createRouter, defineRoom, defineServer, matchMaker } from 'colyseus';
import { MAX_JOGADORES, SERVIDORES } from '../../shared/src/index.ts';
import { WorldRoom } from './rooms/WorldRoom.ts';
import { CICLO } from './world/ciclo.ts';

const porta = Number(process.env.PORT) || 2567;
const servidor = defineServer({
  rooms: { mundo: defineRoom(WorldRoom) },
  routes: createRouter({
    servidores: createEndpoint('/servidores', { method: 'GET' }, async () => {
      const salas = await matchMaker.query({ name: 'mundo' });
      return SERVIDORES.map(id => {
        const s = salas.find(r => r.metadata?.id === id);
        return { id, ciclo: CICLO, sala: s?.roomId ?? null, jogadores: s?.clients ?? 0, max: MAX_JOGADORES };
      });
    }),
  }),
});
await servidor.listen(porta);
for (const id of SERVIDORES) await matchMaker.createRoom('mundo', { id });
console.log(`Servidor na porta ${porta}`);
console.log(process.env.SUPABASE_SECRET_KEY && process.env.SUPABASE_URL ? 'Progresso: salvando no banco' : 'Progresso: NÃO está sendo salvo (faltam os segredos)');
