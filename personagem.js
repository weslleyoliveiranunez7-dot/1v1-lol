// Personagens: esqueleto (SkinnedMesh), músculos, escultura, malha subdividida, oclusão,
// pele com dispersão subsuperficial, normais, cabelo, decalques e ragdoll
(()=>{
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),SEG=toque?14:24,rnd=Math.random;
const lim=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),suave=(a,b,v)=>{const t=lim((v-a)/(b-a));return t*t*(3-2*t)};
const sino=(v,c,l)=>Math.exp(-(((v-c)/l)**2));

// mapas de normais gerados a partir de um relevo (poros da pele / trama do tecido)
function normais(alt,forca,rep){
  const N=128,h=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)h.push(alt(x,y));
  const H=(x,y)=>h[((y+N)%N)*N+(x+N)%N];
  const t=textura(N,N,g=>{const d=g.createImageData(N,N);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const n=V((H(x-1,y)-H(x+1,y))*forca,(H(x,y+1)-H(x,y-1))*forca,1).normalize();
      d.data.set([n.x*127+128,n.y*127+128,n.z*127+128,255],(y*N+x)*4)}
    g.putImageData(d,0,0)});
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);return t}
const poros=normais(()=>rnd(),.35,3),trama=normais((x,y)=>(x%4<2)^(y%4<2)?1:0,.6,4);
const phong=(cor,o)=>new T.MeshPhongMaterial(Object.assign({color:cor,shininess:8,specular:'#1a1411',vertexColors:true},o));

