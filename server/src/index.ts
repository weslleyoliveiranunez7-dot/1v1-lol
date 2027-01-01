import { defineRoom, defineServer } from 'colyseus';
import { WorldRoom } from './rooms/WorldRoom.ts';

const porta = Number(process.env.PORT) || 2567;
const servidor = defineServer({ rooms: { mundo: defineRoom(WorldRoom) } });
await servidor.listen(porta);
console.log(`Servidor na porta ${porta}`);
