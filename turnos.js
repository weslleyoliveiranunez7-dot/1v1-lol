// Turnos: abertura de cada rodada (contagem) e replay cinematográfico do abate
const Turnos=(()=>{
  const ARMA={4:'Rifle',5:'Escopeta',6:'Picareta',8:'Sniper'};
  const CORES=['#6f9ee8','#e8334f','#4fc27a','#f2b134','#b06ae0','#38c6c6','#ff8a50','#e86fb0'];
  const css=document.createElement('style');
  css.textContent=`
#cine{position:absolute;inset:0;z-index:8;pointer-events:none;overflow:hidden}
#cine .faixa{position:absolute;left:0;right:0;height:13%;background:#000;transition:transform .35s}
#cine .faixa.cima{top:0;transform:translateY(-100%)}#cine .faixa.baixo{bottom:0;transform:translateY(100%)}
body.replay #cine .faixa{transform:none}
body.replay #cine{box-shadow:inset 0 0 120px 30px #000c}
#rprog{position:absolute;left:0;bottom:13%;height:3px;background:#ffd21c;width:0;display:none}body.replay #rprog{display:block}
#rflash{position:absolute;inset:0;background:radial-gradient(#0000 40%,#ff2a2a);opacity:0}
#rtopo,#rbaixo{position:absolute;left:0;right:0;text-align:center;display:none;font-weight:900;font-style:italic;letter-spacing:2px}
body.replay #rtopo,body.replay #rbaixo{display:block}
#rtopo{top:3%;font-size:18px;color:#ff4f4f}#rbaixo{bottom:3%;font-size:18px}
#rodada{position:absolute;left:0;right:0;top:22%;text-align:center;font-weight:900;font-style:italic;letter-spacing:3px;text-shadow:0 3px 0 #ff6f59,0 6px 16px #000}
#rodada b{display:block;font-size:34px}#rodada small{display:block;font-size:15px}#rodada i{display:block;font-size:72px;color:#ffd21c}
#pular{display:none;z-index:9;right:calc(12px + env(safe-area-inset-right,0px));bottom:calc(8px + env(safe-area-inset-bottom,0px));height:36px}
body.replay #barra,body.replay #fogo,body.replay #recarga,body.replay #pulo,body.replay #agacha,body.replay #editar,body.replay #mirar,body.replay #inspecionar,body.replay #status,body.replay #municao,body.replay #mapa,body.replay #abates,body.replay #mira,body.replay #fx,body.replay #info{visibility:hidden}`;
  document.head.append(css);
  const cine=document.createElement('div');cine.id='cine';
  cine.innerHTML='<div class="faixa cima"></div><div class="faixa baixo"></div><div id="rtopo">● REPLAY</div><div id="rbaixo"></div><div id="rodada"></div><div id="rprog"></div><div id="rflash"></div>';
  const pular=document.createElement('button');pular.id='pular';pular.textContent='Pular ⏭';
  tudo.append(cine,pular);
  const painel=cine.querySelector('#rodada'),legenda=cine.querySelector('#rbaixo');

  // ---------- gravação dos últimos segundos ----------
  let fotos=[],tiros=[],ultFoto=0,nBot=0;
  const agora=()=>performance.now()/1000;
  function doTreino(){
    const l=[{id:'eu',eu:true,nome:'Você',x:p.x,y:p.y,z:p.z,yaw,pose,arma:tipo,golpes}];
    for(const a of alvos)if(a.m.visible&&!a.corpo){a.rid??='bot'+ ++nBot;l.push({id:a.rid,nome:'Bot',cor:'#e8334f',x:a.m.position.x,y:a.m.position.y-.95,z:a.m.position.z,yaw:Math.atan2(p.x-a.m.position.x,p.z-a.m.position.z),pose:0,arma:4,golpes:0})}
    return l;
  }
  let fonte=null; // a sala informa quem são os jogadores
  function gravar(){
    const t=agora();if(t-ultFoto<.033)return;ultFoto=t;
    const l=(fonte&&fonte())||doTreino();
    fotos.push({t,j:new Map(l.map(j=>[j.id,j]))});
    while(fotos.length&&fotos[0].t<t-4)fotos.shift();
    while(tiros.length&&tiros[0].t<t-4)tiros.shift();
  }
  function tiro(de,a,b){tiros.push({t:agora(),id:de,de:a.clone(),ate:b.clone()})}
  function amostra(t,id){
    let a=null,b=null;
    for(const f of fotos){const j=f.j.get(id);if(!j)continue;if(f.t<=t)a={t:f.t,j};else{b={t:f.t,j};break}}
    if(!a)return b&&b.j;if(!b)return a.j;
    const k=(t-a.t)/(b.t-a.t),m=(x,y)=>x+(y-x)*k,d=b.j.yaw-a.j.yaw;
    return{...a.j,x:m(a.j.x,b.j.x),y:m(a.j.y,b.j.y),z:m(a.j.z,b.j.z),yaw:a.j.yaw+Math.atan2(Math.sin(d),Math.cos(d))*k};
  }

  // ---------- replay ----------
  const bala=new T.Mesh(new T.SphereGeometry(.09,10,8),new T.MeshBasicMaterial({color:'#fff3a0'}));bala.visible=false;cena.add(bala);
  const onda=new T.Mesh(new T.RingGeometry(.8,1,32),new T.MeshBasicMaterial({color:'#ffd21c',transparent:true,side:T.DoubleSide,depthWrite:false}));onda.visible=false;cena.add(onda);
  const prog=cine.querySelector('#rprog'),clarao=cine.querySelector('#rflash');
  let R=null,fimContagem=0,contagem=0,numero=0,vai=0;
  const linha=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#ffd21c'}));linha.frustumCulled=false;linha.visible=false;cena.add(linha);
  const ANTES=2.2,LENTO=.5,VEL=.22,QUEDA=2,T1=ANTES-LENTO,T2=T1+LENTO/VEL,FIM=T2+QUEDA;
  function ator(j){
    const g=criarBoneco(),mat=new T.MeshLambertMaterial({color:j.cor||CORES[0]});
    if(j.cor)g.traverse(o=>{if(o.material===matAzul)o.material=mat});
    g.rotation.order='YXZ';g.usar(j.arma);cena.add(g);return g;
  }
  function replay(de,alvo,arma,capa){
    parar();
    const T0=agora(),achar=id=>{for(let i=fotos.length-1;i>=0;i--){const j=fotos[i].j.get(id);if(j)return j}};
    const K=achar(de),V=achar(alvo);if(!K||!V)return;
    fechar(ed&&ed.m);segurando=false;
    const ids=new Set();for(const f of fotos)for(const i of f.j.keys())ids.add(i);
    const atores=new Map();for(const i of ids){const j=achar(i);if(i===de||i===alvo||T0-fotos.find(f=>f.j.has(i)).t>0)atores.set(i,{g:ator(j),golpes:null})}
    // tira os jogadores ao vivo da cena enquanto o replay roda
    const fora=alvos.map(a=>a.m);fora.forEach(m=>cena.remove(m));
    const disparo=[...tiros].reverse().find(s=>s.id===(K.eu?'eu':de)&&T0-s.t<.8);
    R={t:0,T0,de,alvo,arma,capa,atores,fora,disparo,disparou:false,caiu:false,fotos:fotos.slice(),K,V};
    legenda.textContent=`${K.nome} ➜ ${V.nome} · ${ARMA[arma]||''}${capa?' · 🎯 CAPA':''}`;
    document.body.classList.add('replay');pular.style.display=fonte&&fonte()?'none':'block';
  }
  function parar(){
    if(!R)return;
    for(const a of R.atores.values()){cena.remove(a.g);a.g.traverse(o=>o.geometry&&o.geometry.dispose())}
    for(const m of R.fora)if(alvos.some(a=>a.m===m))cena.add(m);
    linha.visible=bala.visible=onda.visible=false;clarao.style.opacity=0;R=null;fotos=[];tiros=[];
    document.body.classList.remove('replay');pular.style.display='none';
  }
  pular.onpointerdown=e=>{e.preventDefault();parar()};
  // aproxima a câmera do alvo se houver parede no caminho
  function camera(de,olho){
    let k=1;for(let i=1;i<=20;i++){const a=i/20;if(tapado(olho.x+(de.x-olho.x)*a,olho.y+(de.y-olho.y)*a,olho.z+(de.z-olho.z)*a)){k=Math.max(.15,(i-1)/20);break}}
    const q=olho.clone().lerp(de,k);q.y=Math.max(.5,q.y);
    if(!R.cp){R.cp=q.clone();R.cl=olho.clone()}
    R.cp.lerp(q,R.s);R.cl.lerp(olho,R.s);cam.position.copy(R.cp);cam.lookAt(R.cl);
  }
  function tocar(dt){
    R.t+=dt;R.s=1-Math.exp(-9*dt);prog.style.width=Math.min(100,R.t/FIM*100)+'%';
    if(R.t>=FIM)return parar();
    const vel=R.t<T1?1:R.t<T2?VEL:0;
    const clipe=R.t<T1?R.T0-ANTES+R.t:R.t<T2?R.T0-LENTO+(R.t-T1)*VEL:R.T0;
    const guardadas=fotos;fotos=R.fotos; // usa a gravação do momento do abate
    const pos=new Map();
    for(const[i,a]of R.atores){
      const j=amostra(clipe,i);a.g.visible=!!j;if(!j)continue;pos.set(i,j);
      a.g.position.set(j.x,j.y,j.z);a.g.rotation.y=j.yaw;a.g.usar(j.arma);
      if(a.golpes!==null&&j.golpes>a.golpes)a.g.atira();a.golpes=j.golpes;
      a.g.andar(j.x,j.z,Math.max(.001,dt*(vel||.25)),j.y,j.pose);
    }
    fotos=guardadas;
    const K=pos.get(R.de)||R.K,V=pos.get(R.alvo)||R.V;
    const d=new T.Vector3(V.x-K.x,0,V.z-K.z);if(d.length()<.1)d.set(0,0,1);d.normalize();
    const lado=new T.Vector3(-d.z,0,d.x),peito=new T.Vector3(V.x,V.y+1.3,V.z);
    // o tiro viaja em câmera lenta até o alvo
    if(R.disparo&&R.arma!==6&&R.t>=T1){
      if(!R.disparou){R.disparou=true;Som.tiro(R.arma,.9)}
      const u=Math.min(1,(R.t-T1)/(T2-T1));bala.position.lerpVectors(R.disparo.de,R.disparo.ate,u);
      bala.visible=linha.visible=u<1;linha.geometry.setFromPoints([bala.position.clone().lerp(R.disparo.de,.3),bala.position]);
    }
    if(R.t<T1){ // por cima do ombro de quem abateu
      const de=new T.Vector3(K.x,K.y+2.3,K.z).addScaledVector(d,-2.8).addScaledVector(lado,1.2);
      camera(de,peito);
    }else if(R.t<T2){ // câmera lenta, de lado, indo até o alvo
      const u=(R.t-T1)/(T2-T1),e=u*u*(3-2*u);
      const olho=new T.Vector3(K.x,K.y+1.4,K.z).lerp(peito,.35+e*.65);
      const de=olho.clone().addScaledVector(lado,4.2-e*1.4).addScaledVector(d,-1.5);de.y+=.8;
      camera(de,olho);
    }else{ // queda do alvo com a câmera girando
      const u=(R.t-T2)/QUEDA,g=R.atores.get(R.alvo).g;
      if(!R.caiu){R.caiu=true;const topo=new T.Vector3(V.x,V.y+(R.capa?1.75:1.2),V.z);
        for(let i=0;i<10;i++)Extra.faisca(topo);R.capa?Som.morteCapa():Som.acerto()}
      const k=Math.min(1,u*2.2),w=Math.min(1,u*2.5);
      onda.visible=w<1;onda.position.set(V.x,V.y+1.3,V.z);onda.quaternion.copy(cam.quaternion);onda.scale.setScalar(.3+w*2.5);onda.material.opacity=1-w;
      clarao.style.opacity=Math.max(0,.7-u*2);g.rotation.x=-1.5*k*k;g.position.y=V.y+.25*k;
      const a=Math.atan2(lado.x,lado.z)+u*2.4,olho=new T.Vector3(V.x,V.y+1.1-k*.5,V.z);
      camera(new T.Vector3(olho.x+Math.sin(a)*3.6,olho.y+1.5,olho.z+Math.cos(a)*3.6),olho);
    }
    boneco.visible=false;
    const fov=R.t<T1?65:R.t<T2?45:55;if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
  }

  // ---------- abertura da rodada ----------
  function rodada(n,titulo){
    parar();fotos=[];tiros=[];contagem=3;fimContagem=agora()+3;vai=0;numero=0;
    painel.innerHTML=`<b>RODADA ${n}</b><small>${titulo}</small><i></i>`;
  }
  function limpar(){parar();contagem=vai=0;painel.innerHTML=''}

  return{
    rodada,replay,tiro,limpar,
    emReplay:()=>!!R,
    preso:()=>!!R||contagem>0,
    definirFonte(f){fonte=f},
    abateTreino(a,capa,arma){gravar();replay('eu',a.rid,arma,capa)},
    quadro(dt){
      if(R)return tocar(dt);
      gravar();
      if(contagem>0){
        contagem=fimContagem-agora();const n=Math.ceil(Math.min(3,contagem));
        if(contagem<=3&&n!==numero&&n>0){numero=n;painel.querySelector('i').textContent=n;Som.bipe()}
        if(contagem<=0){painel.innerHTML='<i>VAI!</i>';vai=.8;Som.bipe(true)}
      }else if(vai>0&&(vai-=dt)<=0)painel.innerHTML='';
    }
  };
})();
window.Turnos=Turnos;
