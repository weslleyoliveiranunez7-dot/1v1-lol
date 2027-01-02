// Recursos do mundo. Cliente e servidor usam a mesma regra para escolher o alvo.
import type { Objeto } from './worldgen.ts';

export const RECURSOS = {
  arvore: { item: 'madeira', porGolpe: 5, golpes: 8, volta: 300 },
  rocha: { item: 'pedra', porGolpe: 4, golpes: 8, volta: 300 },
  metal: { item: 'minerio_metal', porGolpe: 3, golpes: 6, volta: 420 },
} as const;
export const ALCANCE_BATER = 3;
export const INTERVALO_BATER = .6; // segundos

export const chaveObjeto = (o: Objeto) => `${o.x},${o.z}`;

// o recurso mais próximo, ao alcance e à frente do jogador
export function alvoNaFrente(perto: Objeto[], x: number, z: number, yaw: number, esgotado: (chave: string) => boolean) {
  let alvo: Objeto | null = null, menor = ALCANCE_BATER;
  for (const o of perto) {
    if (!Object.hasOwn(RECURSOS, o.tipo) || esgotado(chaveObjeto(o))) continue;
    const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz);
    // colado no objeto a direção não importa
    if (d > menor || (d > 1 && (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d < .3)) continue;
    alvo = o;
    menor = d;
  }
  return alvo;
}
