// Multiplayer até 8 jogadores: lobby, salas e rodadas. Quem cria a sala é o servidor.
(()=>{
const MAX_J=8,SALAS=6,META=3,PRE='gradearena-v4-';
const CORES=['#6f9ee8','#e8334f','#4fc27a','#f2b134','#b06ae0','#38c6c6','#ff8a50','#e86fb0'];
const ARMAS={4:{dano:30,espera:120,alc:125},5:{dano:96,espera:700,alc:23},6:{dano:50,espera:350,alc:7},8:{dano:80,espera:1200,alc:205}};
const url=new URL(location.href);
let peer=null,conn=null,host=false,pronto=false,id=0,sala='',morto=false,S=null,geracao=0,busca=null;
const peles=new Map(),COR=/^#[0-9a-f]{6}$/i;let reserva=new Map(),ultimo=0,trocando=false;
const rivais=new Map(),enviado=new Map(),bots=alvos.slice();

// ---------- bots só no treino ----------
const botsLigados=v=>bots.forEach(a=>{a.m.visible=false;a.volta=v?0:Infinity;a.hp=100});
botsLigados(false);

// ---------- interface ----------
const css=document.createElement('style');
css.textContent=`#lobby{position:absolute;inset:0;z-index:10;overflow:hidden;background:radial-gradient(circle at 74% 20%,#eaf6ff 0 6%,#9fd0ff55 7%,#0000 18%),linear-gradient(#0b1650,#1d3fa0 45%,#3a63b8 60%,#4a4560 61%,#2b2740)}
#lobby:before{content:"";position:absolute;left:0;right:0;bottom:39%;height:24%;background:#121338;clip-path:polygon(0 100%,0 40%,8% 40%,8% 15%,17% 15%,17% 60%,27% 60%,27% 30%,38% 30%,38% 75%,60% 75%,60% 50%,70% 50%,70% 10%,76% 10%,76% 55%,88% 55%,88% 25%,100% 25%,100% 100%)}
#palco,#palco>canvas,#palco>div{position:absolute;inset:0;width:100%;height:100%}
#palco span{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;text-shadow:0 2px 4px #000}
#palco .vaga{font-size:22px;border:2px solid #fff9;border-radius:6px;padding:0 7px;background:#2a6fd0aa}
#lobby button{position:static;height:34px;min-width:0;cursor:pointer;border:0;border-radius:8px;background:#0009}#lobby button:disabled{opacity:.5}
#abas{position:absolute;top:calc(6px + env(safe-area-inset-top,0px));left:8px;right:8px;display:flex;gap:4px;align-items:center;font-size:12px}
#abas .titulo{font-size:16px;margin-right:6px}#lobby #abas button.on{background:#fff;color:#14163a}#abas small{display:block;font-size:8px;color:#ffd21c}
#jogo{position:absolute;left:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));width:180px;padding:8px;border-radius:10px;background:#0a0d2acc;display:flex;flex-direction:column;gap:6px;text-align:center}
#lobby #jogar{height:46px;font-size:22px;font-weight:900;background:#ffe81a;color:#111}
#lobby input{font:inherit;width:100%;height:32px;box-sizing:border-box;border-radius:8px;border:1px solid #fff6;background:#0007;color:inherit;text-align:center;user-select:text;-webkit-user-select:text}
#acoes{position:absolute;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));display:flex;gap:6px}
#painel{position:absolute;right:10px;bottom:52px;width:240px;max-height:65%;overflow:auto;padding:10px;border-radius:10px;background:#0a0d2aee;display:none;flex-direction:column;gap:6px}
#painel.aberto{display:flex}#lobby .linha{display:flex;gap:6px}.linha>*{flex:1;min-width:0}
#salas{display:grid;gap:5px;font-size:12px}#msg{position:absolute;top:46px;left:0;right:0;text-align:center;text-shadow:0 1px 3px #000}`;
document.head.append(css);
const lobby=document.createElement('section');lobby.id='lobby';
lobby.innerHTML=`<div id="palco"></div>
<nav id="abas"><b class="titulo">BATTLEGROUNDS</b><button class="on">JOGAR</button><button data-breve="Loja">LOJA<small>EM BREVE</small></button><button data-breve="Passe de batalha">PASSE<small>EM BREVE</small></button></nav>
<div id="msg"></div>
<div id="jogo"><b id="modo">TREINO SOLO</b><input id="nome" maxlength="12" placeholder="Seu nome" aria-label="Seu nome"><button id="jogar">JOGAR</button></div>
<div id="painel"><div class="linha"><input id="codigo" maxlength="8" placeholder="Código" aria-label="Código da sala"><button id="entrarCod">Entrar</button></div><button id="criarPub">Criar sala pública</button><button id="atualizar">↻ Salas abertas</button><div id="salas"></div></div>
<div id="acoes"><button id="criarPriv">👥 Convidar</button><button id="abrirSalas">Salas</button><button id="deixar" style="display:none">Sair</button></div>`;
tudo.append(lobby);
Palco.montar(lobby.querySelector('#palco'));
lobby.addEventListener('keydown',e=>e.stopPropagation());
const el=s=>lobby.querySelector(s),msg=t=>el('#msg').textContent=t;
try{el('#nome').value=localStorage.getItem('gradearena-nome')||''}catch(_){}
const aviso=document.createElement('div');$('#info').append(aviso);
function botao(id,texto){const b=document.createElement('button');b.id=id;b.setAttribute('aria-label',texto);b.style.display='none';tudo.insertBefore(b,lobby);return b}
const convite=botao('convite','Convidar'),sair=botao('sair','Sair');
convite.onclick=()=>{const u=location.href;if(navigator.share)navigator.share({url:u}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>{convite.classList.add('ok');msg('Link copiado, mande para os amigos')},()=>prompt('Copie o link',u));else prompt('Copie o link',u)};
sair.onclick=()=>{url.searchParams.delete('sala');location.href=url};
function meuNome(){const n=el('#nome').value.trim().slice(0,12)||'Jogador '+Math.floor(Math.random()*90+10);try{localStorage.setItem('gradearena-nome',n)}catch(_){}return n}

// ---------- espectador: quem foi eliminado só assiste ----------
const construir0=construir,atirar0=atirar,editar0=editar;
construir=()=>{if(!morto)construir0()};
atirar=()=>{if(!morto)atirar0()};
editar=()=>{if(!morto)editar0()};
function setMorto(v){morto=v;window.assistindo=v;boneco.visible=!v;if(v){fechar(0);segurando=false}}

// ---------- rivais ----------
function etiqueta(texto){
  const t=textura(256,64,g=>{g.font='bold 34px system-ui';g.textAlign='center';g.lineWidth=6;g.strokeStyle='#000';g.fillStyle='#fff';g.strokeText(texto,128,44);g.fillText(texto,128,44)});
  const s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false}));s.scale.set(2.4,.6,1);s.position.y=1.4;return s;
}
function criarRival(j){
  const m=new T.Mesh(new T.CylinderGeometry(.42,.42,1.9,10),new T.MeshBasicMaterial({visible:false}));
  const corpo=criarBoneco(),mat=new T.MeshLambertMaterial({color:CORES[j.id%CORES.length]});
  corpo.traverse(o=>{if(o.material===matAzul)o.material=mat});
  corpo.position.y=-.95;m.add(corpo,etiqueta(j.nome));m.visible=false;cena.add(m);
  const r={m,corpo,hp:1e9,volta:Infinity,tiro:Infinity,id:j.id,destino:new T.Vector3(),giro:0,visto:false,vivo:j.vivo};
  rivais.set(j.id,r);alvos.push(r);for(const[t,s]of Object.entries(peles.get(j.id)||{}))pintar(r,t,s);return r;
}
const pintar=(r,t,s)=>window.Arsenal&&Arsenal.aplicar(r.corpo.armas[t],t,s);
// aceita só cores e imagens pequenas em formato esperado
const limpa=s=>({cores:Object.fromEntries(['corpo','detalhe','luz'].filter(k=>COR.test(s?.cores?.[k])).map(k=>[k,s.cores[k]])),
  ad:(Array.isArray(s?.ad)?s.ad:[]).slice(0,3).filter(a=>a&&typeof a.img==='string'&&a.img.startsWith('data:image/png;base64,')&&a.img.length<60000&&[a.z,a.y,a.tam,a.giro].every(Number.isFinite)).map(a=>({img:a.img,z:a.z,y:a.y,tam:Math.min(.4,a.tam),giro:a.giro}))});
