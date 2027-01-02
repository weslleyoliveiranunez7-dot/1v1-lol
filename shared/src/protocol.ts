import type { Comando, Estado } from './movement.ts';

export const PASSO = 1 / 60;
export type Entrada = Comando & { seq: number };
export type Status = { vida: number; fome: number; sede: number };
// status e bebendo vêm só na própria entrada de cada jogador
export type Jogadores = Record<string, {
  e: Estado; yaw: number; ack: number; nome: string; morto: boolean; s?: Status; bebendo?: boolean;
}>;

// nunca confiar no cliente: só passam os campos esperados, dentro dos limites
export function validar(d: unknown): Entrada | null {
  const c = d as Partial<Entrada> | null;
  if (!c || !Number.isSafeInteger(c.seq)) return null;
  if (![c.frente, c.lado, c.yaw].every(n => typeof n === 'number' && Number.isFinite(n))) return null;
  const um = (n: number) => Math.max(-1, Math.min(1, n));
  return {
    seq: c.seq!, frente: um(c.frente!), lado: um(c.lado!), yaw: c.yaw!,
    correr: c.correr === true, pular: c.pular === true, agachar: c.agachar === true,
  };
}
