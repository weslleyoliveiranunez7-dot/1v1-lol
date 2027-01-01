// Modo Rust, etapas 1 e 2: nasce pelado com uma pedra; coleta, construção e caixas. Carregar por último.
(()=>{
const tem=new Set([6,0,1,2,3]),PELE='#e9ac84';

// corpo sem roupa
[matAzul,matEscuro,matCalca,calca,calcaR,bota].forEach(m=>m.color.set(PELE));
// braços em 1ª pessoa: pinta só os grupos que têm manga (a arma fica como está)
const bracos=new Set();
for(const t in window.ModelosFP||{})ModelosFP[t].g.traverse(x=>{if(x.material&&x.material.color&&x.material.color.getHexString()==='59663f')bracos.add(x.parent)});
const pintar=[];bracos.forEach(g=>g.traverse(x=>{if(x.material&&x.material.color)pintar.push(x.material)}));
pintar.forEach(m=>m.color.set('#c98f68'));

// pedra no lugar da picareta/butterfly
const geoPedra=new T.DodecahedronGeometry(.09,0),matPedra=new T.MeshLambertMaterial({color:'#8a8580',emissive:'#2a2826'});
function pedra(pai,y){const m=new T.Mesh(geoPedra,matPedra);m.scale.set(1,1.25,.85);m.position.y=y;pai.add(m)}
const fp=window.ModelosFP&&ModelosFP[6];
if(fp&&fp.faca){fp.faca.f.visible=false;pedra(fp.arma,.08)}
const mao=boneco.armas&&boneco.armas[6];
if(mao){mao.children.forEach(c=>c.visible=false);pedra(mao,0)}

// só aparece na barra o que o jogador tem
const estilo=document.createElement('style');document.head.append(estilo);
function barra(){
  const some=[4,5,7,8].filter(t=>!tem.has(t)).map(t=>`#tudo [data-t="${t}"],#tudo #slot${t}`);
  estilo.textContent=some.concat('#tudo #bcaixa').join(',')+'{display:none!important}';
}
const aviso=document.createElement('div');
aviso.style.cssText='position:absolute;top:22%;left:50%;transform:translateX(-50%);color:#fff;text-shadow:0 1px 3px #000;font-size:18px;pointer-events:none';
tudo.append(aviso);let some=0;
function dizer(t){aviso.textContent=t;clearTimeout(some);some=setTimeout(()=>aviso.textContent='',2500)}

const escolher0=escolher;escolher=i=>{if(tem.has(i))escolher0(i)};

// materiais e construção paga
const CUSTO=10;let madeira=0,rocha=0,graveto=0,flechas=0;const ferr=new Set();
const bolsa=document.createElement('div');
bolsa.style.cssText='position:absolute;top:calc(8px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);color:#fff;background:#0007;padding:4px 10px;border-radius:8px;pointer-events:none;white-space:nowrap';
tudo.append(bolsa);
const mostrar=()=>bolsa.textContent=`🪵 ${madeira}   🪨 ${rocha}   🥢 ${graveto}`+(tem.has(7)?`   🏹 ${flechas}`:'')+(ferr.has('machado')?'   🪓':'')+(ferr.has('picareta')?'   ⛏️':'');mostrar();
const construir0=construir;
construir=()=>{
  if(ed)return;
  if(tipo===7)return flechar();
  if(madeira<CUSTO)return dizer('Falta madeira (10 por peça)');
  const n=pecas.size;construir0();
  if(pecas.size>n){madeira-=CUSTO;mostrar()}
};

// árvores e rochas em posições fixas
const lam=c=>new T.MeshLambertMaterial({color:c});
const geoTronco=new T.CylinderGeometry(.25,.4,2.6,6),geoCopa=new T.ConeGeometry(1.6,3.2,7),geoRocha=new T.DodecahedronGeometry(1,0);
const matTronco=lam('#6d4527'),matCopa=lam('#2f6b35'),matRocha=lam('#8d949c');
const nos=[];
function no(madeiraSim,x,z){
  const g=new T.Group();g.position.set(x,0,z);
  const por=(geo,mat,y)=>{const m=new T.Mesh(geo,mat);m.position.y=y;g.add(m);return m};
  if(madeiraSim){por(geoTronco,matTronco,1.3);por(geoCopa,matCopa,4)}else por(geoRocha,matRocha,.5);
  cena.add(g);nos.push({m:g,arvore:madeiraSim,golpes:0});
}
[[-7,10],[11,15],[19,2],[-19,3],[-12,-9],[9,-19],[29,18],[-25,-22],[16,32],[-22,34],[38,-6],[-40,10]].forEach(([x,z])=>no(true,x,z));
[[6,-7],[-15,14],[22,-20],[-4,36],[-30,-2],[34,28]].forEach(([x,z])=>no(false,x,z));
function coletar(c){
  if(c.comida){fome=Math.min(100,fome+15);sede=Math.min(100,sede+5);estado();dizer('Comeu frutas');
    if(++c.golpes>=3){c.m.visible=false;setTimeout(()=>{c.golpes=0;c.m.visible=true},45000)}return}
  const q=c.arvore?(ferr.has('machado')?16:8):(ferr.has('picareta')?10:5);
  if(c.arvore){madeira+=q;dizer('+'+q+' madeira')}else{rocha+=q;dizer('+'+q+' pedra')}
  mostrar();
  if(++c.golpes>=8){c.m.visible=false;setTimeout(()=>{c.golpes=0;c.m.visible=true},60000)}
}

// caixas em posições fixas (iguais para todos)
const geoCaixa=new T.BoxGeometry(1.2,.9,1.2),matCaixa=new T.MeshLambertMaterial({color:'#9a6a34'});
const caixas=[[8,8],[-10,6],[14,-12],[-16,-14],[24,6],[-6,-26],[4,22],[-28,18],[32,-24],[-34,-8]].map(([x,z])=>{
  const m=new T.Mesh(geoCaixa,matCaixa);m.position.set(x,.45,z);cena.add(m);return{m,golpes:0}});
const NOMES={4:'Rifle',5:'Escopeta',8:'Sniper'};
function abrir(c){
  c.m.visible=false;setTimeout(()=>{c.golpes=0;c.m.visible=true},30000);
  const faltam=[4,5,8].filter(t=>!tem.has(t));
  if(!faltam.length){armas.forEach(w=>w.pente=w.max);return dizer('Munição reposta')}
  const t=faltam[Math.random()*faltam.length|0];tem.add(t);armas[t-4].pente=armas[t-4].max;barra();dizer('Você achou: '+NOMES[t]);
}
const atirar0=atirar;
atirar=()=>{
  const bate=tipo===6&&cadencia<=0&&!ed&&vida>0;
  atirar0();
  if(!bate||cadencia<=0)return;
  cam.updateMatrixWorld();raio.setFromCamera({x:0,y:0},cam);
  const h=raio.intersectObjects(caixas.concat(nos).filter(c=>c.m.visible).map(c=>c.m),true)[0];
  if(!h||h.point.distanceTo(p)>4)return;
  Som.acertoPeca();
  const n=nos.find(c=>c.m===h.object.parent);if(n)return coletar(n);
  const c=caixas.find(c=>c.m===h.object);if(!c)return;
  if(++c.golpes>=3)abrir(c);else dizer('Caixa '+c.golpes+'/3');
};

// crafting 3x3: cada quadrado gasta 10 madeira, 5 pedra ou 1 graveto
const MAT={M:['🪵',10],P:['🪨',5],G:['🥢',1]};
const RECEITAS=[
  {nome:'4 gravetos',forma:['M','M'],fazer:()=>graveto+=4},
  {nome:'Machado',id:'machado',forma:['PP','PG',' G']},
  {nome:'Picareta',id:'picareta',forma:['PPP',' G ',' G ']},
  {nome:'Arco',id:'arco',forma:[' GM','G M',' GM']},
  {nome:'8 flechas',forma:['P','G'],fazer:()=>flechas+=8}
];
function achar(g){
  const l=[0,1,2].map(i=>g.slice(i*3,i*3+3).map(c=>c||' ').join(''));
  const ls=[0,1,2].filter(i=>l[i].trim()),cs=[0,1,2].filter(i=>l.some(x=>x[i]!==' '));
  if(!ls.length)return;
  const f=l.slice(ls[0],ls.at(-1)+1).map(x=>x.slice(cs[0],cs.at(-1)+1)),txt=f.join('/');
  const espelho=f.map(x=>[...x].reverse().join('')).join('/');
  return RECEITAS.find(r=>{const t=r.forma.join('/');return t===txt||t===espelho});
}
const grade=Array(9).fill('');let mat='M';
const css=document.createElement('style');
css.textContent='#craft{position:absolute;inset:0;z-index:40;display:none;place-content:center;justify-items:center;gap:8px;background:#000c;color:#fff;overflow:auto}#craft button,#abrircraft{position:static;transform:none;width:auto;height:auto;margin:0;padding:0;border:2px solid #fff5;border-radius:6px;background:#555;color:#fff;font-size:18px}#craft .g{display:grid;grid-template-columns:repeat(3,48px);gap:4px}#craft .g button{height:48px;font-size:24px}#craft .l{display:flex;gap:6px}#craft .l button,#craft>button{padding:6px 12px}#craft small{display:block;text-align:center;line-height:1.5}#tudo #abrircraft{position:absolute;left:10px;top:42%;padding:8px 10px;z-index:5}';
document.head.append(css);
const painelC=document.createElement('div');painelC.id='craft';
const abrirC=document.createElement('button');abrirC.id='abrircraft';abrirC.textContent='🛠️';
tudo.append(abrirC,painelC);
const saldo=m=>m==='M'?madeira:m==='P'?rocha:graveto;
const usado=m=>grade.filter(c=>c===m).length*MAT[m][1];
function botao(pai,txt,fn){const b=document.createElement('button');b.textContent=txt;b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();fn()};pai.append(b);return b}
function caixa(cls){const d=document.createElement('div');d.className=cls;painelC.append(d);return d}
function desenhar(){
  painelC.textContent='';
  const mats=caixa('l');
  for(const m in MAT)botao(mats,MAT[m][0]+' '+(saldo(m)-usado(m)),()=>{mat=m;desenhar()}).style.borderColor=mat===m?'#ffd21c':'';
  const g=caixa('g');
  grade.forEach((c,i)=>botao(g,c?MAT[c][0]:'',()=>{
    if(c)grade[i]='';else if(saldo(mat)-usado(mat)>=MAT[mat][1])grade[i]=mat;else return;
    desenhar()}));
  const r=achar(grade),repetida=r&&r.id&&ferr.has(r.id);
  botao(painelC,!r?'➡ ?':repetida?'Você já tem':'➡ Criar '+r.nome,()=>{
    if(!r||repetida)return;
    madeira-=usado('M');rocha-=usado('P');graveto-=usado('G');grade.fill('');
    r.id?ferr.add(r.id):r.fazer();
    if(r.id==='arco'){tem.add(7);barra();icone()}Som.construir();mostrar();desenhar()});
  const dica=document.createElement('small');
  dica.innerHTML='Gravetos: 🪵 em cima de 🪵<br>Machado: 🪨🪨 / 🪨🥢 / ▫🥢<br>Picareta: 🪨🪨🪨 / ▫🥢▫ / ▫🥢▫<br>Arco: ▫🥢🪵 / 🥢▫🪵 / ▫🥢🪵<br>Flechas: 🪨 em cima de 🥢';painelC.append(dica);
  botao(painelC,'Fechar',alternar);
}
function alternar(){
  const abre=painelC.style.display!=='grid';
  painelC.style.display=abre?'grid':'none';segurando=false;
  if(abre){document.exitPointerLock&&document.exitPointerLock();desenhar()}else grade.fill('');
}
abrirC.onpointerdown=e=>{e.preventDefault();e.stopPropagation();alternar()};
addEventListener('keydown',e=>{if(e.code==='KeyB'&&!e.repeat)alternar()});

// arco: ocupa o lugar do item de pulo (tecla 8)
function icone(){document.querySelectorAll('#tudo [data-t="7"],#tudo #slot7').forEach(b=>{b.textContent='🏹';b.style.lineHeight='1';b.style.fontSize='22px'})}
fantasma.material=fantasma.material.clone();
const matFlecha=lam('#c9a46a'),arco=new T.Group();
const curva=new T.Mesh(new T.TorusGeometry(.28,.014,5,16,Math.PI*.8),matMadeira);curva.rotation.z=-Math.PI*.4;arco.add(curva);
const corda=new T.Mesh(new T.BoxGeometry(.004,.53,.004),matBranco);corda.position.x=.087;arco.add(corda);
arco.visible=false;cena.add(arco);
const antes=cena.onBeforeRender;
cena.onBeforeRender=(...a)=>{
  antes.apply(cena,a);const usa=tipo===7&&tem.has(7)&&!window.assistindo;
  arco.visible=usa;fantasma.material.visible=tipo!==7;
  if(usa){arco.position.set(.22,-.14,-.7).applyQuaternion(cam.quaternion).add(cam.position);arco.quaternion.copy(cam.quaternion);arco.updateMatrixWorld(true)}
};
const voando=[],geoFlecha=new T.BoxGeometry(.04,.04,.9);let pronta=0;
function flechar(){
  if(!tem.has(7)||vida<=0||performance.now()<pronta||(window.Turnos&&Turnos.preso()))return;
  if(!flechas)return dizer('Sem flechas: crie na 🛠️');
  flechas--;pronta=performance.now()+800;mostrar();
  cam.updateMatrixWorld();raio.setFromCamera({x:0,y:0},cam);
  const m=new T.Mesh(geoFlecha,matFlecha);m.position.copy(raio.ray.origin).addScaledVector(raio.ray.direction,.6);
  cena.add(m);voando.push({m,v:raio.ray.direction.clone().multiplyScalar(55),t:0});Som.construir();
}
function acertar(h){
  let o=h.object,a;while(o&&!(a=alvos.find(a=>a.m===o)))o=o.parent;
  if(!a)return Som.acertoPeca();
  const cabeca=h.point.y-(a.m.position.y-.95)>(a.pose?1.15:1.55),dano=cabeca?60:50;
  // online, o dono da sala só conhece as armas originais: envia como rifle com multiplicador
  a.arma=4;a.zona=dano/30;a.capa=cabeca;a.hp-=dano;
  cabeca?Som.capa():Som.acerto();window.Extra&&Extra.acerto(h.point,dano,cabeca);
  if(a.hp<=0){a.m.visible=false;a.volta=3;pontos++}
}
let ultimo=performance.now();
(function voar(agora){
  requestAnimationFrame(voar);const dt=Math.max(0,Math.min(.05,(agora-ultimo)/1000));ultimo=agora;
  for(let i=voando.length-1;i>=0;i--){
    const f=voando[i];f.v.y-=12*dt;
    const passo=f.v.clone().multiplyScalar(dt),d=passo.length();if(!d)continue;
    raio.set(f.m.position,passo.clone().normalize());raio.far=d;
    const h=raio.intersectObjects(malhas.concat(alvos.concat(nos,caixas).filter(a=>a.m.visible).map(a=>a.m)),true)[0];raio.far=Infinity;
    if(h)acertar(h);
    f.m.position.add(passo);f.m.lookAt(f.m.position.clone().add(f.v));f.t+=dt;
    if(h||f.m.position.y<0||f.t>4){cena.remove(f.m);voando.splice(i,1)}
  }
})(ultimo);

// fome, sede, arbustos e lago
let fome=100,sede=100;
const geoFolha=new T.DodecahedronGeometry(.7,0),geoFruta=new T.SphereGeometry(.1,6,5),matFolha=lam('#3f7d35'),matFruta=lam('#d62d45');
[[5,12],[-9,-4],[17,-6],[-18,14],[3,-22],[27,8],[-31,-18],[12,30]].forEach(([x,z])=>{
  const g=new T.Group();g.position.set(x,0,z);
  const folha=new T.Mesh(geoFolha,matFolha);folha.position.y=.5;g.add(folha);
  for(const[a,b,c]of[[.6,.7,.2],[-.5,.8,.4],[.1,1.1,.3],[-.2,.6,-.65],[.4,.9,-.45]]){const f=new T.Mesh(geoFruta,matFruta);f.position.set(a,b,c);g.add(f)}
  cena.add(g);nos.push({m:g,comida:true,golpes:0});
});
const LAGO={x:-14,z:28,r:7};
const agua=new T.Mesh(new T.CircleGeometry(LAGO.r,32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#2f9bd8',transparent:true,opacity:.85}));
agua.position.set(LAGO.x,.04,LAGO.z);cena.add(agua);
const barras=document.createElement('div');
barras.style.cssText='position:absolute;top:calc(42px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);color:#fff;background:#0007;padding:3px 10px;border-radius:8px;pointer-events:none;white-space:nowrap';
tudo.append(barras);
function estado(){barras.textContent=`🍖 ${Math.ceil(fome)}   💧 ${Math.ceil(sede)}`;barras.style.color=Math.min(fome,sede)<20?'#ff8a7a':'#fff'}
const salao=document.getElementById('lobby');
setInterval(()=>{
  if(salao&&getComputedStyle(salao).display!=='none'){fome=sede=100;return estado()}
  if(vida<=0||document.hidden||(window.Turnos&&Turnos.preso()))return;
  fome=Math.max(0,fome-.25);sede=Math.max(0,sede-.35);
  if(Math.hypot(p.x-LAGO.x,p.z-LAGO.z)<LAGO.r&&p.y<1&&sede<100){sede=Math.min(100,sede+20);dizer('Bebendo água')}
  if(!fome||!sede){sofrerQueda(2);dizer(!sede?'Com sede: procure o lago':'Com fome: procure frutas')}
  estado();
},1000);
estado();

// menu no estilo sobrevivência (só aparência; os botões continuam os mesmos)
const tema=document.createElement('style');
tema.textContent=`
#tudo #lobby{background:radial-gradient(circle at 70% 55%,#ffb45e55,#0000 35%),linear-gradient(#15181c,#3b342d 48%,#8a5a3a 62%,#33291f 62.2%,#14110e)!important;font-family:'Arial Narrow',Impact,sans-serif;text-transform:uppercase;letter-spacing:.5px}
#tudo #lobby:before{background:#1d1a17!important}
#tudo #lobby button{background:#d8cfc214!important;color:#e8e0d4;border:0!important;border-left:3px solid #0000!important;border-radius:2px;box-shadow:none}
#tudo #lobby button:active{border-left-color:#cd412b!important;background:#d8cfc233!important}
#tudo #lobby #abas{background:#0c0b0acc;border-radius:2px}
#tudo #lobby #abas button.on{background:#cd412b!important;color:#fff!important}
#tudo #lobby #jogar{background:#cd412b!important;color:#fff;box-shadow:none;letter-spacing:3px}
#tudo #lobby #jogo,#tudo #lobby #painel{background:#0c0b0ae6;border:0;border-radius:2px;box-shadow:none}
#tudo #lobby input{border-radius:2px;border-color:#d8cfc244}
#titulorust{position:absolute;left:14px;top:calc(52px + env(safe-area-inset-top,0px));color:#e8e0d4;font-size:30px;font-weight:900;line-height:1;pointer-events:none;text-shadow:0 2px 6px #000}
#titulorust small{display:block;font-size:11px;color:#cd412b;letter-spacing:3px}`;
document.head.append(tema);
const menuR=document.getElementById('lobby');
if(menuR){const t=document.createElement('div');t.id='titulorust';t.innerHTML='SOBREVIVÊNCIA<small>COMECE COM UMA PEDRA</small>';menuR.append(t)}

// morreu, perde tudo
function perder(){
  fome=sede=100;estado();
  if(madeira||rocha||graveto||flechas||ferr.size){madeira=rocha=graveto=flechas=0;ferr.clear();grade.fill('');mostrar();desenhar()}
  if(![4,5,7,8].some(t=>tem.has(t)))return;
  [4,5,7,8].forEach(t=>tem.delete(t));barra();escolher(6);
}
const renascer0=renascer;renascer=()=>{renascer0();perder()};
setInterval(()=>{if(vida<=0)perder()},200);

barra();escolher(6);
dizer('Bata em árvores para pegar madeira');
})();