async function mandarPeles(){if(!pronto||!window.Arsenal)return;window.Loja&&Loja.anunciar();for(const t of[4,5,6,8]){const s=await Arsenal.exportar(t);env({t:'skin',arma:t,s})}}
window.Peles=mandarPeles;
window.Rede={limpa,enviar:m=>env(m),online:()=>pronto,meuId:()=>id};
function removerRival(i){const r=rivais.get(i);if(!r)return;cena.remove(r.m);alvos.splice(alvos.indexOf(r),1);rivais.delete(i)}
function moverRival(r,m){
  r.destino.set(m.x,m.y+.95,m.z);r.giro=m.yaw;r.pose=m.pose||0;const alvo=alvos.find(a=>a.m===r.m);if(alvo)alvo.pose=r.pose;
  r.arma=m.arma??4;r.corpo.usar(r.arma);r.corpo.rec=m.rec||0;
  if(r.golpes!==undefined&&m.golpes>r.golpes)r.corpo.atira();r.golpes=m.golpes||0;
  if(!r.alta){r.alta=r.m.geometry;r.baixa=new T.CylinderGeometry(.42,.42,1.55,10).translate(0,-.175,0)}
  r.m.geometry=r.pose?r.baixa:r.alta;
  if(!r.visto){r.visto=true;r.m.position.copy(r.destino);r.m.rotation.y=m.yaw}
  r.m.visible=r.vivo;
}

