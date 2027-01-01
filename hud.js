// HUD: armas em cartões, movimentos juntos à direita, menu na engrenagem e editor
(()=>{
// ícones próprios, traço branco numa grade de 24x24
const IC={
  caixa:'<path d="M12 3l9 5v8l-9 5-9-5V8zM3 8l9 5 9-5M12 13v8"/>',
  esquiva:'<path d="M5 5l7 7-7 7M13 5l7 7-7 7"/>',
  fogo:'<path d="M5 5c4 0 7 1 10 4l-6 6C6 12 5 9 5 5zM16 10l2 2-6 6-2-2M17 18l3 1M18 15h3M15 19l1 3"/>',
  correr:'<circle cx="15" cy="4.5" r="2"/><path d="M8 10l4-2 3 2 2 3h3M12 8l-2 7 4 2v5M10 15l-3 3H3"/>',
  engrenagem:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/><circle cx="12" cy="12" r="7"/>',
  salvar:'<path d="M4 4h13l3 3v13H4zM8 4v5h7V4M8 20v-6h8v6"/>',
  zerar:'<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M6 2.5V7h4.5"/>',
  pulo:'<path d="M6 12l6-6 6 6M6 19l6-6 6 6"/>',
  agacha:'<path d="M6 5l6 6 6-6M5 19h14"/>',
  mirar:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>',
  recarga:'<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M18 2.5v4.5h-4.5"/>',
  editar:'<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  inspecionar:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  visao:'<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
  hud:'<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
  convite:'<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-4 2.5-6 6-6s6 2 6 6M18 8v6M15 11h6"/>',
  sair:'<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
  s6:'<path d="M4 8c5-5 11-5 16 0M12 4.5V21"/>',
  s4:'<path d="M2 9h15l1-2h2v2h2v3h-9l-1 3h-2l1-3H8l-2 5H3l1-5H2z"/>',
  s5:'<path d="M2 9h20M2 12.5h11M13 9v5h5V9M8 12.5L6 18H3l2-6"/>',
  s8:'<path d="M1 13h22M1 13l2 5h3l2-5M12 13l-1 4M7 13V9.5M15 13V9.5M5 9.5h12M5 8v3M17 8v3"/>',
  p0:'<path d="M4 4h16v16H4zM4 12h16M12 4v8M9 12v8"/>',
  p1:'<path d="M12 7l10 5-10 5-10-5zM7 9.5l10 5M17 9.5l-10 5"/>',
  p2:'<path d="M3 20h18V4zM9 20v-5M15 20v-10"/>',
  p3:'<path d="M12 3L2 17l10 4 10-4zM12 3v18"/>',
  p7:'<path d="M4 20h16M6 16h12M12 13V4M8 8l4-4 4 4"/>'
};
const svg=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

const ARMA={
  4:'M1 7h8l3-2h14V2h7v3h6v2h8v2h-9v3h-9l-1 2h-5l2 6h-5l-3-8h-3l-3 7H6l2-8H1z',
  5:'M1 8l10-2h18V4h2v2h16v3H31v2H45v2H29l-1 2h-8l-2-3h-2l-4 6H6l4-7-9 1z',
  8:'M1 8l9-1 3-1h3V4h-2V1h16v3h-2v2h6v2h13v2H30l-2 3h-6l1 5h-4l-3-6h-3l-4 5H3l3-6-5 1z',
  6:'M8 7C16 0 32 0 40 7l-1 2c-5-3-9-4-13-4v15h-4V5c-4 0-8 1-13 4z'
};
// posição padrão: x% , y% da tela e tamanho em % da altura
const MAPA={
  // mira e tiro
  fogo:[82.5,73,27],mirar:[83.5,49,14],recarga:[71,84,12],editar:[72.5,66,12],
  // movimentos, todos juntos na borda direita
  correr:[94.5,50,14],pulo:[94.5,68,15],agacha:[94.5,86,14],
  // lado esquerdo
  fogo2:[6,48,15],inspecionar:[15,48,11],
  // armas em cartões
  slot4:[69,18,0],slot5:[77.8,18,0],slot8:[86.6,18,0],slot6:[95.4,18,0],
  // construções
  slot0:[71.8,33,12],slot1:[77.6,33,12],slot2:[83.4,33,12],slot3:[89.2,33,12],slot7:[95,33,12],
  // caixa ao lado das construções; esquiva no canto de baixo, junto dos movimentos
  bcaixa:[66,33,12],besquiva:[85,93,12],
  // menu
  engrenagem:[97,5,9]
};
const css=document.createElement('style');
let regras=`
#barra{display:contents}
#tudo svg{width:52%;height:52%;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;pointer-events:none;filter:drop-shadow(0 1px 2px #000a)}
#tudo button small{display:none}
#tudo #slot4 svg,#tudo #slot5 svg,#tudo #slot8 svg{width:76%;height:76%;stroke-width:1.5}
#tudo .hb{position:absolute;right:auto;bottom:auto;transform:translate(-50%,-50%);min-width:0;padding:0;margin:0;border-radius:50%;border:1.5px solid #ffffff47;background:#0b0d1a2e;box-shadow:none;text-shadow:none;color:#fff;place-items:center;line-height:0}
#tudo .hb.slot{border-radius:24%}
#tudo .hb:active{background:#ffffff4d}
#tudo .hb.on{background:#ffffff30;border-color:#fff}
#tudo .hb.slot.on{box-shadow:inset 0 -3px 0 #ffc21c}
#tudo #fogo{border-width:2px;background:#ff6f591f;border-color:#ffffff73}
#tudo #fogo:active,#tudo #fogo2:active{background:#ff6f5973}
#tudo #editar{border-color:#ffd21c;color:#ffd21c}
#tudo #convite.ok{border-color:#4ee01c;color:#4ee01c}
#fogo,#recarga,#editar,#mirar,#inspecionar{display:none}
#bcaixa,#besquiva,.hb.slot,#pulo,#agacha,#correr,#fogo2,#visao,#hudbtn,#engrenagem{display:grid}
body.toque #fogo{display:grid!important}
body:not(.toque) #correr,body:not(.toque) #pulo,body:not(.toque) #agacha,body:not(.toque) #fogo2,body:not(.toque) #joyguia{display:none}
#joyguia{position:absolute;left:11%;top:77%;width:calc(var(--u)*28);height:calc(var(--u)*28);transform:translate(-50%,-50%);border-radius:50%;border:1.5px solid #ffffff2e;pointer-events:none}
#joyguia:after{content:"";position:absolute;inset:32%;border-radius:50%;background:#ffffff1f}
#joy{border:1.5px solid #fff5}#joy i{background:#fff5}
#edicao button{height:36px;background:#0b0d1a66;border:1.5px solid #fff7}
body.replay #fogo2,body.replay #joyguia,body.replay .hb{visibility:hidden}
`;
regras+=`
#tudo .hb{border-color:#ffffff3d;background:#10141c59}
#tudo .hb svg{width:54%;height:54%}
#tudo #fogo{background:#10141c73;border:2px solid #ffffff59;box-shadow:0 0 0 calc(var(--u)*1.6) #ffffff14}
#tudo #fogo svg{width:60%;height:60%}
#tudo #correr.on{background:#ffb300;border-color:#ffd76a;color:#111}
#tudo .hb.card{border-radius:0;border:0;border-bottom:2px solid #fff3;clip-path:polygon(12% 0,100% 0,100% 100%,0 100%,0 22%);background:#10141c80}
#tudo .hb.card svg{width:86%;height:56%;margin-top:-8%;fill:currentColor;stroke:none}
#tudo .hb.card b{position:absolute;left:6px;bottom:4px;font:800 12px/1 system-ui,sans-serif;text-shadow:0 1px 2px #000}
#tudo .hb.card.on{background:#ffb30059;border-bottom:3px solid #ffc21c;box-shadow:none}
#tudo .hb.peca{border-radius:4px}
#tudo .hb.peca.on{background:#ffb30059;border-color:#ffc21c;box-shadow:none}
#menu{position:absolute;right:8px;top:calc(var(--u)*11);z-index:9;display:none;gap:6px;padding:6px;border-radius:10px;background:#10141ce6}
#menu.aberto{display:flex}
#tudo #menu .hb{position:static;transform:none;width:40px;height:40px}
#vivos,#abates{position:absolute;top:0;height:calc(var(--u)*8.5);display:flex;align-items:center;justify-content:center;gap:8px;font:800 13px system-ui,sans-serif;letter-spacing:.5px;pointer-events:none;border-radius:0;text-shadow:0 1px 2px #000a}
#vivos{left:73%;width:10%;background:#1fa7b8cc}
#abates{left:83%;right:auto;width:11%;padding:0;font-size:13px;background:#b3261ecc}
#mapa{left:calc(4px + env(safe-area-inset-left,0px));top:calc(4px + env(safe-area-inset-top,0px));width:calc(var(--u)*27);height:calc(var(--u)*27);border-radius:3px;background:#1d2b24b3}
#info{top:calc(8px + var(--u)*27 + env(safe-area-inset-top,0px));left:calc(4px + env(safe-area-inset-left,0px));max-width:22%}
#fps{opacity:.6}
.jog{display:flex;align-items:center;gap:5px;width:140px;background:#0006;margin-top:2px;border-bottom:1px solid #fff5;font-weight:700;white-space:nowrap;overflow:hidden}
.jog i{font-style:normal;color:#111;width:16px;text-align:center;flex:none}.jog span{flex:1;overflow:hidden;text-overflow:ellipsis}.jog.fora{opacity:.45}
#status{left:50%;top:auto;bottom:calc(6px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);font:700 12px system-ui,sans-serif}
#status>span{font-size:0}#status>span:after{content:"HP";font-size:12px}
#vnum:after{content:"/100"}
#status .t{width:calc(var(--u)*70);height:8px;border-radius:2px}
#status .t i{transition:width .15s}
#municao{display:none}
body.toque #ajuda{display:none}
#info{font-size:11px;font-weight:400;line-height:1.35}
#edicao{position:absolute;left:45%;top:74%;bottom:auto}
body.replay #vivos,body.replay #menu{visibility:hidden}
#tudo .hb.espera{opacity:.4}
#menu{align-items:center}
#tudo #menu #luvas{position:static!important;height:40px;white-space:nowrap}
#hudcamada{position:absolute;inset:0;z-index:30;display:none;touch-action:none;background:#0003}
#hudpainel{position:absolute;left:46%;top:0;transform:translateX(-50%);width:min(330px,46%);padding:10px 12px 0;background:#15171cf2;font:700 12px system-ui,sans-serif;text-align:center}
#hudpainel .linha{display:flex;gap:10px;margin-bottom:8px}
#hudpainel .abas{gap:0;border:1px solid #fff5}
#tudo #hudpainel button{position:static;flex:1;min-width:0;height:28px;padding:0;border:0;border-radius:0;background:none;color:#aaa;line-height:0}
#tudo #hudpainel .abas button{line-height:1;font:900 italic 14px system-ui,sans-serif}
#tudo #hudpainel .abas button.on{background:#ffb300;color:#111}
#tudo #hudpainel .acoes button{background:#fff;color:#111}
#tudo #hudpainel .acoes button.ok{background:#4ee01c}
#tudo #hudpainel .acoes svg{width:18px;height:18px;filter:none;stroke-width:2.2}
#hudpainel label{display:block;text-align:left;margin-bottom:4px}#hudpainel label b{float:right}
#hudpainel input{width:100%;margin:2px 0;accent-color:#ffb300}
#tudo #hudpainel #hudmin{display:block;width:60px;margin:0 auto;color:#fff;line-height:1}
#hudpainel.min>:not(#hudmin){display:none}#hudpainel.min{padding:0;width:80px}
body.hudedit .hb{display:grid!important}
.hudsel{outline:2px dashed #ffc21c!important;outline-offset:3px}`;
for(const id in MAPA){const[x,y,t]=MAPA[id];
  const tam=!t?'width:calc(var(--l)*8.3);height:calc(var(--u)*15)':id[0]==='s'?`width:min(var(--u)*${t},var(--l)*5.4);height:calc(var(--u)*${t})`:`width:calc(var(--u)*${t});height:calc(var(--u)*${t})`;
  regras+=`\n#tudo #${id}{left:${x}%;top:${y}%;${tam}}`}
css.textContent=regras;document.head.append(css);

const el=id=>document.getElementById(id);
const medir=()=>{tudo.style.setProperty('--u',A/100+'px');tudo.style.setProperty('--l',L/100+'px')};
addEventListener('resize',medir);medir();

// tudo que é do jogo fica abaixo do lobby
const lobby=el('lobby');
const novo=(tag,id)=>{const e=document.createElement(tag);e.id=id;tudo.insertBefore(e,lobby);return e};
novo('div','joyguia');
const fogo2=novo('button','fogo2'),hudbtn=novo('button','hudbtn');
fogo2.setAttribute('aria-label','Atirar (esquerda)');hudbtn.setAttribute('aria-label','Editar HUD');
let fx=0,fy=0;
fogo2.onpointerdown=e=>{e.preventDefault();segurando=true;fogo2.setPointerCapture(e.pointerId);[fx,fy]=local(e)};
fogo2.onpointermove=e=>{if(!segurando)return;const[x,y]=local(e);olhar(x-fx,y-fy,.006);fx=x;fy=y};
fogo2.onpointerup=fogo2.onpointercancel=()=>segurando=false;

const correrBt=novo('button','correr'),engrenagem=novo('button','engrenagem'),menu=novo('div','menu'),vivos=novo('div','vivos');
correrBt.setAttribute('aria-label','Correr');engrenagem.setAttribute('aria-label','Menu');
correrBt.onpointerdown=e=>{e.preventDefault();setCorrer(!correr)};
engrenagem.onclick=()=>{engrenagem.blur();menu.classList.toggle('aberto')};
menu.append(el('visao'),hudbtn,el('convite'),el('sair'));
if(el('luvas'))menu.append(el('luvas'));
novo('button','bcaixa').setAttribute('aria-label','Caixa');novo('button','besquiva').setAttribute('aria-label','Esquiva');
el('abates').innerHTML='ABATES <b id="nkill">0</b>';

// troca texto e emoji por ícone
function vestir(b,icone,rotulo){b.classList.add('hb');b.innerHTML=svg(icone);if(rotulo)b.setAttribute('aria-label',rotulo)}
const cartoes=[];
document.querySelectorAll('#barra button').forEach(b=>{
  const t=+b.dataset.t,nome=b.querySelector('small').textContent;
  b.id='slot'+t;b.setAttribute('aria-label',nome);
  if(ARMA[t]){
    b.classList.add('hb','slot','card');b.innerHTML=`<svg viewBox="0 0 48 22"><path d="${ARMA[t]}"/></svg><b></b>`;
    cartoes.push([t,b.querySelector('b')]);
  }else{vestir(b,'p'+t);b.classList.add('slot','peca')}
});
for(const[id,ic]of[['fogo','fogo'],['fogo2','fogo'],['correr','correr'],['pulo','pulo'],['agacha','agacha'],['mirar','mirar'],['recarga','recarga'],['editar','editar'],['inspecionar','inspecionar'],['visao','visao'],['hudbtn','hud'],['convite','convite'],['sair','sair'],['engrenagem','engrenagem'],['bcaixa','caixa'],['besquiva','esquiva']])
  vestir(el(id),ic);

// munição nos cartões, jogadores vivos e cor da vida
const texto=(e,v)=>{if(e.textContent!==v)e.textContent=v};
setInterval(()=>{
  for(const[t,e]of cartoes){const w=armas[t-4];texto(e,t===6?'∞':recArma===w?'···':w.pente+'/'+w.max)}
  const n=document.body.dataset.vivos||String(1+alvos.filter(a=>!a.corpo&&a.m.visible).length);
  if(vivos.dataset.n!==n){vivos.dataset.n=n;vivos.innerHTML='VIVOS <b>'+n+'</b>'}
  el('vbar').style.background=vida<=30?'#ff4438':'';
},150);

// ---------- editor: arrastar, tamanho, transparência, dois perfis ----------
const ids=[...Object.keys(MAPA),'status','mapa','vivos','abates'];
const CHAVE='battlegrounds-hud3';
let cfg={atual:0,perfis:[{},{}]};
try{const c=JSON.parse(localStorage.getItem(CHAVE));if(c&&c.perfis&&c.perfis.length===2)cfg=c}catch(_){}
const salvar=()=>{try{localStorage.setItem(CHAVE,JSON.stringify(cfg))}catch(_){}};
function aplicar(){
  for(const id of ids){
    const e=el(id),c=cfg.perfis[cfg.atual][id];
    for(const k of['left','top','right','bottom','transform','opacity'])e.style[k]='';
    if(c)Object.assign(e.style,{left:c.x*100+'%',top:c.y*100+'%',right:'auto',bottom:'auto',transform:`translate(-50%,-50%) scale(${c.s})`,opacity:c.o});
  }
}
const camada=document.createElement('div');camada.id='hudcamada';
camada.innerHTML=`<section id="hudpainel"><div class="linha abas"><button data-p="0">HUD 1</button><button data-p="1">HUD 2</button></div>
<div class="linha acoes"><button data-a="sair" aria-label="Salvar e sair">${svg('sair')}</button><button data-a="zerar" aria-label="Restaurar">${svg('zerar')}</button><button data-a="salvar" aria-label="Salvar">${svg('salvar')}</button></div>
<div id="hudnome">Toque em um botão e arraste</div>
<label>Transparência <b id="hudvo"></b><input id="hudo" type="range" min="20" max="100"></label>
<label>Tamanho <b id="hudvs"></b><input id="huds" type="range" min="50" max="180"></label>
<button id="hudmin" aria-label="Recolher painel">▲</button></section>`;
tudo.append(camada);
let sel=null,arrasto=null;
// posição atual do elemento, convertida para fração da tela
function dados(id){
  const p=cfg.perfis[cfg.atual];
  if(!p[id]){
    const r=el(id).getBoundingClientRect();
    const [x,y]=local({clientX:r.left+r.width/2,clientY:r.top+r.height/2});
    p[id]={x:x/L,y:y/A,s:1,o:1};
  }
  return p[id];
}
function painel(){
  const c=sel&&cfg.perfis[cfg.atual][sel],s=Math.round((c?c.s:1)*100),o=Math.round((c?c.o:1)*100);
  el('huds').value=s;el('hudo').value=o;el('hudvs').textContent=s+'%';el('hudvo').textContent=o+'%';
  el('huds').disabled=el('hudo').disabled=!sel;
  el('hudnome').textContent=sel?'Editando: '+(el(sel).getAttribute('aria-label')||sel):'Toque em um botão e arraste';
  camada.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('on',+b.dataset.p===cfg.atual));
}
function escolherItem(id){if(sel)el(sel).classList.remove('hudsel');sel=id;if(id)el(id).classList.add('hudsel');painel()}
camada.onpointerdown=e=>{
  e.stopPropagation();
  if(e.target!==camada)return;
  const id=ids.find(i=>{const r=el(i).getBoundingClientRect();return r.width&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom});
  escolherItem(id||null);
  if(id){const c=dados(id),[x,y]=local(e);arrasto={dx:c.x-x/L,dy:c.y-y/A};camada.setPointerCapture(e.pointerId)}
};
camada.onpointermove=e=>{
  if(!arrasto||!sel)return;
  const c=dados(sel),[x,y]=local(e);
  c.x=Math.max(.03,Math.min(.97,x/L+arrasto.dx));c.y=Math.max(.05,Math.min(.95,y/A+arrasto.dy));aplicar();
};
camada.onpointerup=camada.onpointercancel=()=>{arrasto=null;salvar()};
camada.oninput=e=>{
  if(!sel)return;
  const c=dados(sel);
  if(e.target.id==='huds')c.s=e.target.value/100;else c.o=e.target.value/100;
  aplicar();painel();salvar();
};
camada.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='hudmin')b.textContent=el('hudpainel').classList.toggle('min')?'▼':'▲';
  else if(b.dataset.a==='salvar'){b.classList.add('ok');setTimeout(()=>b.classList.remove('ok'),600)}
  else if(b.dataset.p){escolherItem(null);cfg.atual=+b.dataset.p;aplicar();painel()}
  else if(b.dataset.a==='zerar'){escolherItem(null);cfg.perfis[cfg.atual]={};aplicar()}
  else{escolherItem(null);camada.style.display='none';document.body.classList.remove('hudedit')}
  salvar();
};
hudbtn.onclick=()=>{hudbtn.blur();menu.classList.remove('aberto');if(document.pointerLockElement)document.exitPointerLock();segurando=false;document.body.classList.add('hudedit');camada.style.display='block';painel()};
aplicar();
})();
