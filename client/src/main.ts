import { novoEstado, passo } from '@bg/shared';
import { somPouso, somPulo } from './audio/sons.ts';
import { criarCena } from './core/cena.ts';
import { criarControles } from './player/controles.ts';

const tela = document.querySelector<HTMLCanvasElement>('#tela')!;
const fps = document.querySelector('#fps')!;
const { renderer, cena, camera } = criarCena(tela);
const controles = criarControles(tela);

let estado = novoEstado(), ult = performance.now(), altura = 1.6, quadros = 0, marca = ult;
renderer.setAnimationLoop((t: number) => {
  const dt = Math.max(0, Math.min((t - ult) / 1000, .05));
  ult = t;
  const { cmd, pitch } = controles.ler();
  const antes = estado;
  estado = passo(estado, cmd, dt);
  if (antes.noChao && estado.vy > 0) somPulo();
  if (!antes.noChao && estado.noChao) somPouso();
  altura += ((estado.agachado ? 1.05 : 1.6) - altura) * (1 - Math.exp(-12 * dt));
  camera.position.set(estado.x, estado.y + altura, estado.z);
  camera.rotation.set(pitch, cmd.yaw + Math.PI, 0);
  renderer.render(cena, camera);
  quadros++;
  if (t - marca >= 1000) { fps.textContent = `${quadros} FPS`; quadros = 0; marca = t; }
});
