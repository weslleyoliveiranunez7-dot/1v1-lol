import * as THREE from 'three';
import { AGUA, CELULA, chaveObjeto, CHUNK, MEIO, type Bioma, type Mundo } from '@bg/shared';

const RAIO = 3; // chunks para cada lado (7 x 7)
const CORES: Record<Bioma, number> = {
  agua: 0x8a7a55, praia: 0xdccf94, planicie: 0x6aa84a, floresta: 0x3f7a35, montanha: 0x807a6e, neve: 0xe8eef2,
};

export function criarTerreno(cena: THREE.Scene, mundo: Mundo) {
  const fixos = new THREE.Group();
  cena.add(fixos);
  const geos = {
    tronco: new THREE.CylinderGeometry(.25, .4, 2.6, 5).translate(0, 1.3, 0),
    copa: new THREE.ConeGeometry(1.7, 3.6, 6).translate(0, 4.2, 0),
    rocha: new THREE.DodecahedronGeometry(1, 0).translate(0, .4, 0),
    arbusto: new THREE.DodecahedronGeometry(.7, 0).translate(0, .45, 0),
    fruta: new THREE.OctahedronGeometry(.22, 0).translate(.15, 1.15, .1),
    metal: new THREE.DodecahedronGeometry(.9, 0).translate(0, .4, 0),
    agua: new THREE.PlaneGeometry(MEIO * 2.6, MEIO * 2.6).rotateX(-Math.PI / 2),
    marco: new THREE.CylinderGeometry(.6, .6, 30, 6).translate(0, 15, 0),
  };
  const cor = (color: number) => new THREE.MeshLambertMaterial({ color });
  const mats = {
    chao: new THREE.MeshLambertMaterial({ vertexColors: true }),
    tronco: cor(0x6d4527), copa: cor(0x2f6b35), rocha: cor(0x8d949c), arbusto: cor(0x4d8f3a), fruta: cor(0xd62d45), metal: cor(0xb5703c), marco: cor(0xe0a030),
    agua: new THREE.MeshLambertMaterial({ color: 0x2f8fd0, transparent: true, opacity: .75 }),
  };
  const agua = new THREE.Mesh(geos.agua, mats.agua);
  agua.position.y = AGUA;
  fixos.add(agua);
  for (const p of mundo.pontos) {
    const m = new THREE.Mesh(geos.marco, mats.marco);
    m.position.set(p.x, mundo.chao(p.x, p.z), p.z);
    fixos.add(m);
  }

  const carregados = new Map<string, THREE.Group>();
  const esgotados = new Set<string>();
  const tinta = new THREE.Color(), perigo = new THREE.Color(0xa0452a), base = new THREE.Object3D();

  function criarChunk(cx: number, cz: number) {
    const grupo = new THREE.Group(), n = CHUNK / CELULA, pos: number[] = [], cores: number[] = [], indices: number[] = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const x = cx * CHUNK + i * CELULA, z = cz * CHUNK + j * CELULA, h = mundo.altura(x, z);
      pos.push(x, h, z);
      tinta.setHex(CORES[mundo.bioma(x, z, h)]);
      if (h > AGUA && mundo.perigoso(x, z)) tinta.lerp(perigo, .55);
      cores.push(tinta.r, tinta.g, tinta.b);
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
      indices.push(a, c, b, b, c, d); // mesma diagonal usada na colisão
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    grupo.add(new THREE.Mesh(g, mats.chao));

    const objetos = mundo.objetos(cx, cz).filter(o => !esgotados.has(chaveObjeto(o)));
    const instanciar = (tipo: string, geo: THREE.BufferGeometry, mat: THREE.Material) => {
      const lista = objetos.filter(o => o.tipo === tipo);
      if (!lista.length) return;
      const m = new THREE.InstancedMesh(geo, mat, lista.length);
      lista.forEach((o, i) => {
        base.position.set(o.x, mundo.chao(o.x, o.z), o.z);
        base.scale.setScalar(o.escala);
        base.updateMatrix();
        m.setMatrixAt(i, base.matrix);
      });
      grupo.add(m);
    };
    instanciar('arvore', geos.tronco, mats.tronco);
    instanciar('arvore', geos.copa, mats.copa);
    instanciar('rocha', geos.rocha, mats.rocha);
    instanciar('metal', geos.metal, mats.metal);
    instanciar('arbusto', geos.arbusto, mats.arbusto);
    instanciar('arbusto', geos.fruta, mats.fruta);
    return grupo;
  }
  function soltar(grupo: THREE.Group) {
    for (const o of grupo.children) {
      if (o instanceof THREE.InstancedMesh) o.dispose();
      else if (o instanceof THREE.Mesh) o.geometry.dispose(); // só o chão tem geometria própria
    }
    cena.remove(grupo);
  }

  // refaz só o chunk do objeto, no mesmo quadro (sem piscar)
  function refazer(chaves: string[]) {
    const afetados = new Set(chaves.map(c => c.split(',').map(n => Math.floor(Number(n) / CHUNK)).join()));
    for (const chave of afetados) {
      const velho = carregados.get(chave);
      if (!velho) continue;
      soltar(velho);
      const [cx, cz] = chave.split(',').map(Number) as [number, number];
      const novo = criarChunk(cx, cz);
      carregados.set(chave, novo);
      cena.add(novo);
    }
  }

  return {
    esgotado: (chave: string) => esgotados.has(chave),
    definirEsgotados(chaves: string[]) {
      const mudou = [...esgotados, ...chaves];
      esgotados.clear();
      for (const c of chaves) esgotados.add(c);
      refazer(mudou);
    },
    marcar({ chave, esgotado }: { chave: string; esgotado: boolean }) {
      if (esgotado) esgotados.add(chave);
      else esgotados.delete(chave);
      refazer([chave]);
    },
    // chamado a cada quadro: cria no máximo 1 chunk (o mais próximo) para não engasgar
    atualizar(x: number, z: number) {
      const px = Math.floor(x / CHUNK), pz = Math.floor(z / CHUNK), lim = MEIO / CHUNK;
      for (const [chave, grupo] of carregados) {
        const [cx, cz] = chave.split(',').map(Number) as [number, number];
        if (Math.max(Math.abs(cx - px), Math.abs(cz - pz)) > RAIO + 1) { soltar(grupo); carregados.delete(chave); }
      }
      let melhor: [number, number] | null = null, menor = Infinity;
      for (let cx = px - RAIO; cx <= px + RAIO; cx++) for (let cz = pz - RAIO; cz <= pz + RAIO; cz++) {
        if (cx < -lim || cx >= lim || cz < -lim || cz >= lim || carregados.has(`${cx},${cz}`)) continue;
        const d = (cx - px) ** 2 + (cz - pz) ** 2;
        if (d < menor) { menor = d; melhor = [cx, cz]; }
      }
      if (!melhor) return;
      const grupo = criarChunk(...melhor);
      carregados.set(melhor.join(), grupo);
      cena.add(grupo);
    },
    destruir() {
      for (const g of carregados.values()) soltar(g);
      carregados.clear();
      cena.remove(fixos);
      for (const g of Object.values(geos)) g.dispose();
      for (const m of Object.values(mats)) m.dispose();
    },
  };
}
