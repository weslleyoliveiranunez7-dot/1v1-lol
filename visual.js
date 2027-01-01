// Cenário (grama, céu, árvores) e visual do lobby
const Grama=(()=>{
  const al=Math.random;
  cena.background=textura(2,256,g=>{const d=g.createLinearGradient(0,0,0,256);d.addColorStop(0,'#2f73d6');d.addColorStop(.45,'#8cc4f5');d.addColorStop(.6,'#e4f4ff');g.fillStyle=d;g.fillRect(0,0,2,256)});
  cena.fog.color.set('#bfe0f5');cena.fog.near=55;cena.fog.far=190;
  const solo=textura(256,256,g=>{g.fillStyle='#4f8a34';g.fillRect(0,0,256,256);
    for(let i=0;i<5000;i++){g.strokeStyle=`hsl(${80+al()*35},${40+al()*25}%,${25+al()*22}%)`;const x=al()*256,y=al()*256;g.beginPath();g.moveTo(x,y);g.lineTo(x+al()*4-2,y-2-al()*6);g.stroke()}});
  solo.wrapS=solo.wrapT=T.RepeatWrapping;solo.repeat.set(80,80);solo.anisotropy=piso.anisotropy;
  chao.material.map=solo;chao.material.needsUpdate=true;
  montes.material.color.set('#5f8f8a');

  // tufos que acompanham a câmera e balançam com o vento
  const R=44,N=toque?6000:14000,pos=[],cor=[],base=new T.Color('#3d7426'),ponta=new T.Color('#b4df5a');
  for(let i=0;i<4;i++){const a=i*1.7,x=Math.cos(a)*.14,z=Math.sin(a)*.14,lx=Math.cos(a+1.6)*.035,lz=Math.sin(a+1.6)*.035,h=.22+al()*.2;
    pos.push(x-lx,0,z-lz, x+lx,0,z+lz, x*1.7,h,z*1.7);
    for(const c of[base,base,ponta])cor.push(c.r,c.g,c.b)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(cor,3));
  const dados=new Uint8Array(128*128*4),mask=new T.DataTexture(dados,128,128,T.RGBAFormat);mask.needsUpdate=true;
  const U={tempo:{value:0},mask:{value:mask}};
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:true});
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader='uniform float tempo;uniform sampler2D mask;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec2 o=instanceMatrix[3].xz;
      vec2 c=mod(o-cameraPosition.xz,${R}.0)-${R/2}.0+cameraPosition.xz;
      vec3 w=mat3(instanceMatrix)*transformed;
      float some=1.0-smoothstep(${(R*.35).toFixed(1)},${(R*.5).toFixed(1)},distance(c,cameraPosition.xz));
      vec2 cel=(floor(c/4.0)+64.5)/128.0;
      some*=1.0-step(.5,texture2D(mask,cel).r);
      w*=some;
      float v=sin(tempo*1.8+c.x*.5+c.y*.35)*.22*w.y;
      w.x+=v;w.z+=v*.5;
      w.xz+=c;
      vec4 mvPosition=viewMatrix*vec4(w,1.0);
      gl_Position=projectionMatrix*mvPosition;`)};
  const grama=new T.InstancedMesh(geo,mat,N),o=new T.Object3D(),tom=new T.Color();
  for(let i=0;i<N;i++){o.position.set(al()*R,0,al()*R);o.rotation.y=al()*6.3;o.scale.setScalar(.7+al()*.7);o.updateMatrix();grama.setMatrixAt(i,o.matrix);
    grama.setColorAt(i,tom.setHSL(.22+al()*.08,.4,.7+al()*.25))}
  grama.frustumCulled=false;cena.add(grama);
  let ant=0,soma=0,nq=0;
  (function vento(t){U.tempo.value=t/1000;
    const d=t-ant;ant=t;
    if(d>0&&d<200){soma+=d;if(++nq===90){const ms=soma/nq;soma=nq=0;
      if(ms>24)grama.count=Math.max(N*.25|0,grama.count*.8|0);else if(ms<18)grama.count=Math.min(N,grama.count*1.1|0)}}
    requestAnimationFrame(vento)})(0);

  // árvores, pedras e nuvens ao redor da área de luta
  function espalhar(g,cor,n,min,max,y,s0,s1){const m=new T.InstancedMesh(g,new T.MeshLambertMaterial({color:cor}),n);
    let k=7;const r=()=>(k=(k*16807)%2147483647)/2147483647;
    for(let i=0;i<n;i++){const a=r()*6.283,d=min+r()*(max-min),e=s0+r()*(s1-s0);o.position.set(Math.cos(a)*d,y*e,Math.sin(a)*d);o.rotation.set(0,r()*6,0);o.scale.setScalar(e);o.updateMatrix();m.setMatrixAt(i,o.matrix)}
    m.frustumCulled=false;cena.add(m);return m}
  espalhar(new T.CylinderGeometry(.25,.4,2.4,6),'#6d4527',90,70,150,1.2,1,2);
  espalhar(new T.ConeGeometry(1.8,3.6,7),'#2f6b35',90,70,150,3.6,1,2);
  espalhar(new T.ConeGeometry(1.3,2.8,7),'#438a40',90,70,150,5,1,2);
  espalhar(new T.DodecahedronGeometry(1,0),'#8d949c',40,60,140,.4,.6,2.2);
  const nuvem=textura(128,64,g=>{for(const[x,y,r]of[[40,38,22],[64,28,26],[90,38,22],[66,42,24]]){const d=g.createRadialGradient(x,y,0,x,y,r);d.addColorStop(0,'#ffffffee');d.addColorStop(1,'#fff0');g.fillStyle=d;g.fillRect(0,0,128,64)}});
  for(let i=0;i<14;i++){const s=new T.Sprite(new T.SpriteMaterial({map:nuvem,fog:false,depthWrite:false})),a=i/14*6.283;s.position.set(Math.cos(a)*220,60+i*37%45,Math.sin(a)*220);s.scale.set(70,32,1);cena.add(s)}

  // sem grama atravessando pisos e rampas no térreo
  return{mascara(){dados.fill(0);for(const q of pecas.values())if(q.n===0&&(q.t===1||q.t===2)){const x=q.x+64,z=q.z+64;if(x>=0&&x<128&&z>=0&&z<128)dados[(z*128+x)*4]=255}mask.needsUpdate=true}};
})();
window.Grama=Grama;

{const s=document.createElement('style');s.textContent=`
#lobby{background:radial-gradient(circle at 78% 16%,#fffbe0 0 5%,#ffe9a055 9%,#0000 20%),linear-gradient(#1f5fc4,#6fb6f2 48%,#d8f1ff 62%,#5da23c 62.2%,#23501c)!important}
#lobby:before{left:-10%!important;right:-10%!important;bottom:36%!important;height:16%!important;background:#3f7d4a!important;clip-path:polygon(0 100%,0 65%,12% 20%,26% 70%,40% 35%,55% 80%,72% 10%,86% 60%,94% 35%,100% 55%,100% 100%)!important}
#lobby button{background:linear-gradient(#2c4a8f,#16275a)!important;border-bottom:3px solid #0a1230!important;font-weight:800}
#lobby button:active{transform:translateY(2px)}
#lobby #abas button.on{background:#fff!important}
#lobby #jogar{background:linear-gradient(#fff36b,#ffb800)!important;border-bottom:5px solid #b36b00!important;height:52px;box-shadow:0 0 22px #ffd21c99}
#abas{padding:5px 8px;border-radius:12px;background:#0a1440b0}
#lobby #jogo,#lobby #painel{background:#0a1440d9;border:1px solid #ffffff33;box-shadow:0 8px 24px #0006}
#lobby #msg{top:56px}`;document.head.append(s)}