// pele: luz avermelhada atravessando as bordas (aproximação de dispersão subsuperficial)
const pele=o=>{const m=phong('#e9ac84',Object.assign({shininess:18,specular:'#3a251c',normalMap:poros},o));
  m.normalScale.set(.35,.35);
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace(/#include <output_fragment>|gl_FragColor = vec4\( outgoingLight, diffuseColor\.a \);/,x=>`
    float borda=pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.0);
    outgoingLight+=diffuseColor.rgb*vec3(.38,.08,.04)*(borda+.12);
    `+x)};
  m.customProgramCacheKey=()=>'pele';return m};
const pBraco=pele({skinning:true}),pRosto=pele(),calca=phong('#596043',{skinning:true,normalMap:trama});

// membro contínuo: anéis interpolados (subdivisão), perfil muscular, pesos por osso e AO por vértice
function membro(pts,raios,junta,musc){
  const curva=new T.CatmullRomCurve3(pts,false,'catmullrom',.15),AN=SEG*2,pos=[],uv=[],cor=[],ind=[],si=[],sw=[];
  const q=curva.getSpacedPoints(AN),f=curva.computeFrenetFrames(AN,false);
  let ij=0;q.forEach((v,i)=>{if(v.distanceTo(junta)<q[ij].distanceTo(junta))ij=i});const tj=ij/AN;
  for(let i=0;i<=AN;i++){const s=i/AN,t=s<tj?s/tj*.5:.5+(s-tj)/(1-tj)*.5,k=t*(raios.length-1),a=Math.floor(k),b=Math.min(a+1,raios.length-1);
    const base=raios[a]+(raios[b]-raios[a])*suave(0,1,k-a);
    for(let j=0;j<=SEG;j++){const an=j/SEG*6.2832,d=f.normals[i].clone().multiplyScalar(Math.cos(an)).addScaledVector(f.binormals[i],Math.sin(an));
      // feixes: bíceps/coxa na frente, tríceps/panturrilha atrás, com sulco entre eles
      const r=base*(1+.22*sino(t,.23,.11)*Math.max(0,d.z)+.17*sino(t,.3,.13)*Math.max(0,-d.z)+.14*sino(t,.66,.1)-.07*sino(t,.25,.14)*sino(Math.abs(d.z),0,.25));
      pos.push(...q[i].clone().addScaledVector(d,r).toArray());uv.push(j/SEG,t*2);
      const ao=1-.32*sino(t,.5,.045)-.25*sino(t,0,.07)-.1*sino(Math.abs(d.z),0,.3)*sino(t,.25,.15);cor.push(ao,ao,ao);
      const w2=suave(.4,.6,t),wm=musc?.85*sino(t,.24,.13)*(1-w2):0;
      si.push(0,2,1,0);sw.push(1-w2-wm,w2,wm,0)}}
  for(let i=0;i<AN;i++)for(let j=0;j<SEG;j++){const a=i*(SEG+1)+j,b=a+SEG+1;ind.push(a,a+1,b,b,a+1,b+1)}
  const g=new T.BufferGeometry(),at=(n,a,s)=>g.setAttribute(n,new T.Float32BufferAttribute(a,s));
  at('position',pos,3);at('uv',uv,2);at('color',cor,3);at('skinWeight',sw,4);
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setIndex(ind);g.computeVertexNormals();
  g.userData={junta,meio:pts[0].clone().lerp(junta,.48)};return g}

// esqueleto: raiz → (músculo, junta)
function vestirOsso(pai,geo,mat){
  const m=new T.SkinnedMesh(geo,mat),raiz=new T.Bone(),mus=new T.Bone(),junta=new T.Bone(),u=geo.userData;
  mus.position.copy(u.meio);junta.position.copy(u.junta);raiz.add(mus,junta);m.add(raiz);pai.add(m);
  m.updateMatrixWorld(true);m.bind(new T.Skeleton([raiz,mus,junta]));m.frustumCulled=false;return{mus,junta}}

// escultura da cabeça: "pincéis" que empurram ou afundam a esfera; o que afunda fica mais escuro
const cabeca=(()=>{
  const g=new T.SphereGeometry(.19,toque?40:64,toque?30:48),p=g.attributes.position,cor=[],d=V();
  const pinceis=[[0,.25,1,.5,.07],[0,-.05,1,.13,.17],[0,.1,1,.1,.08],[.34,.09,.93,.17,-.05],[-.34,.09,.93,.17,-.05],[.34,.3,.9,.2,.07],[-.34,.3,.9,.2,.07],
    [.6,-.1,.8,.22,.07],[-.6,-.1,.8,.22,.07],[0,-.8,.6,.24,.1],[0,-.36,.93,.12,.06],[0,-.48,.88,.07,-.05],[.55,-.62,.55,.22,-.05],[-.55,-.62,.55,.22,-.05]];
  for(let i=0;i<p.count;i++){d.fromBufferAttribute(p,i).normalize();let e=0,ao=1;
    for(const[x,y,z,r,f]of pinceis){const w=sino(d.distanceTo(V(x,y,z).normalize()),0,r);e+=w*f;if(f<0)ao+=w*f*3.5}
    const s=1+e,largura=1-.2*suave(-.15,-.9,d.y);
    p.setXYZ(i,d.x*.19*.95*s*largura,d.y*.19*1.08*s,d.z*.19*.95*s);
    ao-=.3*suave(-.55,-1,d.y);
    // barba por fazer e pintura de guerra (decalque no vértice)
    const barba=suave(-.35,-.6,d.y)*suave(-.1,.5,d.z)*.28,tinta=d.z>.4?sino(d.y+Math.abs(d.x)*.35,-.08,.035)*suave(.15,.25,Math.abs(d.x)):0;
    const c=ao*(1-barba)*(1-.75*tinta);cor.push(c,c*(1-.04*barba),c)}
  g.setAttribute('color',new T.Float32BufferAttribute(cor,3));g.computeVertexNormals();return g})();

// fios de cabelo instanciados (atrás, laterais e sobrancelhas)
const fio=(()=>{const g=new T.ConeGeometry(.0035,1,3,3,true);g.translate(0,.5,0);
  const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)-p.getY(i)**2*.25);return g})();
const matFio=new T.MeshPhongMaterial({color:'#ffffff',shininess:50,specular:'#6b4a2a'});
const cabelo=(()=>{
  const N=toque?700:1600,m=new T.InstancedMesh(fio,matFio,N+60),o=new T.Object3D(),c=new T.Color(),Y=V(0,1,0);
  const por=(i,ponto,dir,comp,esp)=>{o.position.copy(ponto);o.quaternion.setFromUnitVectors(Y,dir.normalize());o.scale.set(esp,comp,esp);o.updateMatrix();
    m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.setHSL(.07,.55,.11+rnd()*.13))};
  for(let i=0;i<N;){const d=V(rnd()*2-1,rnd()*1.1-.55,rnd()*1.4-1).normalize();
    if(d.z>.18||d.y>.5||d.y<-.5)continue;
    por(i++,V(d.x*.183,d.y*.2,d.z*.183),V(d.x*.25,-1,d.z*.25-.15),.05+rnd()*.09*suave(.2,-.6,d.z),1)}
  for(let i=0;i<60;i++){const l=i%2?1:-1,u=rnd();
    por(N+i,V(l*(.03+u*.075),.052+Math.sin(u*3)*.012,.184-u*u*.022),V(l,.35-u*.6,0),.02,.8)}
  return m})();

// decalques: emblema no colete e na mochila
const emblema=textura(128,128,g=>{g.translate(64,64);g.fillStyle='#ffd21c';g.strokeStyle='#14161a';g.lineWidth=7;
  g.beginPath();g.moveTo(0,-56);g.lineTo(48,-34);g.lineTo(38,28);g.lineTo(0,58);g.lineTo(-38,28);g.lineTo(-48,-34);g.closePath();g.fill();g.stroke();
  g.fillStyle='#14161a';g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?11:28;g.lineTo(Math.sin(a)*r,-Math.cos(a)*r)}g.fill()});
const matDecal=new T.MeshLambertMaterial({map:emblema,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});
const plano=new T.PlaneGeometry(1,1);

const criarCabelo=()=>{const m=new T.InstancedMesh(fio,matFio,cabelo.count);m.instanceMatrix=cabelo.instanceMatrix;m.instanceColor=cabelo.instanceColor;return m};

const geos={};
function melhorar(g){
  const tronco=g.children.find(c=>c.isGroup&&c.position.x===0),pernas=g.children.filter(c=>c!==tronco&&c.isGroup);
  const armas=Object.values(g.armas),bracos=tronco.children.filter(c=>c.isGroup&&!armas.includes(c));
  const esqPernas=pernas.map(j=>{
    geos.perna??=membro([V(0,.02,0),V(0,-.18,.012),V(0,-.39,0),V(0,-.52,-.012),V(0,-.68,0)],[.12,.11,.085,.095,.075],V(0,-.39,0));
    const velhas=j.children.filter(m=>m.material===matCalca),baixo=j.children.filter(m=>m.position.y<-.5&&m.material!==matCalca);
    velhas.forEach(m=>j.remove(m));const e=vestirOsso(j,geos.perna,calca);
    for(const m of baixo){m.position.sub(e.junta.position);e.junta.add(m)}return e});
  const esqBracos=bracos.map(b=>{
    const lado=b.position.x>0?0:1,[c,m]=lado?[V(.08,-.28,.3),V(.45,-.31,.6)]:[V(.11,-.26,.02),V(-.09,-.34,.3)];
    geos['braco'+lado]??=membro([V(),c.clone().multiplyScalar(.5),c,c.clone().lerp(m,.4),m],[.095,.083,.062,.068,.045],c,true);
    const mao=b.children.find(x=>x.material===matArma);
    b.children.filter(x=>x.material===matAzul&&x.geometry.type==='CylinderGeometry'||x.material===matAzul&&x.geometry.parameters.radius<.12).forEach(x=>b.remove(x));
    const e=vestirOsso(b,geos['braco'+lado],pBraco);
    if(mao){mao.position.sub(c);e.junta.add(mao)}return e});
  // troca a cabeça lisa pela esculpida
  for(const m of[...tronco.children]){const a=m.geometry?.parameters;if(!a)continue;
    if(m.material===matPele&&(a.radius===.19||a.radius===.028)){tronco.remove(m)}
    else if(m.material===matCabelo)tronco.remove(m)}
  const rosto=new T.Mesh(cabeca,pRosto);rosto.position.set(0,1.73-.82,0);
  rosto.add(criarCabelo());tronco.add(rosto);
  for(const[x,y,z,s,r]of[[.1,1.31,.262,.11,0],[0,1.28,-.432,.17,Math.PI]]){const d=new T.Mesh(plano,matDecal);d.position.set(x,y-.82,z);d.scale.set(s,s,1);d.rotation.y=r;tronco.add(d)}
  const andar=g.andar;
  g.andar=(x,z,dt,y,pose)=>{andar(x,z,dt,y,pose);
    const k=Math.min(1,dt*14);
    pernas.forEach((j,i)=>{const r=j.rotation.x,alvo=pose===2?.25:lim(r*1.5+Math.max(0,-r)*.25,0,1.5),o=esqPernas[i].junta.rotation;o.x+=(alvo-o.x)*k});
    bracos.forEach((b,i)=>{const forca=lim(Math.abs(b.rotation.x)/1.5),e=esqBracos[i];
      e.junta.rotation.x=-forca*.25;e.mus.scale.setScalar(1+forca*.28+Math.sin(performance.now()/600)*.012)})};
  return g}

const antes=criarBoneco;criarBoneco=()=>melhorar(antes());
melhorar(boneco);

// bots do treino passam a usar o personagem (o cilindro fica só como área de acerto)
const vermelho=new T.MeshLambertMaterial({color:'#e8334f'});
for(const a of alvos){const c=criarBoneco();c.traverse(o=>{if(o.material===matAzul)o.material=vermelho});c.position.y=-.95;a.m.material.visible=false;a.m.add(c);a.corpoBot=c}

// ---------- ragdoll (Verlet) ----------
const P=[[0,1.75,0],[0,1.45,0],[0,.88,0],[.3,1.4,0],[-.3,1.4,0],[.45,1.12,0],[-.45,1.12,0],[.4,.85,.1],[-.4,.85,.1],[.13,.8,0],[-.13,.8,0],[.14,.43,.03],[-.14,.43,.03],[.15,.07,0],[-.15,.07,0]];
// [a,b,raio,tipo]: 0 colete, 1 pele, 2 calça; sem raio = só mantém a forma
const OSSOS=[[0,1,.07,1],[1,2,.22,0],[1,3,.1,0],[1,4,.1,0],[3,5,.085,1],[4,6,.085,1],[5,7,.06,1],[6,8,.06,1],[2,9,.12,2],[2,10,.12,2],[9,11,.11,2],[10,12,.11,2],[11,13,.085,2],[12,14,.085,2],
  [0,2],[3,4],[3,2],[4,2],[9,10],[1,9],[1,10],[3,9],[4,10]];
const capsula=new T.CylinderGeometry(1,.82,1,12,1,true),esfera=new T.SphereGeometry(1,14,10),calcaR=new T.MeshLambertMaterial({color:'#596043'}),bota=new T.MeshLambertMaterial({color:'#5b3a22'}),corpos=[];
function ragdoll(pes,giro,colete,de){
  const q=new T.Quaternion().setFromAxisAngle(V(0,1,0),giro),emp=V(pes.x-de.x,0,pes.z-de.z).normalize().multiplyScalar(.09);
  if(pes.distanceTo(de)<.5)emp.set(-Math.sin(giro)*.09,0,-Math.cos(giro)*.09);
  const pt=P.map(v=>{const p=V(...v).applyQuaternion(q).add(pes),f=v[1]/1.75;return{p,a:p.clone().addScaledVector(emp,-f*f)}});
  const grupo=new T.Group(),mats=[colete,pele(),calcaR],pecas=[];mats[1].vertexColors=false;
  const bolaR=(i,r,m)=>{const o=new T.Mesh(esfera,m);o.scale.setScalar(r);grupo.add(o);pecas.push({o,i})};
  for(const[a,b,r,t]of OSSOS)if(r){const o=new T.Mesh(capsula,mats[t]);grupo.add(o);pecas.push({o,a,b,r});bolaR(b,r*.85,mats[t])}
  const h=new T.Mesh(cabeca,pRosto);h.add(criarCabelo());grupo.add(h);pecas.push({h});
  bolaR(13,.1,bota);bolaR(14,.1,bota);
  const links=OSSOS.map(([a,b])=>[pt[a],pt[b],pt[a].p.distanceTo(pt[b].p)]);
  cena.add(grupo);corpos.push({grupo,pt,links,pecas,t:0,chao:Math.max(0,Math.floor(pes.y/H+.2)*H),mat:mats[1]});
  if(corpos.length>8)sumir(0)}
function sumir(i){const c=corpos.splice(i,1)[0];cena.remove(c.grupo);c.mat.dispose()}
const Y=V(0,1,0),d=V(),vel=V();
function simular(c){
  for(const n of c.pt){vel.subVectors(n.p,n.a).multiplyScalar(.985);n.a.copy(n.p);n.p.add(vel);n.p.y-=.006}
  for(let k=0;k<6;k++){
    for(const[a,b,L]of c.links){d.subVectors(b.p,a.p);const l=d.length()||1;d.multiplyScalar((l-L)/l*.5);a.p.add(d);b.p.sub(d)}
    for(const n of c.pt){const min=c.chao+.09;if(n.p.y<min){n.p.y=min;n.a.x+=(n.p.x-n.a.x)*.15;n.a.z+=(n.p.z-n.a.z)*.15}}}}
function desenhar(c){
  const p=i=>c.pt[i].p,afunda=Math.max(0,c.t-4)*.35;c.grupo.position.y=-afunda;
  for(const s of c.pecas){
    if(s.h){d.subVectors(p(0),p(1)).normalize();s.h.position.copy(p(0));s.h.quaternion.setFromUnitVectors(Y,d)}
    else if(s.o.geometry===esfera)s.o.position.copy(p(s.i));
    else{d.subVectors(p(s.b),p(s.a));const L=d.length();s.o.position.copy(p(s.a)).addScaledVector(d,.5);s.o.quaternion.setFromUnitVectors(Y,d.normalize());s.o.scale.set(s.r,L,s.r)}}}

// observa quem morreu (bots, rivais e você)
const vivos=new WeakMap();let eu=false,ant=performance.now(),acc=0;
const corDe=g=>{let m=matAzul;g.traverse(o=>{if(o.geometry?.parameters?.radiusTop===.32)m=o.material});return m};
const cair=(g,m)=>ragdoll(V(m.position.x,m.position.y-.95,m.position.z),g.parent.rotation.y+g.rotation.y,corDe(g),p);
(function quadro(t){
  requestAnimationFrame(quadro);const dt=Math.min(.05,Math.max(0,(t-ant)/1000));ant=t;
  for(const a of alvos){
    const corpo=a.corpo||a.corpoBot,vivo=a.corpo?a.vivo:a.m.visible||a.volta===Infinity;
    if(vivos.get(a)===true&&!vivo&&(a.corpo?a.visto:true))cair(corpo,a.m);
    vivos.set(a,vivo);
    if(a.corpoBot&&a.m.visible){a.m.rotation.y=Math.atan2(p.x-a.m.position.x,p.z-a.m.position.z);a.corpoBot.andar(a.m.position.x,a.m.position.z,dt||.016,0,0)}}
  const morto=!!window.assistindo&&vida<=0;
  if(morto&&!eu)ragdoll(p.clone(),yaw,corDe(boneco),p);eu=morto;
  const replay=document.body.classList.contains('replay');
  for(acc=Math.min(acc+dt,.1);acc>=1/60;acc-=1/60)for(const c of corpos)if(c.t<4)simular(c);
  for(let i=corpos.length-1;i>=0;i--){const c=corpos[i];c.t+=dt;c.grupo.visible=!replay;if(c.t>6)sumir(i);else desenhar(c)}
})(ant);
window.Personagem={ragdoll,corpos};
})();
