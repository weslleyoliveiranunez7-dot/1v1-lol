import { Client } from '@colyseus/sdk';
import { passo, PASSO, type Entrada, type Estado, type Jogadores } from '@bg/shared';
import { obterToken } from './conta.ts';

export async function conectar(
  url: string, idSala: string, nome: string,
  aoCorrigir: (e: Estado) => void, aoVer: (outros: Jogadores) => void, aoSituar: (texto: string) => void,
) {
  const sala = await new Client(url).joinById(idSala, { nome, token: await obterToken() });
  sala.onDrop(() => aoSituar('reconectando…'));
  sala.onReconnect(() => aoSituar('online'));
  sala.onLeave(() => aoSituar('desconectado (recarregue)'));
  let pendentes: Entrada[] = [];
  sala.onMessage('foto', (foto: Jogadores) => {
    const { [sala.sessionId]: eu, ...outros } = foto;
    aoVer(outros);
    if (!eu) return;
    // parte da posição do servidor e refaz o que ele ainda não processou
    pendentes = pendentes.filter(c => c.seq > eu.ack);
    aoCorrigir(pendentes.reduce((e, c) => passo(e, c, PASSO), eu.e));
  });
  return {
    enviar(c: Entrada) {
      pendentes.push(c);
      if (pendentes.length > 120) pendentes.shift();
      sala.send('entrada', c);
    },
  };
}
