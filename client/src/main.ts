import * as THREE from 'three';
import { novoEstado, passo, PASSO, type Jogadores } from '@bg/shared';
import { somPouso, somPulo } from './audio/sons.ts';
import { criarCena } from './core/cena.ts';
import { conectar } from './net/rede.ts';
import { criarControles } from './player/controles.ts';
import { mostrarServidores } from './ui/servidores.ts';

const tela = document.querySelector<HTMLCanvasElement>('#tela')!;
const fps = document.querySelector('#fps')!;
const { renderer, cena, camera } = criarCena(tela);
const controles = criarControles(tela);

let estado = novoEstado(), outros: Jogadores = {}, situacao = 'sozinho';
const bonecos = new Map<string, THREE.Mesh>();
const forma = new THREE.CapsuleGeometry(.4, 1);
const cor = new THREE.MeshLambertMaterial({ color: 0xd9534f });
let rede: Awaited<ReturnType<typeof conectar>> | null = null;
// ?servidor=https://endereço — sem isso, joga sozinho
const url = new URLSearchParams(location.search).get('servidor');
if (url) mostrarServidores(url, async (s, nome) => {
  rede = await conectar(url, s.sala!, nome, e => { estado = e; }, o => { outros = o; }, x => { situacao = x === 'online' ? `online ${s.id}` : x; });
  situacao = `online ${s.id}`;
});

function desenharOutros(dt: number) {
  for (const [id, b] of bonecos) if (!outros[id]) { cena.remove(b); bonecos.delete(id); }
  for (const [id, o] of Object.entries(outros)) {
    let b = bonecos.get(id);
    if (!b) { b = new THREE.Mesh(forma, cor); b.position.set(o.e.x, o.e.y + .9, o.e.z); cena.add(b); bonecos.set(id, b); }
    b.position.lerp(new THREE.Vector3(o.e.x, o.e.y + .9, o.e.z), 1 - Math.exp(-15 * dt));
    b.scale.y = o.e.agachado ? .7 : 1;
  }
}

let ult = performance.now(), altura = 1.6, quadros = 0, marca = ult, acumulado = 0, seq = 0, yaw = 0, pitch = 0;
renderer.setAnimationLoop((t: number) => {
  const dt = Math.max(0, Math.min((t - ult) / 1000, .1));
  ult = t;
  acumulado += dt;
  while (acumulado >= PASSO) {
    acumulado -= PASSO;
    const lido = controles.ler(), antes = estado;
    yaw = lido.cmd.yaw; pitch = lido.pitch;
    estado = passo(estado, lido.cmd, PASSO);
    rede?.enviar({ ...lido.cmd, seq: ++seq });
    if (antes.noChao && estado.vy > 0) somPulo();
    if (!antes.noChao && estado.noChao) somPouso();
  }
  desenharOutros(dt);
  altura += ((estado.agachado ? 1.05 : 1.6) - altura) * (1 - Math.exp(-12 * dt));
  camera.position.set(estado.x, estado.y + altura, estado.z);
  camera.rotation.set(pitch, yaw + Math.PI, 0);
  renderer.render(cena, camera);
  quadros++;
  if (t - marca >= 1000) { fps.textContent = `${quadros} FPS · ${situacao} · ${Object.values(outros).map(o => o.nome).join(', ')}`; quadros = 0; marca = t; }
});
