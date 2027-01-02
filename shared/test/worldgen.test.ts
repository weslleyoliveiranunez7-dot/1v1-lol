import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarMundo, SERVIDORES, novoEstado, passo, MEIO, type Comando } from '../src/index.ts';

const frente: Comando = { frente: 1, lado: 0, yaw: 0, correr: false, pular: false, agachar: false };

test('mesma semente gera o mesmo mapa; servidor ou ciclo diferente muda', () => {
  const a = criarMundo('BR-001', 1), b = criarMundo('BR-001', 1);
  const amostra = (m: typeof a) => [[0, 0], [123.4, -456.7], [-800, 300]].map(([x, z]) => m.chao(x!, z!));
  assert.deepEqual(amostra(a), amostra(b));
  assert.deepEqual(a.objetos(2, 3), b.objetos(2, 3));
  assert.notDeepEqual(amostra(a), amostra(criarMundo('BR-002', 1)));
  assert.notDeepEqual(amostra(a), amostra(criarMundo('BR-001', 2)));
});

test('os 4 mundos têm todos os biomas, mar nas bordas, 6 pontos e 3 perigos', () => {
  for (const id of SERVIDORES) {
    const m = criarMundo(id, 1), vistos = new Set<string>();
    for (let x = -MEIO; x <= MEIO; x += 16) for (let z = -MEIO; z <= MEIO; z += 16) vistos.add(m.bioma(x, z));
    assert.equal(vistos.size, 6, `${id}: ${[...vistos]}`);
    assert.equal(m.bioma(MEIO, MEIO), 'agua');
    assert.equal(m.pontos.length, 6);
    assert.equal(m.perigos.length, 3);
  }
});

test('nascimento é seco e dá para andar (4 mundos, 5 ciclos)', () => {
  for (const id of SERVIDORES) for (let ciclo = 1; ciclo <= 5; ciclo++) {
    const m = criarMundo(id, ciclo), { x, z } = m.nascimento;
    let e = { ...novoEstado(), x, z, y: m.chao(x, z) };
    assert.ok(e.y > 1, `${id}/${ciclo}`);
    for (let i = 0; i < 60; i++) e = passo(e, frente, 1 / 60, m.chao);
    assert.ok(e.z - z > 5, `${id}/${ciclo} andou ${e.z - z}`);
    assert.ok(e.y >= m.chao(e.x, e.z) - 1e-9);
  }
});

test('encosta íngreme bloqueia e ladeira suave não', () => {
  const ingreme = (_: number, z: number) => Math.max(0, z - 2) * 3, suave = (_: number, z: number) => z * .5;
  let a = novoEstado(), b = novoEstado();
  for (let i = 0; i < 120; i++) { a = passo(a, frente, 1 / 60, ingreme); b = passo(b, frente, 1 / 60, suave); }
  assert.ok(a.z < 2.2);
  assert.ok(b.z > 10 && b.y === b.z * .5);
});
