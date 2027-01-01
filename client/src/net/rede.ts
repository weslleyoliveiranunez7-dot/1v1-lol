import { Client } from '@colyseus/sdk';
import { passo, PASSO, type Entrada, type Estado, type Jogadores } from '@bg/shared';

// ?servidor=https://endereço — sem isso, joga sozinho
export async function conectar(aoCorrigir: (e: Estado) => void, aoVer: (outros: Jogadores) => void) {
  const url = new URLSearchParams(location.search).get('servidor');
  if (!url) return null;
  const sala = await new Client(url).joinOrCreate('mundo');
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