// ---------- servidor (só no dono da sala) ----------
const TIMES={bope:'BOPE',faccao:'Facção'};
const menor=()=>{const n=[...S.j.values()].filter(j=>j.time==='bope').length,f=[...S.j.values()].filter(j=>j.time==='faccao').length;return n<=f?'bope':'faccao'};
// rodada precisa dos dois times: se todos estiverem num só, metade passa para o outro
function equilibrar(){const js=[...S.j.values()];for(const j of js)j.time||=menor();
  if(js.length>1&&js.every(j=>j.time===js[0].time)){const outro=js[0].time==='bope'?'faccao':'bope';js.slice(-Math.floor(js.length/2)).forEach(j=>j.time=outro)}}
const lista=()=>[...S.j.values()].map(j=>({time:j.time||=menor(),id:j.id,nome:j.nome,vitorias:j.vitorias,abates:j.abates,vivo:j.vivo,pos:j.pos}));
function para(i,m){if(i===0)return tratar(m);const c=S.j.get(i)?.conn;if(c&&c.open)c.send(m)}
const todos=(m,menos)=>{for(const i of[...S.j.keys()])if(i!==menos)para(i,m)};
const estado=()=>todos({t:'estado',jog:lista()});
function novaRodada(){
  equilibrar();
  clearTimeout(S.timer);S.inicio=Date.now()+3000;S.fase=S.j.size>1?'jogando':'espera';S.pecas.clear();
  let n=0;const total=S.j.size;
  for(const j of[...S.j.values()]){
    const a=n++/total*Math.PI*2,x=Math.sin(a)*16+2,z=Math.cos(a)*16+2;
    j.vivo=true;j.vida=100;j.pos={x,y:0,z,yaw:Math.atan2(2-x,2-z)};
  }
  for(const j of[...S.j.values()])para(j.id,{t:'rodada',jog:lista(),espera:S.fase==='espera'});
}
function checarFim(abate){
  if(S.fase!=='jogando')return;
  const vivos=[...S.j.values()].filter(j=>j.vivo);
  if(new Set(vivos.map(j=>j.time)).size>1)return;
  S.fase='fim';const v=vivos[0],ganhou=v?[...S.j.values()].filter(j=>j.time===v.time):[];ganhou.forEach(j=>j.vitorias++);
  const campeao=v&&v.vitorias>=META;
  ganhou.forEach(j=>para(j.id,{t:'moedas',n:50,porque:'(venceu a rodada)'}));
  if(abate)todos({t:'replay',...abate});
  todos({t:'aviso',grande:true,texto:!v?'Empate':campeao?'🏆 '+TIMES[v.time]+' venceu a partida!':TIMES[v.time]+' venceu a rodada ('+v.vitorias+'/'+META+')'});estado();
  S.timer=setTimeout(()=>{if(campeao)S.j.forEach(j=>j.vitorias=j.abates=0);if(campeao){S.fase='lobby';todos({t:'lobby',jog:lista()})}else novaRodada()},(campeao?3000:0)+(abate?6400:3000));
}
function servidor(de,m){
  const eu=S&&S.j.get(de);if(!m||!eu)return;
  if(m.t==='skin'){if(ARMAS[m.arma]||m.arma===6){const s=limpa(m.s);(eu.skin??={})[m.arma]=s;todos({t:'skin',id:de,arma:m.arma,s},de)}}
  else if(m.t==='time'){if(TIMES[m.time]&&S.fase!=='jogando'&&S.fase!=='fim'){eu.time=m.time;estado()}}
  else if(m.t==='anunciar'){
    if(![4,5,6,8].includes(m.arma))return;
    const preco=m.preco?Math.round(Math.min(1000,Math.max(10,+m.preco||10))):0,s=limpa(m.s);
    eu.venda??={};if(preco)eu.venda[m.arma]={preco,s};else delete eu.venda[m.arma];
    todos({t:'oferta',id:de,nome:eu.nome,arma:m.arma,preco,s});
  }
  else if(m.t==='comprar'){
    const v=S.j.get(m.de),o=v?.venda?.[m.arma];if(!o||v===eu||o.preco!==m.preco)return;
    para(de,{t:'comprou',arma:m.arma,nome:v.nome,...o});para(v.id,{t:'moedas',n:o.preco,porque:'('+eu.nome+' comprou sua arma)'});
  }
  else if(m.t==='pos'){if(eu.vivo&&[m.x,m.y,m.z,m.yaw].every(Number.isFinite)){eu.pos={x:m.x,y:m.y,z:m.z,yaw:m.yaw,pose:m.pose===1||m.pose===2?m.pose:0,arma:Number.isInteger(m.arma)?m.arma:4,rec:+m.rec||0,golpes:+m.golpes||0};todos({t:'pos',id:de,...eu.pos},de)}}
  else if(!eu.vivo||Date.now()<S.inicio-250)return;
  else if(m.t==='tiro'){if(m.de&&m.ate)todos({t:'tiro',id:de,de:m.de,ate:m.ate,arma:+m.arma||4},de)}
  else if(m.t==='peca'){const q=m.q;if(q&&[0,1,2,3].includes(q.t)&&typeof q.k==='string'&&(S.pecas.size<MAX||S.pecas.has(q.k))){S.pecas.set(q.k,q);todos({t:'peca',q},de)}}
  else if(m.t==='quebra'){if(S.pecas.delete(m.k))todos({t:'quebra',k:m.k},de)}
  else if(m.t==='queda'){
    const d=Math.min(100,Math.max(0,+m.dano||0));if(!d||S.fase!=='jogando')return;
    eu.vida-=d;if(eu.vida>0)return para(eu.id,{t:'vida',vida:eu.vida});
    eu.vivo=false;todos({t:'aviso',texto:eu.nome+' caiu de muito alto'});para(eu.id,{t:'morreu'});estado();checarFim();
  }
  else if(m.t==='hit'){
    const a=ARMAS[m.arma],o=S.j.get(m.alvo),agora=Date.now();
    if(!a||!o||o===eu||!o.vivo||o.time===eu.time||!o.pos||!eu.pos||S.fase!=='jogando'||agora-eu.ult<a.espera)return;
    if(Math.hypot(o.pos.x-eu.pos.x,o.pos.y-eu.pos.y,o.pos.z-eu.pos.z)>a.alc)return;
    eu.ult=agora;o.vida-=Math.round(a.dano*Math.min(2,Math.max(0,+m.mult||0)));
    if(o.vida>0)return para(o.id,{t:'vida',vida:o.vida});
    o.vivo=false;eu.abates++;
    const capa=m.capa===true&&m.arma!==6;
    todos({t:'aviso',texto:capa?'🎯 '+eu.nome+' deu capa em '+o.nome:eu.nome+' eliminou '+o.nome});para(eu.id,{t:'matou',capa,pos:o.pos});para(o.id,{t:'morreu'});estado();checarFim({de:eu.id,alvo:o.id,arma:m.arma,capa});
  }
}
function entrou(c,nome,antigo){
  const velho=reserva.get(antigo);reserva.delete(antigo);
  let i=velho&&!S.j.has(antigo)?antigo:1;while(S.j.has(i))i++;
  const vivo=S.fase!=='jogando';
  S.j.set(i,{id:i,nome,conn:c,vida:100,ult:0,pos:null,time:velho?.time||menor(),vitorias:velho?.vitorias||0,abates:velho?.abates||0,vivo});
  c.send({t:'oi',lobby:S.fase==='lobby',id:i,jog:lista(),pecas:[...S.pecas.values()]});
  for(const j of S.j.values())for(const[t,o]of Object.entries(j.venda||{}))c.send({t:'oferta',id:j.id,nome:j.nome,arma:+t,...o});
  for(const j of S.j.values())for(const[t,s]of Object.entries(j.skin||{}))c.send({t:'skin',id:j.id,arma:+t,s});
  if(S.fase==='espera')novaRodada();else estado();
  return i;
}
function saiu(i){
  if(!S.j.delete(i))return;
  todos({t:'saiu',id:i});
  if(S.j.size<2&&S.fase!=='lobby')novaRodada();else{estado();checarFim()}
}

