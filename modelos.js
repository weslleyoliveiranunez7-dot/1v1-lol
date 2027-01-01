// Armas e braços realistas (1ª pessoa estilo CS; as armas novas valem também para os rivais)
(()=>{
const V=(x,y,z)=>new T.Vector3(x,y,z);
const ruido=(cor,n,risco)=>{const t=textura(128,128,g=>{g.fillStyle=cor;g.fillRect(0,0,128,128);
  for(let i=0;i<n;i++){g.fillStyle=Math.random()<.5?'#0000001c':'#ffffff18';g.fillRect(Math.random()*128,Math.random()*128,risco?14+Math.random()*30:2,risco?1:2)}});
  t.wrapS=t.wrapT=T.RepeatWrapping;return t};
const mat=(cor,map,brilho,esp='#555555',parte)=>{const m=new T.MeshPhongMaterial({color:cor,map,shininess:brilho,specular:esp});m.userData.parte=parte;return m};
const grao=ruido('#d8d8d8',2600),veio=ruido('#c9c9c9',260,true),pano=ruido('#dddddd',3800);
pano.repeat.set(3,3);veio.repeat.set(3,3);grao.repeat.set(4,4);
const aco=mat('#4a4f57',grao,55,'#9aa4b4','corpo'),preto=mat('#26282c',grao,22,'#555b66','corpo'),polido=mat('#9aa1ab',grao,90,'#ffffff','detalhe'),
  madeira=mat('#9a5a2a',veio,30,'#664433','detalhe'),verde=mat('#59663f',grao,18,'#333333','corpo'),lente=mat('#16324a',null,120,'#aaddff','luz');
let cor='#3d434c';try{cor=localStorage.getItem('battlegrounds-luva')||cor}catch(_){}
const luva=mat(cor,pano,8,'#222222'),reforco=mat('#23262b',pano,14),manga=mat('#59663f',pano,4,'#111111'),punho=mat('#3c454d',pano,6),pele=mat('#c98f68',grao,14,'#2a1508'),unha=mat('#dcaa92',null,45,'#664444');
window.Luvas={cor:()=>'#'+luva.color.getHexString(),pintar(c){luva.color.set(c);try{localStorage.setItem('battlegrounds-luva',c)}catch(_){}}};
const no=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
// perfil lateral [z,y] extrudado com quinas chanfradas
function perfil(p,m,larg,pts,x=0){
  const s=new T.Shape(pts.map(([z,y])=>new T.Vector2(z,y))),b=.007;
  const g=new T.ExtrudeGeometry(s,{depth:larg-2*b,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2});
  g.translate(0,0,-(larg-2*b)/2);g.rotateY(-Math.PI/2);return no(p,g,m,x,0,0)}
const cil=(p,m,r,z0,z1,y,x=0,r2=r)=>{const o=no(p,new T.CylinderGeometry(r2,r,z1-z0,16),m,x,y,(z0+z1)/2);o.rotation.x=Math.PI/2;return o};
const caixa=(p,m,w,h,d,x,y,z)=>no(p,new T.BoxGeometry(w,h,d),m,x,y,z);
function gatilho(p){const a=no(p,new T.TorusGeometry(.034,.006,6,16,Math.PI),preto,0,-.052,.062);a.rotation.set(Math.PI,Math.PI/2,0);caixa(p,polido,.008,.036,.008,0,-.068,.052).rotation.x=.3}
const FAZ={
4(a){ // fuzil estilo AK
  perfil(a,aco,.062,[[-.1,-.05],[.3,-.05],[.3,.065],[-.06,.065],[-.1,.045]]);
  perfil(a,preto,.052,[[-.08,.064],[.28,.064],[.26,.098],[-.05,.098]]);
  perfil(a,madeira,.052,[[-.1,.045],[-.1,-.04],[-.36,-.12],[-.38,-.105],[-.36,.025]]);
  perfil(a,madeira,.048,[[-.055,-.045],[.015,-.045],[-.035,-.18],[-.09,-.165]]);
  perfil(a,preto,.042,[[.13,-.045],[.22,-.045],[.25,-.13],[.32,-.22],[.25,-.255],[.17,-.17],[.14,-.1]]);
  perfil(a,madeira,.072,[[.3,-.035],[.56,-.025],[.56,.035],[.3,.04]]);
  cil(a,madeira,.025,.3,.52,.068);cil(a,aco,.015,.52,.9,.035);cil(a,preto,.012,.52,.7,.07);cil(a,preto,.023,.9,.98,.035);
  caixa(a,preto,.014,.07,.018,0,.07,.84);caixa(a,preto,.032,.024,.05,0,.108,.27);caixa(a,polido,.006,.012,.09,-.034,.038,.1);
  cil(a,preto,.021,.9,.915,.035);cil(a,preto,.021,.945,.96,.035);cil(a,aco,.022,.68,.72,.05);   // freio de boca e bloco de gás
  for(const x of[-.014,.014])caixa(a,preto,.005,.04,.012,x,.095,.84);                            // protetor da mira
  caixa(a,preto,.008,.018,.02,-.011,.112,.27);caixa(a,preto,.008,.018,.02,.011,.112,.27);         // alça de mira
  cil(a,polido,.007,-.01,.02,.04,-.048);caixa(a,polido,.022,.008,.008,-.044,.04,.005);            // alavanca do ferrolho
  for(const z of[-.02,.04,.2,.26])cil(a,polido,.005,z,z+.006,-.015,-.033);                        // rebites
  for(let k=0;k<4;k++)caixa(a,aco,.046,.006,.06,0,-.09-k*.038,.19+k*.022).rotation.x=-.25-k*.14;  // nervuras do carregador
  caixa(a,preto,.05,.17,.012,0,-.04,-.375);for(const z of[.34,.38,.42])caixa(a,preto,.076,.006,.014,0,.012,z);
  gatilho(a)},
5(a){ // escopeta de bomba
  const bomba=cil(a,madeira,.038,-.1,.1,-.012,0);bomba.position.z=.42;
  for(let i=0;i<5;i++){const r=no(bomba,new T.TorusGeometry(.039,.004,6,18),preto,0,-.07+i*.035,0);r.rotation.x=Math.PI/2}
  perfil(a,aco,.062,[[-.1,-.05],[.22,-.05],[.22,.095],[-.05,.095],[-.1,.06]]);
  cil(a,aco,.022,.22,.84,.07);cil(a,preto,.019,.22,.72,.012);cil(a,polido,.024,.7,.73,.012);
  perfil(a,madeira,.056,[[-.1,.06],[-.1,-.04],[-.37,-.13],[-.39,-.11],[-.37,.015]]);
  perfil(a,madeira,.048,[[-.07,-.045],[0,-.045],[-.05,-.17],[-.105,-.155]]);
  no(a,new T.SphereGeometry(.01,8,6),polido,0,.097,.82);
  cil(a,preto,.027,.82,.86,.07);cil(a,preto,.027,.7,.74,.04);caixa(a,preto,.006,.032,.085,-.033,.04,.1);
  caixa(a,preto,.06,.17,.018,0,-.04,-.385);for(const z of[-.03,.04,.16])cil(a,polido,.005,z,z+.006,-.02,-.034);gatilho(a);return bomba},
8(a){ // sniper estilo AWP
  perfil(a,verde,.07,[[-.46,-.1],[-.46,.05],[-.14,.055],[-.07,.03],[.5,.03],[.5,-.035],[.03,-.055],[-.05,-.17],[-.11,-.16],[-.08,-.055],[-.2,-.05]]);
  perfil(a,preto,.074,[[-.48,-.105],[-.46,-.105],[-.46,.052],[-.48,.052]]);
  cil(a,aco,.026,-.1,.3,.052);cil(a,aco,.019,.3,1.14,.045);cil(a,preto,.03,1.12,1.22,.045);
  cil(a,preto,.033,-.04,.22,.15);cil(a,preto,.033,.22,.31,.15,0,.048);cil(a,preto,.046,-.12,-.04,.15,0,.033);
  cil(a,lente,.043,.311,.316,.15);cil(a,lente,.04,-.125,-.12,.15);
  for(const z of[.01,.17])caixa(a,preto,.03,.06,.03,0,.102,z);cil(a,polido,.014,.07,.11,.19);
  caixa(a,polido,.07,.014,.014,-.05,.055,-.06);no(a,new T.SphereGeometry(.018,10,8),polido,-.088,.055,-.06);
  perfil(a,preto,.046,[[.1,-.05],[.2,-.045],[.2,-.12],[.1,-.125]]);
  cil(a,preto,.028,1.22,1.25,.045);for(const z of[1.14,1.17,1.2])caixa(a,polido,.064,.008,.01,0,.045,z);
  for(const x of[-.025,.025])caixa(a,aco,.012,.012,.3,x,-.05,.34);                                // bipé recolhido
  cil(a,preto,.016,.08,.11,.19,0);caixa(a,preto,.03,.028,.028,.042,.15,.095);gatilho(a)}
};
function montar(a,t){for(const m of[...a.children])if(m.isMesh)a.remove(m);return FAZ[t](a)}
// membro arredondado: segmentos cônicos com juntas esféricas
function cadeia(g,m,pts,raios){
  pts=pts.map(p=>V(...p));
  pts.forEach((p,i)=>{no(g,new T.SphereGeometry(raios[i],12,10),m).position.copy(p);
    if(!i)return;const v=p.clone().sub(pts[i-1]),c=no(g,new T.CylinderGeometry(raios[i],raios[i-1],v.length(),12,1,true),m);
    c.position.copy(pts[i-1]).addScaledVector(v,.5);c.quaternion.setFromUnitVectors(V(0,1,0),v.normalize())})}
// dedo com luva sem ponta: base coberta, ponta de pele com unha
function dedo(g,pts,raios){
  const a=V(...pts.at(-2)),b=V(...pts.at(-1)),meio=a.clone().lerp(b,.15).toArray(),r=raios.at(-2);
  cadeia(g,luva,[...pts.slice(0,-1),meio],[...raios.slice(0,-1),r]);
  cadeia(g,reforco,[a.toArray(),meio],[r*1.08,r*1.08]);
  cadeia(g,pele,[meio,pts.at(-1)],[r*.88,raios.at(-1)*.95]);
  const n=no(g,new T.SphereGeometry(raios.at(-1)*.75,8,6),unha);
  n.position.copy(a).lerp(b,.8);const fora=n.position.clone().sub(V(...pts[0])).setZ(0).normalize();
  n.position.addScaledVector(fora,raios.at(-1)*.55);n.scale.set(.85,.85,1.25);
  pts.slice(1,-2).forEach((p,i)=>no(g,new T.SphereGeometry(raios[i+1]*.75,8,6),reforco,...p).position.x+=Math.sign(p[0]-pts.at(-1)[0]||1)*raios[i+1]*.45)}
function braco(pai,[x,y,z],ombro,apoio){
  const g=new T.Group();pai.add(g);
  const pulso=apoio?[x+.07,y-.055,z-.07]:[x-.035,y-.04,z-.075];
  if(!apoio){ // mão do gatilho: dedos abraçam o punho, indicador no gatilho
    cadeia(g,luva,[pulso,[x-.038,y-.01,z-.03],[x-.034,y+.02,z+.005]],[.032,.034,.022]);
    dedo(g,[[x-.034,y+.025,z],[x-.028,y+.045,z+.055],[x-.008,y+.045,z+.08]],[.015,.012,.01]);
    for(let i=0;i<3;i++){const h=y+.006-i*.025;dedo(g,[[x-.036,h,z-.005],[x-.028,h-.004,z+.04],[x+.004,h-.008,z+.052],[x+.028,h-.01,z+.028]],[.015,.014,.012,.01])}
    dedo(g,[[x-.02,y-.01,z-.04],[x+.028,y+.025,z-.02],[x+.034,y+.028,z+.035]],[.02,.015,.011]);
  }else{ // mão de apoio: palma embaixo, dedos sobem pelo outro lado
    cadeia(g,luva,[pulso,[x+.035,y-.032,z-.025],[x+.012,y-.042,z+.01]],[.032,.034,.028]);
    for(let i=0;i<4;i++){const f=z-.035+i*.027;dedo(g,[[x+.022,y-.04,f],[x-.022,y-.042,f],[x-.048,y-.012,f+.004],[x-.046,y+.026,f+.006]],[.016,.014,.012,.01])}
    dedo(g,[[x+.035,y-.03,z-.02],[x+.052,y+.008,z+.015],[x+.046,y+.025,z+.06]],[.019,.015,.011]);
  }
  const p=V(...pulso),o=V(...ombro),em=k=>p.clone().lerp(o,k).toArray();
  cadeia(g,reforco,[pulso,em(.07)],[.036,.038]);
  cadeia(g,pele,[em(.07),em(.13),em(.2)],[.034,.038,.043]);
  cadeia(g,reforco,[em(.085),em(.105)],[.038,.039]);
  cadeia(g,punho,[em(.2),em(.28)],[.052,.054]);
  cadeia(g,manga,[em(.28),em(.32),em(.36),em(.55),em(1)],[.06,.052,.061,.068,.085]);
  return g}
const fp=window.ModelosFP;
for(const t in fp){
  const m=fp[t];
  for(const c of[...m.arma.children])if(c.isGroup&&c!==(m.faca&&m.faca.f))m.arma.remove(c);
  if(FAZ[t]){const b=montar(m.arma,t);if(+t===5)m.bomba=b}
  braco(m.arma,m.d.dir,[-.14,-.4,-.44],false);
  m.esq=braco(m.arma,m.d.esq,[.46,-.38,-.12],true);if(m.faca)m.esq.visible=false;
}
const cena1=fp[4].g.parent,contra=new T.DirectionalLight('#bcd6ff',.45);contra.position.set(3,1,-2);cena1.add(contra);
const antes=criarBoneco;
criarBoneco=function(){const g=antes();for(const t in FAZ)g.armas&&g.armas[t]&&montar(g.armas[t],t);return g};
})();
