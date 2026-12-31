(()=>{
if(!window.Peer)return;
const url=new URL(location.href);
let sala=url.searchParams.get('sala');
if(!sala){sala=Math.random().toString(36).slice(2,8);url.searchParams.set('sala',sala);history.replaceState(null,'',url)}
let id=0,peer=null,conn=null,host=false,pronto=false,espera=null;const enviado=new Map();
const aviso=document.createElement('div');$('#info').append(aviso);
const convite=document.createElement('button');convite.textContent='Convidar';convite.style.cssText='right:calc(12px + env(safe-area-inset-right,0px));top:calc(50px + env(safe-area-inset-top,0px));height:36px';tudo.append(convite);
convite.onclick=()=>{const u=location.href;if(navigator.share)navigator.share({url:u}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>aviso.textContent='Link copiado',()=>prompt('Copie o link',u));else prompt('Copie o link',u)};
const enviar=m=>conn&&conn.open&&conn.send(m);
const env=m=>{if(!pronto)return;host?servidor(0,m):enviar(m)};
// quem cria a sala faz o papel do servidor
const ARMAS={4:{dano:30,espera:120,alc:125},5:{dano:90,espera:700,alc:23}};
let s;
const para=(i,m)=>i?enviar(m):tratar(m);
const todos=m=>{para(0,m);para(1,m)};
function servidor(de,m){
  if(!m)return;const eu=s.j[de],o=s.j[1-de];
  if(m.t==='pos'&&[m.x,m.y,m.z,m.yaw].every(Number.isFinite)){eu.pos=m;para(1-de,m)}
  else if(m.t==='tiro')para(1-de,m);
  else if(m.t==='peca'&&m.q&&[0,1,2,3].includes(m.q.t)&&typeof m.q.k==='string'&&(s.pecas.size<600||s.pecas.has(m.q.k))){s.pecas.set(m.q.k,m.q);para(1-de,m)}
  else if(m.t==='quebra'){s.pecas.delete(m.k);para(1-de,m)}
  else if(m.t==='hit'){
    const a=ARMAS[m.arma],agora=Date.now();
    if(!a||!conn||!o.pos||!eu.pos||agora-eu.ult<a.espera)return;
    if(Math.hypot(o.pos.x-eu.pos.x,o.pos.y-eu.pos.y,o.pos.z-eu.pos.z)>a.alc)return;
    eu.ult=agora;o.vida-=a.dano;
    if(o.vida<=0){s.placar[de]++;s.j.forEach(c=>c.vida=100);s.pecas.clear();todos({t:'rodada',placar:s.placar})}
    else para(1-de,{t:'vida',vida:o.vida});
  }
}
const novo=()=>({vida:100,ult:0,pos:null});
alvos.forEach(a=>{a.m.visible=false;a.volta=Infinity});
const rival={m:new T.Mesh(new T.CylinderGeometry(.45,.45,1.9,10),new T.MeshBasicMaterial({visible:false})),hp:1e9,volta:Infinity,tiro:Infinity},destino=new T.Vector3();
const corpo=criarBoneco();corpo.position.y=-.95;rival.m.add(corpo);rival.m.visible=false;cena.add(rival.m);alvos.push(rival);
const risco0=risco;risco=(de,ate)=>{risco0(de,ate);env({t:'tiro',de,ate})};
const sig=q=>q.m+','+q.rot+','+q.hp;
function renascer(){fechar(0);p.set(2,0,id?30:2);yaw=id?Math.PI:0;vy=0;vida=100;armas.forEach(w=>w.pente=w.max)}
function receber(q){if(ed&&ed.q.k===q.k)fechar(ed.q.m);pecas.set(q.k,q);enviado.set(q.k,sig(q))}
function tratar(m){
  if(m.t==='oi'){id=m.id;pontos=m.placar[id];fechar(0);pecas.clear();enviado.clear();m.pecas.forEach(receber);redesenhar();renascer()}
  else if(m.t==='pos'){destino.set(m.x,m.y+.95,m.z);rival.m.rotation.y=m.yaw;if(!rival.m.visible){rival.m.position.copy(destino);rival.m.visible=true}}
  else if(m.t==='tiro')risco0(new T.Vector3().copy(m.de),new T.Vector3().copy(m.ate));
  else if(m.t==='peca'){receber(m.q);redesenhar()}
  else if(m.t==='quebra'){if(ed&&ed.q.k===m.k)fechar(0);pecas.delete(m.k);enviado.delete(m.k);redesenhar()}
  else if(m.t==='vida')vida=m.vida;
  else if(m.t==='rodada'){pontos=m.placar[id];fechar(0);pecas.clear();enviado.clear();redesenhar();renascer()}
  else if(m.t==='saiu')rival.m.visible=false;
}
function reiniciar(msg){
  if(espera)return;pronto=false;conn=null;rival.m.visible=false;aviso.textContent=msg;
  if(peer)peer.destroy();
  espera=setTimeout(()=>{espera=null;criar()},2000);
}
function criar(){
  const nome='gradearena-v1-'+sala.replace(/[^a-zA-Z0-9]/g,'').slice(0,20);
  const eu=peer=new Peer(nome);aviso.textContent='Conectando...';
  eu.on('open',()=>{
    host=true;pronto=true;s={j:[novo(),novo()],pecas:new Map(),placar:[0,0]};
    tratar({t:'oi',id:0,pecas:[],placar:s.placar});aviso.textContent='Sala '+sala+': toque em Convidar';
  });
  eu.on('connection',c=>{
    if(conn){c.on('open',()=>{c.send({t:'cheia'});setTimeout(()=>c.close(),500)});return}
    conn=c;
    c.on('open',()=>{s.j[1]=novo();c.send({t:'oi',id:1,pecas:[...s.pecas.values()],placar:s.placar});aviso.textContent='Rival conectado'});
    c.on('data',m=>servidor(1,m));
    c.on('close',()=>{if(conn===c){conn=null;rival.m.visible=false;aviso.textContent='Rival saiu'}});
  });
  eu.on('disconnected',()=>{if(!eu.destroyed)setTimeout(()=>!eu.destroyed&&eu.reconnect(),2000)});
  eu.on('error',e=>{
    if(e.type==='unavailable-id'&&!pronto){eu.destroy();entrar(nome)}
    else if(!pronto)reiniciar('Sem conexão, tentando de novo...');
  });
}
function entrar(nome){
  host=false;const eu=peer=new Peer();
  const limite=setTimeout(()=>{if(peer===eu&&!pronto)reiniciar('Não conectou, tentando de novo...')},12000);
  eu.on('open',()=>{
    const c=eu.connect(nome,{serialization:'json'});conn=c;
    c.on('open',()=>{clearTimeout(limite);pronto=true;aviso.textContent='Conectado'});
    c.on('data',m=>{if(m.t==='cheia'){aviso.textContent='Sala cheia. Troque o código no link.';pronto=false;eu.destroy()}else tratar(m)});
    c.on('close',()=>{if(peer===eu&&pronto)reiniciar('O dono da sala saiu, reconectando...')});
  });
  eu.on('error',()=>{if(peer===eu)reiniciar('Sem conexão, tentando de novo...')});
}
setInterval(()=>{
  if(!pronto)return;
  env({t:'pos',x:p.x,y:p.y,z:p.z,yaw});
  if(rival.hp<1e9){rival.hp=1e9;env({t:'hit',arma:tipo})}
  for(const q of pecas.values())if(enviado.get(q.k)!==sig(q)){enviado.set(q.k,sig(q));env({t:'peca',q})}
  for(const k of enviado.keys())if(!pecas.has(k)){enviado.delete(k);env({t:'quebra',k})}
},33);
let antes=performance.now();
requestAnimationFrame(function suave(t){rival.m.position.lerp(destino,1-Math.pow(.7,Math.max(0,t-antes)*.06));corpo.andar(rival.m.position.x,rival.m.position.z,Math.min(.05,Math.max(.001,(t-antes)/1000)));antes=t;requestAnimationFrame(suave)});
criar();
})();
