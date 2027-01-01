// Palco 3D do lobby: você no centro, amigos aparecem ao lado
const Palco=(()=>{
  const CORES=['#6f9ee8','#e8334f','#4fc27a','#f2b134','#b06ae0','#38c6c6','#ff8a50','#e86fb0'];
  let grupo=[{id:0,nome:''}],meu=0,ren,cena,cam,caixa,nomes,antes=0;
  const bonecos=new Map(),bases=[],peles=new Map();
  const vestir=(g,t,s)=>window.Arsenal&&Arsenal.aplicar(g.armas[t],t,s);
  function pintar(id,t,s){let p=peles.get(id);if(!p)peles.set(id,p={});p[t]=s;const g=bonecos.get(id);if(g&&id!==meu)vestir(g,t,s)}
  function esquecer(id){peles.delete(id);const g=bonecos.get(id);if(g){cena.remove(g);bonecos.delete(id)}}
  const posX=i=>i?Math.ceil(i/2)*(i%2?-1:1)*1.7:0;
  function montar(el){
    caixa=el;
    const c=document.createElement('canvas');nomes=document.createElement('div');el.append(c,nomes);
    ren=new T.WebGLRenderer({canvas:c,alpha:true,antialias:true});ren.setPixelRatio(Math.min(devicePixelRatio,1.5));
    cena=new T.Scene();cam=new T.PerspectiveCamera(35,1,.1,60);
    cena.add(new T.HemisphereLight('#cfe4ff','#3a2a55',1));
    const luz=new T.DirectionalLight('#fff0d8',.7);luz.position.set(3,5,6);cena.add(luz);
    for(let i=0;i<8;i++){
      const b=new T.Mesh(new T.CylinderGeometry(.75,.8,.12,28),new T.MeshBasicMaterial({transparent:true,opacity:.55}));
      b.position.set(posX(i),-.08,i?-.7:0);cena.add(b);bases.push(b);
      const anel=new T.Mesh(new T.TorusGeometry(.8,.035,8,48),new T.MeshBasicMaterial({color:'#ffe81a'}));anel.rotation.x=Math.PI/2;anel.position.y=.07;b.add(anel);
    }
    requestAnimationFrame(quadro);
  }
  function mostrar(lista,id){meu=id;grupo=[...lista].sort((a,b)=>(b.id===id)-(a.id===id))}
  function boneco(j){
    let g=bonecos.get(j.id);
    if(!g){
      g=criarBoneco();const mat=new T.MeshLambertMaterial({color:CORES[j.id%CORES.length]});
      g.traverse(o=>{if(o.material===matAzul)o.material=mat});
      g.usar(0);cena.add(g);bonecos.set(j.id,g);
      if(j.id!==meu)for(const[t,s]of Object.entries(peles.get(j.id)||{}))vestir(g,t,s);
    }
    return g;
  }
  function quadro(t){
    requestAnimationFrame(quadro);
    const L2=caixa.clientWidth,A2=caixa.clientHeight,dt=Math.min(.05,(t-antes)/1000||.016);antes=t;
    if(!L2||!A2)return;
    if(ren.domElement.width!==Math.floor(L2*ren.getPixelRatio())||ren.domElement.height!==Math.floor(A2*ren.getPixelRatio())){ren.setSize(L2,A2,false);cam.aspect=L2/A2;cam.updateProjectionMatrix()}
    const vagas=Math.max(5,grupo.length),meia=Math.ceil((vagas-1)/2)*1.7+.9,tan=Math.tan(cam.fov*Math.PI/360);
    const dist=Math.max(5.2,meia/(tan*cam.aspect));
    cam.position.set(0,1.5,dist);cam.lookAt(0,1,0);cam.updateMatrixWorld();
    for(const[i,g]of bonecos)if(!grupo.some(j=>j.id===i)){cena.remove(g);bonecos.delete(i)}
    let html='';
    bases.forEach((b,i)=>{
      const j=grupo[i];b.visible=i<vagas;b.material.color.set(j?'#7fe9ff':'#33508f');
      if(!b.visible)return;
      if(j){const g=boneco(j);g.position.set(posX(i),0,b.position.z);g.rotation.y=-posX(i)*.06+Math.sin(t/1400+i)*.22;g.andar(0,0,dt,0,0)}
      const v=new T.Vector3(posX(i),j?2.3:.9,b.position.z).project(cam);
      const txt=j?(j.id===0&&grupo.length>1?'👑 ':'')+(j.id===meu?'Você':j.nome):'+';
      html+=`<span class="${j?'etq':'vaga'}" style="left:${(v.x+1)*50}%;top:${(1-v.y)*50}%">${txt.replace(/</g,'&lt;')}</span>`;
    });
    if(nomes.innerHTML!==html)nomes.innerHTML=html;
    ren.render(cena,cam);
  }
  return{montar,mostrar,pintar,esquecer};
})();
