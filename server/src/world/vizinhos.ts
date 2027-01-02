import type { Jogadores } from '../../../shared/src/index.ts';
import type { Jogador } from '../systems/jogador.ts';

export const ALCANCE = 220; // um pouco além do que o cliente desenha

export function fotoPara(jogadores: Map<string, Jogador>, eu: string): Jogadores {
  const foto: Jogadores = {}, meu = jogadores.get(eu);
  if (!meu) return foto;
  for (const [id, j] of jogadores)
    if (id === eu || Math.hypot(j.e.x - meu.e.x, j.e.z - meu.e.z) <= ALCANCE)
      foto[id] = {
        e: j.e, yaw: j.yaw, ack: j.ack, nome: j.nome, morto: j.morto,
        ...(id === eu && { s: j.s, bebendo: j.bebendo }),
      };
  return foto;
}
