// Regras de sobrevivência. Só o servidor calcula; o cliente apenas mostra.
import type { Objeto, Status } from '../../../shared/src/index.ts';
import { adicionar, type Inventario } from './inventory.ts';

export const FRUTAS_POR_ARBUSTO = 3;

export const FOME_POR_S = 100 / 3600;  // zera em 60 min
export const SEDE_POR_S = 100 / 2400;  // zera em 40 min
export const DANO_VAZIO = .5;          // vida por segundo, para cada barra zerada
export const BEBER_POR_S = 8;
export const ALCANCE_COLHER = 2.5;
export const VOLTA_ARBUSTO = 60;       // segundos

export const statusCheio = (): Status => ({ vida: 100, fome: 100, sede: 100 });
const prender = (n: number) => Math.max(0, Math.min(100, n));

// sem regeneração automática de vida
export function sobreviver(s: Status, segundos: number, bebendo: boolean) {
  if (s.vida <= 0) return;
  s.fome = prender(s.fome - FOME_POR_S * segundos);
  s.sede = prender(s.sede - SEDE_POR_S * segundos + (bebendo ? BEBER_POR_S * segundos : 0));
  const zeradas = (s.fome === 0 ? 1 : 0) + (s.sede === 0 ? 1 : 0);
  s.vida = prender(s.vida - zeradas * DANO_VAZIO * segundos);
}
export function alimentar(s: Status) {
  s.fome = prender(s.fome + 15);
  s.sede = prender(s.sede + 5);
}
// velocidade de queda no impacto; um pulo chega a ~10, uns 7 m de queda a ~20
export const danoQueda = (velocidade: number) => Math.max(0, Math.round((velocidade - 19) * 6));

// arbustos colhidos, compartilhados por todo o mundo
export class Arbustos {
  private colhidos = new Map<string, number>();

  colher(s: Status, inv: Inventario, x: number, z: number, perto: Objeto[], agora: number): string {
    if (s.vida <= 0) return '';
    const alvo = perto.filter(o => o.tipo === 'arbusto' && Math.hypot(o.x - x, o.z - z) <= ALCANCE_COLHER)
      .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    if (!alvo.length) return 'Nenhum arbusto por perto';
    const livre = alvo.find(o => (this.colhidos.get(`${o.x},${o.z}`) ?? 0) <= agora);
    if (!livre) return 'Arbusto vazio';
    // mochila cheia não gasta o arbusto
    if (!adicionar(inv, 'frutas', FRUTAS_POR_ARBUSTO)) return 'Mochila cheia';
    this.colhidos.set(`${livre.x},${livre.z}`, agora + VOLTA_ARBUSTO);
    return `+${FRUTAS_POR_ARBUSTO} frutas`;
  }
}
