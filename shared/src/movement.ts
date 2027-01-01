// Movimento puro (sem DOM nem Three.js): o servidor reutiliza na etapa 3.
export type Estado = {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  noChao: boolean; agachado: boolean; desliza: number; coiote: number; buffer: number;
};
export type Comando = { frente: number; lado: number; yaw: number; correr: boolean; pular: boolean; agachar: boolean };

export const novoEstado = (): Estado =>
  ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, noChao: true, agachado: false, desliza: 0, coiote: 0, buffer: 0 });

const LIMITE = 200; // mapa de 400x400
const prender = (n: number) => Math.max(-LIMITE, Math.min(LIMITE, n));

// pular e agachar valem só no quadro em que foram apertados
export function passo(a: Estado, c: Comando, dt: number): Estado {
  const e = { ...a };
  const forca = Math.hypot(c.frente, c.lado), l = Math.max(1, forca);
  if (c.agachar) {
    e.agachado = !e.agachado;
    const h = Math.hypot(e.vx, e.vz);
    e.desliza = 0;
    if (e.agachado && e.noChao && h > 8.5) { e.desliza = .7; e.vx *= 13.5 / h; e.vz *= 13.5 / h; }
  }
  if (c.pular) { e.agachado = false; e.desliza = 0; e.buffer = .13; }
  const v = (e.agachado ? 4 : c.correr && c.frente > .7 ? 10.5 : 7.5) / l;
  e.desliza -= dt;
  const ka = 1 - Math.exp(-(e.desliza > 0 ? 1.4 : e.noChao ? (forca > .05 ? 14 : 18) : 3.5) * dt);
  const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
  e.vx += ((s * c.frente - co * c.lado) * v - e.vx) * ka;
  e.vz += ((co * c.frente + s * c.lado) * v - e.vz) * ka;
  e.x = prender(e.x + e.vx * dt);
  e.z = prender(e.z + e.vz * dt);
  e.coiote = e.noChao ? .11 : e.coiote - dt;
  if (e.buffer > 0 && e.coiote > 0) { e.vy = 8.8; e.noChao = false; e.buffer = e.coiote = 0; }
  e.buffer -= dt;
  e.vy -= (e.vy < 0 ? 28 : 23) * dt;
  e.y += e.vy * dt;
  e.noChao = e.y <= 0;
  if (e.noChao) { e.y = 0; e.vy = 0; }
  return e;
}