// ---------- cliente ----------
let placar=[],recado='',recadoTimer;
function falar(t){recado=t;desenhar();clearTimeout(recadoTimer);recadoTimer=setTimeout(()=>{recado='';desenhar()},3000)}
function desenhar(){
  const ordem=[...placar].sort((a,b)=>b.vitorias-a.vitorias||b.abates-a.abates);
  aviso.style.whiteSpace='pre-line';
  aviso.textContent=[(sala.startsWith('pub')?'Sala pública ':'Sala ')+sala+' · '+placar.length+'/'+MAX_J,'Melhor de 5 · Rodada '+(placar.reduce((n,j)=>n+j.vitorias,0)+1),recado||(morto?'Você está assistindo':placar.length<2?'Aguardando jogadores':'')].filter(Boolean).join('\n');
  ordem.forEach((j,i)=>{
    const l=document.createElement('div'),n=document.createElement('i'),nome=document.createElement('span'),v=document.createElement('b');
    l.className='jog'+(j.vivo?'':' fora');n.textContent=i+1;n.style.background=CORES[j.id%CORES.length];
    nome.textContent=j.nome+(j.id===id?' (você)':'');v.textContent='★'.repeat(Math.min(j.vitorias,META))+'☆'.repeat(Math.max(0,META-j.vitorias));
    l.append(n,nome,v);aviso.append(l);
  });
  document.body.dataset.vivos=placar.filter(j=>j.vivo).length;
}
const caixaTimes=document.createElement('div');caixaTimes.id='times';
caixaTimes.style.cssText='position:absolute;top:68px;left:50%;transform:translateX(-50%);display:none;gap:8px;width:min(340px,80%);z-index:2';
lobby.append(caixaTimes);
function desenharTimes(){
  const eu=placar.find(j=>j.id===id);
  caixaTimes.style.display=sala&&eu?'flex':'none';caixaTimes.textContent='';
  for(const[t,nome,cor]of[['bope','🛡️ BOPE','#1d2733'],['faccao','💀 Facção','#8e1b1b']]){
    const b=document.createElement('button'),js=placar.filter(j=>j.time===t);
    b.style.cssText=`flex:1;height:auto;padding:6px;background:${cor};border:2px solid ${eu&&eu.time===t?'#ffe81a':'#0000'};white-space:pre-line;font-size:12px`;
    b.textContent=[nome+' ('+js.length+')',...js.map(j=>j.id===id?'Você':j.nome)].join('\n');
    b.onclick=()=>{const m={t:'time',time:t};host?servidor(0,m):enviar(m)};
    caixaTimes.append(b);
  }
}
function atualizar(jog){
  placar=jog;Palco.mostrar(jog,id);sala&&estadoLobby();desenharTimes();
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
  if(m.t==='ping')return;
  if(m.t==='oferta'||m.t==='comprou')return window.Loja&&Loja.receber(m);
  if(m.t==='moedas')return window.Loja&&Loja.ganhar(m.n,m.porque);
  if(m.t==='skin'){let s=peles.get(m.id);if(!s)peles.set(m.id,s={});s[m.arma]=m.s;const r=rivais.get(m.id);if(r)pintar(r,m.arma,m.s);Palco.pintar(m.id,m.arma,m.s);return}
  if(m.t==='oi'){id=m.id;limparPecas();m.pecas.forEach(receber);redesenhar();setMorto(!m.jog.find(j=>j.id===id).vivo);atualizar(m.jog);if(!m.lobby)lobby.style.display='none';mandarPeles()}
  else if(m.t==='replay')Turnos.replay(m.de,m.alvo,m.arma,m.capa);
  else if(m.t==='lobby'){Turnos.limpar();setMorto(false);atualizar(m.jog);lobby.style.display='block';if(document.pointerLockElement)document.exitPointerLock();segurando=false}
  else if(m.t==='estado')atualizar(m.jog);
  else if(m.t==='rodada'){
    lobby.style.display='none';
    limparPecas();redesenhar();setMorto(false);
    rivais.forEach(r=>r.visto=false);atualizar(m.jog);
    const eu=m.jog.find(j=>j.id===id).pos;p.set(eu.x,0,eu.z);yaw=eu.yaw;pitch=-.1;vx=vy=vz=camY=0;
    vida=100;armas.forEach(w=>w.pente=w.max);recArma=null;
    if(m.espera)Turnos.limpar();
    else{
      const n=m.jog.reduce((s,j)=>s+j.vitorias,0)+1,quase=m.jog.filter(j=>j.vitorias===META-1);
      Turnos.rodada(n,quase.length>1?'RODADA DECISIVA':quase.length?'Ponto de partida: '+quase[0].nome:'Melhor de 5');
    }
  }
  else if(m.t==='pos'){const r=rivais.get(m.id);if(r)moverRival(r,m)}
  else if(m.t==='tiro'){const de=new T.Vector3().copy(m.de),ate=new T.Vector3().copy(m.ate);risco0(de,ate);Turnos.tiro(m.id,de,ate);Som.tiro(m.arma,.7*(1-de.distanceTo(p)/(m.arma===8?220:100)))}
  else if(m.t==='peca'){if(!pecas.has(m.q.k))Som.construir(.6*(1-p.distanceTo(new T.Vector3(m.q.px,m.q.py,m.q.pz))/60));receber(m.q);redesenhar()}
  else if(m.t==='quebra'){if(ed&&ed.q.k===m.k)fechar(0);pecas.delete(m.k);enviado.delete(m.k);redesenhar()}
  else if(m.t==='vida'){if(m.vida<vida)Som.dano();vida=m.vida}
  else if(m.t==='morreu'){Som.dano();vida=0;setMorto(true);desenhar()}
  else if(m.t==='aviso'){falar(m.texto);if(m.grande)window.Extra&&Extra.anuncio(m.texto)}
  else if(m.t==='matou')window.Loja&&Loja.ganhar(20,'(abate)'),window.Extra&&Extra.morte(m.capa,m.pos&&new T.Vector3(m.pos.x,m.pos.y+1.7,m.pos.z));
  else if(m.t==='saiu'){removerRival(m.id);window.Loja&&Loja.sair(m.id);peles.delete(m.id);Palco.esquecer(m.id);placar=placar.filter(j=>j.id!==m.id);desenhar()}
}
const enviar=m=>conn&&conn.open&&conn.send(m);
const env=m=>{if(!pronto)return;host?servidor(0,m):enviar(m)};
const queda0=sofrerQueda;sofrerQueda=d=>{if(!pronto)queda0(d);else if(!morto)env({t:'queda',dano:d})};
const risco0=risco;risco=(de,ate)=>{risco0(de,ate);env({t:'tiro',de,ate,arma:tipo})};
const sig=q=>q.m+','+q.rot+','+q.hp;

