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
  const pronto=()=>ctx&&ctx.state==='running';
  return{
    // arma: 4 rifle, 5 escopeta, 8 sniper
    tiro(arma,vol=1){
      if(!pronto()||vol<=0)return;
      if(arma===5){chiado(.9*vol,.35,3000);tom('sine',130,40,.8*vol,.25);chiado(.25*vol,.07,2000,.38);chiado(.25*vol,.07,2600,.52)}
      else if(arma===8){chiado(vol,.6,5000);tom('sine',95,28,vol,.45);tom('triangle',700,500,.15*vol,.06,.6);tom('triangle',500,750,.15*vol,.06,.85)}
      else{chiado(.5*vol,.12,6000);tom('square',220,60,.2*vol,.09)}
    },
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
