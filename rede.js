// Multiplayer até 8 jogadores: lobby, salas e rodadas. Quem cria a sala é o servidor.
(()=>{
const MAX_J=8,SALAS=6,META=5,PRE='gradearena-v2-';
const CORES=['#6f9ee8','#e8334f','#4fc27a','#f2b134','#b06ae0','#38c6c6','#ff8a50','#e86fb0'];
const ARMAS={4:{dano:30,espera:120,alc:125},5:{dano:90,espera:700,alc:23},6:{dano:50,espera:350,alc:7}};
const url=new URL(location.href);
let peer=null,conn=null,host=false,pronto=false,id=0,sala='',morto=false,S=null,geracao=0,busca=null;
const rivais=new Map(),enviado=new Map(),bots=alvos.slice();

// ---------- bots só no treino ----------
const botsLigados=v=>bots.forEach(a=>{a.m.visible=false;a.volta=v?0:Infinity;a.hp=100});
botsLigados(false);

// ---------- interface ----------
const css=document.createElement('style');
css.textContent=`#lobby{position:absolute;inset:0;z-index:10;display:flex;flex-wrap:wrap;align-items:center;align-content:center;justify-content:center;gap:12px 28px;padding:10px;background:linear-gradient(160deg,#2a1650b0,#0d0820e0),url(img/tela2.jpg) center/cover}
#lobby>div{display:flex;flex-direction:column;align-items:stretch;gap:7px;width:min(300px,100%)}
#lobby .marca{align-items:center;gap:6px}#lobby .marca img{width:100%;max-height:100px;object-fit:contain}#lobby .titulo{font-size:26px}
#lobby .painel{background:#0004;border:1px solid #fff4e033;border-radius:16px;padding:12px;box-sizing:border-box}
#lobby .linha{display:flex;gap:6px;align-items:center}#lobby .linha>*{flex:1;min-width:0}
#lobby button{position:static;height:36px;min-width:0;cursor:pointer}#lobby button:disabled{opacity:.4}
#lobby .principal{width:100%;height:46px;font-size:18px;font-weight:900;border:0;background:linear-gradient(90deg,#ff6f59,#ffb03a);color:#2a1a35}
#lobby input{font:inherit;width:100%;height:34px;box-sizing:border-box;border-radius:10px;border:2px solid #fff4e066;background:#0005;color:inherit;text-align:center;user-select:text;-webkit-user-select:text}
#salas{display:grid;grid-template-columns:1fr 1fr;gap:5px;min-height:36px}#salas button{font-size:12px;overflow:hidden;white-space:nowrap}#msg{min-height:18px;text-align:center}`;
document.head.append(css);
const lobby=document.createElement('section');lobby.id='lobby';
lobby.innerHTML=`<div class="marca">${Carga.logo}<input id="nome" maxlength="12" placeholder="Seu nome" aria-label="Seu nome"><button id="treino" class="principal">▶ TREINAR</button><div class="linha" style="width:100%"><button id="criarPub">Sala pública</button><button id="criarPriv">Sala privada</button></div></div><div class="painel"><div class="linha"><input id="codigo" maxlength="8" placeholder="Código da sala" aria-label="Código da sala"><button id="entrarCod">Entrar</button></div><div class="linha"><b>Salas abertas</b><button id="atualizar" style="flex:0 0 auto">↻ Atualizar</button></div><div id="salas"></div><div id="msg"></div></div>`;
tudo.append(lobby);
lobby.addEventListener('keydown',e=>e.stopPropagation());
const el=s=>lobby.querySelector(s),msg=t=>el('#msg').textContent=t;
try{el('#nome').value=localStorage.getItem('gradearena-nome')||''}catch(_){}
const aviso=document.createElement('div');$('#info').append(aviso);
function botao(texto,estilo){const b=document.createElement('button');b.textContent=texto;b.style.cssText=estilo+';height:36px;display:none';tudo.insertBefore(b,lobby);return b}
const convite=botao('Convidar','right:calc(12px + env(safe-area-inset-right,0px));top:calc(50px + env(safe-area-inset-top,0px))');
const sair=botao('Sair','right:calc(96px + env(safe-area-inset-right,0px));top:calc(8px + env(safe-area-inset-top,0px))');
convite.onclick=()=>{const u=location.href;if(navigator.share)navigator.share({url:u}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>convite.textContent='Copiado',()=>prompt('Copie o link',u));else prompt('Copie o link',u)};
sair.onclick=()=>{url.searchParams.delete('sala');location.href=url};
function meuNome(){const n=el('#nome').value.trim().slice(0,12)||'Jogador '+Math.floor(Math.random()*90+10);try{localStorage.setItem('gradearena-nome',n)}catch(_){}return n}

// ---------- espectador: quem foi eliminado só assiste ----------
const construir0=construir,atirar0=atirar,editar0=editar;
construir=()=>{if(!morto)construir0()};
atirar=()=>{if(!morto)atirar0()};
editar=()=>{if(!morto)editar0()};
function setMorto(v){morto=v;boneco.visible=!v;if(v){fechar(0);segurando=false}}

// ---------- rivais ----------
function etiqueta(texto){
  const t=textura(256,64,g=>{g.font='bold 34px system-ui';g.textAlign='center';g.lineWidth=6;g.strokeStyle='#000';g.fillStyle='#fff';g.strokeText(texto,128,44);g.fillText(texto,128,44)});
  const s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false}));s.scale.set(2.4,.6,1);s.position.y=1.4;return s;
}
function criarRival(j){
  const m=new T.Mesh(new T.CylinderGeometry(.45,.45,1.9,10),new T.MeshBasicMaterial({visible:false}));
  const corpo=criarBoneco(),mat=new T.MeshLambertMaterial({color:CORES[j.id%CORES.length]});
  corpo.traverse(o=>{if(o.material===matAzul)o.material=mat});
  corpo.position.y=-.95;m.add(corpo,etiqueta(j.nome));m.visible=false;cena.add(m);
  const r={m,corpo,hp:1e9,volta:Infinity,tiro:Infinity,id:j.id,destino:new T.Vector3(),giro:0,visto:false,vivo:j.vivo};
  rivais.set(j.id,r);alvos.push(r);return r;
}
function removerRival(i){const r=rivais.get(i);if(!r)return;cena.remove(r.m);alvos.splice(alvos.indexOf(r),1);rivais.delete(i)}
function moverRival(r,m){
  r.destino.set(m.x,m.y+.95,m.z);r.giro=m.yaw;r.pose=m.pose||0;
  r.corpo.usar(m.arma??4);r.corpo.rec=m.rec||0;
  if(r.golpes!==undefined&&m.golpes>r.golpes)r.corpo.atira();r.golpes=m.golpes||0;
  if(!r.alta){r.alta=r.m.geometry;r.baixa=new T.CylinderGeometry(.45,.45,1.2,10).translate(0,-.35,0)}
  r.m.geometry=r.pose?r.baixa:r.alta;
  if(!r.visto){r.visto=true;r.m.position.copy(r.destino);r.m.rotation.y=m.yaw}
  r.m.visible=r.vivo;
}

