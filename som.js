// Sons gerados na hora com Web Audio (sem arquivos de áudio)
const Som=(()=>{
  let ctx,saida,ruido;
  function ligar(){
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    if(!ctx){
      ctx=new AC();saida=ctx.createDynamicsCompressor();saida.connect(ctx.destination);
      ruido=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    }
    if(ctx.state!=='running')ctx.resume();
  }
  // o navegador só libera áudio depois de um toque, clique ou tecla
  for(const ev of['pointerdown','pointerup','touchend','keydown'])addEventListener(ev,ligar,true);
  function envelope(vol,t,dur){
    const g=ctx.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);g.connect(saida);return g;
  }
  function chiado(vol,dur,corte,atraso=0){
    const t=ctx.currentTime+atraso,f=ctx.createBiquadFilter(),s=ctx.createBufferSource();
    f.type='lowpass';f.frequency.setValueAtTime(corte,t);f.frequency.exponentialRampToValueAtTime(corte/6,t+dur);
    s.buffer=ruido;s.connect(f);f.connect(envelope(vol,t,dur));s.start(t,Math.random()*.5,dur);
  }
  function tom(tipo,de,ate,vol,dur,atraso=0){
    const t=ctx.currentTime+atraso,o=ctx.createOscillator();
    o.type=tipo;o.frequency.setValueAtTime(de,t);o.frequency.exponentialRampToValueAtTime(ate,t+dur);
    o.connect(envelope(vol,t,dur));o.start(t);o.stop(t+dur);
  }
  function faixa(tipo,freq,vol,dur,atraso=0){
    const t=ctx.currentTime+atraso,f=ctx.createBiquadFilter(),s=ctx.createBufferSource();
    f.type=tipo;f.frequency.value=freq;f.Q.value=.8;s.buffer=ruido;s.connect(f);f.connect(envelope(vol,t,dur));s.start(t,Math.random()*.5,dur);
  }
  function clique(vol,freq,atraso){faixa('bandpass',freq,vol*1.6,.03,atraso);tom('triangle',freq*.6,freq*.4,vol*.3,.025,atraso)}
  const pronto=()=>ctx&&ctx.state==='running';
  return{
    // arma: 4 rifle, 5 escopeta, 8 sniper
    tiro(arma,vol=1){
      if(!pronto()||vol<=0)return;
      const v=.94+Math.random()*.12; // cada disparo soa um pouco diferente
      const p=arma===5?{d:.45,c:2600,g:110,k:.9}:arma===8?{d:.8,c:3800,g:85,k:1}:{d:.22,c:4200,g:150,k:.7};
      faixa('highpass',2500*v,p.k*vol,.035);                 // estalo
      faixa('bandpass',900*v,p.k*vol,p.d*.5);                // explosão
      chiado(p.k*vol,p.d,p.c*v);                             // corpo
      tom('sine',p.g*v,35,p.k*vol,p.d*.6);                   // pancada grave
      [.09,.19,.33].forEach((t,n)=>chiado(.16*vol/(n+1),p.d,1400/(n+1),t)); // eco
      if(arma===5){clique(.3*vol,1500,.4);clique(.35*vol,2300,.54)}
      else if(arma===8){clique(.3*vol,1800,.62);clique(.3*vol,2600,.86)}
      else clique(.18*vol,3200,.055);
    },
    metal(f=2200,vol=.25){if(pronto()){clique(vol,f,0);clique(vol*.7,f*1.5,.035)}},
    construir(vol=1){
      if(!pronto()||vol<=0)return;
      tom('triangle',180,90,.6*vol,.09);chiado(.25*vol,.06,2500);tom('triangle',260,130,.4*vol,.08,.05);
    },
    acerto(){if(pronto()){tom('sine',1400,1100,.35,.07);tom('sine',2100,1700,.2,.06,.02)}},
    capa(){if(pronto()){tom('triangle',2600,2500,.5,.35);tom('sine',3900,3700,.25,.3,.01);chiado(.35,.05,7000)}},
    morteCapa(){if(pronto()){[880,1320,1760].forEach((f,i)=>tom('square',f,f,.12,.18,.06+i*.07));tom('sine',90,35,.7,.3)}},
    bipe(alto){if(pronto()){const f=alto?1320:660;tom('square',f,f,.15,alto?.4:.15)}},
    acertoPeca(){if(pronto()){tom('triangle',320,140,.4,.08);chiado(.2,.05,1800)}},
    dano(){if(pronto()){tom('sawtooth',160,60,.35,.18);chiado(.2,.1,900)}}
  };
})();
