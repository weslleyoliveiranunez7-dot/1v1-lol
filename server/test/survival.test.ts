import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarMundo, SERVIDORES } from '../../shared/src/index.ts';
import { Jogador } from '../src/systems/jogador.ts';
import { kitInicial, vazio } from '../src/systems/inventory.ts';
import { Arbustos, sobreviver, statusCheio } from '../src/systems/survival.ts';

const cmd = (seq: number) => ({ seq, frente: 1, lado: 0, yaw: 0, correr: false, pular: false, agachar: false });
const passar = (j: Jogador, segundos: number) => { for (let i = 0; i < segundos; i++) j.avancar(1); };

test('fome e sede caem com o relógio; zeradas tiram vida até morrer', () => {
  const s = statusCheio(), rodar = (n: number) => { for (let i = 0; i < n; i++) sobreviver(s, 1, false); };
  rodar(1200);
  assert.ok(Math.abs(s.sede - 50) < .01 && Math.abs(s.fome - 66.67) < .01 && s.vida === 100);
  rodar(1300);
  assert.ok(s.sede === 0 && Math.abs(s.vida - 50) <= 1, `${s.vida}`);
  rodar(1000);
  assert.equal(s.vida, 0);
});
test('beber em água doce recupera a sede', () => {
  const j = new Jogador(() => -3, { x: 0, z: 0 }, () => true);
  j.s.sede = 20;
  passar(j, 5);
  assert.ok(j.bebendo && j.s.sede > 55);
});
test('morto não se mexe, e renascer só vale morto', () => {
  const j = new Jogador();
  j.s.vida = 50;
  j.renascer();
  assert.equal(j.s.vida, 50);
  j.s.vida = 0;
  j.receber(cmd(1));
  j.avancar(1 / 60);
  assert.ok(j.morto && j.ack === 1 && j.e.z === 0);
  j.renascer();
  assert.deepEqual(j.s, statusCheio());
});
test('queda alta machuca, pulo não', () => {
  const pulo = new Jogador();
  pulo.receber({ ...cmd(1), frente: 0, pular: true });
  for (let i = 2; i < 90; i++) { pulo.receber({ ...cmd(i), frente: 0 }); pulo.avancar(1 / 60); }
  assert.equal(pulo.s.vida, 100);
  const queda = new Jogador();
  queda.e.y = 20; queda.e.noChao = false;
  for (let i = 1; i < 120; i++) { queda.receber({ ...cmd(i), frente: 0 }); queda.avancar(1 / 60); }
  assert.ok(queda.s.vida < 60 && queda.s.vida > 0, `${queda.s.vida}`);
});
test('colher exige proximidade, esvazia para todos e não gasta com mochila cheia', () => {
  const a = new Arbustos(), s = statusCheio(), inv = kitInicial(), lista = [{ tipo: 'arbusto' as const, x: 1, z: 0, escala: 1 }];
  assert.equal(a.colher(s, inv, 10, 0, lista, 0), 'Nenhum arbusto por perto');
  const cheia = vazio().map(() => ({ item: 'pedra_mao' as const, qtd: 1 }));
  assert.equal(a.colher(s, cheia, 0, 0, lista, 0), 'Mochila cheia');
  assert.equal(a.colher(s, inv, 0, 0, lista, 0), '+3 frutas');
  assert.equal(a.colher(s, inv, 0, 0, lista, 30), 'Arbusto vazio');
  assert.equal(a.colher(s, inv, 0, 0, lista, 61), '+3 frutas');
  assert.equal(inv[1]!.qtd, 10);
});
test('todo mundo tem arbustos e água doce perto o bastante do nascimento', () => {
  for (const id of SERVIDORES) {
    const m = criarMundo(id, 1), { x, z } = m.nascimento;
    let agua = Infinity, comida = Infinity;
    for (let a = -400; a <= 400; a += 4) for (let b = -400; b <= 400; b += 4)
      if (m.aguaDoce(x + a, z + b)) agua = Math.min(agua, Math.hypot(a, b));
    for (let cx = -3; cx <= 3; cx++) for (let cz = -3; cz <= 3; cz++)
      for (const o of m.objetos(Math.floor(x / 64) + cx, Math.floor(z / 64) + cz))
        if (o.tipo === 'arbusto') comida = Math.min(comida, Math.hypot(o.x - x, o.z - z));
    console.log(id, 'água a', Math.round(agua), 'm; arbusto a', Math.round(comida), 'm');
    assert.ok(agua < 400 && comida < 200);
  }
});