// ---------- servidor (só no dono da sala) ----------
const lista=()=>[...S.j.values()].map(j=>({id:j.id,nome:j.nome,vitorias:j.vitorias,abates:j.abates,vivo:j.vivo,pos:j.pos}));
function para(i,m){if(i===0)return tratar(m);const c=S.j.get(i)?.conn;if(c&&c.open)c.send(m)}
const todos=(m,menos)=>{for(const i of[...S.j.keys()])if(i!==menos)para(i,m)};
const estado=()=>todos({t:'estado',jog:lista()});
function novaRodada(){
  clearTimeout(S.timer);S.fase=S.j.size>1?'jogando':'espera';S.pecas.clear();
  let n=0;const total=S.j.size;
  for(const j of[...S.j.values()]){
    const a=n++/total*Math.PI*2,x=Math.sin(a)*16+2,z=Math.cos(a)*16+2;
    j.vivo=true;j.vida=100;j.pos={x,y:0,z,yaw:Math.atan2(2-x,2-z)};
  }
  for(const j of[...S.j.values()])para(j.id,{t:'rodada',jog:lista(),espera:S.fase==='espera'});
}
function checarFim(){
  if(S.fase!=='jogando')return;
  const vivos=[...S.j.values()].filter(j=>j.vivo);
  if(vivos.length>1)return;
  S.fase='fim';const v=vivos[0];if(v)v.vitorias++;
  const campeao=v&&v.vitorias>=META;
  todos({t:'aviso',texto:!v?'Empate':campeao?v.nome+' venceu a partida!':v.nome+' venceu a rodada'});estado();
  S.timer=setTimeout(()=>{if(campeao)S.j.forEach(j=>j.vitorias=j.abates=0);novaRodada()},campeao?6000:3000);
}
function servidor(de,m){
  const eu=S&&S.j.get(de);if(!m||!eu)return;
  if(m.t==='pos'){if(eu.vivo&&[m.x,m.y,m.z,m.yaw].every(Number.isFinite)){eu.pos={x:m.x,y:m.y,z:m.z,yaw:m.yaw,pose:m.pose===1||m.pose===2?m.pose:0,arma:Number.isInteger(m.arma)?m.arma:4,rec:+m.rec||0,golpes:+m.golpes||0};todos({t:'pos',id:de,...eu.pos},de)}}
  else if(!eu.vivo)return;
  else if(m.t==='tiro'){if(m.de&&m.ate)todos({t:'tiro',de:m.de,ate:m.ate,doze:!!m.doze},de)}
  else if(m.t==='peca'){const q=m.q;if(q&&[0,1,2,3].includes(q.t)&&typeof q.k==='string'&&(S.pecas.size<MAX||S.pecas.has(q.k))){S.pecas.set(q.k,q);todos({t:'peca',q},de)}}
  else if(m.t==='quebra'){if(S.pecas.delete(m.k))todos({t:'quebra',k:m.k},de)}
  else if(m.t==='hit'){
    const a=ARMAS[m.arma],o=S.j.get(m.alvo),agora=Date.now();
    if(!a||!o||o===eu||!o.vivo||!o.pos||!eu.pos||S.fase!=='jogando'||agora-eu.ult<a.espera)return;
    if(Math.hypot(o.pos.x-eu.pos.x,o.pos.y-eu.pos.y,o.pos.z-eu.pos.z)>a.alc)return;
    eu.ult=agora;o.vida-=a.dano;
    if(o.vida>0)return para(o.id,{t:'vida',vida:o.vida});
    o.vivo=false;eu.abates++;
    todos({t:'aviso',texto:eu.nome+' eliminou '+o.nome});para(o.id,{t:'morreu'});estado();checarFim();
  }
}
function entrou(c,nome){
  let i=1;while(S.j.has(i))i++;
  const vivo=S.fase!=='jogando';
  S.j.set(i,{id:i,nome,conn:c,vida:100,ult:0,pos:null,vitorias:0,abates:0,vivo});
  c.send({t:'oi',id:i,jog:lista(),pecas:[...S.pecas.values()]});
  if(S.fase==='espera')novaRodada();else estado();
  return i;
}
function saiu(i){
  if(!S.j.delete(i))return;
  todos({t:'saiu',id:i});
  if(S.j.size<2)novaRodada();else{estado();checarFim()}
}

