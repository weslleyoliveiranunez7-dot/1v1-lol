import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Jogador } from '../src/systems/jogador.ts';

const cmd = (seq: number, extra = {}) =>
  ({ seq, frente: 1, lado: 0, yaw: 0, correr: false, pular: false, agachar: false, ...extra });

test('ignora dado inválido e limita velocidade falsa', () => {
  const j = new Jogador();
  j.receber(cmd(1, { frente: NaN }));
  j.receber(null);
  j.avancar(1);
  assert.equal(j.e.z, 0);
  for (let i = 1; i <= 500; i++) j.receber(cmd(i, { frente: 999, x: 150 }));
  j.avancar(1 / 60);
  assert.equal(j.ack, 15); // 250 ms de folga, nunca os 500
  assert.ok(j.e.z < 2 && j.e.x === 0);
});
test('20 bots andando por 2 s', () => {
  const bots = Array.from({ length: 20 }, () => new Jogador());
  for (let i = 1; i <= 120; i++) for (const b of bots) { b.receber(cmd(i)); b.avancar(1 / 60); }
  assert.ok(bots.every(b => b.e.z > 13 && b.e.z < 15.1));
});
