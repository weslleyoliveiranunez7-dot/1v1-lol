import { test } from 'node:test';
import assert from 'node:assert/strict';
import { novoEstado, passo, type Comando, type Estado } from '../src/movement.ts';

const parado: Comando = { frente: 0, lado: 0, yaw: 0, correr: false, pular: false, agachar: false };
const rodar = (e: Estado, c: Partial<Comando>, n: number) => {
  for (let i = 0; i < n; i++) e = passo(e, { ...parado, ...c }, 1 / 60);
  return e;
};

test('anda para a frente e corre mais rápido', () => {
  const a = rodar(novoEstado(), { frente: 1 }, 60), c = rodar(novoEstado(), { frente: 1, correr: true }, 60);
  assert.ok(a.z > 6 && a.z < 7.5);
  assert.ok(c.z > a.z);
});
test('pula e volta ao chão', () => {
  const no_ar = rodar(passo(novoEstado(), { ...parado, pular: true }, 1 / 60), {}, 10);
  assert.ok(no_ar.y > 0);
  assert.equal(rodar(no_ar, {}, 90).y, 0);
});
test('desliza ao agachar correndo', () => {
  const e = rodar(novoEstado(), { frente: 1, correr: true }, 60);
  assert.ok(passo(e, { ...parado, agachar: true }, 1 / 60).desliza > 0);
});
test('não sai do mapa', () => assert.equal(rodar(novoEstado(), { frente: 1 }, 9000).z, 1024));
