import { Room, type Client } from 'colyseus';
import { MAX_JOGADORES, SERVIDORES, type Jogadores } from '../../../shared/src/index.ts';
import { criarBanco, type Linha } from '../db/banco.ts';
import { Jogador } from '../systems/jogador.ts';

const banco = criarBanco();
const CICLO = Number(process.env.CICLO) || 1;
const abertos = new Set<string>(); // um mundo por servidor

export class WorldRoom extends Room {
  maxClients = MAX_JOGADORES;
  maxMessagesPerSecond = 120;
  private jogadores = new Map<string, Jogador>();
  private desdeEnvio = 0;
  private mundo = '';

  messages = {
    entrada: (client: Client, dado: unknown) => this.jogadores.get(client.sessionId)?.receber(dado),
  };

  onCreate(opcoes: { id?: string }) {
    const id = opcoes?.id ?? '';
    if (!(SERVIDORES as readonly string[]).includes(id) || abertos.has(id)) throw new Error('servidor inválido');
    abertos.add(id);
    this.mundo = id;
    this.clock.setInterval(() => void this.salvar([...this.jogadores.values()]), 30_000);
    this.metadata = { id };
    this.autoDispose = false;
    this.setTimestep(ms => {
      for (const j of this.jogadores.values()) j.avancar(ms / 1000);
      this.desdeEnvio += ms;
      if (this.desdeEnvio < 50) return;
      this.desdeEnvio = 0;
      const foto: Jogadores = {};
      for (const [id, j] of this.jogadores) foto[id] = { e: j.e, yaw: j.yaw, ack: j.ack, nome: j.nome };
      this.broadcast('foto', foto);
    });
  }
  async onAuth(_client: Client, opcoes?: { token?: unknown }) {
    if (!banco) return { conta: '' };
    const conta = await banco.conta(opcoes?.token);
    if (!conta) throw new Error('conta inválida');
    return { conta };
  }
  async onJoin(client: Client, opcoes?: { nome?: unknown }) {
    const j = new Jogador();
    j.nome = String(opcoes?.nome ?? '').replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 16) || 'Jogador';
    j.conta = (client.auth as { conta: string }).conta;
    if (banco && j.conta) {
      if ([...this.jogadores.values()].some(o => o.conta === j.conta)) throw new Error('conta já está no mundo');
      // se a leitura falhar, a entrada é recusada: nunca sobrescreve com zeros
      const salvo = await banco.carregar(this.mundo, CICLO, j.conta);
      if (salvo) Object.assign(j.e, { x: salvo.x, y: salvo.y, z: salvo.z });
    }
    this.jogadores.set(client.sessionId, j);
  }
  // queda de conexão: a vaga fica guardada por 20 s
  onDrop(client: Client) { void this.allowReconnection(client, 20); }
  async onLeave(client: Client) {
    const j = this.jogadores.get(client.sessionId);
    if (!j) return;
    await this.salvar([j]);
    this.jogadores.delete(client.sessionId);
  }
  private async salvar(lista: Jogador[]) {
    const linhas: Linha[] = lista.filter(j => j.conta).map(j =>
      ({ mundo: this.mundo, ciclo: CICLO, conta: j.conta, nome: j.nome, x: j.e.x, y: j.e.y, z: j.e.z }));
    try { await banco?.salvar(linhas); }
    catch (erro) { console.error('Falha ao salvar', erro); }
  }
}