// ---------- cliente ----------
let placar=[],recado='',recadoTimer;
function falar(t){recado=t;desenhar();clearTimeout(recadoTimer);recadoTimer=setTimeout(()=>{recado='';desenhar()},3000)}
function desenhar(){
  const linhas=[...placar].sort((a,b)=>b.vitorias-a.vitorias||b.abates-a.abates).map(j=>(j.vivo?'● ':'✕ ')+j.nome+(j.id===id?' (você)':'')+' '+j.vitorias);
  aviso.style.whiteSpace='pre-line';
  aviso.textContent=[(sala.startsWith('pub')?'Sala pública ':'Sala ')+sala+' · '+placar.length+'/'+MAX_J,recado||(morto?'Você está assistindo':placar.length<2?'Aguardando jogadores':''),...linhas].filter(Boolean).join('\n');
}
function atualizar(jog){
  placar=jog;
  for(const i of[...rivais.keys()])if(!jog.some(j=>j.id===i))removerRival(i);
  for(const j of jog){
    if(j.id===id){pontos=j.abates;continue}
    const r=rivais.get(j.id)||criarRival(j);r.vivo=j.vivo;
    if(j.pos&&!r.visto)moverRival(r,j.pos);
    r.m.visible=r.vivo&&r.visto;
  }
  desenhar();
}
function receber(q){if(ed&&ed.q.k===q.k)fechar(ed.q.m);pecas.set(q.k,q);enviado.set(q.k,sig(q))}
function limparPecas(){fechar(0);pecas.clear();enviado.clear()}
function tratar(m){
  if(m.t==='oi'){id=m.id;limparPecas();m.pecas.forEach(receber);redesenhar();setMorto(!m.jog.find(j=>j.id===id).vivo);atualizar(m.jog)}
  else if(m.t==='estado')atualizar(m.jog);
  else if(m.t==='rodada'){
    limparPecas();redesenhar();setMorto(false);
    rivais.forEach(r=>r.visto=false);atualizar(m.jog);
    const eu=m.jog.find(j=>j.id===id).pos;p.set(eu.x,0,eu.z);yaw=eu.yaw;pitch=-.1;vx=vy=vz=camY=0;
    vida=100;armas.forEach(w=>w.pente=w.max);recArma=null;
  }
  else if(m.t==='pos'){const r=rivais.get(m.id);if(r)moverRival(r,m)}
  else if(m.t==='tiro'){const de=new T.Vector3().copy(m.de);risco0(de,new T.Vector3().copy(m.ate));Som.tiro(m.doze,.7*(1-de.distanceTo(p)/100))}
  else if(m.t==='peca'){if(!pecas.has(m.q.k))Som.construir(.6*(1-p.distanceTo(new T.Vector3(m.q.px,m.q.py,m.q.pz))/60));receber(m.q);redesenhar()}
  else if(m.t==='quebra'){if(ed&&ed.q.k===m.k)fechar(0);pecas.delete(m.k);enviado.delete(m.k);redesenhar()}
  else if(m.t==='vida'){if(m.vida<vida)Som.dano();vida=m.vida}
  else if(m.t==='morreu'){Som.dano();vida=0;setMorto(true);desenhar()}
  else if(m.t==='aviso')falar(m.texto);
  else if(m.t==='saiu'){removerRival(m.id);placar=placar.filter(j=>j.id!==m.id);desenhar()}
}
const enviar=m=>conn&&conn.open&&conn.send(m);
const env=m=>{if(!pronto)return;host?servidor(0,m):enviar(m)};
const risco0=risco;risco=(de,ate)=>{risco0(de,ate);env({t:'tiro',de,ate,doze:tipo===5})};
const sig=q=>q.m+','+q.rot+','+q.hp;

