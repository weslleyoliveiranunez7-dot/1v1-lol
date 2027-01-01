// Construção avançada, edição rápida e novas mecânicas de movimento
(()=>{
  const parado=()=>window.assistindo||(window.Turnos&&Turnos.preso());
  const css=document.createElement('style');
  css.textContent=`#extras{position:absolute;left:50%;top:calc(48px + env(safe-area-inset-top,0px));transform:translateX(-50%);display:flex;gap:8px}
#extras button{position:static;width:58px;height:46px;min-width:0;background:#0b0d1a88;font-size:18px;line-height:1}
#extras small{display:block!important;font-size:9px;margin-top:2px}#extras button.espera{opacity:.4}
#extras button:active{transform:scale(.92);background:#ff6f59cc}
body.replay #extras{visibility:hidden}`;
  document.head.append(css);
  const barra=document.createElement('div');barra.id='extras';tudo.insertBefore(barra,document.getElementById('lobby'));
  function botao(pai,icone,nome,acao){const b=document.createElement('button');b.innerHTML=icone+'<small>'+nome+'</small>';b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();acao()};pai.append(b);return b}

  // caixa instantânea: 4 paredes e teto em volta de você
  let prontaCaixa=0;
  function caixa(){
    const t=performance.now();if(parado()||ed||t<prontaCaixa)return;
    const x=Math.floor(p.x/S),z=Math.floor(p.z/S),n=Math.max(0,Math.round(p.y/H));
    const parede=(x,z,rot)=>({tr:0,t:0,x,z,n,rot,px:rot?x*S:(x+.5)*S,py:n*H+H/2,pz:rot?(z+.5)*S:z*S,k:[0,x,z,n,rot].join()});
    const teto={tr:0,t:1,x,z,n:n+1,rot:0,px:(x+.5)*S,py:(n+1)*H,pz:(z+.5)*S,k:[1,x,z,n+1,0].join()};
    let fez=false;
    for(const q of[parede(x,z,1),parede(x+1,z,1),parede(x,z,0),parede(x,z+1,0),teto])
      if(!pecas.has(q.k)&&pecas.size<MAX){q.m=0;pecas.set(q.k,q);fez=true}
    if(fez){prontaCaixa=t+1500;bCaixa.classList.add('espera');setTimeout(()=>bCaixa.classList.remove('espera'),1500);redesenhar();Som.construir()}
  }

  // esquiva: impulso curto na direção do movimento
  let prontaEsquiva=0;
  const bDash=botao(barra,'»','Esquiva',esquiva);
  function esquiva(){
    const t=performance.now();if(parado()||t<prontaEsquiva)return;prontaEsquiva=t+2000;bDash.classList.add('espera');setTimeout(()=>bDash.classList.remove('espera'),2000);
    const v=Math.hypot(vx,vz),dx=v>1?vx/v:Math.sin(yaw),dz=v>1?vz/v:Math.cos(yaw);
    let antes=t;
    (function passo(a){const dt=Math.max(0,Math.min(.033,(a-antes)/1000));antes=a;
      if(a-t>180||parado())return;mover('x',dx*20*dt);mover('z',dz*20*dt);requestAnimationFrame(passo)})(t);
  }
  const bCaixa=botao(barra,'▣','Caixa',caixa);

  // pulo duplo e impulso na parede
  let usouDuplo=false;const pular0=pular;
  pular=()=>{
    if(noChao||coiote>0)return pular0();
    if(parado()||usouDuplo)return;
    usouDuplo=true;agachado=false;desliza=0;
    const s=Math.sin(yaw),c=Math.cos(yaw);
    if(tapado(p.x+s*.8,p.y+1,p.z+c*.8)){vy=10;vx=-s*7;vz=-c*7}else vy=8.4;
    Som.construir();
  };
  (function chaoCheck(){if(noChao)usouDuplo=false;requestAnimationFrame(chaoCheck)})();

  // edição rápida de parede: cada bit é um dos 6 blocos (0-2 embaixo, 3-5 em cima)
  const presets=document.createElement('span');presets.style.cssText='display:contents';
  document.getElementById('edicao').append(presets);
  for(const[nome,m]of[['Porta',0b010010],['Janela',0b010000],['Mureta',0b111000]])
    botao(presets,'',nome,()=>{if(ed&&ed.q.t===0){ed.m=m;fechar(m)}});
  const editar1=editar;
  editar=()=>{editar1();presets.style.display=ed&&ed.q.t===0?'contents':'none'};

  addEventListener('keydown',e=>{if(e.repeat||e.target.tagName==='INPUT')return;if(e.code==='KeyQ')caixa();if(e.code==='KeyX')esquiva()});
})();
// a ajuda some sozinha para não cobrir a tela
document.getElementById('jogar').addEventListener('click',()=>{const a=document.getElementById('ajuda');a.style.display='';setTimeout(()=>a.style.display='none',10000)});
