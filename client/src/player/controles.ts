import { ligarAudio } from '../audio/sons.ts';

export function criarControles(tela: HTMLCanvasElement) {
  const teclas = new Set<string>();
  const joy = { id: -1, ox: 0, oy: 0, x: 0, y: 0 };
  const olho = { id: -1, x: 0, y: 0 };
  let yaw = 0, pitch = 0, pular = false, agachar = false;

  const olhar = (dx: number, dy: number, k: number) => {
    yaw -= dx * k;
    pitch = Math.max(-1.4, Math.min(1.4, pitch - dy * k));
  };
  addEventListener('keydown', e => {
    ligarAudio();
    teclas.add(e.code);
    if (e.repeat) return;
    if (e.code === 'Space') { e.preventDefault(); pular = true; }
    if (e.code === 'KeyC') agachar = true;
  });
  addEventListener('keyup', e => teclas.delete(e.code));
  addEventListener('blur', () => teclas.clear());
  tela.addEventListener('pointerdown', e => {
    ligarAudio();
    if (e.pointerType === 'mouse') { void tela.requestPointerLock(); return; }
    tela.setPointerCapture(e.pointerId);
    if (e.clientX < innerWidth * .45 && joy.id < 0) Object.assign(joy, { id: e.pointerId, ox: e.clientX, oy: e.clientY });
    else Object.assign(olho, { id: e.pointerId, x: e.clientX, y: e.clientY });
  });
  tela.addEventListener('pointermove', e => {
    if (e.pointerId === joy.id) {
      const x = (e.clientX - joy.ox) / 45, y = (e.clientY - joy.oy) / 45, l = Math.max(1, Math.hypot(x, y));
      joy.x = x / l; joy.y = y / l;
    } else if (e.pointerId === olho.id) {
      olhar(e.clientX - olho.x, e.clientY - olho.y, .006);
      olho.x = e.clientX; olho.y = e.clientY;
    }
  });
  const soltar = (e: PointerEvent) => {
    if (e.pointerId === joy.id) Object.assign(joy, { id: -1, x: 0, y: 0 });
    if (e.pointerId === olho.id) olho.id = -1;
  };
  tela.addEventListener('pointerup', soltar);
  tela.addEventListener('pointercancel', soltar);
  addEventListener('mousemove', e => { if (document.pointerLockElement === tela) olhar(e.movementX, e.movementY, .0025); });

  const botao = (id: string, acao: () => void) =>
    document.querySelector(id)!.addEventListener('pointerdown', e => { e.preventDefault(); ligarAudio(); acao(); });
  botao('#pulo', () => { pular = true; });
  botao('#agacha', () => { agachar = true; });

  const t = (c: string) => (teclas.has(c) ? 1 : 0);
  return {
    ler() {
      const cmd = {
        frente: t('KeyW') - t('KeyS') - joy.y,
        lado: t('KeyD') - t('KeyA') + joy.x,
        correr: teclas.has('ShiftLeft') || teclas.has('ShiftRight') || Math.hypot(joy.x, joy.y) > .97,
        yaw, pular, agachar,
      };
      pular = agachar = false;
      return { cmd, pitch };
    },
  };
}