// ---------- salas ----------
const temRede=()=>window.Peer?true:(msg('Sem multiplayer (PeerJS não carregou). Só o treino funciona.'),false);
function soltar(){geracao++;if(busca){busca.destroy();busca=null}if(peer){peer.destroy();peer=null}}
function voltar(texto){soltar();Carga.esconder();pronto=false;conn=null;S=null;url.searchParams.delete('sala');history.replaceState(null,'',url);lobby.style.display='flex';convite.style.display=sair.style.display='none';msg(texto)}
function dentro(chave){
  Carga.esconder(500);sala=chave;pronto=true;lobby.style.display='none';document.activeElement&&document.activeElement.blur();
  url.searchParams.set('sala',chave);history.replaceState(null,'',url);
  convite.style.display=sair.style.display='block';botsLigados(false);
}
function criar(publica,n=0){
  if(!temRede())return;soltar();msg('');Carga.mostrar('Criando sala...');
  const chave=publica?'pub'+n:Math.random().toString(36).slice(2,8),nome=meuNome(),g=geracao;
  const eu=peer=new Peer(PRE+chave);
  setTimeout(()=>{if(g===geracao&&!pronto)voltar('Não conectou. Tente de novo.')},12000);
  eu.on('open',()=>{
    if(g!==geracao||pronto)return;
    host=true;S={j:new Map([[0,{id:0,nome,vida:100,ult:0,pos:null,vitorias:0,abates:0,vivo:true}]]),pecas:new Map(),fase:'espera'};
    dentro(chave);id=0;novaRodada();
  });
  eu.on('connection',c=>{
    let i=null;
    c.on('open',()=>{
      const d=c.metadata||{};
      if(d.info){c.send({t:'info',nome,n:S.j.size});setTimeout(()=>c.close(),800);return}
      if(S.j.size>=MAX_J){c.send({t:'cheia'});setTimeout(()=>c.close(),800);return}
      i=entrou(c,String(d.nome||'Jogador').slice(0,12));
    });
    c.on('data',m=>{if(i!==null)servidor(i,m)});
    c.on('close',()=>{if(i!==null){saiu(i);i=null}});
  });
  eu.on('disconnected',()=>setTimeout(()=>{if(g===geracao&&!eu.destroyed)eu.reconnect()},2000));
  eu.on('error',e=>{
    if(g!==geracao||pronto)return;
    if(e.type==='unavailable-id'&&publica&&n+1<SALAS)criar(true,n+1);
    else voltar(e.type==='unavailable-id'?'Salas públicas todas ocupadas':'Não foi possível criar a sala');
  });
}
function entrar(chave){
  if(!temRede())return;soltar();msg('');Carga.mostrar('Entrando na sala...');
  const g=geracao,eu=peer=new Peer();host=false;
  const limite=setTimeout(()=>{if(g===geracao&&!pronto)voltar('Não conectou. Tente de novo.')},12000);
  eu.on('open',()=>{
    const c=conn=eu.connect(PRE+chave,{serialization:'json',metadata:{nome:meuNome()}});
    c.on('data',m=>{
      if(g!==geracao)return;
      if(m.t==='cheia')return voltar('Sala cheia');
      if(m.t==='oi'){clearTimeout(limite);dentro(chave)}
      tratar(m);
    });
    c.on('close',()=>{if(g===geracao){clearTimeout(limite);location.href=url.pathname}});
  });
  eu.on('error',()=>{if(g===geracao&&!pronto){clearTimeout(limite);voltar('Sala não encontrada')}});
}
function procurar(){
  if(!temRede())return;soltar();el('#salas').textContent='Procurando...';
  const g=geracao,eu=busca=new Peer();let achou=0;
  eu.on('open',()=>{
    if(g!==geracao)return;el('#salas').textContent='';
    for(let n=0;n<SALAS;n++){
      const c=eu.connect(PRE+'pub'+n,{serialization:'json',metadata:{info:true}});
      c.on('data',m=>{
        if(g!==geracao||m.t!=='info')return;
        const b=document.createElement('button');b.textContent=m.nome+' · '+m.n+'/'+MAX_J;b.disabled=m.n>=MAX_J;b.onclick=()=>entrar('pub'+n);
        el('#salas').append(b);achou++;
      });
    }
    setTimeout(()=>{if(g===geracao&&!achou)el('#salas').textContent='Nenhuma sala aberta'},4000);
  });
  eu.on('error',e=>{if(g===geracao&&e.type!=='peer-unavailable')el('#salas').textContent='Sem conexão'});
}
el('#criarPub').onclick=()=>criar(true);
el('#criarPriv').onclick=()=>criar(false);
el('#entrarCod').onclick=()=>{const c=el('#codigo').value.trim().toLowerCase().replace(/[^a-z0-9]/g,'');c?entrar(c):msg('Digite o código')};
el('#atualizar').onclick=procurar;
el('#treino').onclick=()=>{Carga.mostrar('Preparando treino...');Carga.esconder(1800);soltar();lobby.style.display='none';sair.style.display='block';botsLigados(true)};