// ---------- gravação para o replay ----------
Turnos.definirFonte(()=>{
  if(!pronto)return null;
  const nome=i=>placar.find(j=>j.id===i)?.nome||'Jogador',l=[];
  if(!morto)l.push({id,eu:true,nome:nome(id),cor:CORES[id%CORES.length],x:p.x,y:p.y,z:p.z,yaw,pose,arma:tipo,golpes});
  for(const r of rivais.values())if(r.m.visible)l.push({id:r.id,nome:nome(r.id),cor:CORES[r.id%CORES.length],x:r.destino.x,y:r.destino.y-.95,z:r.destino.z,yaw:r.giro,pose:r.pose||0,arma:r.arma??4,golpes:r.golpes||0});
  return l;
});

// ---------- salas ----------
function zerar(){caixaTimes.style.display="none";window.Loja&&Loja.sair();for(const i of[...rivais.keys()])removerRival(i);for(const i of peles.keys())Palco.esquecer(i);peles.clear()}
function servir(eu){
  eu.on('connection',c=>{
    let i=null;
    c.on('open',()=>{
      const d=c.metadata||{};
      if(d.info){c.send({t:'info',nome:S.j.get(0).nome,n:S.j.size});setTimeout(()=>c.close(),800);return}
      if(S.j.size>=MAX_J){c.send({t:'cheia'});setTimeout(()=>c.close(),800);return}
      i=entrou(c,String(d.nome||'Jogador').slice(0,12),d.antigo);
    });
    c.on('data',m=>{if(i!==null)servidor(i,m)});
    c.on('close',()=>{if(i!==null){saiu(i);i=null}});
  });
}
// o dono saiu: o jogador de menor número reabre a sala com o mesmo código, os outros reconectam
function migrar(){
  if(trocando)return;trocando=true;pronto=false;conn=null;
  const chave=sala,antigo=id,antes=placar.map(j=>({...j})),nome=meuNome(),noLobby=lobby.style.display!=='none';
  const herdeiro=Math.min(...antes.filter(j=>j.id!==0).map(j=>j.id));
  Turnos.limpar();setMorto(false);Carga.mostrar('O dono saiu. Trocando de dono...');
  (function tentar(n){
    soltar();if(n>20)return voltar('A sala fechou');
    const g=geracao,assumir=antigo===herdeiro?n%4!==3:n>8&&n%2===0;
    const eu=peer=assumir?new Peer(PRE+chave):new Peer();
    let feito=false;
    const de_novo=()=>{if(g===geracao&&!feito){feito=true;clearTimeout(limite);setTimeout(()=>{if(g===geracao)tentar(n+1)},1500)}};
    const limite=setTimeout(de_novo,4000);
    eu.on('error',de_novo);
    eu.on('open',()=>{
      if(g!==geracao||feito)return;
      if(assumir){
        feito=true;clearTimeout(limite);trocando=false;host=true;zerar();
        reserva=new Map(antes.filter(j=>j.id!==0&&j.id!==antigo).map(j=>[j.id,j]));
        const v=antes.find(j=>j.id===antigo);
        S={j:new Map([[0,{id:0,nome,vida:100,ult:0,pos:null,vitorias:v?.vitorias||0,abates:v?.abates||0,vivo:true}]]),pecas:new Map(),fase:noLobby?'lobby':'troca'};
        servir(eu);eu.on('disconnected',()=>setTimeout(()=>{if(g===geracao&&!eu.destroyed)eu.reconnect()},2000));
        id=0;limparPecas();redesenhar();dentro(chave);estado();mandarPeles();falar('Agora você é o dono da sala');
        if(!noLobby)S.timer=setTimeout(novaRodada,6000);
      }else{
        const c=eu.connect(PRE+chave,{serialization:'json',metadata:{nome,antigo}});
        c.on('data',m=>{
          if(g!==geracao)return;ultimo=Date.now();
          if(m.t==='cheia')return voltar('Sala cheia');
          if(m.t==='oi'){feito=true;clearTimeout(limite);trocando=false;conn=c;host=false;zerar();dentro(chave)}
          tratar(m);
        });
        c.on('close',()=>{if(g!==geracao)return;if(trocando)de_novo();else migrar()});
      }
    });
  })(0);
}
addEventListener('pagehide',soltar);
// batimento: percebe quando o dono some sem fechar a conexão
let tique=Date.now();
setInterval(()=>{
  const agora=Date.now(),parado=agora-tique>3000;tique=agora;
  if(!pronto)return;
  if(host)todos({t:'ping'},0);else if(parado)ultimo=agora;else if(agora-ultimo>7000)migrar();
},1000);
// vida volta devagar: 1 ponto a cada 2 segundos
setInterval(()=>{
  if(pronto){if(host)for(const j of S.j.values())if(j.vivo&&j.vida<100)para(j.id,{t:'vida',vida:++j.vida})}
  else if(!trocando&&vida>0&&vida<100)vida++;
},2000);
const temRede=()=>window.Peer?true:(msg('Sem multiplayer (PeerJS não carregou). Só o treino funciona.'),false);
function soltar(){geracao++;if(busca){busca.destroy();busca=null}if(peer){peer.destroy();peer=null}}
function voltar(texto){trocando=false;reserva.clear();zerar();delete document.body.dataset.vivos;aviso.textContent='';soltar();Turnos.limpar();Carga.esconder();pronto=false;conn=null;S=null;url.searchParams.delete('sala');history.replaceState(null,'',url);sala='';lobby.style.display='block';Palco.mostrar([{id:0,nome:''}],0);estadoLobby();convite.style.display=sair.style.display='none';msg(texto)}
function dentro(chave){
  Carga.esconder(500);sala=chave;pronto=true;document.activeElement&&document.activeElement.blur();
  url.searchParams.set('sala',chave);history.replaceState(null,'',url);
  convite.style.display=sair.style.display='grid';botsLigados(false);
}
function criar(publica,n=0){
  if(!temRede())return;soltar();msg('');Carga.mostrar('Criando sala...');
  const chave=publica?'pub'+n:Math.random().toString(36).slice(2,8),nome=meuNome(),g=geracao;
  const eu=peer=new Peer(PRE+chave);
  setTimeout(()=>{if(g===geracao&&!pronto)voltar('Não conectou. Tente de novo.')},12000);
  eu.on('open',()=>{
    if(g!==geracao||pronto)return;
    host=true;S={j:new Map([[0,{id:0,nome,vida:100,ult:0,pos:null,vitorias:0,abates:0,vivo:true}]]),pecas:new Map(),fase:'lobby'};
    dentro(chave);id=0;estado();mandarPeles();
  });
  servir(eu);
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
      if(g!==geracao)return;ultimo=Date.now();
      if(m.t==='cheia')return voltar('Sala cheia');
      if(m.t==='oi'){clearTimeout(limite);dentro(chave)}
      tratar(m);
    });
    c.on('close',()=>{if(g===geracao){clearTimeout(limite);pronto?migrar():voltar('A sala fechou')}});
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
function estadoLobby(){
  const b=el('#jogar'),na=!!sala;
  el('#modo').textContent=na?'SALA '+sala.toUpperCase()+' · '+placar.length+'/'+MAX_J:'TREINO SOLO';
  b.textContent=!na?'JOGAR':host?'COMEÇAR':'AGUARDE';b.disabled=na&&!host;
  el('#nome').disabled=na;el('#criarPriv').textContent=na?'👥 Enviar convite':'👥 Convidar';
  el('#abrirSalas').style.display=na?'none':'';el('#deixar').style.display=na?'':'none';
  if(na)el('#painel').classList.remove('aberto');
}
lobby.querySelectorAll('[data-breve]').forEach(b=>b.onclick=()=>msg(b.dataset.breve+': em breve'));
el('#abrirSalas').onclick=()=>el('#painel').classList.toggle('aberto');
el('#deixar').onclick=()=>sair.onclick();
el('#criarPub').onclick=()=>criar(true);
el('#criarPriv').onclick=()=>sala?convite.onclick():criar(false);
el('#entrarCod').onclick=()=>{const c=el('#codigo').value.trim().toLowerCase().replace(/[^a-z0-9]/g,'');c?entrar(c):msg('Digite o código')};
el('#atualizar').onclick=procurar;
el('#jogar').onclick=()=>{if(sala){if(host)novaRodada();return}Carga.mostrar('Preparando treino...');Carga.esconder(1800);soltar();lobby.style.display='none';sair.style.display='grid';botsLigados(true)};

setInterval(()=>{
  if(!pronto)return;
  if(!morto)env({t:'pos',x:p.x,y:p.y,z:p.z,yaw,pose,arma:tipo,rec:recargaVis,golpes});
  for(const r of rivais.values())if(r.hp<1e9){r.hp=1e9;env({t:'hit',alvo:r.id,arma:r.arma??tipo,mult:r.zona||1,capa:!!r.capa})}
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
if(convidado){el('#codigo').value=convidado;el('#painel').classList.add('aberto');msg('Convite recebido: digite seu nome e toque em Entrar')}
procurar();
})();
