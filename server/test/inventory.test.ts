import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adicionar, kitInicial, mover, restaurar, vazio, type Inventario } from '../src/systems/inventory.ts';
import { Jogador } from '../src/systems/jogador.ts';

const total = (inv: Inventario) => inv.reduce((n, s) => n + (s?.qtd ?? 0), 0);

test('empilha até 20 e só adiciona se couber tudo', () => {
  const inv = vazio();
  assert.ok(adicionar(inv, 'frutas', 25));
  assert.deepEqual([inv[0]!.qtd, inv[1]!.qtd], [20, 5]);
  assert.ok(!adicionar(inv, 'frutas', 999));
  assert.equal(total(inv), 25);
});
test('5 mil movimentos aleatórios ou inválidos não criam nem somem itens', () => {
  const inv = vazio();
  adicionar(inv, 'frutas', 47);
  adicionar(inv, 'pedra_mao', 2);
  const lixo = [-1, 24, 1.5, NaN, '0', null, undefined];
  let r = 7;
  const sorte = (n: number) => (r = (r * 48271) % 2147483647) % n;
  const indice = () => sorte(10) ? sorte(24) : lixo[sorte(lixo.length)];
  for (let i = 0; i < 5000; i++) {
    mover(inv, indice(), indice(), sorte(2) === 1);
    assert.equal(total(inv), 49);
    assert.ok(inv.every(s => !s || (s.qtd >= 1 && s.qtd <= (s.item === 'frutas' ? 20 : 1))));
  }
});
test('pacote repetido não consome duas vezes; morto não age; renascer volta ao kit', () => {
  const j = new Jogador();
  j.s.fome = 50;
  assert.ok(j.agir('usar', { n: 1, slot: 1 }));
  assert.ok(!j.agir('usar', { n: 1, slot: 1 }));
  assert.ok(j.inv[1]!.qtd === 3 && j.s.fome === 65);
  assert.ok(!j.agir('usar', { n: 2, slot: 0 })); // pedra não se come
  j.s.vida = 0;
  assert.ok(!j.agir('descartar', { n: 3, slot: 1 }));
  j.renascer();
  assert.deepEqual(j.inv, kitInicial());
});
test('dados estranhos do banco são limpos', () => {
  assert.deepEqual(restaurar(null), kitInicial());
  const inv = restaurar([{ item: 'frutas', qtd: 999 }, { item: 'ouro', qtd: 1 }, { item: '__proto__', qtd: 1 }, { item: 'frutas', qtd: -3 }]);
  assert.equal(inv.length, 24);
  assert.equal(total(inv), 20);
  assert.deepEqual(restaurar([]), vazio()); // mochila vazia salva continua vazia
});
