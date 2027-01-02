import * as THREE from 'three';

export function criarCena(tela: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x87c5eb);
  cena.add(new THREE.HemisphereLight(0xffffff, 0x446633, 2));
  cena.fog = new THREE.Fog(0x87c5eb, 110, 195); // esconde a borda dos chunks carregados
  const camera = new THREE.PerspectiveCamera(75, 1, .1, 500);
  camera.rotation.order = 'YXZ';
  const ajustar = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', ajustar);
  ajustar();
  return { renderer, cena, camera };
}
