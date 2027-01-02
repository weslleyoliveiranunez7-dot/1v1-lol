// Sobe o servidor de verdade e liga 2 clientes.
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { Client } from '@colyseus/sdk';

const srv = spawn('node', ['server/src/index.ts'], { stdio: 'inherit', env: { ...process.env, PORT: '2599' } });
const esperar = ms => new Promise(r => setTimeout(r, ms));
try {
  await esperar(3000);
  const lista = await (await fetch('http://localhost:2599/servidores')).json();
  assert.equal(lista.length, 4);
  const novo = () => new Client('http://localhost:2599');
  const a = await novo().joinById(lista[0].sala);
  const b = await novo().joinById(lista[0].sala);
  let foto = {};
  a.onMessage('foto', () => {});
  let inicio;
  b.onMessage('foto', f => { foto = f; inicio ??= f[a.sessionId]?.e.z; });
  await esperar(200);
  for (let seq = 1; seq <= 60; seq++) {
    a.send('entrada', { seq, frente: 1, lado: 0, yaw: 0 });
    await esperar(16);
  }
  await esperar(500);
  assert.ok(foto[a.sessionId].e.z - inicio > 3, 'o outro cliente não viu o movimento');
  assert.equal(foto[b.sessionId].s.vida, 100);
  assert.equal(foto[a.sessionId].s, undefined, 'status de outro jogador vazou');
  let inv;
  a.onMessage('inv', i => { inv = i; });
  a.send('usar', { n: 1, slot: 1 });
  a.send('usar', { n: 1, slot: 1 });
  await esperar(300);
  assert.equal(inv[1].qtd, 3, 'pacote repetido consumiu duas vezes');
  console.log('OK: 2 clientes no mesmo mundo');
  const resto = [];
  for (let i = 0; i < 18; i++) resto.push(await novo().joinById(lista[0].sala));
  await assert.rejects(novo().joinById(lista[0].sala), 'o 21º entrou');
  const c = await novo().joinById(lista[1].sala);
  let isolada = {};
  c.onMessage('foto', f => { isolada = f; });
  await esperar(300);
  assert.deepEqual(Object.keys(isolada), [c.sessionId], 'mundos misturados');
  await assert.rejects(novo().create('mundo', { id: 'BR-001' }), 'criou mundo duplicado');
  console.log('OK: limite de 20 e mundos isolados');
  for (const s of [a, b, c, ...resto]) await s.leave();
} finally {
  srv.kill();
}
process.exit(0);
