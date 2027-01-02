import * as THREE from 'three';
import { alvoNaFrente, criarMundo, INTERVALO_BATER, novoEstado, passo, PASSO, type Jogadores, type Mundo } from '@bg/shared';
import { somPouso, somPulo } from './audio/sons.ts';
import { criarCena } from './core/cena.ts';
import { conectar } from './net/rede.ts';
import { criarControles } from './player/controles.ts';
import { mostrarServidores } from './ui/servidores.ts';
import { criarInventario } from './ui/inventario.ts';
import { criarStatus } from './ui/status.ts';
import { criarTerreno } from './world/terreno.ts';

const tela = document.querySelector<HTMLCanvasElement>('#tela')!;
const fps = document.querySelector('#fps')!;
const { renderer, cena, camera } = criarCena(tela);
const controles = criarControles(tela);
let morto = false;
const status = criarStatus(() => rede?.colher(), () => rede?.renascer());
const mochila = criarInventario((tipo, dado) => rede?.agir(tipo, dado));

const nascer = (m: Mundo) => ({ ...novoEstado(), ...m.nascimento, y: m.chao(m.nascimento.x, m.nascimento.z) });
// sem servidor, mostra o mundo do BR-001 no ciclo 1
let mundo = criarMundo('BR-001', 1), terreno = criarTerreno(cena, mundo);
let estado = nascer(mundo), outros: Jogadores = {}, situacao = 'sozinho';
const bonecos = new Map<string, THREE.Mesh>();
const forma = new THREE.CapsuleGeometry(.4, 1);
const cor = new THREE.MeshLambertMaterial({ color: 0xd9534f });
let rede: Awaited<ReturnType<typeof conectar>> | null = null;
// ?servidor=https://endereço — sem isso, joga sozinho
const url = new URLSearchParams(location.search).get('servidor');
if (url) mostrarServidores(url, async (s, nome) => {
  const novo = criarMundo(s.id, s.ciclo);
  rede = await conectar(url, s.sala!, nome, novo.chao, e => { estado = e; },
    eu => { morto = eu.morto; status.mostrar(eu); if (morto) mochila.fechar(); }, status.avisar, mochila.mostrar,
    c => terreno.definirEsgotados(c), r => terreno.marcar(r), o => { outros = o; }, x => { situacao = x === 'online' ? `online ${s.id}` : x; });
  terreno.destruir();
  mundo = novo;
  terreno = criarTerreno(cena, mundo);
  estado = nascer(mundo); // o servidor corrige na primeira foto
  situacao = `online ${s.id}`;
});

// segurar o botão repete no ritmo que o servidor aceita
const bater = document.createElement('button');
bater.textContent = 'Bater';
bater.style.cssText = 'right:110px;bottom:60px;display:none';
document.body.append(bater);
let golpeando = 0;
const golpe = () => { if (!morto) rede?.bater(); };
const parar = () => { clearInterval(golpeando); golpeando = 0; };
const comecar = () => { if (!golpeando) { golpe(); golpeando = window.setInterval(golpe, INTERVALO_BATER * 1000); } };
bater.addEventListener('pointerdown', e => { e.preventDefault(); bater.setPointerCapture(e.pointerId); comecar(); });
for (const fim of ['pointerup', 'pointercancel', 'lostpointercapture']) bater.addEventListener(fim, parar);
tela.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && document.pointerLockElement === tela) comecar(); });
addEventListener('pointerup', e => { if (e.pointerType === 'mouse') parar(); });
addEventListener('blur', parar);

function desenharOutros(dt: number) {
  for (const [id, b] of bonecos) if (!outros[id]) { cena.remove(b); bonecos.delete(id); }
  for (const [id, o] of Object.entries(outros)) {
    let b = bonecos.get(id);
    if (!b) { b = new THREE.Mesh(forma, cor); b.position.set(o.e.x, o.e.y + .9, o.e.z); cena.add(b); bonecos.set(id, b); }
    b.position.lerp(new THREE.Vector3(o.e.x, o.e.y + .9, o.e.z), 1 - Math.exp(-15 * dt));
    b.scale.y = o.e.agachado ? .7 : 1;
  }
}

let vistoArbusto = 0;
let ult = performance.now(), altura = 1.6, quadros = 0, marca = ult, acumulado = 0, seq = 0, yaw = 0, pitch = 0;
renderer.setAnimationLoop((t: number) => {
  const dt = Math.max(0, Math.min((t - ult) / 1000, .1));
  ult = t;
  acumulado += dt;
  while (acumulado >= PASSO) {
    acumulado -= PASSO;
    const lido = controles.ler(), antes = estado;
    yaw = lido.cmd.yaw; pitch = lido.pitch;
    if (!morto) estado = passo(estado, lido.cmd, PASSO, mundo.chao);
    rede?.enviar({ ...lido.cmd, seq: ++seq });
    if (antes.noChao && estado.vy > 0) somPulo();
    if (!antes.noChao && estado.noChao) somPouso();
  }
  desenharOutros(dt);
  terreno.atualizar(estado.x, estado.z);
  // objetosPerto é recalculado poucas vezes por segundo
  if (t - vistoArbusto > 250) {
    vistoArbusto = t;
    const perto = !!rede && !morto ? mundo.objetosPerto(estado.x, estado.z) : [];
    const temAlvo = !!alvoNaFrente(perto, estado.x, estado.z, yaw, terreno.esgotado);
    bater.style.display = temAlvo ? 'block' : 'none';
    if (!temAlvo) parar();
    status.podeColher(perto
      .some(o => o.tipo === 'arbusto' && Math.hypot(o.x - estado.x, o.z - estado.z) <= 2.5));
  }
  altura += ((estado.agachado ? 1.05 : 1.6) - altura) * (1 - Math.exp(-12 * dt));
  camera.position.set(estado.x, estado.y + altura, estado.z);
  camera.rotation.set(pitch, yaw + Math.PI, 0);
  renderer.render(cena, camera);
  quadros++;
  if (t - marca >= 1000) {
    const perto = mundo.pontos.find(p => Math.hypot(p.x - estado.x, p.z - estado.z) < 40);
    const onde = [mundo.bioma(estado.x, estado.z), perto?.nome, mundo.perigoso(estado.x, estado.z) && 'ÁREA PERIGOSA',
      `${Math.round(estado.x)}, ${Math.round(estado.z)}`].filter(Boolean).join(' · ');
    fps.textContent = `${quadros} FPS · ${situacao} · ${onde} · ${Object.values(outros).map(o => o.nome).join(', ')}`;
    quadros = 0; marca = t;
  }
});
