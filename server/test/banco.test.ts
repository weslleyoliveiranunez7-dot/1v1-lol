import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarBanco } from '../src/db/banco.ts';

test('sem segredos não há banco', () => assert.equal(criarBanco('', ''), null));
test('salva separado por mundo, ciclo e conta', async t => {
  const chamada = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 201 }));
  await criarBanco('http://x', 'sb_secret_teste')!.salvar([{ mundo: 'BR-001', ciclo: 1, conta: 'a', nome: 'n', x: 1, y: 0, z: 2 }]);
  const [url, op] = chamada.mock.calls[0]!.arguments as [string, RequestInit];
  assert.match(url, /on_conflict=mundo,ciclo,conta/);
  assert.equal(JSON.parse(op.body as string)[0].mundo, 'BR-001');
});
