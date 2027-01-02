import { AGUA, novoEstado, passo, PASSO, validar, type Entrada } from '../../../shared/src/index.ts';
import { consumir, descartar, kitInicial, mover } from './inventory.ts';
import { alimentar, danoQueda, sobreviver, statusCheio } from './survival.ts';

const FOLGA = 15; // no máximo 250 ms de comandos atrasados de uma vez

export class Jogador {
  e = novoEstado();
  yaw = 0;
  ack = 0;
  nome = '';
  conta = '';
  s = statusCheio();
  bebendo = false;
  inv = kitInicial();
  private ultimaAcao = 0;
  private fila: Entrada[] = [];
  private ultimo = 0;
  private credito = 0;
  private chao: (x: number, z: number) => number;
  private aguaDoce: (x: number, z: number) => boolean;
  private inicio: { x: number; z: number };

  constructor(chao: (x: number, z: number) => number = () => 0, inicio = { x: 0, z: 0 },
    aguaDoce: (x: number, z: number) => boolean = () => false) {
    this.chao = chao;
    this.aguaDoce = aguaDoce;
    this.inicio = inicio;
    this.posicionar(inicio.x, 0, inicio.z);
  }
  // nunca deixa nascer dentro do terreno
  posicionar(x: number, y: number, z: number) {
    Object.assign(this.e, { x, y: Math.max(y, this.chao(x, z), -1.1), z });
  }

  get morto() { return this.s.vida <= 0; }

  // só funciona morto: ninguém usa para teleportar ou se curar
  renascer() {
    if (!this.morto) return;
    this.s = statusCheio();
    this.inv = kitInicial(); // morrer perde os itens
    this.e = novoEstado();
    this.fila = [];
    this.posicionar(this.inicio.x, 0, this.inicio.z);
  }

  // ações de inventário: número crescente ignora pacote repetido; morto não age
  agir(tipo: 'mover' | 'usar' | 'descartar', dado: unknown) {
    const d = dado as { n?: unknown; slot?: unknown; de?: unknown; para?: unknown; metade?: unknown } | null;
    if (!d || !Number.isSafeInteger(d.n) || (d.n as number) <= this.ultimaAcao) return false;
    this.ultimaAcao = d.n as number;
    if (this.morto) return false;
    if (tipo === 'mover') return mover(this.inv, d.de, d.para, d.metade);
    if (tipo === 'descartar') return descartar(this.inv, d.slot);
    if (!consumir(this.inv, d.slot)) return false;
    alimentar(this.s); // o único consumível por enquanto são frutas
    return true;
  }

  receber(dado: unknown) {
    const c = validar(dado);
    if (!c || c.seq <= this.ultimo || this.fila.length >= FOLGA * 2) return;
    this.ultimo = c.seq;
    this.fila.push(c);
  }
  // o tempo é do servidor: mandar mais comandos não faz andar mais rápido
  avancar(segundos: number) {
    this.credito = Math.min(this.credito + segundos / PASSO, FOLGA);
    while (this.credito >= 1 && this.fila.length) {
      const c = this.fila.shift()!;
      if (!this.morto) { // morto não se mexe, mas o comando é confirmado
        const antes = this.e;
        this.e = passo(antes, c, PASSO, this.chao);
        // impacto no chão; cair na água não machuca
        if (!antes.noChao && this.e.noChao && this.e.y > AGUA - .5)
          this.s.vida = Math.max(0, this.s.vida - danoQueda(-antes.vy));
        this.yaw = c.yaw;
      }
      this.ack = c.seq;
      this.credito--;
    }
    this.bebendo = !this.morto && this.e.y < AGUA + .2 && this.aguaDoce(this.e.x, this.e.z);
    sobreviver(this.s, segundos, this.bebendo);
  }
}
