import { novoEstado, passo, PASSO, validar, type Entrada } from '../../../shared/src/index.ts';

const FOLGA = 15; // no máximo 250 ms de comandos atrasados de uma vez

export class Jogador {
  e = novoEstado();
  yaw = 0;
  ack = 0;
  nome = '';
  conta = '';
  private fila: Entrada[] = [];
  private ultimo = 0;
  private credito = 0;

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
      this.e = passo(this.e, c, PASSO);
      this.yaw = c.yaw;
      this.ack = c.seq;
      this.credito--;
    }
  }
}
