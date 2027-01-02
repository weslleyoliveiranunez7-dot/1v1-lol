// Operações síncronas: cada uma acontece inteira ou não acontece (sem duplicar nem sumir).
import { ITENS, TAMANHO, type ItemId, type Slot } from '../../../shared/src/index.ts';

export type Inventario = Slot[];
const valido = (i: unknown): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < TAMANHO;

export function vazio(): Inventario { return Array.from({ length: TAMANHO }, () => null); }
export function kitInicial() {
  const inv = vazio();
  inv[0] = { item: 'pedra_mao', qtd: 1 };
  inv[1] = { item: 'frutas', qtd: 4 };
  return inv;
}
// dados do banco: descarta item desconhecido e limita quantidades
export function restaurar(dado: unknown): Inventario {
  if (!Array.isArray(dado)) return kitInicial();
  return vazio().map((_, i) => {
    const s = dado[i] as Slot | undefined;
    if (!s || !Object.hasOwn(ITENS, s.item) || !Number.isInteger(s.qtd) || s.qtd < 1) return null;
    return { item: s.item, qtd: Math.min(s.qtd, ITENS[s.item].pilha) };
  });
}
// só adiciona se couber tudo
export function adicionar(inv: Inventario, item: ItemId, qtd: number) {
  const max = ITENS[item].pilha;
  const cabe = inv.reduce((n, s) => n + (!s ? max : s.item === item ? max - s.qtd : 0), 0);
  if (!Number.isInteger(qtd) || qtd < 1 || qtd > cabe) return false;
  // completa pilhas existentes antes de usar espaço vazio
  for (const s of inv) if (s?.item === item && qtd) {
    const n = Math.min(qtd, max - s.qtd);
    s.qtd += n;
    qtd -= n;
  }
  for (let i = 0; i < inv.length && qtd; i++) if (!inv[i]) {
    const n = Math.min(qtd, max);
    inv[i] = { item, qtd: n };
    qtd -= n;
  }
  return true;
}
export function mover(inv: Inventario, de: unknown, para: unknown, metade: unknown) {
  if (!valido(de) || !valido(para) || de === para) return false;
  const a = inv[de], b = inv[para];
  if (!a) return false;
  const n = metade === true ? Math.ceil(a.qtd / 2) : a.qtd;
  if (!b) inv[para] = { item: a.item, qtd: n };
  else if (b.item === a.item && b.qtd < ITENS[a.item].pilha) {
    const cabe = Math.min(n, ITENS[a.item].pilha - b.qtd);
    b.qtd += cabe;
    a.qtd -= cabe;
    if (!a.qtd) inv[de] = null;
    return true;
  } else if (n === a.qtd) { inv[de] = b; inv[para] = a; return true; } // troca
  else return false;
  a.qtd -= n;
  if (!a.qtd) inv[de] = null;
  return true;
}
export function descartar(inv: Inventario, slot: unknown) {
  if (!valido(slot) || !inv[slot] || inv[slot].item === 'pedra_mao') return false;
  inv[slot] = null;
  return true;
}
// tira 1 e devolve qual era
export function consumir(inv: Inventario, slot: unknown): ItemId | null {
  if (!valido(slot)) return null;
  const s = inv[slot];
  if (!s || !ITENS[s.item].comestivel) return null;
  if (!--s.qtd) inv[slot] = null;
  return s.item;
}
