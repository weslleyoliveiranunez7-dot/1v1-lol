import { Client } from '@colyseus/sdk';
import { passo, PASSO, type Entrada, type Estado, type Jogadores, type Slot } from '@bg/shared';
import { obterToken } from './conta.ts';

export async function conectar(
  url: string, idSala: string, nome: string, chao: (x: number, z: number) => number,
  aoCorrigir: (e: Estado) => void, aoSentir: (eu: Jogadores[string]) => void, aoAvisar: (texto: string) => void, aoGuardar: (inv: Slot[]) => void,
  aoEsgotados: (chaves: string[]) => void, aoRecurso: (r: { chave: string; esgotado: boolean }) => void, aoVer: (outros: Jogadores) => void, aoSituar: (texto: string) => void,
) {
  const sala = await new Client(url).joinById(idSala, { nome, token: await obterToken() });
  sala.onDrop(() => aoSituar('reconectando…'));
  sala.onReconnect(() => aoSituar('online'));
  sala.onLeave(() => aoSituar('desconectado (recarregue)'));
  let pendentes: Entrada[] = [];
  sala.onMessage('aviso', aoAvisar);
  sala.onMessage('inv', aoGuardar);
  sala.onMessage('esgotados', aoEsgotados);
  sala.onMessage('recurso', aoRecurso);
  sala.send('inv'); // pede só depois de estar ouvindo
  let acoes = 0;
  sala.onMessage('foto', (foto: Jogadores) => {
    const { [sala.sessionId]: eu, ...outros } = foto;
    aoVer(outros);
    if (!eu) return;
    aoSentir(eu);
    // parte da posição do servidor e refaz o que ele ainda não processou
    pendentes = pendentes.filter(c => c.seq > eu.ack);
    aoCorrigir(eu.morto ? eu.e : pendentes.reduce((e, c) => passo(e, c, PASSO, chao), eu.e));
  });
  return {
    colher: () => sala.send('colher'),
    bater: () => sala.send('bater'),
    agir: (tipo: 'mover' | 'usar' | 'descartar', dado: object) => sala.send(tipo, { ...dado, n: ++acoes }),
    renascer: () => sala.send('renascer'),
    enviar(c: Entrada) {
      pendentes.push(c);
      if (pendentes.length > 120) pendentes.shift();
      sala.send('entrada', c);
    },
  };
}
