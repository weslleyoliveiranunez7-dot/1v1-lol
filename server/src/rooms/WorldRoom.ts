import { Room, type Client } from 'colyseus';
import { MAX_JOGADORES, type Jogadores } from '../../../shared/src/index.ts';
import { Jogador } from '../systems/jogador.ts';

export class WorldRoom extends Room {
  maxClients = MAX_JOGADORES;
  maxMessagesPerSecond = 120;
  private jogadores = new Map<string, Jogador>();
  private desdeEnvio = 0;

  messages = {
    entrada: (client: Client, dado: unknown) => this.jogadores.get(client.sessionId)?.receber(dado),
  };

  onCreate() {
    this.setTimestep(ms => {
      for (const j of this.jogadores.values()) j.avancar(ms / 1000);
      this.desdeEnvio += ms;
      if (this.desdeEnvio < 50) return;
      this.desdeEnvio = 0;
      const foto: Jogadores = {};
      for (const [id, j] of this.jogadores) foto[id] = { e: j.e, yaw: j.yaw, ack: j.ack };
      this.broadcast('foto', foto);
    });
  }
  onJoin(client: Client) { this.jogadores.set(client.sessionId, new Jogador()); }
  onLeave(client: Client) { this.jogadores.delete(client.sessionId); }
}
