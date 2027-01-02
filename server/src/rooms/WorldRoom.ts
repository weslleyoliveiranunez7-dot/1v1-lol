import { Room, type Client } from 'colyseus';
import { criarMundo, INTERVALO_BATER, MAX_JOGADORES, SERVIDORES, type Mundo } from '../../../shared/src/index.ts';
import { criarBanco, type Linha } from '../db/banco.ts';
import { Jogador } from '../systems/jogador.ts';
import { Recursos } from '../systems/gathering.ts';
import { restaurar } from '../systems/inventory.ts';
import { Arbustos } from '../systems/survival.ts';
import { CICLO } from '../world/ciclo.ts';
import { fotoPara } from '../world/vizinhos.ts';

const banco = criarBanco();
const abertos = new Set<string>(); // um mundo por servidor

export class WorldRoom extends Room {
  maxClients = MAX_JOGADORES;
  maxMessagesPerSecond = 120;
  private jogadores = new Map<string, Jogador>();
  private desdeEnvio = 0;
  private mundo = '';
  private terreno!: Mundo;
  private entrando = new Set<string>();
  private arbustos = new Arbustos();
  private ultimaMordida = new Map<string, number>();
  private recursos = new Recursos();
  private ultimoGolpe = new Map<string, number>();

  messages = {
    entrada: (client: Client, dado: unknown) => this.jogadores.get(client.sessionId)?.receber(dado),
    renascer: (client: Client) => {
      this.jogadores.get(client.sessionId)?.renascer();
      this.enviarInventario(client);
    },
    inv: (client: Client) => {
      this.enviarInventario(client);
      client.send('esgotados', this.recursos.esgotados());
    },
    bater: (client: Client) => {
      const j = this.jogadores.get(client.sessionId), agora = Date.now() / 1000;
      // folga de 50 ms para variação da rede
      if (!j || j.morto || agora - (this.ultimoGolpe.get(client.sessionId) ?? 0) < INTERVALO_BATER - .05) return;
      this.ultimoGolpe.set(client.sessionId, agora);
      const g = this.recursos.bater(j.inv, j.e.x, j.e.z, j.yaw, this.terreno.objetosPerto(j.e.x, j.e.z));
      if (g.texto) client.send('aviso', g.texto);
      if (g.chave && g.tipo) {
        this.recursos.esgotar(g.chave, g.tipo, agora);
        this.broadcast('recurso', { chave: g.chave, esgotado: true });
      }
      this.enviarInventario(client);
    },
    mover: (client: Client, d: unknown) => this.agir(client, 'mover', d),
    usar: (client: Client, d: unknown) => this.agir(client, 'usar', d),
    descartar: (client: Client, d: unknown) => this.agir(client, 'descartar', d),
    colher: (client: Client) => {
      const j = this.jogadores.get(client.sessionId), agora = Date.now() / 1000;
      if (!j || agora - (this.ultimaMordida.get(client.sessionId) ?? 0) < 1) return;
      this.ultimaMordida.set(client.sessionId, agora);
      const texto = this.arbustos.colher(j.s, j.inv, j.e.x, j.e.z, this.terreno.objetosPerto(j.e.x, j.e.z), agora);
      if (texto) client.send('aviso', texto);
      this.enviarInventario(client);
    },
  };

  private enviarInventario(client: Client) {
    const j = this.jogadores.get(client.sessionId);
    if (j) client.send('inv', j.inv);
  }
  // responde sempre, mesmo se recusar: o cliente volta a mostrar a verdade
  private agir(client: Client, tipo: 'mover' | 'usar' | 'descartar', dado: unknown) {
    this.jogadores.get(client.sessionId)?.agir(tipo, dado);
    this.enviarInventario(client);
  }
  onCreate(opcoes: { id?: string }) {
    const id = opcoes?.id ?? '';
    if (!(SERVIDORES as readonly string[]).includes(id) || abertos.has(id)) throw new Error('servidor inválido');
    abertos.add(id);
    this.mundo = id;
    this.terreno = criarMundo(id, CICLO);
    this.clock.setInterval(() => void this.salvar([...this.jogadores.values()]), 30_000);
    this.clock.setInterval(() => {
      for (const chave of this.recursos.renovar(Date.now() / 1000)) this.broadcast('recurso', { chave, esgotado: false });
    }, 5_000);
    this.metadata = { id };
    this.autoDispose = false;
    this.setTimestep(ms => {
      for (const j of this.jogadores.values()) j.avancar(ms / 1000);
      this.desdeEnvio += ms;
      if (this.desdeEnvio < 50) return;
      this.desdeEnvio = 0;
      // cada um recebe só quem está por perto
      for (const c of this.clients) c.send('foto', fotoPara(this.jogadores, c.sessionId));
    });
  }
  async onAuth(_client: Client, opcoes?: { token?: unknown }) {
    if (!banco) return { conta: '' };
    const conta = await banco.conta(opcoes?.token);
    if (!conta) throw new Error('conta inválida');
    return { conta };
  }
  async onJoin(client: Client, opcoes?: { nome?: unknown }) {
    const j = new Jogador(this.terreno.chao, this.terreno.nascimento, this.terreno.aguaDoce);
    j.nome = String(opcoes?.nome ?? '').replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 16) || 'Jogador';
    j.conta = (client.auth as { conta: string }).conta;
    if (banco && j.conta) {
      // "entrando" impede duas entradas simultâneas da mesma conta durante a leitura do banco
      if (this.entrando.has(j.conta) || [...this.jogadores.values()].some(o => o.conta === j.conta))
        throw new Error('conta já está no mundo');
      this.entrando.add(j.conta);
      try {
        // se a leitura falhar, a entrada é recusada: nunca sobrescreve com zeros
        const salvo = await banco.carregar(this.mundo, CICLO, j.conta);
        if (salvo) {
          j.posicionar(salvo.x, salvo.y, salvo.z);
          j.s = { vida: salvo.vida ?? 100, fome: salvo.fome ?? 100, sede: salvo.sede ?? 100 };
          j.inv = restaurar(salvo.inventario);
        }
        this.jogadores.set(client.sessionId, j);
      } finally { this.entrando.delete(j.conta); }
      return;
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
    this.ultimaMordida.delete(client.sessionId);
    this.ultimoGolpe.delete(client.sessionId);
  }
  private async salvar(lista: Jogador[]) {
    const linhas: Linha[] = lista.filter(j => j.conta).map(j =>
      ({ mundo: this.mundo, ciclo: CICLO, conta: j.conta, nome: j.nome, x: j.e.x, y: j.e.y, z: j.e.z, ...j.s, inventario: j.inv }));
    try { await banco?.salvar(linhas); }
    catch (erro) { console.error('Falha ao salvar', erro); }
  }
}
