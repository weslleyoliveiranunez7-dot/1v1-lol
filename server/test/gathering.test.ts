import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarMundo, SERVIDORES, MEIO, CHUNK, chaveObjeto, type Objeto } from '../../shared/src/index.ts';
import { Recursos } from '../src/systems/gathering.ts';
import { descartar, kitInicial, vazio, type Inventario } from '../src/systems/inventory.ts';

const arvore: Objeto[] = [{ tipo: 'arvore', x: 0, z: 2, escala: 1 }];
const soma = (inv: Inventario) => inv.reduce((n, s) => n + (s?.item === 'madeira' ? s.qtd : 0), 0);

test('dois jogadores na mesma árvore recebem ao todo exatamente o que ela tem', () => {
  const r = new Recursos(), a = kitInicial(), b = kitInicial();
  let esgotou = 0;
  for (let i = 0; i < 30; i++) {
    const g = r.bater(i % 2 ? a : b, 0, 0, 0, arvore);
    if (g.chave) { esgotou++; r.esgotar(g.chave, g.tipo!, 0); }
  }
  assert.equal(esgotou, 1);
  assert.equal(soma(a) + soma(b), 40);
  assert.deepEqual(r.renovar(299), []);
  assert.deepEqual(r.renovar(300), [chaveObjeto(arvore[0]!)]);
  assert.equal(r.bater(a, 0, 0, 0, arvore).texto, '+5 Madeira');
});
test('longe, de costas, sem pedra ou com mochila cheia não coleta', () => {
  const r = new Recursos(), inv = kitInicial();
  assert.equal(r.bater(inv, 0, -9, 0, arvore).texto, '');
  assert.equal(r.bater(inv, 0, 0, Math.PI, arvore).texto, '');
  assert.match(r.bater(vazio(), 0, 0, 0, arvore).texto, /pedra de mão/);
  const cheia: Inventario = vazio().map((_, i) => ({ item: 'pedra_mao' as const, qtd: 1 }));
  assert.equal(r.bater(cheia, 0, 0, 0, arvore).texto, 'Mochila cheia');
  assert.equal(soma(inv), 0);
  assert.ok(!descartar(inv, 0), 'jogou a pedra fora');
});
test('os 4 mundos têm os três recursos', () => {
  for (const id of SERVIDORES) {
    const m = criarMundo(id, 1), conta: Record<string, number> = {}, lim = MEIO / CHUNK;
    for (let x = -lim; x < lim; x++) for (let z = -lim; z < lim; z++)
      for (const o of m.objetos(x, z)) conta[o.tipo] = (conta[o.tipo] ?? 0) + 1;
    console.log(id, JSON.stringify(conta));
    assert.ok(conta.arvore! > 500 && conta.rocha! > 200 && conta.metal! > 50);
  }
});
