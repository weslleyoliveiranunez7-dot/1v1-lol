// Sobe o servidor de verdade e liga 2 clientes.
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { Client } from '@colyseus/sdk';

const srv = spawn('node', ['server/src/index.ts'], { stdio: 'inherit', env: { ...process.env, PORT: '2599' } });
const esperar = ms => new Promise(r => setTimeout(r, ms));
try {
  await esperar(3000);
  const a = await new Client('http://localhost:2599').joinOrCreate('mundo');
  const b = await new Client('http://localhost:2599').joinOrCreate('mundo');
  let foto = {};
  a.onMessage('foto', () => {});
  b.onMessage('foto', f => { foto = f; });
  for (let seq = 1; seq <= 60; seq++) {
    a.send('entrada', { seq, frente: 1, lado: 0, yaw: 0 });
    await esperar(16);
  }
  await esperar(500);
  assert.ok(foto[a.sessionId].e.z > 3, 'o outro cliente não viu o movimento');
  console.log('OK: 2 clientes no mesmo mundo');
  await a.leave(); await b.leave();
} finally {
  srv.kill();
}
process.exit(0);