setInterval(()=>{
  if(!pronto)return;
  if(!morto)env({t:'pos',x:p.x,y:p.y,z:p.z,yaw,pose,arma:tipo,rec:recargaVis,golpes});
  for(const r of rivais.values())if(r.hp<1e9){r.hp=1e9;env({t:'hit',alvo:r.id,arma:tipo})}
  if(morto)return;
  for(const q of pecas.values())if(enviado.get(q.k)!==sig(q)){enviado.set(q.k,sig(q));env({t:'peca',q})}
  for(const k of enviado.keys())if(!pecas.has(k)){enviado.delete(k);env({t:'quebra',k})}
},33);
let antes=performance.now();
requestAnimationFrame(function suave(t){
  const dt=Math.min(.05,Math.max(.001,(t-antes)/1000)),k=1-Math.pow(.7,dt*60);antes=t;
  for(const r of rivais.values()){
    const dif=r.giro-r.m.rotation.y;r.m.position.lerp(r.destino,k);r.m.rotation.y+=Math.atan2(Math.sin(dif),Math.cos(dif))*k;
    r.corpo.andar(r.m.position.x,r.m.position.z,dt,r.m.position.y,r.pose);
  }
  if(morto){const r=[...rivais.values()].find(r=>r.m.visible);if(r){p.set(r.m.position.x,r.m.position.y-.95,r.m.position.z);vx=vy=vz=0}}
  requestAnimationFrame(suave);
});
const convidado=(url.searchParams.get('sala')||'').replace(/[^a-z0-9]/g,'');
if(convidado){el('#codigo').value=convidado;msg('Convite recebido: digite seu nome e toque em Entrar')}
procurar();
})();
