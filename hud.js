// Visual do HUD e editor: arrastar, tamanho, transparência, dois perfis (salvos no navegador)
(()=>{
const safe=l=>`env(safe-area-inset-${l},0px)`;
const css=document.createElement('style');
css.textContent=`
#fogo,#recarga,#pulo,#agacha,#editar{border:2px solid #fff9;background:radial-gradient(circle,#0003 55%,#0007);box-shadow:inset 0 0 0 5px #fff1,0 2px 8px #0006;text-shadow:0 1px 3px #000}
#fogo{background:radial-gradient(circle,#ff8a3dcc,#a3410fcc)}
#fogo:active,#pulo:active,#agacha:active,#recarga:active{filter:brightness(1.6)}
#barra{left:auto;bottom:auto;transform:none;right:calc(10px + ${safe('right')});top:calc(46px + ${safe('top')});gap:3px}
#barra button{border:1px solid #fff5;background:#0007;width:48px;height:50px}
#barra button.on{border:2px solid #ffc21c;background:#ffc21c44}
#status{left:50%;top:auto;bottom:calc(10px + ${safe('bottom')});transform:translateX(-50%);font-size:15px}
#status .t{width:220px;height:10px;transform:none;background:#0008;border:1px solid #fff8}
#status .t i{background:#f4f4f4}
#municao{bottom:calc(36px + ${safe('bottom')});font-weight:900;font-size:22px}
#abates{background:linear-gradient(90deg,#b3261ecc,#0008)}
#mapa{border-radius:4px}
#hudcamada{position:absolute;inset:0;z-index:30;display:none;touch-action:none;background:#0003}
#hudpainel{position:absolute;left:50%;top:6px;transform:translateX(-50%);width:min(300px,80%);padding:8px;border-radius:8px;background:#111d;text-align:left;font-size:13px}
#hudpainel div{display:flex;gap:6px;margin-bottom:6px}
#hudpainel button{position:static;flex:1;height:32px;border-radius:4px;background:#333}
#hudpainel button.on{background:#ffc21c;color:#111}
#hudpainel input{width:100%;accent-color:#ffc21c}
#hudpainel.min>:not(#hudmin){display:none}
body.hudedit #fogo,body.hudedit #recarga,body.hudedit #pulo,body.hudedit #agacha,body.hudedit #editar{display:block!important}
body.hudedit #municao{min-width:70px;min-height:24px}
.hudsel{outline:3px dashed #ffc21c!important;outline-offset:3px}`;
document.head.append(css);

const ids=['fogo','recarga','pulo','agacha','editar','barra','status','municao','mapa','abates'];
const CHAVE='battlegrounds-hud';
let cfg={atual:0,perfis:[{},{}]};
try{const c=JSON.parse(localStorage.getItem(CHAVE));if(c&&c.perfis&&c.perfis.length===2)cfg=c}catch(_){}
const salvar=()=>{try{localStorage.setItem(CHAVE,JSON.stringify(cfg))}catch(_){}};
const el=id=>document.getElementById(id);
function aplicar(){
  for(const id of ids){
    const e=el(id),c=cfg.perfis[cfg.atual][id];
    for(const k of['left','top','right','bottom','transform','opacity'])e.style[k]='';
    if(c)Object.assign(e.style,{left:c.x*100+'%',top:c.y*100+'%',right:'auto',bottom:'auto',transform:`translate(-50%,-50%) scale(${c.s})`,opacity:c.o});
  }
}
const camada=document.createElement('div');camada.id='hudcamada';
camada.innerHTML=`<section id="hudpainel"><div><button data-p="0">HUD 1</button><button data-p="1">HUD 2</button></div>
<div><button data-a="sair">Salvar e sair</button><button data-a="zerar">Restaurar</button></div>
<b id="hudnome">Toque em um botão e arraste</b><label>Tamanho <b id="hudvs"></b><input id="huds" type="range" min="50" max="180"></label>
<label>Transparência <b id="hudvo"></b><input id="hudo" type="range" min="20" max="100"></label>
<button id="hudmin" style="width:100%;height:24px">▲▼</button></section>`;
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
  el('hudnome').textContent=sel?'Editando: '+sel:'Toque em um botão e arraste';
  camada.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('on',+b.dataset.p===cfg.atual));
}
function escolherItem(id){if(sel)el(sel).classList.remove('hudsel');sel=id;if(id)el(id).classList.add('hudsel');painel()}
camada.onpointerdown=e=>{
  e.stopPropagation();
  if(e.target!==camada)return;
  const id=ids.find(i=>{const r=el(i).getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom});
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
  if(b.id==='hudmin')el('hudpainel').classList.toggle('min');
  else if(b.dataset.p){escolherItem(null);cfg.atual=+b.dataset.p;aplicar();painel()}
  else if(b.dataset.a==='zerar'){escolherItem(null);cfg.perfis[cfg.atual]={};aplicar()}
  else{escolherItem(null);camada.style.display='none';document.body.classList.remove('hudedit')}
  salvar();
};
const abrir=document.createElement('button');abrir.textContent='HUD';
abrir.style.cssText=`right:calc(10px + ${safe('right')});top:calc(104px + ${safe('top')});height:36px`;
abrir.onclick=()=>{abrir.blur();if(document.pointerLockElement)document.exitPointerLock();segurando=false;document.body.classList.add('hudedit');camada.style.display='block';painel()};
tudo.append(abrir);
aplicar();
})();
