// Menu de opções: sensibilidade da mira e qualidade gráfica (salvas no navegador)
(()=>{
  const CHAVE='gradearena-opcoes',cfg={sens:1,modo:'visual'};
  try{Object.assign(cfg,JSON.parse(localStorage.getItem(CHAVE)))}catch(_){}
  cfg.sens=Math.min(3,Math.max(.2,+cfg.sens||1));
  const css=document.createElement('style');
  css.textContent='#opcoes{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);display:none;background:#3b2a4af2;border:2px solid #fff4e0aa;border-radius:14px;padding:14px;text-align:center;min-width:240px;z-index:5}#opcoes div{display:flex;gap:8px;justify-content:center;align-items:center;margin:8px 0}#opcoes button{position:static;height:44px}';
  document.head.append(css);
  const abrir=document.createElement('button');abrir.textContent='Opções';
  abrir.style.cssText='right:calc(12px + env(safe-area-inset-right,0px));top:calc(104px + env(safe-area-inset-top,0px));height:36px';
  const painel=document.createElement('section');painel.id='opcoes';
  painel.innerHTML='Sensibilidade<div><button data-s="-0.1">−</button><b id="vsens"></b><button data-s="0.1">+</button></div>Qualidade gráfica<div><button data-m="desempenho">Desempenho</button><button data-m="visual">Visual</button></div><div><button data-f>Fechar</button></div>';
  tudo.append(abrir,painel);
  function aplicar(){
    const leve=cfg.modo==='desempenho';
    sens=cfg.sens;
    prMax=leve?.75:Math.min(devicePixelRatio,1.75);
    prMin=leve?.5:Math.min(1,prMax);
    pr=prMax;ren.setPixelRatio(pr);tam();
    montes.visible=bordas.visible=!leve;
    cena.fog.near=leve?35:60;cena.fog.far=leve?100:170;
    cam.far=leve?220:300;cam.updateProjectionMatrix();
    painel.querySelector('#vsens').textContent=Math.round(cfg.sens*100)+'%';
    painel.querySelectorAll('[data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===cfg.modo));
    try{localStorage.setItem(CHAVE,JSON.stringify(cfg))}catch(_){}
  }
  abrir.onclick=()=>{painel.style.display=painel.style.display==='block'?'none':'block';abrir.blur()};
  painel.onclick=e=>{
    const d=e.target.dataset;
    if(d.s)cfg.sens=Math.min(3,Math.max(.2,Math.round((cfg.sens+ +d.s)*10)/10));
    if(d.m)cfg.modo=d.m;
    if('f' in d)painel.style.display='none';
    e.target.blur&&e.target.blur();aplicar();
  };
  aplicar();
})();
