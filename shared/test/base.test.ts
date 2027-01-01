import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_JOGADORES, SERVIDORES } from '../src/index.ts';

test('configuração básica dos servidores', () => {
  assert.equal(MAX_JOGADORES, 20);
  assert.equal(new Set(SERVIDORES).size, 4);
});
