// Arsenal: editor de armas, inventário de adesivos (JPG/PNG) e presets
(()=>{
  const NOMES={4:'Rifle',5:'Escopeta',6:'Picareta',8:'Sniper'},CHAVE='battlegrounds-arsenal';
  let D={armas:{},imagens:[],presets:[]},arma=4,sel=0,aviso='';
  try{D={...D,...JSON.parse(localStorage.getItem(CHAVE))}}catch(_){}
  const salvar=()=>{try{localStorage.setItem(CHAVE,JSON.stringify(D))}catch(_){aviso='Memória cheia: apague imagens para salvar.'}};
  const cfg=t=>D.armas[t]??={cores:{},ad:[]};
  const texturas=new Map(),plano=new T.PlaneGeometry(1,1);
  function tex(src){
    let t=texturas.get(src);
    if(!t){const img=new Image();t=new T.Texture(img);img.onload=()=>t.needsUpdate=true;img.src=src;texturas.set(src,t)}
    return t;
  }
  // pinta as peças da arma (não os braços) e cola os adesivos dos dois lados
  function aplicar(o,t,c=cfg(t)){
    if(!o)return;
    for(const m of[...o.children]){
      if(m.userData.adesivo){o.remove(m);m.material.dispose();continue}
      if(!m.isMesh)continue;
      const orig=m.userData.orig??=m.material;
      const parte=orig.userData.parte||(orig===matArma||orig===matEscuro?'corpo':orig===matLuz?'luz':'detalhe'),cor=c.cores[parte];
      if(m.material!==orig)m.material.dispose();
      if(cor){const n=orig.clone();n.color.set(cor);m.material=n}else m.material=orig;
    }
    for(const a of c.ad)for(const l of[-1,1]){
      const m=new T.Mesh(plano,new T.MeshBasicMaterial({map:tex(a.img),transparent:true,alphaTest:.05,polygonOffset:true,polygonOffsetFactor:-2}));
      m.userData.adesivo=true;m.position.set(l*.068,(+t===6?.74:0)+a.y,a.z);m.scale.set(a.tam,a.tam,1);
      m.rotation.y=l*Math.PI/2;m.rotateZ(a.giro*l);o.add(m);
    }
  }
  function usarNoJogo(){
    for(const t in NOMES){aplicar(boneco.armas[t],t);const f=window.ModelosFP&&ModelosFP[t];f&&+t!==6&&aplicar(f.arma,t)}
  }

  const css=document.createElement('style');
  css.textContent=`#arsenal{position:absolute;inset:0;z-index:12;display:none;grid-template-columns:1fr minmax(240px,42%);background:linear-gradient(135deg,#101a45,#2a1a4a)}
#arsenal.aberto{display:grid}#arsenal .ver{position:relative;min-height:0}#arsenal canvas{touch-action:none}
#arsenal .lado{overflow:auto;padding:10px;display:flex;flex-direction:column;gap:8px;background:#0008;touch-action:pan-y}
#arsenal .l{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#arsenal button{position:static;height:34px;min-width:0;border-width:1px}
#arsenal input[type=range]{flex:1}#arsenal input[type=color]{width:44px;height:30px;padding:0;border:0;background:none}
#arsenal .img{width:52px;height:52px;background:#fff2 center/contain no-repeat}`;
  document.head.append(css);
  const tela=document.createElement('section');tela.id='arsenal';
  tela.innerHTML='<div class="ver"><canvas></canvas></div><div class="lado"></div>';
  tudo.append(tela);tela.addEventListener('keydown',e=>e.stopPropagation());
  const cv=tela.querySelector('canvas'),lado=tela.querySelector('.lado');
  const arquivo=document.createElement('input');arquivo.type='file';arquivo.accept='image/png,image/jpeg';arquivo.hidden=true;tela.append(arquivo);

  // pré-visualização 3D (arraste para girar)
  let ren2,cena2,cam2,giro=1.57,ux=null;const suporte=new T.Group(),mostra=criarBoneco();
  function preview(){
    if(!ren2){
      ren2=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true});cena2=new T.Scene();cam2=new T.PerspectiveCamera(35,1,.1,20);cam2.position.set(0,.2,3);
      cena2.add(new T.HemisphereLight('#fff','#556',1),suporte);
    }
    suporte.clear();const o=mostra.armas[arma];o.visible=true;o.position.set(0,arma===6?-.35:0,arma===6?0:-.25);o.rotation.set(0,0,0);aplicar(o,arma);suporte.add(o);
  }
  function quadro(){
    if(!tela.classList.contains('aberto'))return;
    const w=cv.clientWidth,h=cv.clientHeight;
    if(w&&h){ren2.setSize(w,h,false);cam2.aspect=w/h;cam2.updateProjectionMatrix();suporte.rotation.y=giro;ren2.render(cena2,cam2)}
    requestAnimationFrame(quadro);
  }
  cv.onpointerdown=e=>{ux=local(e)[0];cv.setPointerCapture(e.pointerId)};
  cv.onpointermove=e=>{if(ux!==null){const x=local(e)[0];giro+=(x-ux)*.012;ux=x}};
  cv.onpointerup=cv.onpointercancel=()=>ux=null;

  function el(tag,pai,texto,acao){const e=document.createElement(tag);if(texto)e.textContent=texto;if(acao)e.onclick=acao;pai.append(e);return e}
  const linha=titulo=>{if(titulo)el('b',lado,titulo);const d=el('div',lado);d.className='l';return d};
  let envio;
  function mudou(){salvar();preview();usarNoJogo();clearTimeout(envio);envio=setTimeout(()=>window.Peles&&Peles(),600)}
  // versão reduzida dos adesivos para mandar pela rede
  const mini=src=>new Promise(ok=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=96;c.getContext('2d').drawImage(i,0,0,96,96);ok(c.toDataURL('image/png'))};i.onerror=()=>ok('');i.src=src});
  window.Arsenal={aplicar,cor:t=>D.armas[t]?.cores.corpo,receber(t,s){
    for(const a of s.ad)if(!D.imagens.includes(a.img))D.imagens.push(a.img);
    D.armas[t]={cores:{...s.cores},ad:s.ad.map(a=>({...a}))};salvar();usarNoJogo();window.Peles&&Peles();
  },exportar:async t=>{const c=cfg(t);return{cores:{...c.cores},ad:await Promise.all(c.ad.map(async a=>({...a,img:await mini(a.img)})))}}};
  function painel(){
    const rolagem=lado.scrollTop;lado.innerHTML='';const c=cfg(arma);
    let d=linha();el('button',d,'✕ Fechar',()=>tela.classList.remove('aberto'));
    d=linha('Armas');for(const t in NOMES)el('button',d,NOMES[t],()=>{arma=+t;sel=0;painel();preview()}).className=+t===arma?'on':'';
    d=linha('Cores');
    for(const[k,n]of[['corpo','Corpo'],['detalhe','Detalhes'],['luz','Luzes']]){el('span',d,n);const i=el('input',d);i.type='color';i.value=c.cores[k]||'#8d95a5';i.oninput=()=>{c.cores[k]=i.value;mudou()}}
    el('button',d,'Original',()=>{c.cores={};painel();mudou()});
    d=linha('Luvas');const lv=el('input',d);lv.type='color';lv.value=window.Luvas?Luvas.cor():'#2b2f36';lv.oninput=()=>window.Luvas&&Luvas.pintar(lv.value);
    d=linha('Inventário de imagens');el('button',d,'+ JPG/PNG',()=>arquivo.click());
    D.imagens.forEach((src,n)=>{const q=el('button',d,'',()=>{
      if(c.ad.length>=3){aviso='Máximo de 3 adesivos por arma.'}else{c.ad.push({img:src,z:.12,y:0,tam:.14,giro:0});sel=c.ad.length-1}painel();mudou()});
      q.className='img';q.style.backgroundImage=`url(${src})`;q.setAttribute('aria-label','Colar imagem '+(n+1));
      el('button',d,'🗑',()=>{D.imagens.splice(n,1);painel();salvar()})});
    if(c.ad.length){
      d=linha('Adesivos na arma');c.ad.forEach((_,n)=>el('button',d,'Adesivo '+(n+1),()=>{sel=n;painel()}).className=n===sel?'on':'');
      el('button',d,'Remover',()=>{c.ad.splice(sel,1);sel=0;painel();mudou()});
      const a=c.ad[sel]||c.ad[0];
      for(const[k,n,min,max]of[['z','Posição',-.35,.7],['y','Altura',-.2,.25],['tam','Tamanho',.04,.4],['giro','Giro',-3.14,3.14]]){
        const r=linha();el('span',r,n);const i=el('input',r);i.type='range';i.min=min;i.max=max;i.step=.01;i.value=a[k];i.oninput=()=>{a[k]=+i.value;mudou()}}
    }
    d=linha('Presets');el('button',d,'+ Salvar atual',()=>{if(D.presets.length<6)D.presets.push({armas:JSON.stringify(D.armas)});else aviso='Máximo de 6 presets.';painel();salvar()});
    D.presets.forEach((p2,n)=>{el('button',d,'Usar '+(n+1),()=>{D.armas=JSON.parse(p2.armas);sel=0;painel();mudou()});el('button',d,'🗑',()=>{D.presets.splice(n,1);painel();salvar()})});
    if(aviso){el('small',lado,aviso);aviso=''}
    lado.scrollTop=rolagem;
  }
  arquivo.onchange=()=>{
    const f=arquivo.files[0];arquivo.value='';if(!f)return;
    const img=new Image(),url=URL.createObjectURL(f);
    img.onload=()=>{
      // reduz para caber na memória do navegador (PNG mantém a transparência)
      const k=Math.min(1,256/Math.max(img.width,img.height)),w=img.width*k,h=img.height*k,lado2=Math.max(w,h),cn=document.createElement('canvas');
      cn.width=cn.height=lado2;cn.getContext('2d').drawImage(img,(lado2-w)/2,(lado2-h)/2,w,h);
      D.imagens.push(cn.toDataURL('image/png'));URL.revokeObjectURL(url);salvar();painel();
    };
    img.onerror=()=>{aviso='Não consegui abrir essa imagem.';URL.revokeObjectURL(url);painel()};
    img.src=url;
  };
  const abrir=document.createElement('button');abrir.textContent='ARSENAL';
  abrir.onclick=()=>{tela.classList.add('aberto');painel();preview();quadro()};
  document.getElementById('abas').append(abrir);
  usarNoJogo();
})();
