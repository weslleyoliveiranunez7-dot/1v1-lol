// Nós de recurso, compartilhados pelo mundo. Síncrono: cada golpe é entregue uma única vez.
// O estado fica em memória: se o servidor reiniciar, tudo reaparece.
import { alvoNaFrente, BARRA, chaveObjeto, ITENS, RECURSOS, type Objeto } from '../../../shared/src/index.ts';
import { adicionar, type Inventario } from './inventory.ts';

export class Recursos {
  private golpes = new Map<string, number>();
  private volta = new Map<string, number>(); // só os esgotados

  esgotados() { return [...this.volta.keys()]; }

  bater(inv: Inventario, x: number, z: number, yaw: number, perto: Objeto[]): { texto: string; chave?: string; tipo?: Objeto['tipo'] } {
    if (!inv.slice(0, BARRA).some(s => s?.item === 'pedra_mao')) return { texto: 'Coloque a pedra de mão na barra rápida' };
    const o = alvoNaFrente(perto, x, z, yaw, c => this.volta.has(c));
    if (!o || o.tipo === 'arbusto') return { texto: '' };
    const r = RECURSOS[o.tipo], chave = chaveObjeto(o);
    // mochila cheia não gasta o recurso
    if (!adicionar(inv, r.item, r.porGolpe)) return { texto: 'Mochila cheia' };
    const dados = (this.golpes.get(chave) ?? 0) + 1;
    const texto = `+${r.porGolpe} ${ITENS[r.item].nome}`;
    if (dados < r.golpes) { this.golpes.set(chave, dados); return { texto }; }
    this.golpes.delete(chave);
    return { texto, chave, tipo: o.tipo };
  }
  esgotar(chave: string, tipo: Objeto['tipo'], agora: number) {
    if (tipo !== 'arbusto') this.volta.set(chave, agora + RECURSOS[tipo].volta);
  }
  // devolve o que acabou de reaparecer
  renovar(agora: number) {
    const voltaram = [...this.volta].filter(([, t]) => t <= agora).map(([c]) => c);
    for (const c of voltaram) this.volta.delete(c);
    return voltaram;
  }
}
