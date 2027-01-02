// Geração determinística do mundo: cliente e servidor calculam o mesmo terreno pela semente.
export const MEIO = 1024;   // mapa de 2048 x 2048 m
export const CHUNK = 64;
export const CELULA = 2;    // resolução do terreno (malha e colisão usam a mesma)
export const AGUA = 0;

export type Bioma = 'agua' | 'praia' | 'planicie' | 'floresta' | 'montanha' | 'neve';
export type Objeto = { tipo: 'arvore' | 'rocha' | 'arbusto' | 'metal'; x: number; z: number; escala: number };
export type Area = { x: number; z: number; r: number };
export type Ponto = { nome: string; x: number; z: number };

function hash(x: number, z: number, s: number) {
  let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const suave = (a: number, b: number, n: number) => {
  const t = Math.max(0, Math.min(1, (n - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function ruido(x: number, z: number, s: number) {
  const ix = Math.floor(x), iz = Math.floor(z), u = suave(0, 1, x - ix), v = suave(0, 1, z - iz);
  const a = hash(ix, iz, s), b = hash(ix + 1, iz, s), c = hash(ix, iz + 1, s), d = hash(ix + 1, iz + 1, s);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}
const fractal = (x: number, z: number, s: number) =>
  ruido(x, z, s) * .6 + ruido(x * 2.1, z * 2.1, s + 11) * .28 + ruido(x * 4.3, z * 4.3, s + 23) * .12;

export function semente(mundo: string, ciclo: number) {
  let h = 2166136261;
  for (const c of `${mundo}:${ciclo}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h | 0;
}

export function criarMundo(nome: string, ciclo: number) {
  const s = semente(nome, ciclo);
  const lagos: Area[] = [0, 1, 2, 3, 4].map(i => ({
    x: (hash(i, 1, s) - .5) * 1200, z: (hash(i, 2, s) - .5) * 1200, r: 35 + hash(i, 3, s) * 45,
  }));

  function altura(x: number, z: number) {
    const m = suave(.52, .74, fractal(x / 420, z / 420, s + 1));
    let h = 4 + (fractal(x / 260, z / 260, s) - .5) * 22 + m * m * (28 + fractal(x / 110, z / 110, s + 3) * 45);
    const rio = (1 - suave(.008, .04, Math.abs(ruido(x / 240, z / 240, s + 2) - .5))) * (1 - suave(0, .35, m));
    h += (-2.4 - h) * rio;
    for (const l of lagos) h += (-3 - h) * (1 - suave(l.r * .6, l.r * 1.5, Math.hypot(x - l.x, z - l.z))) * (1 - m);
    return h + (-9 - h) * suave(.72, .97, Math.hypot(x, z) / MEIO); // ilha: o mar cerca tudo
  }
  // mesma interpolação dos triângulos desenhados pelo cliente
  function chao(x: number, z: number) {
    const ix = Math.floor(x / CELULA), iz = Math.floor(z / CELULA), u = x / CELULA - ix, v = z / CELULA - iz;
    const h = (a: number, b: number) => altura((ix + a) * CELULA, (iz + b) * CELULA);
    const b = h(1, 0), c = h(0, 1);
    if (u + v <= 1) { const a = h(0, 0); return a + (b - a) * u + (c - a) * v; }
    const d = h(1, 1);
    return d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  function bioma(x: number, z: number, h = chao(x, z)): Bioma {
    if (h < AGUA - .1) return 'agua';
    if (h < 1.4) return 'praia';
    if (h > 40) return 'neve';
    if (h > 17) return 'montanha';
    return fractal(x / 150, z / 150, s + 5) > .54 ? 'floresta' : 'planicie';
  }

  // sorteia pontos em terra firme, afastados entre si
  function espalhar(n: number, sal: number, distancia: number, usados: { x: number; z: number }[]) {
    const achados: { x: number; z: number }[] = [];
    for (let i = 0; i < 4000 && achados.length < n; i++) {
      const p = { x: Math.round((hash(i, sal, s) - .5) * 1500), z: Math.round((hash(i, sal + 1, s) - .5) * 1500) };
      const h = altura(p.x, p.z);
      if (h < 2 || h > 15 || [...usados, ...achados].some(o => Math.hypot(o.x - p.x, o.z - p.z) < distancia)) continue;
      achados.push(p);
    }
    return achados;
  }
  function plano(x: number, z: number) {
    const h = chao(x, z);
    if (h < 1.5 || h > 10) return false;
    for (let a = -16; a <= 16; a += 4) for (let b = -16; b <= 16; b += 4) {
      const v = chao(x + a, z + b);
      if (v < .5 || Math.abs(v - h) > 4) return false;
    }
    return true;
  }
  let nascimento = { x: 0, z: 0 };
  for (let i = 0; i < 4000; i++) {
    const x = Math.round((hash(i, 31, s) - .5) * 1100), z = Math.round((hash(i, 32, s) - .5) * 1100);
    if (plano(x, z)) { nascimento = { x, z }; break; }
  }
  const nomes = ['Porto Velho', 'Torre de Rádio', 'Pedreira', 'Fazenda Abandonada', 'Bunker', 'Farol'];
  const pontos: Ponto[] = espalhar(nomes.length, 41, 230, [nascimento]).map((p, i) => ({ nome: nomes[i]!, ...p }));
  const perigos: Area[] = espalhar(3, 51, 260, [nascimento]).map(p => ({ ...p, r: 90 }));
  const perigoso = (x: number, z: number) => perigos.some(a => Math.hypot(x - a.x, z - a.z) < a.r);

  // objetos de um chunk (recursos coletáveis e arbustos)
  function objetos(cx: number, cz: number): Objeto[] {
    const lista: Objeto[] = [];
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const gx = cx * 8 + i, gz = cz * 8 + j;
      const x = (gx + .15 + hash(gx, gz, s + 61) * .7) * 8, z = (gz + .15 + hash(gx, gz, s + 62) * .7) * 8;
      if (Math.abs(x) > MEIO || Math.abs(z) > MEIO || Math.hypot(x - nascimento.x, z - nascimento.z) < 6) continue;
      const b = bioma(x, z), r = hash(gx, gz, s + 63), escala = .75 + hash(gx, gz, s + 64) * .6;
      const arvore = b === 'floresta' ? .55 : b === 'planicie' ? .05 : 0;
      const rocha = b === 'montanha' ? .18 : b === 'neve' ? .08 : b === 'agua' ? 0 : .025;
      const arbusto = b === 'planicie' || b === 'floresta' ? .035 : 0;
      const metal = b === 'montanha' ? .04 : b === 'neve' ? .05 : b === 'planicie' ? .004 : 0;
      if (r < arvore) lista.push({ tipo: 'arvore', x, z, escala });
      else if (r < arvore + rocha) lista.push({ tipo: 'rocha', x, z, escala });
      else if (r < arvore + rocha + arbusto) lista.push({ tipo: 'arbusto', x, z, escala });
      else if (r < arvore + rocha + arbusto + metal) lista.push({ tipo: 'metal', x, z, escala });
    }
    return lista;
  }
  // rios e lagos matam a sede; o mar (perto da borda) não
  const aguaDoce = (x: number, z: number) => chao(x, z) < AGUA - .1 && Math.hypot(x, z) < MEIO * .7;
  // objetos do chunk do ponto e dos 8 vizinhos
  function objetosPerto(x: number, z: number) {
    const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK);
    return [-1, 0, 1].flatMap(a => [-1, 0, 1].flatMap(b => objetos(cx + a, cz + b)));
  }
  return { nome, ciclo, aguaDoce, objetosPerto, altura, chao, bioma, objetos, nascimento, pontos, perigos, perigoso };
}
export type Mundo = ReturnType<typeof criarMundo>;
