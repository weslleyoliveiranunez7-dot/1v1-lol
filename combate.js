// Combate extra: 1ª pessoa, mira/luneta, inspeção de armas e efeitos de capa (headshot)
const Extra=(()=>{
  const css=document.createElement('style');
  css.textContent=`
#mirar,#inspecionar{display:none;width:56px;height:56px;border-radius:50%;font-size:24px}
#mirar{right:calc(24px + env(safe-area-inset-right,0px));bottom:calc(190px + env(safe-area-inset-bottom,0px))}
#inspecionar{right:calc(192px + env(safe-area-inset-right,0px));bottom:calc(84px + env(safe-area-inset-bottom,0px))}
#fx{position:absolute;inset:0;pointer-events:none;overflow:hidden}
#fx>*{position:absolute;opacity:0}
#luneta{inset:0;background:radial-gradient(circle at 50% 50%,#0000 0 36vmin,#000 36.6vmin)}
#luneta:before,#luneta:after{content:"";position:absolute;left:50%;top:50%;background:#000;transform:translate(-50%,-50%)}
#luneta:before{width:72vmin;height:1px}#luneta:after{width:1px;height:72vmin}
#luneta i{position:absolute;left:50%;top:50%;width:5px;height:5px;margin:-2.5px;border-radius:50%;background:#f22;z-index:1}
#marca{left:50%;top:50%;width:30px;height:30px;margin:-15px;color:#fff;background:linear-gradient(45deg,#0000 46%,currentColor 47% 53%,#0000 54%),linear-gradient(-45deg,#0000 46%,currentColor 47% 53%,#0000 54%);-webkit-mask:radial-gradient(circle,#0000 5px,#000 6px);mask:radial-gradient(circle,#0000 5px,#000 6px)}
#clarao{inset:0;box-shadow:inset 0 0 90px 24px #ffc21c}
#capa,#anuncio{left:0;right:0;text-align:center;font-weight:900;font-style:italic;letter-spacing:2px;-webkit-text-stroke:1px #000}
#capa{top:24%;font-size:34px;color:#ffd21c;text-shadow:0 3px 0 #c4281c,0 0 18px #ffb000}
#capa small{display:block;font-size:16px;color:#fff}
#anuncio{top:14%;font-size:26px;color:#fff;text-shadow:0 3px 0 #ff6f59,0 4px 12px #000}`;
  document.head.append(css);
  const fx=document.createElement('div');fx.id='fx';
  fx.innerHTML='<div id="luneta"><i></i></div><div id="clarao"></div><div id="marca"></div><div id="capa"></div><div id="anuncio"></div>';
  tudo.append(fx);
  const [luneta,clarao,marca,capa,anuncio]=fx.children;
  // anima um elemento da tela e volta ao invisível
  const pulsar=(e,quadros,ms)=>{e.getAnimations().forEach(a=>a.cancel());e.animate(quadros,{duration:ms,easing:'ease-out'})};

  // ---------- braços e armas em 1ª pessoa (cena própria: não entram nas paredes) ----------
  const vCena=new T.Scene(),vCam=new T.PerspectiveCamera(60,1,.01,10);
  vCena.add(new T.HemisphereLight('#fff0d8','#5a3d66',.9));
  const luz=new T.DirectionalLight('#ffd9a0',.6);luz.position.set(-2,3,1);vCena.add(luz);
  const base=criarBoneco(),Y=new T.Vector3(0,1,0),V=(a)=>new T.Vector3(...a);
  // luvas táticas com dedos
  const matLuva=new T.MeshLambertMaterial({color:'#2b2f36'}),matProt=new T.MeshLambertMaterial({color:'#14161a'});
  try{matLuva.color.set(localStorage.getItem('battlegrounds-luva')||'#2b2f36')}catch(_){}
  window.Luvas={cor:()=>'#'+matLuva.color.getHexString(),pintar(c){matLuva.color.set(c);try{localStorage.setItem('battlegrounds-luva',c)}catch(_){}}};
  function peca(pai,mat,w,h,d,x,y,z,rx=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.rotation.x=rx;pai.add(m);return m}
  function luva(lado){
    const h=new T.Group();
    peca(h,matLuva,.085,.05,.09,0,0,0);peca(h,matProt,.09,.018,.035,0,.032,.022);peca(h,matProt,.095,.065,.03,0,0,-.055);
    for(let i=0;i<4;i++){const x=-.031+i*.021;peca(h,matLuva,.018,.024,.045,x,.004,.062,.35);peca(h,matLuva,.017,.04,.022,x,-.028,.078,.25)}
    peca(h,matLuva,.024,.024,.06,lado*.052,-.012,.025,.2).rotation.y=lado*.5;
    return h;
  }
  function braco(pai,mao,ombro,lado=1){
    const g=new T.Group(),v=V(mao).sub(V(ombro)),n=v.length();
    const manga=new T.Mesh(new T.CylinderGeometry(.052,.085,n,8),matAzul);
    manga.position.copy(V(ombro)).addScaledVector(v,.5);manga.quaternion.setFromUnitVectors(Y,v.normalize());
    const punho=luva(lado);punho.position.set(...mao);punho.quaternion.setFromUnitVectors(V([0,0,1]),v);
    g.add(manga,punho);pai.add(g);return g;
  }
  // posições: quadril, mirando; mãos no espaço da própria arma (cano em +z)
  const DEF={
    4:{quadril:[.23,-.25,-.52],mira:[0,-.19,-.42],dir:[0,-.11,-.03],esq:[0,-.04,.42],zoom:55,coice:.008},
    5:{quadril:[.23,-.24,-.52],mira:[0,-.15,-.42],dir:[0,-.11,-.04],esq:[0,-.06,.42],zoom:60,coice:.045},
    6:{quadril:[.2,-.2,-.5],dir:[0,-.05,0],esq:[0,.2,0],coice:0},
    8:{quadril:[.23,-.26,-.55],mira:[0,-.18,-.45],dir:[0,-.11,-.05],esq:[0,-.04,.4],zoom:20,coice:.07}
  };
  // butterfly: lâmina e cabo solto giram em volta do pino; o outro cabo fica na mão
  const matCabo=new T.MeshLambertMaterial({color:'#5b3fd6'}),matAco=new T.MeshLambertMaterial({color:'#dfe6f2',emissive:'#333a44'});
  function butterfly(){
    const f=new T.Group(),lam=new T.Group(),solto=new T.Group(),fixo=new T.Group();
    peca(lam,matAco,.032,.17,.007,0,.095,0);const ponta=new T.Mesh(new T.ConeGeometry(.022,.06,4),matAco);ponta.position.y=.21;ponta.scale.z=.2;lam.add(ponta);
    for(const[c,x]of[[fixo,-.013],[solto,.013]]){peca(c,matCabo,.019,.17,.016,x,-.085,x);for(const y of[-.04,-.085,-.13])peca(c,matProt,.007,.022,.018,x,y,x);peca(c,matAco,.022,.014,.019,x,-.17,x)}
    f.add(lam,solto,fixo);f.position.set(0,.07,0);return{f,lam,solto};
  }
  // interpola quadros [tempo, giro da faca, lâmina, cabo solto]
  function quadros(t,q){let i=1;while(i<q.length-1&&t>q[i][0])i++;const a=q[i-1],b=q[i];let k=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));k=k*k*(3-2*k);return[1,2,3].map(n=>a[n]+(b[n]-a[n])*k)}
  const P=Math.PI,SACAR=[[0,-1.2,P,P],[.3,.3,P,-.4],[.55,-.5,-.3,2*P],[.8,.25,.2,2*P],[1,0,0,2*P]];
  const EXIBIR=[[0,0,0,0],[.12,.4,0,2*P],[.24,-.6,P,2*P],[.36,1.6,2*P,0],[.48,1.6+P,2*P,-2*P],[.6,2*P,P,-2*P],[.72,2*P+.5,0,0],[.86,2*P-.2,2*P,2*P],[1,2*P,2*P,2*P]];
  const modelos={};
  for(const t in DEF){
    const d=DEF[t],g=new T.Group(),arma=+t===6?new T.Group():base.armas[t].clone(),faca=+t===6?butterfly():null;
    if(faca)arma.add(faca.f);
    arma.position.set(0,0,0);arma.rotation.set(0,0,0);arma.visible=true;g.add(arma);
    // os ombros ficam atrás, abaixo e abertos em relação à arma
    braco(arma,d.dir,[-.12,-.42,-.42],1);const esq=braco(arma,d.esq,[.48,-.4,-.1],-1);
    if(faca)esq.visible=false;
    g.visible=false;vCena.add(g);modelos[t]={g,arma,esq,faca,bomba:+t===5?arma.children[2]:null,d};
  }
  window.ModelosFP=modelos;
  const chama=new T.Group(),matChama=new T.MeshBasicMaterial({color:'#ffe27a',transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending});
  for(let i=0;i<3;i++){const m=new T.Mesh(new T.PlaneGeometry(.26,.07),matChama);m.rotation.z=i*Math.PI/3;chama.add(m)}
  chama.visible=false;
  const BOCA={4:[0,.04,.98],5:[0,.07,.84],8:[0,.04,1.22]};

  // ---------- estado ----------
  let mira=false,insp=0,saque=0,atual=-1,coice=0,recuo=0,chamaT=0,bomba=0,bob=0,sx=0,sy=0,lado=0,saca=0,uy=yaw,up=pitch,queda=0,antesAr=false,seq=0,seqT=0;
  const DUR=3.4;
  const ativa=()=>!window.assistindo&&!!DEF[tipo]&&!ed;
  const recarregando=()=>recArma&&recArma===armas[tipo-4];
  const mirando=()=>mira&&ativa()&&tipo!==6&&!recarregando();
  const comLuneta=()=>mirando()&&tipo===8;
  function mirar2(v){mira=v;if(v)insp=0;btMira.classList.toggle('on',v)}
  function inspecionar(){if(!ativa()||recarregando())return;mirar2(false);insp=insp>0?0:DUR}

  function botao(id,txt,rotulo,acao){
    const b=document.createElement('button');b.id=id;b.textContent=txt;b.setAttribute('aria-label',rotulo);
    b.onpointerdown=e=>{e.preventDefault();acao()};tudo.append(b);return b;
  }
  const btMira=botao('mirar','⌖','Mirar',()=>mirar2(!mira)),btInsp=botao('inspecionar','🔍','Inspecionar arma',inspecionar);
  addEventListener('keydown',e=>{if(e.repeat||e.target.tagName==='INPUT')return;if(e.code==='KeyF')inspecionar();if(e.code==='KeyX')mirar2(!mira)});
  ren.domElement.addEventListener('mousedown',e=>{if(e.button===2)mirar2(true)});
  addEventListener('mouseup',e=>{if(e.button===2)mirar2(false)});

  // ---------- partículas ----------
  const estrela=textura(32,32,g=>{g.fillStyle='#fff';g.beginPath();for(let i=0;i<10;i++){const r=i%2?6:15,a=i*Math.PI/5;g.lineTo(16+Math.sin(a)*r,16-Math.cos(a)*r)}g.fill()});
  const anelTex=textura(64,64,g=>{g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.arc(32,32,28,0,7);g.stroke()});
  const parts=[];
  for(let i=0;i<90;i++){
    const s=new T.Sprite(new T.SpriteMaterial({map:estrela,transparent:true,depthWrite:false,depthTest:false,fog:false}));
    s.visible=false;cena.add(s);parts.push({s,v:new T.Vector3(),t:0,dur:1,tam:.2,g:0,cresce:0});
  }
  let prox=0;
  function soltar(ponto,cor,dur,tam,vel,grav=9,cresce=0,mapa=estrela){
    const q=parts[prox++%parts.length];q.s.position.copy(ponto);q.s.material.color.set(cor);q.s.material.map=mapa;q.s.visible=true;
    q.v.set(Math.random()-.5,Math.random()-.2,Math.random()-.5).normalize().multiplyScalar(vel*(.5+Math.random()*.7));
    q.t=q.dur=dur;q.tam=tam;q.g=grav;q.cresce=cresce;
  }

  function banner(titulo,sub){
    capa.textContent=titulo;const s=document.createElement('small');s.textContent=sub;capa.append(s);
    pulsar(capa,[{opacity:0,transform:'scale(2.4) rotate(-6deg)'},{opacity:1,transform:'scale(1) rotate(-3deg)',offset:.18},{opacity:1,transform:'scale(1.05) rotate(-3deg)',offset:.75},{opacity:0,transform:'translateY(-30px)'}],1200);
  }
  function acerto(ponto,dano,cabeca){
    marca.style.color=cabeca?'#ffd21c':'#fff';
    pulsar(marca,[{opacity:1,transform:`scale(${cabeca?2:1.3})`},{opacity:0,transform:'scale(.8)'}],cabeca?450:200);
    if(!cabeca){for(let i=0;i<4;i++)soltar(ponto,'#ff5a6e',.25,.12,3);return}
    for(let i=0;i<16;i++)soltar(ponto,i%3?'#ffd21c':'#fff',.55,.22,6);
    soltar(ponto,'#ffd21c',.35,.4,0,0,3,anelTex);
    pulsar(clarao,[{opacity:.8},{opacity:0}],320);
    banner('HEADSHOT!','-'+dano);
    navigator.vibrate&&navigator.vibrate(40);
  }
  function morte(cabeca,ponto){
    if(!cabeca){seq=0;return}
    seq=seqT>0?seq+1:1;seqT=8;Som.morteCapa();
    if(ponto){
      for(let i=0;i<34;i++)soltar(ponto,['#ffd21c','#fff','#ff4fb0','#3fe0ff'][i%4],.9,.3,8,7);
      soltar(ponto,'#fff',.5,.6,0,0,7,anelTex);
    }
    pulsar(clarao,[{opacity:1},{opacity:0}],700);
    banner(['💀 CAPA!','💀💀 CAPA DUPLO!','🔥 CAPA TRIPLO!','👑 CAPA LENDÁRIO!'][Math.min(seq,4)-1],'Eliminação na cabeça');
    navigator.vibrate&&navigator.vibrate([60,40,90]);
  }

  return{
    mirando,acerto,morte,
    faisca(ponto){for(let i=0;i<3;i++)soltar(ponto,'#fff3c4',.22,.09,3)},
    anuncio(texto){anuncio.textContent=texto;pulsar(anuncio,[{opacity:0,transform:'scale(1.6)'},{opacity:1,transform:'scale(1)',offset:.12},{opacity:1,offset:.85},{opacity:0}],2800)},
    forcaPrimeira:()=>insp>0&&ativa()||comLuneta(),
    fov:()=>mirando()?DEF[tipo].zoom:0,
    tiro(){
      const d=DEF[tipo];if(!d)return;
      window.disparo=performance.now();insp=0;coice=1;recuo=d.coice;pitch=Math.min(1.2,pitch+d.coice*.25);
      if(tipo!==6){chamaT=.05;modelos[tipo].arma.add(chama);chama.position.set(...BOCA[tipo])}
      if(tipo===5)bomba=.6;
    },
    quadro(dt){
      const ok=ativa();
      if(tipo!==atual){atual=tipo;saque=1;saca=tipo===6?.9:0;insp=0;bomba=0;mirar2(false)}
      if(!ok){insp=0;if(mira)mirar2(false)}
      if(recarregando()||segurando)insp=0;
      insp=Math.max(0,insp-dt);saque=Math.max(0,saque-dt/.25);coice=Math.max(0,coice-dt/(tipo===6?.4:.18));
      saca=Math.max(0,saca-dt);chamaT-=dt;bomba=Math.max(0,bomba-dt);seqT-=dt;chama.visible=chamaT>0;chama.rotation.z=Math.random()*6;
      // coice da câmera, que volta sozinho
      recuo*=Math.exp(-10*dt);cam.rotateX(recuo);

      btMira.style.display=ok&&tipo!==6&&toque?'block':'none';btInsp.style.display=ok?'block':'none';
      const lun=comLuneta();
      luneta.style.opacity=lun?1:0;$('#mira').style.visibility=mirando()?'hidden':'';

      for(const t in modelos)modelos[t].g.visible=+t===tipo&&ok&&emPrimeira()&&!lun;

      for(const q of parts){
        if(!q.s.visible)continue;
        if((q.t-=dt)<=0){q.s.visible=false;continue}
        q.v.y-=q.g*dt;q.s.position.addScaledVector(q.v,dt);
        const k=q.t/q.dur;q.s.material.opacity=k;q.s.scale.setScalar(q.tam*(q.cresce?1+(1-k)*q.cresce:.4+k*.6));
      }

      // balanço ao andar, atraso ao virar e impacto ao pousar
      const vel=Math.hypot(vx,vz),m=mirando()?.15:1;
      if(noChao)bob+=dt*vel*1.35;
      const amp=noChao?Math.min(1,vel/9)*m:0;
      const k=1-Math.exp(-12*dt);
      sx+=(Math.max(-.07,Math.min(.07,(yaw-uy)*1.4))*m-sx)*k;sy+=(Math.max(-.06,Math.min(.06,(pitch-up)*1.4))*m-sy)*k;uy=yaw;up=pitch;
      if(noChao&&antesAr)queda=.07;antesAr=!noChao;queda*=Math.exp(-7*dt);

      const mod=modelos[tipo];if(!mod||!mod.g.visible)return;
      const d=mod.d,g=mod.g,alvoPos=mirando()?d.mira:d.quadril;
      mod.base=mod.base||V(d.quadril);mod.base.lerp(V(alvoPos),1-Math.exp(-16*dt));
      g.position.copy(mod.base);
      g.position.x+=Math.cos(bob)*.018*amp-sx*.5;
      g.position.y+=-Math.abs(Math.sin(bob))*.022*amp+Math.sin(performance.now()/620)*.004*m+sy*.5-queda-saque*saque*.45;
      g.rotation.set(sy*1.2-saque*.9,Math.PI+sx*1.5,0);
      // inclina ao andar de lado, e as mãos reagem ao pulo e à queda
      const dir=V([0,0,0]).setFromMatrixColumn(cam.matrixWorld,0);
      lado+=(Math.max(-1,Math.min(1,(dir.x*vx+dir.z*vz)/9))*m-lado)*k;
      g.rotation.z+=lado*.09+Math.sin(bob)*.025*amp;g.position.x-=lado*.022;g.position.z+=Math.sin(bob*2)*.012*amp;
      if(!noChao)g.position.y+=Math.max(-.05,Math.min(.05,-vy*.006))*m;
      mod.arma.rotation.set(0,0,0);mod.arma.position.set(0,0,0);mod.esq.position.set(0,0,0);if(mod.bomba)mod.bomba.position.z=.42;

      if(tipo===6){
        const golpe=coice>0?Math.sin((1-coice)*Math.PI):0;
        mod.arma.rotation.x=golpe*.9;mod.arma.rotation.z=golpe*.7;g.position.x-=golpe*.2;g.position.z-=golpe*.12;
        const cor=window.Arsenal&&Arsenal.cor(6);matCabo.color.set(cor||'#5b3fd6');
        const[giro,lam,solto]=insp>0?quadros(1-insp/DUR,EXIBIR):saca>0?quadros(1-saca/.9,SACAR):[0,0,0];
        const F=mod.faca;F.f.rotation.set(.2,.5,-.25+giro+Math.sin(bob)*.12*amp);F.lam.rotation.z=lam;F.solto.rotation.z=solto;
      }else{
        const f=tipo===4?1:2.4;
        g.position.z+=coice*.05*f*(mirando()?.6:1);g.rotation.x+=coice*.07*f;
        if(amp&&vel>8.5){g.rotation.y+=.35*(m===1?1:0);g.rotation.x-=.12} // correndo: arma de lado
        if(recarregando()){
          const s=Math.min(1,Math.sin(recargaVis*Math.PI)*2.2),mao=Math.max(0,Math.sin(recargaVis*Math.PI*(tipo===5?8:3)));
          g.rotation.x+=s*.25;g.rotation.z-=s*.55;g.position.y-=s*.04;mod.esq.position.y=-mao*.14*s;
        }
        if(mod.bomba&&bomba>0&&bomba<.4){const s=Math.sin((1-bomba/.4)*Math.PI);mod.bomba.position.z-=s*.13;mod.esq.position.z=-s*.13;g.rotation.z-=s*.12}
        if(tipo===8&&cadencia>.25&&cadencia<.85){const s=Math.sin((.85-cadencia)/.6*Math.PI);g.rotation.z-=s*.35;g.rotation.x+=s*.08;mod.esq.position.y=s*.06}
      }

      // inspeção: mostra um lado, vira para o outro, confere a culatra e volta
      if(insp>0&&tipo===6){const t=1-insp/DUR,e=Math.min(1,t/.1,(1-t)/.1);g.position.lerp(V([.07,-.1,-.52]),e);g.rotation.y+=Math.sin(t*P*2)*.35*e}
      else if(insp>0){
        const t=1-insp/DUR,e=x=>x*x*(3-2*x),faixa=(a,b)=>e(Math.max(0,Math.min(1,(t-a)/(b-a))));
        const entra=faixa(0,.14)*(1-faixa(.86,1)),vira=faixa(.38,.52),olha=faixa(.66,.76);
        g.position.lerp(V([.06,-.14,-.68]),entra);
        g.rotation.y+=entra*(1.25-2.4*vira+1.15*olha);
        g.rotation.z+=entra*(-.35+.8*vira-.9*olha)+Math.sin(t*14)*.04*entra;
        g.rotation.x+=entra*(.12+.3*olha);
        mod.esq.position.y-=entra*.16*vira;
      }
    },
    desenhar(){
      if(!modelos[tipo]||!modelos[tipo].g.visible)return;
      if(vCam.aspect!==cam.aspect){vCam.aspect=cam.aspect;vCam.updateProjectionMatrix()}
      ren.autoClear=false;ren.clearDepth();ren.render(vCena,vCam);ren.autoClear=true;
    }
  };
})();
window.Extra=Extra;
