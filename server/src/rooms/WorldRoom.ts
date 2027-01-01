import { Room, type Client } from 'colyseus';
import { MAX_JOGADORES, SERVIDORES, type Jogadores } from '../../../shared/src/index.ts';
import { Jogador } from '../systems/jogador.ts';

const abertos = new Set<string>(); // um mundo por servidor

export class WorldRoom extends Room {
  maxClients = MAX_JOGADORES;
  maxMessagesPerSecond = 120;
  private jogadores = new Map<string, Jogador>();
  private desdeEnvio = 0;

  messages = {
    entrada: (client: Client, dado: unknown) => this.jogadores.get(client.sessionId)?.receber(dado),
  };

  onCreate(opcoes: { id?: string }) {
    const id = opcoes?.id ?? '';
    if (!(SERVIDORES as readonly string[]).includes(id) || abertos.has(id)) throw new Error('servidor inválido');
    abertos.add(id);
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
  onJoin(client: Client, opcoes?: { nome?: unknown }) {
    const j = new Jogador();
    j.nome = String(opcoes?.nome ?? '').replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 16) || 'Jogador';
    this.jogadores.set(client.sessionId, j);
  }
  // queda de conexão: a vaga fica guardada por 20 s
  onDrop(client: Client) { void this.allowReconnection(client, 20); }
  onLeave(client: Client) { this.jogadores.delete(client.sessionId); }
}
