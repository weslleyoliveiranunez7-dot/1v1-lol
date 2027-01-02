import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Jogador } from '../src/systems/jogador.ts';
import { fotoPara } from '../src/world/vizinhos.ts';

test('cada jogador recebe só quem está perto', () => {
  const plano = () => 0;
  const todos = new Map([['a', new Jogador(plano)], ['b', new Jogador(plano, { x: 100, z: 0 })], ['c', new Jogador(plano, { x: 500, z: 0 })]]);
  assert.deepEqual(Object.keys(fotoPara(todos, 'a')), ['a', 'b']);
  assert.deepEqual(Object.keys(fotoPara(todos, 'c')), ['c']);
});
test('posição salva abaixo do terreno sobe para o chão', () => {
  const j = new Jogador(() => 12);
  j.posicionar(5, 0, 5);
  assert.equal(j.e.y, 12);
});
